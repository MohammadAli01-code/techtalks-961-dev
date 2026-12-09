import assert from 'node:assert/strict';
import { safeNext } from '../src/lib/auth/safe-next.ts';
const cases = [
  ['/projects','/projects'],
  ['/account?tab=learning#progress','/account?tab=learning#progress'],
  ['/projects/counter-app/levels/1/missions/1','/projects/counter-app/levels/1/missions/1'],
  ['/','/'],
  [null,'/projects'], ['','/projects'], ['https://evil.invalid','/projects'],
  ['//evil.invalid','/projects'], ['/\\evil.invalid','/projects'],
  ['/\t/evil.invalid','/projects'], ['/\n/evil.invalid','/projects'],
  ['/foo/..//evil.invalid','/projects'], ['/ /evil.invalid','/projects'],
  ['/foo?search=hello%20world','/foo?search=hello%20world']
];
for(const [input,expected] of cases) assert.equal(safeNext(input),expected, JSON.stringify(input));
assert.equal(safeNext(null,'/account'),'/account');
console.log('PASS 15 authentication redirect cases');
