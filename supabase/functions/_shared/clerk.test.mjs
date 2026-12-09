import assert from 'node:assert/strict';
import { createSign, generateKeyPairSync } from 'node:crypto';
import test from 'node:test';
import { verifyClerkToken } from './clerk.ts';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test-key', alg: 'RS256', use: 'sig' };
const now = Math.floor(Date.now() / 1000);
const claims = {
  sub: 'user_test', sid: 'sess_test', iss: 'https://clerk.harrytheblaze.site',
  iat: now, exp: now + 60, azp: 'https://www.youreselected.in',
};

globalThis.Deno = { env: { get: (name) => ({
  CLERK_SECRET_KEY: 'test-secret',
  CLERK_AUTHORIZED_PARTIES: 'https://www.youreselected.in',
})[name] } };
globalThis.fetch = async () => ({ ok: true, json: async () => ({ keys: [jwk] }) });

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
function token(payload = claims, header = { kid: 'test-key', alg: 'RS256' }) {
  const body = `${encode(header)}.${encode(payload)}`;
  const signature = createSign('RSA-SHA256').update(body).sign(privateKey).toString('base64url');
  return `${body}.${signature}`;
}

test('accepts a signed, current Clerk session from an allowed origin', async () => {
  assert.equal(await verifyClerkToken(token()), 'user_test');
});

test('rejects unsigned and tampered user IDs', async () => {
  assert.equal(await verifyClerkToken(`${encode({ alg: 'none', kid: 'test-key' })}.${encode(claims)}.`), null);
  const signed = token();
  const [header, , signature] = signed.split('.');
  assert.equal(await verifyClerkToken(`${header}.${encode({ ...claims, sub: 'user_attacker' })}.${signature}`), null);
});

test('rejects expired, issuerless, sessionless, and wrong-origin tokens', async () => {
  for (const changes of [
    { exp: now - 60 }, { exp: undefined }, { iss: 'https://other.clerk.accounts.dev' },
    { sid: undefined }, { azp: 'https://evil.example' }, { azp: undefined },
  ]) {
    assert.equal(await verifyClerkToken(token({ ...claims, ...changes })), null);
  }
});
