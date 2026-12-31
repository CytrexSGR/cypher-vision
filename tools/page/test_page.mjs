// Every page snippet parses and is listed in the README, and graphen/ matches graphs.py.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import assert from 'node:assert';

const here = fileURLToPath(new URL('.', import.meta.url)), readme = readFileSync(here + 'README.md', 'utf8');
const snippets = readdirSync(here).filter(f => f.endsWith('.js'));
for (const f of snippets) { new Script(readFileSync(here + f, 'utf8'), { filename: f }); assert(readme.includes('`' + f + '`'), f + ' is not listed in README.md'); }
execFileSync('python3', ['-B', here + 'graphs.py', '--check']);
console.log('ok', snippets.length, 'snippets, graphs match');
