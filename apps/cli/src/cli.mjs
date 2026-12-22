#!/usr/bin/env node
import { command } from './commands.mjs';
import { print, visible } from './print.mjs';
import { jsonText } from '../../../library/src/record/json.mjs';

const argv = process.argv.slice(2);
// A pager can close before the end. The reader has seen enough, and nothing
// has failed.
process.stdout.on('error', (error) => {
  if (error.code !== 'EPIPE') throw error;
  process.exit();
});
try {
  const { cmd, result, selection, json, exit } = await command(argv);
  if (cmd !== 'intent') process.stdout.write(json ? jsonText(result) : print(cmd, result, selection));
  process.exitCode = exit;
} catch (error) {
  if (argv.includes('--json')) process.stdout.write(jsonText({ error: error.message }));
  else process.stderr.write('forma — ' + visible(error.message) + '\n');
  process.exitCode = 1;
}
