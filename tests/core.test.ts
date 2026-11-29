import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from '../src/lib/auth.ts';
import { checkRateLimit } from '../src/lib/rate-limit.ts';

describe('Auth & Session Security', () => {
  it('hashes and verifies passwords with scrypt timing-safe comparison', () => {
    const hash = hashPassword('RailNova@2026');
    assert.ok(hash.includes(':'));
    assert.equal(verifyPassword('RailNova@2026', hash), true);
    assert.equal(verifyPassword('wrong-password', hash), false);
    assert.equal(verifyPassword('RailNova@2026', 'malformed'), false);
  });

  it('signs and verifies HMAC-SHA256 session tokens and rejects tampering', () => {
    const token = signSessionToken({
      userId: 'usr_test_1',
      email: 'test@railnova.demo',
      role: 'user',
    });
    const verified = verifySessionToken(token);
    assert.ok(verified);
    assert.equal(verified.userId, 'usr_test_1');
    assert.equal(verified.email, 'test@railnova.demo');
    assert.equal(verified.role, 'user');

    const [payload, sig] = token.split('.');
    const tampered = `${payload}.${sig.slice(0, -1)}${sig.endsWith('a') ? 'b' : 'a'}`;
    assert.equal(verifySessionToken(tampered), null);
    assert.equal(verifySessionToken('invalid.token.parts'), null);
  });
});

describe('Rate Limiting', () => {
  it('enforces request limits and resets after window expiration', async () => {
    const key = `test-rl-${Date.now()}`;
    const r1 = checkRateLimit(key, 2, 50);
    const r2 = checkRateLimit(key, 2, 50);
    const r3 = checkRateLimit(key, 2, 50);

    assert.deepEqual(r1, { allowed: true, remaining: 1 });
    assert.deepEqual(r2, { allowed: true, remaining: 0 });
    assert.deepEqual(r3, { allowed: false, remaining: 0 });

    await new Promise((resolve) => setTimeout(resolve, 60));
    const r4 = checkRateLimit(key, 2, 50);
    assert.deepEqual(r4, { allowed: true, remaining: 1 });
  });
});

describe('Seed Database Integrity', () => {
  it('contains valid stations, trains, demo accounts, and sample PNRs', async () => {
    const raw = await fs.readFile(path.join(process.cwd(), 'data', 'railnova-db.json'), 'utf8');
    const db = JSON.parse(raw) as {
      stations: unknown[];
      trains: unknown[];
      users: Array<{ email: string }>;
      bookings: Array<{ pnr: string }>;
    };
    assert.ok(db.stations.length > 0);
    assert.ok(db.trains.length > 0);
    assert.ok(db.users.some((u) => u.email === 'traveler@railnova.demo'));
    assert.ok(db.bookings.some((b) => b.pnr === '8429104521'));
  });
});
