#!/usr/bin/env node
// Prints the core block of ../SKILL.md for session hooks. The shape each host needs: references/activation.md.
import { readFileSync } from 'node:fs';

const skill = readFileSync(new URL('../SKILL.md', import.meta.url), 'utf8');
const core = skill.match(/^<!-- core -->$([\s\S]*?)^<!-- \/core -->$/m)?.[1].trim();
if (!core) {
  console.error('change-discipline: SKILL.md has no core block');
  process.exit(1);
}

const [flag, event] = process.argv.slice(2);
if (flag === undefined) console.log(core);
else if (flag === '--json') console.log(JSON.stringify({ additionalContext: core }));
else if (flag === '--cursor') console.log(JSON.stringify({ additional_context: core }));
else if (flag === '--event' && event) {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: core } }));
} else {
  console.error('usage: core.mjs [--json | --cursor | --event <HookEventName>]');
  process.exit(1);
}
