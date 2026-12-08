// Builds the deterministic seed from the reviewable question document and fixtures.
// Run: node arena-server/src/scripts/everyday-india/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, 'problems.md'), 'utf8');
const fixtures = JSON.parse(readFileSync(join(here, 'fixtures.json'), 'utf8'));
const blocks = [...source.matchAll(/^### (EIC-\d{2}) · (.*?) · (Easy|Medium|Hard)\n\n([\s\S]*?)(?=^### EIC-|^## |$(?![\s\S]))/gm)];
const types = { number: { java: 'int', cpp: 'int' }, long: { java: 'long', cpp: 'long long' }, string: { java: 'String', cpp: 'string' }, 'number[]': { java: 'int[]', cpp: 'vector<int>' }, 'string[]': { java: 'String[]', cpp: 'vector<string>' }, 'number[][]': { java: 'int[][]', cpp: 'vector<vector<int>>' } };
const returnTypes = [
  'number[]','number[]','number','number','number[]','string','number','number','number[]','number[]',
  'number','number','number','number','string[]','string','string','boolean','number','number',
  'number','number','number','number[]','number','boolean','number[]','number[]','number','number[]',
  'number[]','number','number','number[][]','number[][]','number','number','number','number[]','boolean',
  'long','number','number','number','number','number[][]','number','string','number','number[]'
];
function mapped(type, language) {
  if (type === 'boolean') return language === 'java' ? 'boolean' : 'bool';
  if (type === 'number[][]' && language === 'cpp') return 'vector<vector<int>>';
  return types[type]?.[language];
}
function starter(name, params, result) {
  const args = params.map(([param]) => param).join(', ');
  const javaArgs = params.map(([param, type]) => mapped(type, 'java') + ' ' + param).join(', ');
  const cppArgs = params.map(([param, type]) => mapped(type, 'cpp') + ' ' + param).join(', ');
  const javaReturn = mapped(result, 'java');
  const cppReturn = mapped(result, 'cpp');
  if (!javaReturn || !cppReturn) throw new Error('Unsupported return type ' + result);
  return {
    javascript: `function ${name}(${args}) {\n    // Write your solution here.\n}`,
    python: `def ${name}(${args}):\n    # Write your solution here.\n    pass`,
    java: `class Solution {\n    public ${javaReturn} ${name}(${javaArgs}) {\n        // Write your solution here.\n        throw new UnsupportedOperationException("Not implemented");\n    }\n}`,
    cpp: `class Solution {\npublic:\n    ${cppReturn} ${name}(${cppArgs}) {\n        // Write your solution here.\n        throw runtime_error("Not implemented");\n    }\n};`,
  };
}
const categoryByRange = ['Arrays and everyday records','Counting and grouping','Search and ordering','Messages and strings','Time and sliding windows','Counters, stacks, and queues','Rows, seats, and maps','Groups and routes','Planning with earlier answers','Schedules and useful checks'];
const rows = blocks.map((m, i) => {
  const [, id, title, difficulty, body] = m;
  const input = body.match(/- \*\*Input:\*\* (.*?)\. \*\*Return:/)?.[1];
  const params = [...(input ?? '').matchAll(/`(\w+): (number\[\]\[\]|string\[\]|number\[\]|number|string)`/g)].map((x) => [x[1], x[2]]);
  const description = body.split('\n- **Input:**')[0].trim();
  const limits = body.match(/- \*\*Limits:\*\* (.*)/)?.[1];
  const hint = body.match(/- \*\*Hint:\*\* (.*)/)?.[1];
  const example = body.match(/- \*\*Example:\*\* (.*)/)?.[1];
  const cases = fixtures[id];
  if (!params.length || !limits || !hint || !example || !cases || cases.length !== 50) throw new Error('Expected 50 cases for ' + id);
  if (new Set(cases.map(([value]) => JSON.stringify(value))).size !== 50) throw new Error('Duplicate cases in ' + id);
  const funcName = 'solve' + id.slice(-2);
  const tests = cases.map(([input, expectedOutput], j) => {
    if (Object.keys(input).join(',') !== params.map(([name]) => name).join(',')) throw new Error('Wrong input keys in ' + id + ' test ' + j);
    return { id: id + '-' + (j + 1), input, expected_output: expectedOutput, is_hidden: j > 0, position: j + 1 };
  });
  return { id, collection: 'everyday-india-50', position: i + 1, title, difficulty: difficulty.toLowerCase(),
    category: categoryByRange[Math.floor(i / 5)], description: (description + '\n\nInput: ' + input + '\nReturn: ' + body.match(/\*\*Return:\*\* (.*)/)?.[1]).replaceAll('`', ''),
    examples: [{ input: JSON.stringify(tests[0].input), output: JSON.stringify(tests[0].expected_output) }],
    constraints: [limits.replaceAll('`', '')], hints: [hint.replaceAll('`', '')], starter_code: starter(funcName, params, returnTypes[i]), tests };
});
if (rows.length !== 50 || rows.some((row, i) => row.id !== `EIC-${String(i + 1).padStart(2, '0')}`)) throw new Error('Expected EIC-01 through EIC-50');
writeFileSync(join(here, 'seed.json'), '[\n' + rows.map((row) => '  ' + JSON.stringify(row)).join(',\n') + '\n]\n');
console.log('Built', rows.length, 'problems and', rows.reduce((n, row) => n + row.tests.length, 0), 'tests');
