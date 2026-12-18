import test from 'node:test';
import assert from 'node:assert/strict';
import { adminCapabilities, normalizeAdminPermission } from '../src/utils/adminPermissions.js';
test('full administrators retain all management actions', () => {
  assert.deepEqual(adminCapabilities('all'), { permission: 'ALL', manageAdmins: true, manageContent: true, manageUsers: true });
});
test('content and user management scopes have distinct write actions', () => {
  assert.equal(adminCapabilities('CONTENT_MANAGER').manageContent, true);
  assert.equal(adminCapabilities('CONTENT_MANAGER').manageUsers, false);
  assert.equal(adminCapabilities('USER_MANAGER').manageContent, false);
  assert.equal(adminCapabilities('USER_MANAGER').manageUsers, true);
  assert.equal(adminCapabilities('USER_MANAGER').manageAdmins, false);
});
test('read-only and unknown scopes never show write permissions', () => {
  for (const value of ['READ_ONLY', 'invalid']) {
    const permissions = adminCapabilities(value);
    assert.equal(permissions.manageAdmins || permissions.manageContent || permissions.manageUsers, false);
  }
  assert.equal(normalizeAdminPermission(' content_manager '), 'CONTENT_MANAGER');
});
