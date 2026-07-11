# hreflang-check

> 구글봇이 보는 것과 동일하게 **실제 배포된 사이트**를 크롤링해서 다국어 SEO가 올바른지 검증합니다.

[![npm version](https://img.shields.io/npm/v/hreflang-check.svg)](https://www.npmjs.com/package/hreflang-check)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![CI](https://github.com/kweonsikyung/hreflang-check/actions/workflows/ci.yml/badge.svg)](https://github.com/kweonsikyung/hreflang-check/actions)

**[English](./README.md)**

---

대부분의 다국어 SEO 도구는 소스 코드에서 `hreflang`, `canonical` 태그를 *올바르게 작성*하도록 도와줍니다. **hreflang-check**는 프로덕션에 *실제로 배포된 결과*가 의도한 대로 동작하는지를 검증합니다 — 진짜 HTTP 요청을 보내 원시 HTML을 검사하는 방식으로, 검색엔진이 하는 것과 동일합니다.

소스 코드 분석으로는 절대 잡을 수 없는 버그들을 찾아냅니다: CDN이 잘못된 로케일 응답을 캐싱한 경우, 클라이언트 사이드 JS에서만 삽입되는 hreflang 태그(봇에게 보이지 않음), 깨진 리다이렉트, 비대칭 hreflang 쌍, 색인 대상 페이지를 검색엔진이 무시하도록 만드는 canonical 충돌 등.

## 빠른 시작

```bash
npx hreflang-check check --sitemap https://example.com/sitemap.xml --locales ko,en,ja
```

URL을 직접 지정할 수도 있습니다:

```bash
npx hreflang-check check \
  --url https://example.com/ko/about \
  --url https://example.com/en/about \
  --url https://example.com/ja/about
```

모든 검사를 통과하면 exit code `0`, 하나라도 문제가 있으면 `1`을 반환합니다. CI에 바로 연결할 수 있습니다.

## 무엇을 검사하나요

### Hreflang 대칭성 검사

페이지 A가 페이지 B를 alternate로 가리키면, 페이지 B도 반드시 페이지 A를 가리켜야 합니다. 한쪽만 연결된 링크는 검색엔진에게 해당 어노테이션을 신뢰할 수 없다는 신호를 줍니다.

hreflang 링크가 있지만 `x-default` alternate가 없는 페이지도 함께 감지합니다.

### Canonical 무결성 검사

canonical 태그가 없는 페이지를 감지하고, 미묘한 충돌도 잡아냅니다. 예를 들어 페이지가 `<link rel="canonical">`에서 *다른 URL*을 가리키면서 동시에 hreflang에서 자기 자신을 참조하는 경우 — 이는 직접적인 모순이며 구글봇이 해당 로케일 URL의 정체를 파악하지 못하게 합니다.

### 상태 코드 매트릭스

모든 로케일에 걸쳐 URL을 가져와 매트릭스로 표시합니다. 200이 아닌 상태 코드를 반환하는 로케일을 표시하고, 같은 논리적 페이지에서 로케일 간 상태 코드가 다른 비대칭 상황을 감지합니다.

```
상태 코드 매트릭스:
  URL                               ko     en     ja
  ----------------------------------------------------
  https://example.com/about       200    200   404!
  https://example.com/pricing     200    404!  200
```

### 리다이렉트 체인 분석

각 URL의 리다이렉트 체인을 추적하여 다음을 감지합니다:
- **리다이렉트 루프** — 끝없이 순환하는 체인
- **너무 많은 홉** — 2회 이상의 리다이렉트 (크롤 예산 낭비)
- **Canonical 불일치** — 리다이렉트 최종 목적지가 canonical 태그와 다른 경우

### 원시 HTML vs. 렌더링 DOM 비교 (선택 사항)

기본 모드는 원시 HTML만 읽습니다 — JS 실행 없음. 이는 의도적인 동작입니다: 대부분의 크롤러가 실제로 보는 것이 바로 이것이기 때문입니다. `--render` 플래그(Playwright 필요)를 사용하면 각 페이지를 실제 브라우저에서도 가져와 두 응답을 비교합니다. JS가 실행된 후에만 나타나는 hreflang 태그(봇에게 보이지 않음)를 이 방법으로 발견할 수 있습니다.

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
    https://example.com/ja/about (hreflang="ja") 가 https://example.com/ko/about 를 가리키지 않음

  [missing-x-default] (1건)
    https://example.com/en/about
    hreflang 링크가 있지만 x-default alternate가 없음

  [status-non-200] (1건)
    https://example.com/ja/about
    HTTP 404
```

모든 검사를 통과한 경우:

```
3개 페이지 수집
모든 검사 통과.
```

## CLI 레퍼런스

```
hreflang-check check [options]
```

| 플래그 | 기본값 | 설명 |
|---|---|---|
| `--sitemap <url>` | — | 크롤링할 Sitemap XML URL. 중첩된 사이트맵 인덱스 파일도 지원합니다. |
| `--url <url>` | — | 직접 검사할 페이지 URL. 여러 번 사용 가능: `--url ... --url ...` |
| `--locales <locales>` | — | 기대하는 로케일 코드 목록, 쉼표 구분 (예: `ko,en,ja`). 누락된 로케일 검사를 활성화합니다. |
| `--next-config <path>` | — | `next.config.js`/`.mjs` 경로 — `i18n.locales`를 자동으로 감지하므로 `--locales`가 필요 없어집니다. |
| `--format <format>` | `table` | 출력 형식: `table` (사람이 읽는 형태) 또는 `json` (기계가 읽는 형태). |
| `--report <path>` | — | 독립형 HTML 보고서를 저장할 경로 (예: `./report.html`). |
| `--render` | 꺼짐 | Playwright로 각 페이지를 렌더링해서 원시 HTML과 비교합니다. `playwright`가 설치되어 있어야 합니다. |
| `--concurrency <n>` | `5` | 최대 동시 HTTP 요청 수. 대규모 사이트맵에서는 늘리고, 스테이징 서버 부하를 줄이려면 낮추세요. |
| `--user-agent <ua>` | `hreflang-check/0.1.0` | 모든 요청에 사용할 User-Agent 문자열. |
| `--spoof-googlebot` | 꺼짐 | Googlebot User-Agent를 대신 전송합니다. 일부 사이트는 알려진 봇 UA에 다른 콘텐츠를 서빙하는데, 이 플래그로 그런 동작을 감지할 수 있습니다. 명시적 선택 시에만 활성화됩니다. |

`--sitemap` 또는 `--url` 중 하나는 반드시 필요합니다. 나머지는 모두 선택 사항입니다.

## CI에서 사용하기

### GitHub Actions (간단한 방법)

```yaml
# .github/workflows/seo-check.yml
name: SEO 무결성 검사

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
            --format json \
            --report hreflang-report.html

      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: hreflang-report
          path: hreflang-report.html
```

### GitHub Actions (공식 액션)

```yaml
- uses: kweonsikyung/hreflang-check@v1
  with:
    sitemap: https://www.example.com/sitemap.xml
    locales: ko,en,ja
    report: ./hreflang-report.html
```

**액션 입력값:**

| 입력값 | 필수 여부 | 기본값 | 설명 |
|---|---|---|---|
| `sitemap` | `sitemap`/`url` 중 하나 | — | Sitemap XML URL |
| `url` | `sitemap`/`url` 중 하나 | — | 쉼표로 구분된 페이지 URL 목록 |
| `locales` | 아니오 | — | 기대하는 로케일 코드 (예: `ko,en,ja`) |
| `format` | 아니오 | `table` | `table` 또는 `json` |
| `report` | 아니오 | — | HTML 보고서를 저장할 경로 |
| `render` | 아니오 | `false` | Playwright 렌더링 비교 활성화 (playwright 필요) |
| `next-config` | 아니오 | — | 로케일 자동 감지를 위한 `next.config.js/mjs` 경로 |
| `fail-on-error` | 아니오 | `true` | 문제 발견 시 액션 실패 처리 |

## JSON 출력

`--format json`을 사용하면 커스텀 도구, 대시보드, 파이프라인 처리에 적합한 기계 가독 출력을 얻습니다:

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
      "detail": "https://example.com/ja/about (hreflang=\"ja\") 가 ko 페이지를 가리키지 않음"
    }
  ]
}
```

## 문제 유형 레퍼런스

| 유형 | 의미 |
|---|---|
| `missing-reciprocal` | 페이지 A가 B를 hreflang으로 가리키지만 B는 A를 가리키지 않음 |
| `missing-x-default` | hreflang 링크가 있지만 `x-default` alternate가 없음 |
| `missing-locale` | `--locales`에 지정한 로케일이 페이지의 hreflang에 없음 |
| `canonical-missing` | `<link rel="canonical">` 태그가 없음 |
| `canonical-conflicts-hreflang` | canonical이 다른 URL을 가리키면서 동시에 hreflang에서 자기 자신을 참조함 |
| `status-non-200` | URL이 200 이외의 HTTP 상태 코드를 반환함 |
| `status-asymmetry` | 같은 논리적 페이지가 로케일마다 다른 상태 코드를 반환함 |
| `redirect-loop` | 리다이렉트 체인이 자기 자신으로 순환됨 |
| `redirect-too-many-hops` | 리다이렉트 체인이 2회 이상 발생 |
| `redirect-canonical-mismatch` | 리다이렉트 최종 목적지가 페이지의 canonical과 다름 |

## Next.js 연동

Next.js `i18n` 라우팅을 사용하는 경우, `--next-config`를 전달하면 `--locales`를 생략할 수 있습니다. 로케일 목록을 설정 파일에서 직접 읽어옵니다:

```bash
npx hreflang-check check \
  --sitemap https://staging.example.com/sitemap.xml \
  --next-config ./next.config.mjs
```

`next.config.js`, `next.config.mjs`, `next.config.ts` 모두 지원합니다. CI 환경에 Next.js가 설치되지 않은 경우 자동으로 정규식 파싱으로 폴백합니다.

## Playwright 렌더 모드

`--render` 플래그는 Playwright를 통해 실제 Chromium 브라우저에서 각 페이지를 가져온 뒤 원시 HTML과 비교합니다. 다음을 감지할 수 있습니다:

- **클라이언트 사이드 JS가 삽입한 hreflang 태그** — 브라우저에서는 보이지만 봇에게는 보이지 않음
- **하이드레이션 후 변경되는 canonical** — 프레임워크 수준의 설정 오류를 시사함

```bash
# Playwright 먼저 설치
npm install playwright
npx playwright install chromium

npx hreflang-check check \
  --sitemap https://example.com/sitemap.xml \
  --render
```

렌더 비교 결과는 `--report` HTML 출력과 `--format json` 출력에 모두 포함됩니다.

## HTML 보고서

`--report <경로>`를 전달하면 외부 의존성이 없는 독립형 HTML 파일을 생성합니다. 모든 데이터가 인라인으로 포함되어 있어 이해관계자와 공유하거나 CI 아티팩트로 보관하기 편리합니다.

```bash
npx hreflang-check check \
  --sitemap https://example.com/sitemap.xml \
  --locales ko,en,ja \
  --report ./seo-report.html
```

## 소스 코드 린터로는 안 되나요?

`next-seo`, `next-sitemap`, 또는 ESLint hreflang 플러그인 같은 도구들은 *소스 코드*를 분석합니다. 설정이 *올바르게 작성되었는지*는 알 수 있지만, 그 설정이 프로덕션에서 *실제로 동작하는지*는 알 수 없습니다.

**hreflang-check**는 소스 코드 분석으로는 발견할 수 없는 다른 종류의 버그를 찾습니다:

- CDN이 특정 URL에서 잘못된 로케일 응답을 캐싱한 경우
- `hreflang` 태그가 클라이언트 사이드 JS로 삽입되어 구글봇에게 보이지 않는 경우
- 코드베이스에는 로케일 페이지가 있지만 라우팅/배포 문제로 프로덕션에서 404를 반환하는 경우
- `next-sitemap`이 올바른 XML을 생성했지만 가리키는 페이지들이 잘못된 태그를 서빙하는 경우
- 로컬에서는 잘 동작하던 리다이렉트가 CDN 레이어에서 깨진 경우

이 중 어느 것도 실제 HTTP 요청을 live(또는 스테이징) 환경에 보내지 않고서는 감지할 수 없습니다.

## 로드맵

- [x] Phase 1 — hreflang 대칭성, canonical 무결성, 상태 코드 매트릭스, JSON/table 출력
- [x] Phase 2 — 리다이렉트 체인 분석, HTML 보고서 생성, GitHub Action
- [x] Phase 3 — 선택적 Playwright 렌더 모드 (`--render`)
- [x] Phase 4 — Next.js 설정 자동 감지 (`--next-config`)
- [ ] Phase 5 — `x-robots-tag` / `noindex` 감지, 로케일 URL 패턴 검증

## 기여하기

이슈와 PR을 환영합니다. 핵심 검증 로직은 `packages/core/src/validators/`에 있습니다 — 각 validator는 파싱된 페이지 데이터를 받아 타입이 지정된 이슈를 반환하는 순수 함수이며, 내부에 I/O가 없습니다. 새로운 검사를 추가하고 싶다면 여기서 시작하세요.

아키텍처 규칙은 `CLAUDE.md`를 참고하세요.

## 라이선스

MIT © [kweonsikyung](https://github.com/kweonsikyung)
