import test from 'node:test';
import assert from 'node:assert/strict';
import { readSession, clearSession } from '../src/utils/session.js';

function storage(values = {}) {
  const data = new Map(Object.entries(values));
  globalThis.localStorage = { getItem: key => data.get(key) ?? null, removeItem: key => data.delete(key) };
  return data;
}
test('missing or malformed browser state does not crash navigation', () => {
  for (const user of [undefined, '{broken', 'null', '[]', '"text"']) {
    storage({ token: 'token', userRole: 'STUDENT', ...(user ? { user } : {}) });
    assert.deepEqual(readSession(), { user: null, role: null });
  }
});
test('navigation restores the current student or instructor identity', () => {
  const user = { studentId: 2, firstName: 'Alex' };
  storage({ token: 'token', userRole: 'STUDENT', user: JSON.stringify(user) });
  assert.deepEqual(readSession(), { user, role: 'STUDENT' });
});
test('a stored profile without a token is not shown as signed in', () => {
  storage({ userRole: 'STUDENT', user: '{"firstName":"Alex"}' });
  assert.equal(readSession().user, null);
});
test('sign out clears the active role while preserving unrelated preferences', () => {
  const data = storage({ token: 'token', user: '{}', userRole: 'INSTRUCTOR', preference: 'saved' });
  clearSession();
  assert.deepEqual(Object.fromEntries(data), { preference: 'saved' });
});
