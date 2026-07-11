# hreflang-check

구글봇 눈에는 내 사이트가 어떻게 보일까요? **hreflang-check**는 실제 HTTP 요청을 보내 배포된 사이트를 직접 크롤링하고, 다국어 SEO가 제대로 동작하는지 검증합니다.

[![npm version](https://img.shields.io/npm/v/hreflang-check.svg)](https://www.npmjs.com/package/hreflang-check)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![CI](https://github.com/kweonsikyung/hreflang-check/actions/workflows/ci.yml/badge.svg)](https://github.com/kweonsikyung/hreflang-check/actions)

**[English](./README.md)**

---

`next-seo`, ESLint 플러그인 같은 도구들은 소스 코드를 보고 "설정이 맞게 되어 있나요?"를 확인합니다. 하지만 프로덕션에서 실제로 서빙되는 HTML이 맞는지는 볼 수 없습니다.

**hreflang-check**는 직접 요청을 날려봅니다. CDN이 잘못된 로케일을 캐싱하고 있는지, hreflang 태그가 JS 실행 전엔 없어서 봇이 못 보는 건지, 로케일 페이지가 코드엔 있는데 프로덕션에서 404인지 — 이런 걸 소스 코드 분석으로는 절대 알 수 없습니다.

## 바로 써보기

```bash
npx hreflang-check check --sitemap https://example.com/sitemap.xml --locales ko,en,ja
```

URL을 직접 넣어도 됩니다:

```bash
npx hreflang-check check \
  --url https://example.com/ko/about \
  --url https://example.com/en/about \
  --url https://example.com/ja/about
```

문제가 없으면 exit code `0`, 하나라도 있으면 `1`. CI 파이프라인에 그대로 붙이면 됩니다.

## 어떤 걸 검사하나요

### Hreflang 대칭성

페이지 A가 B를 가리키면 B도 A를 가리켜야 합니다. 한쪽만 있으면 구글은 그 태그를 신뢰하지 않습니다. `x-default`가 빠진 페이지도 함께 잡아냅니다.

### Canonical 충돌

canonical 태그가 아예 없는 경우, 그리고 좀 더 미묘한 케이스 — `<link rel="canonical">`은 다른 URL을 가리키는데 hreflang에서는 자기 자신을 참조하는 경우입니다. 구글봇 입장에서는 "이 페이지가 ko인지 뭔지 모르겠다"는 상황이 됩니다.

### 상태 코드 매트릭스

모든 로케일 URL을 직접 가져와서 표로 보여줍니다. 한 언어만 404가 뜨는 비대칭 상황을 한눈에 볼 수 있습니다.

```
상태 코드 매트릭스:
  URL                               ko     en     ja
  ----------------------------------------------------
  https://example.com/about       200    200   404!
  https://example.com/pricing     200    404!  200
```

### 리다이렉트 체인

각 URL의 리다이렉트를 추적합니다. 루프, 2회 이상 홉, 리다이렉트 최종 목적지와 canonical이 다른 경우를 감지합니다.

### 원시 HTML vs. 렌더링 결과 비교

기본 모드는 JS 실행 없이 원시 HTML만 봅니다. 이게 구글봇이 보는 것과 같습니다. `--render` 플래그를 켜면 Playwright로 실제 브라우저 렌더링까지 해서 두 결과를 비교합니다. "hreflang 태그가 JS로 주입되어서 봇한테는 안 보인다" 같은 문제를 잡을 수 있습니다.

## 출력 예시

```
가져온 페이지:
   200  https://example.com/ko/about
   200  https://example.com/en/about
   404  https://example.com/ja/about !

3개 페이지 수집

상태 코드 매트릭스:
  URL                               ko     en     ja
  ----------------------------------------------------
  https://example.com/about       200    200   404!

리다이렉트 체인:
  https://example.com/ko → https://example.com/ko/home → https://example.com/ko/index [!]

발견된 문제: 3건

  [missing-reciprocal] (1건)
    https://example.com/ko/about
    https://example.com/ja/about (hreflang="ja") 이 ko 페이지를 가리키지 않음

  [missing-x-default] (1건)
    https://example.com/en/about
    hreflang 링크는 있는데 x-default가 없음

  [status-non-200] (1건)
    https://example.com/ja/about
    HTTP 404
```

전부 통과하면:

```
3개 페이지 수집
모든 검사 통과.
```

## CLI 옵션

```
hreflang-check check [options]
```

| 옵션 | 기본값 | 설명 |
|---|---|---|
| `--sitemap <url>` | — | 크롤링할 Sitemap XML URL. 중첩 사이트맵도 지원 |
| `--url <url>` | — | 검사할 URL. 여러 개 가능: `--url ... --url ...` |
| `--locales <locales>` | — | 기대하는 로케일 코드, 쉼표 구분 (예: `ko,en,ja`) |
| `--next-config <path>` | — | `next.config.js/mjs` 경로. `i18n.locales`를 자동으로 읽어서 `--locales` 안 써도 됨 |
| `--format <format>` | `table` | `table` (터미널 출력) 또는 `json` |
| `--report <path>` | — | HTML 보고서 저장 경로 (예: `./report.html`) |
| `--render` | 꺼짐 | Playwright 렌더링 비교 활성화. `playwright` 설치 필요 |
| `--concurrency <n>` | `5` | 동시 요청 수 |
| `--user-agent <ua>` | `hreflang-check/0.1.0` | User-Agent 문자열 |
| `--spoof-googlebot` | 꺼짐 | Googlebot UA로 요청. 봇마다 다른 콘텐츠를 서빙하는 사이트 감지용 |

`--sitemap` 또는 `--url` 중 하나는 필수입니다.

## CI 연동

### GitHub Actions

```yaml
# .github/workflows/seo-check.yml
name: SEO 검사

on:
  push:
    branches: [main]
  pull_request:

jobs:
  hreflang:
    runs-on: ubuntu-latest
    steps:
      - name: hreflang & canonical 검사
        run: |
          npx hreflang-check check \
            --sitemap https://www.example.com/sitemap.xml \
            --locales ko,en,ja \
            --report hreflang-report.html

      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: hreflang-report
          path: hreflang-report.html
```

### 공식 액션

```yaml
- uses: kweonsikyung/hreflang-check@v1
  with:
    sitemap: https://www.example.com/sitemap.xml
    locales: ko,en,ja
    report: ./hreflang-report.html
```

**액션 입력값:**

| 입력값 | 필수 | 기본값 | 설명 |
|---|---|---|---|
| `sitemap` | `sitemap`/`url` 중 하나 | — | Sitemap XML URL |
| `url` | `sitemap`/`url` 중 하나 | — | 쉼표 구분 URL 목록 |
| `locales` | 아니오 | — | 로케일 코드 (예: `ko,en,ja`) |
| `format` | 아니오 | `table` | `table` 또는 `json` |
| `report` | 아니오 | — | HTML 보고서 경로 |
| `render` | 아니오 | `false` | Playwright 렌더링 비교 |
| `next-config` | 아니오 | — | `next.config.js/mjs` 경로 |
| `fail-on-error` | 아니오 | `true` | 문제 발견 시 실패 처리 |

## JSON 출력

`--format json`으로 기계 가독 형태로 받을 수 있습니다. `jq`나 다른 도구에 파이프하기 편합니다:

```bash
npx hreflang-check check --sitemap https://example.com/sitemap.xml --format json | jq '.issues'
```

```json
{
  "pass": false,
  "pages": [...],
  "redirectChains": [...],
  "issues": [
    {
      "type": "missing-reciprocal",
      "url": "https://example.com/ko/about",
      "detail": "https://example.com/ja/about (hreflang=\"ja\") 이 ko 페이지를 가리키지 않음"
    }
  ]
}
```

## 이슈 유형

| 유형 | 설명 |
|---|---|
| `missing-reciprocal` | A → B인데 B → A가 없음 |
| `missing-x-default` | hreflang은 있는데 `x-default`가 없음 |
| `missing-locale` | `--locales`에 넣은 로케일이 hreflang에 없음 |
| `canonical-missing` | canonical 태그 자체가 없음 |
| `canonical-conflicts-hreflang` | canonical이 다른 URL인데 hreflang에서 자기 자신을 참조 |
| `status-non-200` | 200이 아닌 HTTP 상태 코드 |
| `status-asymmetry` | 같은 페이지인데 로케일마다 상태 코드가 다름 |
| `redirect-loop` | 리다이렉트가 순환됨 |
| `redirect-too-many-hops` | 리다이렉트가 2번 이상 |
| `redirect-canonical-mismatch` | 리다이렉트 최종 도착지가 canonical과 다름 |

## Next.js 연동

`next.config.js`에 `i18n` 설정이 있다면 `--next-config`를 넘기면 됩니다. 로케일을 자동으로 읽어서 `--locales`를 따로 안 써도 됩니다:

```bash
npx hreflang-check check \
  --sitemap https://staging.example.com/sitemap.xml \
  --next-config ./next.config.mjs
```

`next.config.js`, `next.config.mjs`, `next.config.ts` 전부 됩니다. CI 환경에 Next.js가 없어도 정규식 파싱으로 폴백합니다.

## Playwright 렌더 모드

`--render`를 켜면 Chromium으로 실제 렌더링 결과와 원시 HTML을 비교합니다:

- JS로 삽입된 hreflang — 브라우저엔 있는데 봇은 못 봄
- 하이드레이션 후 바뀌는 canonical

```bash
npm install playwright
npx playwright install chromium

npx hreflang-check check --sitemap https://example.com/sitemap.xml --render
```

렌더 비교 결과는 `--report`와 `--format json` 출력 모두에 포함됩니다.

## HTML 보고서

`--report <경로>`로 독립형 HTML 파일을 만들 수 있습니다. 외부 의존성 없이 모든 데이터가 인라인으로 들어가서 팀원이나 고객에게 공유하기 좋습니다.

```bash
npx hreflang-check check \
  --sitemap https://example.com/sitemap.xml \
  --locales ko,en,ja \
  --report ./seo-report.html
```

## 로드맵

- [x] Phase 1 — hreflang 대칭성, canonical 무결성, 상태 코드 매트릭스, JSON/table 출력
- [x] Phase 2 — 리다이렉트 체인 분석, HTML 보고서, GitHub Action
- [x] Phase 3 — Playwright 렌더 모드 (`--render`)
- [x] Phase 4 — Next.js 설정 자동 감지 (`--next-config`)
- [ ] Phase 5 — `x-robots-tag` / `noindex` 감지, 로케일 URL 패턴 검증

## 기여

이슈, PR 모두 환영합니다. 핵심 검증 로직은 `packages/core/src/validators/`에 있고, 각 validator는 순수 함수라 테스트 짜기 쉽습니다. 새 검사 항목 추가하고 싶다면 여기서 시작하세요.

## 라이선스

MIT © [kweonsikyung](https://github.com/kweonsikyung)
