import test from 'node:test';
import assert from 'node:assert/strict';
import {isAdminUser, publicUser} from '../server/security.js';
import {ADMIN_LOGIN, HOSTED_ADMIN_ID, IZBASAR_ADMIN_ID, IZBASAR_ADMIN_LOGIN, isReservedAdminEmail} from '../server/local-admin.js';

test('database administrator keeps their own name and email', () => {
  const user = publicUser({id: IZBASAR_ADMIN_ID, email: IZBASAR_ADMIN_LOGIN, name: 'Әмір Ізбасар', created_at: Date.now()});
  assert.equal(user.isAdmin, true);
  assert.equal(user.email, IZBASAR_ADMIN_LOGIN);
  assert.equal(user.name, 'Әмір Ізбасар');
  assert.equal(publicUser({id: HOSTED_ADMIN_ID, created_at: Date.now()}).email, ADMIN_LOGIN);
});

test('client profile fields and the administrator email cannot confer privileges', () => {
  assert.equal(isAdminUser({id: 'ordinary-user', email: IZBASAR_ADMIN_LOGIN, isAdmin: true, profile: {role: 'admin', isAdmin: true}}), false);
  assert.equal(isAdminUser(null), false);
  assert.equal(isReservedAdminEmail(IZBASAR_ADMIN_LOGIN), true);
});
