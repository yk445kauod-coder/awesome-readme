import type { RepoProfile } from './types.js';

export interface ScoreCheck {
  id: string;
  label: string;
  points: number;
  max: number;
  pass: boolean;
  fix?: string;
}

export interface ScoreResult {
  score: number;
  grade: string;
  checks: ScoreCheck[];
  fixes: string[];
}

function has(text: string, pattern: RegExp): boolean {
  return pattern.test(text);
}

export function scoreReadme(text: string, profile: RepoProfile): ScoreResult {
  const checks: ScoreCheck[] = [];
  const add = (id: string, label: string, max: number, pass: boolean, fix?: string) => {
    checks.push({ id, label, points: pass ? max : 0, max, pass, fix: pass ? undefined : fix });
  };

  const firstParagraph = text.replace(/^#.*$/m, '').trim().slice(0, 600);
  add(
    'description',
    'Explains what the project is',
    10,
    Boolean(profile.description && firstParagraph.toLowerCase().includes(profile.description.toLowerCase().slice(0, 30))) ||
      has(text, /##\s*(Why|About|Overview)/i),
    'Add a one-paragraph "Why" section that says what the project does and who it is for.',
  );

  add(
    'install',
    'Has copy-ready install steps',
    15,
    has(text, /##\s*Install/i) && has(text, /```(bash|sh|shell|console)/i),
    'Add an "Install" section with a fenced bash block.',
  );

  add(
    'usage',
    'Shows how to use it',
    15,
    has(text, /##\s*(Usage|Quick start|Getting started)/i) && has(text, /```/),
    'Add a "Quick start" or "Usage" section with a real code example.',
  );

  add(
    'badges',
    'Has status badges',
    10,
    has(text, /<img\s+src=/) || has(text, /!\[[^\]]*\]\([^)]*badge/i),
    'Add accurate badges for version, license and CI.',
  );

  add(
    'license',
    'States the license',
    5,
    has(text, /##\s*License/i) || (profile.license ? text.includes(profile.license) : false),
    'Add a License section and link the license file.',
  );

  add(
    'visual',
    'Includes a visual or demo',
    10,
    has(text, /<picture>/) ||
      has(text, /!\[[^\]]*\]\([^)]*(png|jpg|jpeg|gif|svg|webp)/i) ||
      has(text, /<img\s+src=["'][^"']*\.(png|jpe?g|gif|webp)/i),
    'Add a generated hero image or a real screenshot/GIF of the project.',
  );

  add(
    'docs',
    'Links deeper documentation',
    10,
    has(text, /##\s*Documentation/i) || has(text, /\]\(docs\//),
    'Link the docs folder or a documentation site.',
  );

  add(
    'tests',
    'Explains how to run the checks',
    10,
    has(text, /##\s*(Testing|Tests|Development|Contributing)/i) || profile.facts.hasTests,
    'Add a "Development" or "Testing" section with the commands to run.',
  );

  const envOk =
    profile.envVars.length === 0 ||
    profile.envVars.every((variable) => new RegExp(`\\b${variable.name}\\b`).test(text));
  add(
    'env',
    'Documents environment variables',
    5,
    envOk,
    profile.envVars.length > 0
      ? `Document these variables: ${profile.envVars.filter((v) => !text.includes(v.name)).map((v) => v.name).join(', ')}.`
      : undefined,
  );

  add(
    'placeholders',
    'Has no placeholder text',
    10,
    !/\b(TBD|TODO|lorem ipsum)\b/i.test(text) && !/<your-[a-z-]+>/i.test(text),
    'Replace TODO, TBD and <your-...> placeholders with real values.',
  );

  const score = checks.reduce((sum, check) => sum + check.points, 0);
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
  const fixes = checks.filter((check) => !check.pass && check.fix).map((check) => check.fix as string);

  return { score, grade, checks, fixes };
}
