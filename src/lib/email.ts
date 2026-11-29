import type { BookingRecord, CancellationRequest } from './types.ts';
import { RAILNOVA_CONTACT } from './contact.ts';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: 'smtp' | 'resend' | 'disabled';
  error?: string;
}

function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'https://railnova.in').replace(/\/$/, '');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderEmailShell({
  preheader,
  badge,
  title,
  subtitle,
  bodyHtml,
  ctaLabel,
  ctaHref,
}: {
  preheader?: string;
  badge: string;
  title: string;
  subtitle: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaHref: string;
}): string {
  const preheaderHtml = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F5F2EA;">${escapeHtml(preheader)}</div>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F2EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0C0D10;">
  ${preheaderHtml}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F2EA;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E4E1D9;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0C0D10;padding:24px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="width:28px;height:28px;background-color:#17191F;border:1px solid #2B2E38;border-radius:6px;text-align:center;vertical-align:middle;">
                          <span style="display:inline-block;width:12px;height:8px;background-color:#D4FF3F;border-radius:2px;"></span>
                        </td>
                        <td style="padding-left:10px;font-size:20px;font-weight:700;color:#F8F9FC;letter-spacing:-0.02em;">
                          Rail<span style="color:#D4FF3F;">Nova</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;background-color:#17191F;color:#D4FF3F;border:1px solid #2B2E38;border-radius:999px;padding:4px 12px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
                      ${escapeHtml(badge)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Title -->
          <tr>
            <td style="padding:32px 32px 16px 32px;">
              <h1 style="margin:0 0 8px 0;font-size:24px;line-height:1.25;font-weight:700;color:#0C0D10;">
                ${escapeHtml(title)}
              </h1>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#626672;">
                ${escapeHtml(subtitle)}
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:8px 32px 24px 32px;font-size:14px;line-height:1.6;color:#0C0D10;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:0 32px 32px 32px;">
              <a href="${escapeHtml(ctaHref)}" style="display:inline-block;background-color:#D4FF3F;color:#0C0D10;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;">
                ${escapeHtml(ctaLabel)} →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#FAF8F3;border-top:1px solid #E4E1D9;padding:20px 32px;font-size:12px;line-height:1.6;color:#626672;">
              <div style="font-weight:600;color:#0C0D10;">${escapeHtml(RAILNOVA_CONTACT.companyName)}</div>
              <div>Support: ${escapeHtml(RAILNOVA_CONTACT.email)} · ${escapeHtml(RAILNOVA_CONTACT.phoneDisplay)}</div>
              <div>Rail Emergency: ${escapeHtml(RAILNOVA_CONTACT.emergencyDisplay)}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildWelcomeEmail({ name, email }: { name: string; email: string }): EmailMessage {
  const appUrl = getAppUrl();
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);

  const html = renderEmailShell({
    preheader: `Welcome to RailNova, ${name}. Your railway travel account is ready.`,
    badge: 'Welcome',
    title: `Welcome aboard, ${name}`,
    subtitle: 'Your RailNova account is active and ready for fast train discovery, interactive berth selection, and instant digital e-tickets.',
    bodyHtml: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF8F3;border:1px solid #E4E1D9;border-radius:10px;padding:16px;">
        <tr>
          <td style="padding:16px;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#626672;margin-bottom:6px;">Account Details</div>
            <div style="font-weight:600;color:#0C0D10;">${safeName}</div>
            <div style="font-size:13px;color:#626672;">${safeEmail}</div>
          </td>
        </tr>
      </table>
      <p style="margin:16px 0 0 0;color:#626672;">
        You can now search Vande Bharat &amp; Rajdhani corridors, save passenger profiles, and verify PNR status in real time.
      </p>
    `,
    ctaLabel: 'Explore Trains',
    ctaHref: `${appUrl}/trains`,
  });

  const text = `Welcome to RailNova, ${name}!\n\nYour account (${email}) is ready.\nExplore trains: ${appUrl}/trains\n\nSupport: ${RAILNOVA_CONTACT.email}`;
  return {
    to: email,
    subject: 'Welcome to RailNova — Your Travel Account is Ready',
    html,
    text,
  };
}

const DEMO_NOTICE_TEXT = 'Demonstration only: no real ticket, charge, or refund occurred.';

function renderDemoNoticeHtml(): string {
  return `
      <div style="margin-bottom:14px;padding:10px 12px;border-radius:8px;background-color:#FEF3C7;border:1px solid #F59E0B;font-size:12px;color:#92400E;">
        <strong>Demonstration Booking:</strong> ${DEMO_NOTICE_TEXT}
      </div>`;
}

function getBookingStatusCopy(status: BookingRecord['bookingStatus'], pnr: string) {
  switch (status) {
    case 'CONFIRMED':
      return {
        preheaderAction: 'confirmed',
        title: `Booking Confirmed · PNR ${pnr}`,
        subjectLabel: 'Confirmed',
        textHeading: 'RailNova E-Ticket Confirmed',
      };
    case 'RAC':
      return {
        preheaderAction: 'on RAC',
        title: `RAC Booking · PNR ${pnr}`,
        subjectLabel: '(RAC)',
        textHeading: 'RailNova E-Ticket (RAC)',
      };
    case 'WAITLIST':
      return {
        preheaderAction: 'waitlisted',
        title: `Waitlisted Booking · PNR ${pnr}`,
        subjectLabel: '(Waitlisted)',
        textHeading: 'RailNova E-Ticket (Waitlisted)',
      };
    default:
      return {
        preheaderAction: status.toLowerCase(),
        title: `Booking ${status} · PNR ${pnr}`,
        subjectLabel: `(${status})`,
        textHeading: `RailNova E-Ticket (${status})`,
      };
  }
}

export function buildBookingConfirmationEmail(booking: BookingRecord): EmailMessage {
  const appUrl = getAppUrl();
  const verifyUrl = `${appUrl}/pnr?pnr=${encodeURIComponent(booking.pnr)}`;
  const isDemo = Boolean(booking.isDemo);
  const statusCopy = getBookingStatusCopy(booking.bookingStatus, booking.pnr);

  const passengerRows = booking.passengers
    .map(
      (p, idx) => `
      <tr>
        <td style="padding:8px 10px;border-top:1px solid #E4E1D9;font-size:13px;">0${idx + 1}. ${escapeHtml(p.fullName)} (${p.age}/${escapeHtml(p.gender)})</td>
        <td style="padding:8px 10px;border-top:1px solid #E4E1D9;font-size:13px;font-family:monospace;text-align:right;">
          ${escapeHtml(p.bookingStatus)}${p.assignedCoach ? ` · ${escapeHtml(p.assignedCoach)}/${escapeHtml(p.assignedBerth || '')}` : ''}
        </td>
      </tr>`
    )
    .join('');

  const html = renderEmailShell({
    preheader: `${isDemo ? '[DEMO] ' : ''}PNR ${booking.pnr} ${statusCopy.preheaderAction} for ${booking.trainNumber} ${booking.fromCode} to ${booking.toCode}.`,
    badge: isDemo ? `DEMO · ${booking.bookingStatus}` : booking.bookingStatus,
    title: statusCopy.title,
    subtitle: `${booking.trainNumber} ${booking.trainName} (${booking.className} · ${booking.quota})`,
    bodyHtml: `
      ${isDemo ? renderDemoNoticeHtml() : ''}
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF8F3;border:1px solid #E4E1D9;border-radius:10px;margin-bottom:16px;">
        <tr>
          <td style="padding:16px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td>
                  <div style="font-size:20px;font-weight:700;font-family:monospace;">${escapeHtml(booking.fromCode)}</div>
                  <div style="font-size:12px;color:#626672;">${escapeHtml(booking.fromName)}</div>
                  <div style="font-size:13px;font-weight:600;margin-top:4px;">${escapeHtml(booking.departureTime)}</div>
                </td>
                <td align="center" style="font-size:12px;color:#626672;">
                  <div>${escapeHtml(booking.durationLabel)}</div>
                  <div style="font-weight:600;color:#0C0D10;margin-top:2px;">${escapeHtml(booking.journeyDate)}</div>
                </td>
                <td align="right">
                  <div style="font-size:20px;font-weight:700;font-family:monospace;">${escapeHtml(booking.toCode)}</div>
                  <div style="font-size:12px;color:#626672;">${escapeHtml(booking.toName)}</div>
                  <div style="font-size:13px;font-weight:600;margin-top:4px;">${escapeHtml(booking.arrivalTime)}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E4E1D9;border-radius:10px;overflow:hidden;margin-bottom:16px;">
        <tr>
          <th align="left" style="padding:8px 10px;background-color:#FAF8F3;font-size:11px;text-transform:uppercase;color:#626672;">Passenger</th>
          <th align="right" style="padding:8px 10px;background-color:#FAF8F3;font-size:11px;text-transform:uppercase;color:#626672;">Status / Berth</th>
        </tr>
        ${passengerRows}
      </table>

      <div style="font-size:13px;color:#626672;">
        ${isDemo ? 'Demo Total (Not Charged)' : 'Total Paid'}: <strong style="color:#0C0D10;">₹${booking.totalAmount.toLocaleString('en-IN')}</strong> (${escapeHtml(booking.paymentMethod)} · ${escapeHtml(booking.bookingReference)})
      </div>
    `,
    ctaLabel: 'View Digital Ticket & Live PNR',
    ctaHref: verifyUrl,
  });

  const text = `${isDemo ? '[DEMO] ' : ''}${statusCopy.textHeading}\nPNR: ${booking.pnr} | Ref: ${booking.bookingReference}\nTrain: ${booking.trainNumber} ${booking.trainName}\nRoute: ${booking.fromCode} (${booking.departureTime}) -> ${booking.toCode} (${booking.arrivalTime}) on ${booking.journeyDate}\n${isDemo ? `Demo Total (Not Charged): INR ${booking.totalAmount}\n${DEMO_NOTICE_TEXT}` : `Total Paid: INR ${booking.totalAmount}`}\nVerify: ${verifyUrl}`;
  return {
    to: booking.contactEmail,
    subject: `${isDemo ? '[DEMO] ' : ''}RailNova E-Ticket ${statusCopy.subjectLabel} · PNR ${booking.pnr} (${booking.fromCode}→${booking.toCode})`,
    html,
    text,
  };
}

export function buildCancellationEmail({
  booking,
  cancellation,
}: {
  booking: BookingRecord;
  cancellation: CancellationRequest;
}): EmailMessage {
  const appUrl = getAppUrl();
  const isDemo = Boolean(booking.isDemo);

  const html = renderEmailShell({
    preheader: `${isDemo ? '[DEMO] ' : ''}PNR ${booking.pnr} cancelled. ${isDemo ? 'Simulated refund' : 'Refund'} of ₹${cancellation.refundAmount.toLocaleString('en-IN')} processed.`,
    badge: isDemo ? 'DEMO · Cancelled' : 'Cancelled',
    title: `Booking Cancelled · PNR ${booking.pnr}`,
    subtitle: `Your cancellation for ${booking.trainNumber} ${booking.trainName} (${booking.fromCode} → ${booking.toCode}) is complete.`,
    bodyHtml: `
      ${isDemo ? renderDemoNoticeHtml() : ''}
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF8F3;border:1px solid #E4E1D9;border-radius:10px;">
        <tr>
          <td style="padding:16px;font-size:13px;line-height:1.7;">
            <div><strong>Cancellation ID:</strong> ${escapeHtml(cancellation.id)}</div>
            <div><strong>Journey Date:</strong> ${escapeHtml(booking.journeyDate)}</div>
            <div><strong>${isDemo ? 'Simulated Refund Amount' : 'Refund Amount'}:</strong> ₹${cancellation.refundAmount.toLocaleString('en-IN')} (${escapeHtml(cancellation.status)})</div>
            <div><strong>Reason:</strong> ${escapeHtml(cancellation.reason)}</div>
          </td>
        </tr>
      </table>
    `,
    ctaLabel: 'Book Another Journey',
    ctaHref: `${appUrl}/trains`,
  });

  const text = `${isDemo ? '[DEMO] ' : ''}RailNova Booking Cancelled\nPNR: ${booking.pnr}\n${isDemo ? 'Simulated Refund' : 'Refund'}: INR ${cancellation.refundAmount} (${cancellation.status})\nReason: ${cancellation.reason}${isDemo ? `\n${DEMO_NOTICE_TEXT}` : ''}`;
  return {
    to: booking.contactEmail,
    subject: `${isDemo ? '[DEMO] ' : ''}RailNova Cancellation & Refund · PNR ${booking.pnr}`,
    html,
    text,
  };
}

export function buildPaymentFailedEmail(booking: BookingRecord): EmailMessage {
  const appUrl = getAppUrl();
  const isDemo = Boolean(booking.isDemo);

  const html = renderEmailShell({
    preheader: `${isDemo ? '[DEMO] ' : ''}Payment authorization failed for ${booking.trainNumber} (${booking.fromCode} to ${booking.toCode}).`,
    badge: isDemo ? 'DEMO · Payment Failed' : 'Payment Failed',
    title: 'Payment Could Not Be Completed',
    subtitle: `Your payment attempt for ${booking.trainNumber} ${booking.trainName} on ${booking.journeyDate} was declined.`,
    bodyHtml: `
      ${isDemo ? renderDemoNoticeHtml() : ''}
      <p style="margin:0 0 12px 0;color:#626672;">
        No confirmed seat was issued for reference <strong>${escapeHtml(booking.bookingReference)}</strong> (₹${booking.totalAmount.toLocaleString('en-IN')}). You can retry with another payment method.
      </p>
    `,
    ctaLabel: 'Retry Booking',
    ctaHref: `${appUrl}/book?trainNumber=${encodeURIComponent(booking.trainNumber)}&classCode=${encodeURIComponent(booking.classCode)}`,
  });

  const text = `${isDemo ? '[DEMO] ' : ''}RailNova Payment Failed\nRef: ${booking.bookingReference}\nAmount: INR ${booking.totalAmount}${isDemo ? `\n${DEMO_NOTICE_TEXT}` : ''}\nRetry at: ${appUrl}/book`;
  return {
    to: booking.contactEmail,
    subject: `${isDemo ? '[DEMO] ' : ''}RailNova Payment Declined · Ref ${booking.bookingReference}`,
    html,
    text,
  };
}

function extractEmailDomain(address: string): string | null {
  const match = address.match(/@([a-zA-Z0-9.-]+)/);
  return match ? match[1].toLowerCase() : null;
}

function resolveSmtpFrom(smtpUser: string): string {
  const configuredFrom = process.env.EMAIL_FROM?.trim();
  if (!configuredFrom) {
    return `RailNova <${smtpUser}>`;
  }
  const smtpDomain = extractEmailDomain(smtpUser);
  const fromDomain = extractEmailDomain(configuredFrom);
  // Keep From aligned with SMTP_USER's domain so SPF/DKIM/DMARC do not fail.
  if (smtpDomain && fromDomain && smtpDomain === fromDomain) {
    return configuredFrom;
  }
  return `RailNova <${smtpUser}>`;
}

export async function sendEmail(message: EmailMessage): Promise<EmailSendResult> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpUser && smtpPass) {
    try {
      const nodemailer = await import('nodemailer');
      const port = Number(process.env.SMTP_PORT || '465');
      const transporter = nodemailer.default.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port,
        secure: port === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: resolveSmtpFrom(smtpUser),
        replyTo: smtpUser,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
        headers: {
          'X-Auto-Response-Suppress': 'OOF, AutoReply',
        },
      });
      return { sent: true, provider: 'smtp' };
    } catch (err) {
      return {
        sent: false,
        provider: 'smtp',
        error: err instanceof Error ? err.message : 'SMTP error',
      };
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, provider: 'disabled' };
  }

  const from = process.env.EMAIL_FROM || 'RailNova <onboarding@resend.dev>';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        reply_to: RAILNOVA_CONTACT.email,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        headers: {
          'X-Auto-Response-Suppress': 'OOF, AutoReply',
        },
      }),
    });
    if (!res.ok) {
      return { sent: false, provider: 'resend', error: `HTTP ${res.status}` };
    }
    return { sent: true, provider: 'resend' };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}
