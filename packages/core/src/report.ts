export interface HreflangLink {
  hreflang: string;
  href: string;
}

export interface PageData {
  url: string;
  statusCode: number;
  hreflangLinks: HreflangLink[];
  canonical: string | null;
  error?: string;
}

export interface RedirectChain {
  startUrl: string;
  chain: string[];
  hopCount: number;
  hasLoop: boolean;
  finalUrl: string;
  canonicalMismatch: boolean;
}

export type IssueType =
  | 'missing-reciprocal'
  | 'missing-x-default'
  | 'missing-locale'
  | 'canonical-missing'
  | 'canonical-conflicts-hreflang'
  | 'status-non-200'
  | 'status-asymmetry'
  | 'redirect-loop'
  | 'redirect-too-many-hops'
  | 'redirect-canonical-mismatch';

export interface Issue {
  type: IssueType;
  url: string;
  detail: string;
}

export interface CheckResult {
  pages: PageData[];
  issues: Issue[];
  redirectChains: RedirectChain[];
  pass: boolean;
}
