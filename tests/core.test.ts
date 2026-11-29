import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from '../src/lib/auth.ts';
import { checkRateLimit } from '../src/lib/rate-limit.ts';
import {
  buildBookingConfirmationEmail,
  buildCancellationEmail,
  buildPaymentFailedEmail,
  buildWelcomeEmail,
  sendEmail,
} from '../src/lib/email.ts';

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

describe('Transactional Email Templates', () => {
  it('renders welcome, booking, cancellation, and payment-failed templates with RailNova branding and XSS escaping', async () => {
    const welcome = buildWelcomeEmail({ name: 'Aarav <script>', email: 'aarav@railnova.in' });
    assert.equal(welcome.to, 'aarav@railnova.in');
    assert.ok(welcome.html.includes('Rail<span style="color:#D4FF3F;">Nova</span>'));
    assert.ok(welcome.html.includes('Aarav &lt;script&gt;'));
    assert.ok(!welcome.html.includes('<script>'));

    const sampleBooking = {
      id: 'bkg_1',
      pnr: '8429104521',
      bookingReference: 'RN-2026-8429',
      userId: 'usr_1',
      trainNumber: '20607',
      trainName: 'Vande Bharat Express',
      category: 'Vande Bharat' as const,
      fromCode: 'SBC',
      fromName: 'KSR Bengaluru',
      toCode: 'MYS',
      toName: 'Mysuru Jn',
      journeyDate: '2026-12-12',
      departureTime: '10:35',
      arrivalTime: '12:25',
      durationLabel: '1h 50m',
      classCode: 'CC' as const,
      className: 'AC Chair Car',
      quota: 'GN' as const,
      passengers: [
        {
          id: 'p1',
          fullName: 'Aarav Menon',
          age: 29,
          gender: 'Male' as const,
          berthPreference: 'WINDOW' as const,
          concession: 'NONE' as const,
          bookingStatus: 'CNF',
          assignedCoach: 'C2',
          assignedBerth: '14 (WS)',
        },
      ],
      contactEmail: 'aarav@railnova.in',
      contactPhone: '+91 90000 00001',
      baseFare: 500,
      taxes: 25,
      convenienceFee: 15,
      totalAmount: 540,
      paymentId: 'pay_123',
      paymentMethod: 'UPI' as const,
      paymentStatus: 'PAID' as const,
      bookingStatus: 'CONFIRMED' as const,
      chartPrepared: false,
      isDemo: true as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const confirm = buildBookingConfirmationEmail(sampleBooking);
    assert.ok(confirm.subject.includes('8429104521'));
    assert.ok(confirm.html.includes('/pnr?pnr=8429104521'));

    const cancel = buildCancellationEmail({
      booking: sampleBooking,
      cancellation: {
        id: 'can_1',
        bookingId: 'bkg_1',
        pnr: '8429104521',
        userId: 'usr_1',
        reason: 'Plan changed',
        refundAmount: 425,
        status: 'PROCESSED',
        createdAt: new Date().toISOString(),
      },
    });
    assert.ok(cancel.html.includes('425'));

    const failed = buildPaymentFailedEmail(sampleBooking);
    assert.ok(failed.html.includes('RN-2026-8429'));

    const prevKey = process.env.RESEND_API_KEY;
    const prevSmtpUser = process.env.SMTP_USER;
    const prevSmtpPass = process.env.SMTP_PASS;
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    const res = await sendEmail(welcome);
    if (prevKey !== undefined) process.env.RESEND_API_KEY = prevKey;
    if (prevSmtpUser !== undefined) process.env.SMTP_USER = prevSmtpUser;
    if (prevSmtpPass !== undefined) process.env.SMTP_PASS = prevSmtpPass;
    assert.deepEqual(res, { sent: false, provider: 'disabled' });
  });
});
