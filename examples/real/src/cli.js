#!/usr/bin/env node
const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: hello-awesome [--name <name>]');
  process.exit(0);
}
const index = args.indexOf('--name');
const name = index >= 0 ? args[index + 1] : 'world';
console.log(`Hello, ${name}!`);
