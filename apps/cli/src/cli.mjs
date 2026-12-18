#!/usr/bin/env node
import { command } from './commands.mjs';
import { print } from './print.mjs';
import { jsonText } from '../../../library/src/record/json.mjs';

const argv = process.argv.slice(2);
try {
  const { cmd, result, selection, json, exit } = await command(argv);
  if (cmd !== 'intent') process.stdout.write(json ? jsonText(result) : print(cmd, result, selection));
  process.exitCode = exit;
} catch (error) {
  if (argv.includes('--json')) process.stdout.write(jsonText({ error: error.message }));
  else process.stderr.write('forma — ' + error.message + '\n');
  process.exitCode = 1;
}
