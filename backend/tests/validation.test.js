import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanString, requireString, stringArray } from '../src/utils/validate.js';

test('cleanString trims and limits length', () => {
  assert.equal(cleanString('  hello  ', 10), 'hello');
  assert.equal(cleanString('abcdefghij', 5), 'abcde');
});

test('requireString throws a 400-style error for missing values', () => {
  assert.throws(() => requireString('', 'Title'), (error) => error.status === 400);
});

test('stringArray filters empty values and limits items', () => {
  assert.deepEqual(stringArray([' React ', '', 'Node.js', null], 2), ['React', 'Node.js']);
});
