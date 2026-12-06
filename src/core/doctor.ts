import path from 'node:path';
import { exists, readText } from './fs.js';
import { scanRepo } from './profile.js';
import { scoreReadme } from './score.js';
import { verifyDocs } from './verify.js';
import { assetsDir } from '../assets/manifest.js';
import { loadConfig } from './config.js';

export interface DoctorCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
  fix?: string;
}

export interface DoctorResult {
  ok: boolean;
  score: number;
  checks: DoctorCheck[];
  fixes: string[];
}

export async function doctorProject(
  rootInput: string,
  options: { checkLinks?: boolean } = {},
): Promise<DoctorResult> {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const readme = readText(path.join(root, 'README.md')) ?? '';
  const score = scoreReadme(readme, profile);
  const config = loadConfig(root);
  if (options.checkLinks) config.verify.checkLinks = true;
  const verify = await verifyDocs(root, profile, { config });
  const motion =
    exists(path.join(assetsDir(root), 'motion-demo.gif')) || exists(path.join(assetsDir(root), 'motion-demo.svg'));

  const checks: DoctorCheck[] = [
    {
      id: 'readme',
      label: 'README',
      status: readme ? 'pass' : 'fail',
      detail: readme ? `${readme.split('\n').length} lines` : 'missing README.md',
      ...(readme ? {} : { fix: 'Create README.md or run docsmith init.' }),
    },
    {
      id: 'score',
      label: 'README score',
      status: score.score >= 90 ? 'pass' : score.score >= 70 ? 'warn' : 'fail',
      detail: `${score.score}/100`,
      ...(score.fixes[0] ? { fix: score.fixes[0] } : {}),
    },
    {
      id: 'verify',
      label: 'Commands and links',
      status: verify.summary.fail > 0 ? 'fail' : verify.summary.warn > 0 ? 'warn' : 'pass',
      detail: `${verify.summary.pass} pass · ${verify.summary.fail} fail · ${verify.summary.warn} warn · ${verify.summary.skip} skip`,
      ...(verify.summary.fail > 0 ? { fix: 'Run docsmith verify and fix the failures.' } : {}),
    },
    {
      id: 'docs',
      label: 'Docs',
      status: profile.docs.length > 0 ? 'pass' : 'warn',
      detail: `${profile.docs.length} docs`,
      ...(profile.docs.length > 0 ? {} : { fix: 'Create a docs folder or run docsmith docs.' }),
    },
    {
      id: 'tests',
      label: 'Tests',
      status: profile.tests.files > 0 ? 'pass' : 'warn',
      detail: `${profile.tests.files} test files`,
      ...(profile.tests.files > 0 ? {} : { fix: 'Add tests so the README can prove its claims.' }),
    },
    {
      id: 'ci',
      label: 'CI',
      status: profile.ci.length > 0 ? 'pass' : 'warn',
      detail: `${profile.ci.length} workflows`,
      ...(profile.ci.length > 0 ? {} : { fix: 'Add a CI workflow.' }),
    },
    {
      id: 'package',
      label: 'Package',
      status: profile.version ? 'pass' : 'warn',
      detail: profile.version ? `v${profile.version}` : 'no version',
    },
    {
      id: 'motion',
      label: 'Motion demo',
      status: motion ? 'pass' : 'warn',
      detail: motion ? 'generated' : 'not generated',
      ...(motion ? {} : { fix: 'Run docsmith motion --attach.' }),
    },
  ];

  return {
    ok: !checks.some((check) => check.status === 'fail'),
    score: score.score,
    checks,
    fixes: checks.flatMap((check) => (check.fix ? [check.fix] : [])),
  };
}
