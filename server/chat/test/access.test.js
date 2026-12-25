import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashCode, isValidCode } from '../src/access.js';

test('accepts only configured codes', () => {
  const codes = ['julklapp-2026', 'annan'];
  assert.equal(isValidCode('julklapp-2026', codes), true);
  assert.equal(isValidCode(' annan ', codes), true);
  assert.equal(isValidCode('Julklapp-2026', codes), false);
  assert.equal(isValidCode('', codes), false);
  assert.equal(isValidCode(undefined, codes), false);
  assert.equal(isValidCode('x', []), false);
});

test('hashes codes so the code itself is never stored', () => {
  assert.equal(hashCode('abc').length, 12);
  assert.notEqual(hashCode('abc'), 'abc');
  assert.equal(hashCode('abc'), hashCode('abc'));
});
