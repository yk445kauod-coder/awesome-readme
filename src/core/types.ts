export type ProjectKind =
  | 'library'
  | 'cli'
  | 'app'
  | 'api'
  | 'monorepo'
  | 'template'
  | 'unknown';

export type ThemeName = 'minimal' | 'bold' | 'terminal' | 'editorial' | 'playful';

export type AssetKind =
  | 'hero'
  | 'social'
  | 'badge'
  | 'screenshot'
  | 'diagram'
  | 'code'
  | 'icon'
  | 'chart'
  | 'illustration'
  | 'motion';

export interface ScriptInfo {
  name: string;
  command: string;
}

export interface EnvVarInfo {
  name: string;
  files: string[];
  documented: boolean;
}

export interface CiInfo {
  file: string;
  triggers: string[];
}

export interface CodeExample {
  lang: string;
  code: string;
  source: string;
}

export interface RepoFacts {
  zeroDependencies: boolean;
  typescript: boolean;
  hasTests: boolean;
  hasCi: boolean;
  hasDocker: boolean;
  hasLicense: boolean;
  license: string | null;
  nodeRange: string | null;
  packageCount: number;
}

export interface RepoProfile {
  root: string;
  name: string;
  displayName: string;
  version: string | null;
  description: string;
  license: string | null;
  private: boolean;
  hasManifest: boolean;
  language: string;
  packageManager: string;
  kind: ProjectKind[];
  scripts: ScriptInfo[];
  entryPoints: string[];
  bins: string[];
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  workspaces: string[];
  envVars: EnvVarInfo[];
  ci: CiInfo[];
  tests: { framework: string | null; files: number };
  docs: { path: string; brokenLinks: string[] }[];
  images: string[];
  examples: CodeExample[];
  facts: RepoFacts;
  repoUrl: string | null;
  git: { branch: string | null; lastCommit: string | null };
  files: string[];
}

export interface BadgeSpec {
  id: string;
  label: string;
  value: string;
  color: string;
  mode: 'local' | 'live';
  url?: string;
  alt: string;
}

export type SectionKind =
  | 'prose'
  | 'facts'
  | 'commands'
  | 'code'
  | 'table'
  | 'asset'
  | 'list'
  | 'details'
  | 'faq';

export interface PlanSection {
  id: string;
  kind: SectionKind;
  title: string;
  text?: string;
  items?: string[];
  rows?: string[][];
  columns?: string[];
  lang?: string;
  code?: string;
  asset?: string;
  source?: string;
}

export interface PlanAsset {
  id: string;
  kind: AssetKind;
  style?: string;
  source?: string;
  url?: string;
  path?: string;
  alt: string;
}

export interface ReadmePlan {
  version: 1;
  name: string;
  packageName: string;
  tagline: string;
  audience: string;
  theme: ThemeName;
  badges: BadgeSpec[];
  hero: { headline: string; tagline: string; assetId: string };
  sections: PlanSection[];
  assets: PlanAsset[];
}

export interface ThemePalette {
  bg: string;
  bgDark: string;
  ink: string;
  inkDark: string;
  accent: string;
  accentDark: string;
  muted: string;
  mutedDark: string;
  card: string;
  cardDark: string;
  line: string;
  lineDark: string;
}

export interface Theme {
  name: ThemeName;
  label: string;
  description: string;
  palette: ThemePalette;
  badgeStyle: 'flat' | 'flat-square' | 'for-the-badge' | 'plastic';
  heroStyle: 'minimal' | 'bold' | 'terminal' | 'editorial' | 'playful';
  sectionRule: 'none' | 'line' | 'block' | 'serif';
  font: { display: string; body: string; mono: string };
}

export interface Asset {
  id: string;
  kind: AssetKind;
  path: string;
  alt: string;
  width: number;
  height: number;
  provider: string;
  license: string;
  attribution?: string;
  costUsd: number;
  hash: string;
  createdAt: string;
  external: boolean;
  url?: string;
}

export type CheckStatus = 'pass' | 'fail' | 'warn' | 'skip';

export interface Check {
  id: string;
  status: CheckStatus;
  message: string;
  detail?: string;
  file?: string;
  line?: number;
}

export interface VerifyResult {
  ok: boolean;
  checks: Check[];
  summary: { pass: number; fail: number; warn: number; skip: number };
}

export interface AwesomeReadmeConfig {
  theme: ThemeName | 'auto';
  audience: string;
  allowNetwork: boolean;
  maxCostUsd: number;
  verify: { ignore: string[]; checkLinks: boolean };
  providers: Record<string, { enabled: boolean }>;
  generatorFooter: boolean;
}

export interface AssetRequest {
  kind: AssetKind;
  id?: string;
  prompt?: string;
  url?: string;
  source?: string;
  width?: number;
  height?: number;
  style?: string;
  provider?: string;
  confirm?: boolean;
  meta?: Record<string, string>;
}

export interface ConsentCard {
  provider: string;
  kind: AssetKind;
  sends: string;
  destination: string;
  estimatedUsd: number;
  license: string;
  note: string;
}

export interface ProviderInfo {
  id: string;
  label: string;
  kinds: AssetKind[];
  requiresKey?: string;
  privacy: 'local' | 'sends-prompt' | 'sends-url' | 'sends-snippet' | 'sends-text';
  license: string;
  pricing: 'free' | 'paid';
  estimatedUsd: number;
  docs?: string;
  implemented: boolean;
}

export interface ProviderStatus extends ProviderInfo {
  configured: boolean;
}

export interface GenerateAssetResult {
  requiresConsent?: boolean;
  consent?: ConsentCard;
  requiresNetwork?: boolean;
  asset?: Asset;
  fallbackFrom?: string;
  error?: string;
}
