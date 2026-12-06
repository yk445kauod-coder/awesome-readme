export function pmAdd(pm: string, name: string): string {
  switch (pm) {
    case 'pnpm':
      return `pnpm add ${name}`;
    case 'yarn':
      return `yarn add ${name}`;
    case 'bun':
      return `bun add ${name}`;
    default:
      return `npm install ${name}`;
  }
}

export function pmInstall(pm: string): string {
  switch (pm) {
    case 'pnpm':
      return 'pnpm install';
    case 'yarn':
      return 'yarn';
    case 'bun':
      return 'bun install';
    default:
      return 'npm install';
  }
}

export function pmRun(pm: string, script: string): string {
  switch (pm) {
    case 'pnpm':
      return `pnpm ${script}`;
    case 'yarn':
      return `yarn ${script}`;
    case 'bun':
      return `bun run ${script}`;
    default:
      return `npm run ${script}`;
  }
}

export function pmTest(pm: string): string {
  switch (pm) {
    case 'pnpm':
      return 'pnpm test';
    case 'yarn':
      return 'yarn test';
    case 'bun':
      return 'bun test';
    default:
      return 'npm test';
  }
}
