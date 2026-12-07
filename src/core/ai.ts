import type { RepoProfile } from './types.js';

export type AiProvider = 'pollinations' | 'openrouter' | 'gemini';

export interface DraftOptions {
  provider?: AiProvider;
  section?: string;
  allowNetwork?: boolean;
  maxCostUsd?: number;
  maxChars?: number;
}

export function buildDraftPrompt(profile: RepoProfile, readme: string, section?: string): string {
  const facts = {
    name: profile.name,
    displayName: profile.displayName,
    description: profile.description,
    version: profile.version,
    license: profile.license,
    packageManager: profile.packageManager,
    scripts: profile.scripts,
    bins: profile.bins,
    envVars: profile.envVars,
    tests: profile.tests,
    ci: profile.ci,
    docs: profile.docs.map((item) => item.path),
    examples: profile.examples.slice(0, 4),
    repoUrl: profile.repoUrl,
    files: profile.files.slice(0, 80),
  };

  return [
    `You are a senior open-source maintainer writing documentation for ${profile.displayName}.`,
    `Write ${section ? `the "${section}" section of the README` : 'a concise README'}.`,
    'Use ONLY the facts below. Do not invent versions, benchmarks, ratings, test counts, URLs, features or claims.',
    'If a fact is missing, omit it. Prefer short active sentences. Return markdown only, no preamble.',
    'Never include API keys, tokens or private data.',
    '',
    'Repository facts:',
    JSON.stringify(facts, null, 2).slice(0, 12000),
    '',
    'Current README excerpt:',
    readme.slice(0, 4000) || '(empty)',
  ].join('\n');
}

export function validateDraft(raw: string, maxChars = 8000): string {
  const text = raw
    .replace(/^```(?:markdown|md)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!text) throw new Error('The provider returned an empty draft.');
  if (/(sk-[A-Za-z0-9]|ghp_[A-Za-z0-9]|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]+PRIVATE KEY-----)/.test(text)) {
    throw new Error('The draft contains something that looks like a secret.');
  }
  if (/<script/i.test(text)) throw new Error('The draft contains a script tag.');
  return text.slice(0, maxChars);
}

function checkText(text: string): string {
  if (!text.trim() || /limit|insufficient|not available|error/i.test(text)) {
    throw new Error(text || 'The provider returned an empty draft.');
  }
  return text;
}

async function callProvider(provider: AiProvider, prompt: string): Promise<string> {
  if (provider === 'pollinations') {
    const response = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'openai', messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(60000),
    });
    const data: any = await response.json();
    return checkText(data?.choices?.[0]?.message?.content ?? data?.error?.message ?? '');
  }

  if (provider === 'openrouter') {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw new Error('OPENROUTER_API_KEY is not set.');
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: 'openai/gpt-4o-mini', messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(60000),
    });
    const data: any = await response.json();
    return checkText(data?.choices?.[0]?.message?.content ?? data?.error?.message ?? '');
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set.');
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    signal: AbortSignal.timeout(60000),
  });
  const data: any = await response.json();
  return checkText(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? data?.error?.message ?? '');
}

export async function draftReadme(
  profile: RepoProfile,
  readme: string,
  options: DraftOptions = {},
): Promise<{ provider: AiProvider; text: string }> {
  if (!options.allowNetwork) {
    throw new Error('Network is off. Re-run with --allow-network or set AWESOME_README_ALLOW_NETWORK=1.');
  }
  const provider = options.provider ?? 'pollinations';
  if (provider !== 'pollinations' && (options.maxCostUsd ?? 0) <= 0) {
    throw new Error('Paid providers require --max-cost > 0.');
  }
  const prompt = buildDraftPrompt(profile, readme, options.section);
  const text = await callProvider(provider, prompt);
  return { provider, text: validateDraft(text, options.maxChars ?? 8000) };
}
