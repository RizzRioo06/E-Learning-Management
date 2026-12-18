import test from 'node:test';
import assert from 'node:assert/strict';
import { signInErrorMessage } from '../src/api/authErrors.js';

test('connection failures explain reachability instead of blaming credentials', () => {
  for (const error of [undefined, { code: 'ERR_NETWORK' }, { code: 'ECONNABORTED' }]) {
    assert.match(signInErrorMessage(error), /couldn’t reach LearnHub/);
    assert.doesNotMatch(signInErrorMessage(error), /password/);
  }
});
test('authentication errors preserve the server response', () => {
  assert.equal(signInErrorMessage({ response: { status: 401, data: { message: 'Invalid credentials' } } }), 'Invalid credentials');
  assert.equal(signInErrorMessage({ response: { status: 403, data: { message: 'Account disabled' } } }), 'Account disabled');
});
test('server failures do not expose internal errors or blame the password', () => {
  const message = signInErrorMessage({ response: { status: 500, data: { message: 'Internal database failure' } } });
  assert.match(message, /having trouble/);
  assert.doesNotMatch(message, /database|password/);
});
test('unstructured credential errors retain a useful fallback', () => {
  assert.match(signInErrorMessage({ response: { status: 401, data: null } }), /email and password/);
});
