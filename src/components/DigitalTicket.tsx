'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { motion } from 'framer-motion';
import {
  Download,
  Printer,
  Share2,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowUpRight,
  ShieldCheck,
  QrCode,
} from 'lucide-react';
import { BookingRecord } from '@/lib/types';
import { RAILNOVA_CONTACT } from '@/lib/contact';

interface DigitalTicketProps {
  booking: BookingRecord;
}

function getVerificationUrl(pnr: string): string {
  const base =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || 'https://railnova.in';
  return `${base.replace(/\/$/, '')}/pnr?pnr=${encodeURIComponent(pnr)}`;
}

function formatIssuedDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DigitalTicket({ booking }: DigitalTicketProps) {
  const [qrState, setQrState] = useState<{ pnr: string; dataUrl: string } | null>(null);
  const [verifyUrl, setVerifyUrl] = useState<string>(() => getVerificationUrl(booking.pnr));
  const [sharedMsg, setSharedMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const targetPnr = booking.pnr;
    const url = getVerificationUrl(targetPnr);
    setVerifyUrl(url);

    QRCode.toDataURL(url, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0C0D10', light: '#FFFFFF' },
    })
      .then((dataUrl) => {
        if (!cancelled) {
          setQrState({ pnr: targetPnr, dataUrl });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrState({ pnr: targetPnr, dataUrl: '' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [booking.pnr]);

  const activeQrDataUrl = qrState?.pnr === booking.pnr ? qrState.dataUrl : '';

  const handleDownloadPdf = () => {
    const doc = new jsPDF();
    const pageW = 210;

    // Warm ivory background
    doc.setFillColor(245, 242, 234);
    doc.rect(0, 0, pageW, 297, 'F');

    // Dark header band
    doc.setFillColor(12, 13, 16);
    doc.rect(0, 0, pageW, 34, 'F');

    // Brand emblem & title
    doc.setFillColor(212, 255, 63);
    doc.roundedRect(14, 9, 8, 8, 1.5, 1.5, 'F');
    doc.setTextColor(248, 249, 252);
    doc.setFontSize(16);
    doc.text('RailNova', 26, 15.5);
    doc.setFontSize(8.5);
    doc.setTextColor(161, 166, 179);
    doc.text('ELECTRONIC RESERVATION SLIP · BOARDING PASS', 26, 22);

    // PNR & Reference in header
    doc.setTextColor(212, 255, 63);
    doc.setFontSize(12);
    doc.text(`PNR: ${booking.pnr}`, pageW - 14, 15, { align: 'right' });
    doc.setTextColor(200, 204, 214);
    doc.setFontSize(8.5);
    doc.text(`REF: ${booking.bookingReference}  |  Issued: ${formatIssuedDate(booking.createdAt)}`, pageW - 14, 22, {
      align: 'right',
    });

    // Train & Status Summary
    doc.setTextColor(12, 13, 16);
    doc.setFontSize(14);
    doc.text(`${booking.trainNumber} — ${booking.trainName}`, 14, 46);
    doc.setFontSize(9.5);
    doc.setTextColor(82, 90, 104);
    doc.text(
      `${booking.category}  |  Class: ${booking.className} (${booking.classCode})  |  Quota: ${booking.quota}  |  Status: ${booking.bookingStatus}`,
      14,
      53
    );

    // Route Box
    doc.setDrawColor(210, 206, 196);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14, 60, 130, 34, 2, 2, 'FD');

    doc.setTextColor(12, 13, 16);
    doc.setFontSize(14);
    doc.text(booking.fromCode, 20, 71);
    doc.text('->', 76, 71);
    doc.text(booking.toCode, 138, 71, { align: 'right' });

    doc.setFontSize(8.5);
    doc.setTextColor(98, 102, 114);
    doc.text(booking.fromName.slice(0, 24), 20, 77);
    doc.text(booking.durationLabel, 79, 77, { align: 'center' });
    doc.text(booking.toName.slice(0, 24), 138, 77, { align: 'right' });

    doc.setTextColor(12, 13, 16);
    doc.setFontSize(9.5);
    doc.text(`Dep: ${booking.departureTime} (${booking.journeyDate})`, 20, 86);
    doc.text(`Arr: ${booking.arrivalTime}`, 138, 86, { align: 'right' });

    // Live QR Code
    if (activeQrDataUrl) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(150, 58, 46, 46, 2, 2, 'FD');
      doc.addImage(activeQrDataUrl, 'PNG', 153, 60, 40, 40);
      doc.setFontSize(7);
      doc.setTextColor(98, 102, 114);
      doc.text('SCAN FOR LIVE PNR', 173, 108, { align: 'center' });
    }

    // Passengers Table
    let y = 114;
    doc.setTextColor(12, 13, 16);
    doc.setFontSize(11);
    doc.text('Passenger Details', 14, y);
    y += 5;

    doc.setFillColor(235, 232, 224);
    doc.rect(14, y, pageW - 28, 8, 'F');
    doc.setFontSize(8.5);
    doc.setTextColor(70, 74, 84);
    doc.text('#', 17, y + 5.5);
    doc.text('Passenger Name', 26, y + 5.5);
    doc.text('Age / Gender', 96, y + 5.5);
    doc.text('Coach / Berth', 132, y + 5.5);
    doc.text('Status', 172, y + 5.5);
    y += 8;

    booking.passengers.forEach((p, idx) => {
      doc.setFillColor(255, 255, 255);
      doc.rect(14, y, pageW - 28, 9, 'FD');
      doc.setTextColor(12, 13, 16);
      doc.setFontSize(9);
      doc.text(`0${idx + 1}`, 17, y + 6);
      doc.text(p.fullName.slice(0, 32), 26, y + 6);
      doc.text(`${p.age} / ${p.gender}`, 96, y + 6);
      doc.text(p.assignedCoach ? `${p.assignedCoach} / ${p.assignedBerth || '-'}` : 'To be allotted', 132, y + 6);
      doc.text(p.bookingStatus, 172, y + 6);
      y += 9;
    });

    // Fare & Payment Summary
    y += 10;
    doc.setFontSize(11);
    doc.setTextColor(12, 13, 16);
    doc.text('Fare & Payment Summary', 14, y);
    y += 5;

    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14, y, pageW - 28, 30, 2, 2, 'FD');
    doc.setFontSize(9);
    doc.setTextColor(80, 84, 94);
    doc.text(`Base Fare: INR ${booking.baseFare.toLocaleString('en-IN')}`, 20, y + 8);
    doc.text(`Taxes & GST: INR ${booking.taxes.toLocaleString('en-IN')}`, 80, y + 8);
    doc.text(`Convenience Fee: INR ${booking.convenienceFee.toLocaleString('en-IN')}`, 140, y + 8);

    doc.setTextColor(12, 13, 16);
    doc.setFontSize(10.5);
    doc.text(`Total Paid: INR ${booking.totalAmount.toLocaleString('en-IN')}`, 20, y + 17);
    doc.setFontSize(8.5);
    doc.setTextColor(80, 84, 94);
    doc.text(
      `Payment: ${booking.paymentMethod} (${booking.paymentStatus})  |  Txn ID: ${booking.paymentId}`,
      20,
      y + 24
    );
    doc.text(`Charting: ${booking.chartPrepared ? 'Prepared' : 'Not Prepared'}`, 140, y + 24);

    // Contact & Support Footer
    y += 42;
    doc.setDrawColor(210, 206, 196);
    doc.line(14, y, pageW - 14, y);
    doc.setFontSize(8);
    doc.setTextColor(98, 102, 114);
    doc.text(`Contact: ${booking.contactEmail}  |  ${booking.contactPhone}`, 14, y + 7);
    doc.text(`Verify online: ${verifyUrl}`, 14, y + 13);
    doc.text(
      `${RAILNOVA_CONTACT.companyName}  |  Support: ${RAILNOVA_CONTACT.email}  |  Rail Emergency: ${RAILNOVA_CONTACT.emergencyDisplay}`,
      14,
      y + 19
    );

    doc.save(`RailNova-Ticket-${booking.pnr}.pdf`);
  };

  const handleShare = async () => {
    const text = `RailNova Boarding Pass · PNR ${booking.pnr} · ${booking.trainNumber} ${booking.fromCode}→${booking.toCode} on ${booking.journeyDate} · Verify: ${verifyUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `RailNova E-Ticket · PNR ${booking.pnr}`,
          text,
          url: verifyUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(text);
    setSharedMsg('Ticket summary & verification link copied to clipboard');
    setTimeout(() => setSharedMsg(null), 2500);
  };

  const isCancelled = booking.bookingStatus === 'CANCELLED' || booking.bookingStatus === 'PAYMENT_FAILED';
  const isWaitlisted = booking.bookingStatus === 'RAC' || booking.bookingStatus === 'WAITLIST';

  return (
    <motion.div
      initial={{ opacity: 0, y: 28, clipPath: 'inset(0 0 100% 0)' }}
      animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      {/* Champagne Ivory Boarding Pass */}
      <div className="relative rounded-2xl bg-[#F5F2EA] text-[#0C0D10] shadow-2xl overflow-hidden border border-[#E4E1D9]">
        {/* Top Header Band with RailNova Brand Logo */}
        <div className="bg-[#0C0D10] text-[#F8F9FC] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <svg
              width="32"
              height="32"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="24" height="24" rx="6" fill="#17191F" stroke="#2B2E38" strokeWidth="1.5" />
              <path d="M7 18.5L13.5 9.5H21L14.5 18.5H7Z" fill="#D4FF3F" />
              <path d="M6 21.5H22" stroke="#F8F9FC" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <div>
              <div className="font-display text-lg font-bold tracking-tight leading-none">
                Rail<span className="text-[#D4FF3F]">Nova</span>
              </div>
              <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[#9296A3] mt-0.5">
                Electronic Boarding Pass
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono-tech text-xs">
            <span>
              PNR: <strong className="text-[#D4FF3F] text-sm">{booking.pnr}</strong>
            </span>
            <span className="text-[#9296A3]">REF: {booking.bookingReference}</span>
            <span className="text-[#9296A3] hidden sm:inline">
              ISSUED: {formatIssuedDate(booking.createdAt)}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Journey Details */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono-tech uppercase tracking-wider text-[#626672]">
                  {booking.category} · Train {booking.trainNumber} · {booking.chartPrepared ? 'Chart Prepared' : 'Chart Pending'}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#0C0D10]">{booking.trainName}</h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${isCancelled
                    ? 'bg-[#EF4444]/15 text-[#B91C1C]'
                    : isWaitlisted
                      ? 'bg-[#FBBF24]/25 text-[#92400E]'
                      : 'bg-[#D4FF3F] text-[#0C0D10]'
                  }`}
              >
                {isCancelled ? (
                  <XCircle className="h-3.5 w-3.5" />
                ) : isWaitlisted ? (
                  <Clock className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>{booking.bookingStatus}</span>
              </span>
            </div>

            <div className="grid grid-cols-3 items-center gap-4 py-4 border-y border-[#E4E1D9]">
              <div>
                <div className="font-mono-tech text-3xl font-bold">{booking.fromCode}</div>
                <div className="text-xs text-[#626672]">{booking.fromName}</div>
                <div className="font-mono-tech text-sm font-semibold mt-1">{booking.departureTime}</div>
              </div>
              <div className="text-center space-y-1">
                <div className="text-xs font-mono-tech text-[#626672]">{booking.durationLabel}</div>
                <div className="h-0.5 w-full bg-[#0C0D10]/20 relative">
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-[#0C0D10]" />
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-[#527A00]" />
                </div>
                <div className="text-[11px] font-mono-tech text-[#626672]">{booking.journeyDate}</div>
              </div>
              <div className="text-right">
                <div className="font-mono-tech text-3xl font-bold">{booking.toCode}</div>
                <div className="text-xs text-[#626672]">{booking.toName}</div>
                <div className="font-mono-tech text-sm font-semibold mt-1">{booking.arrivalTime}</div>
              </div>
            </div>

            {/* Passengers Table */}
            <div className="space-y-2">
              <div className="text-xs font-mono-tech uppercase tracking-wider text-[#626672]">
                Passengers ({booking.passengers.length}) · {booking.className} ({booking.classCode}) · Quota {booking.quota}
              </div>
              <div className="rounded-lg border border-[#E4E1D9] bg-white">
                {booking.passengers.map((p, i) => (
                  <div
                    key={p.id}
                    className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm ${i > 0 ? 'border-t border-[#E4E1D9]' : ''
                      }`}
                  >
                    <div>
                      <span className="font-mono-tech text-xs text-[#626672] mr-2">0{i + 1}</span>
                      <span className="font-semibold">{p.fullName}</span>
                      <span className="text-xs text-[#626672] ml-2">
                        ({p.age}, {p.gender}
                        {p.concession && p.concession !== 'NONE' ? ` · ${p.concession}` : ''})
                      </span>
                    </div>
                    <div className="font-mono-tech text-xs font-semibold">
                      <span className={isCancelled ? 'text-[#B91C1C]' : 'text-[#527A00]'}>{p.bookingStatus}</span>
                      {p.assignedCoach && (
                        <span className="ml-2 text-[#0C0D10]">
                          · {p.assignedCoach} / {p.assignedBerth}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fare, Payment & Contact Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-[#E4E1D9] bg-white/70 p-3.5 text-xs">
              <div className="space-y-1">
                <div className="font-mono-tech uppercase tracking-wider text-[10px] text-[#626672]">
                  Fare &amp; Payment
                </div>
                <div className="text-[#0C0D10] font-mono-tech">
                  Base ₹{booking.baseFare.toLocaleString('en-IN')} + Tax ₹{booking.taxes.toLocaleString('en-IN')} + Fee ₹
                  {booking.convenienceFee.toLocaleString('en-IN')}
                </div>
                <div className="text-[#626672] font-mono-tech">
                  {booking.paymentMethod} · {booking.paymentStatus} · {booking.paymentId}
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-mono-tech uppercase tracking-wider text-[10px] text-[#626672]">
                  Passenger Contact
                </div>
                <div className="text-[#0C0D10] font-mono-tech truncate">{booking.contactEmail}</div>
                <div className="text-[#626672] font-mono-tech">{booking.contactPhone}</div>
              </div>
            </div>
          </div>

          {/* Perforated Live QR Stub */}
          <div className="lg:col-span-4 lg:border-l lg:border-dashed lg:border-[#0C0D10]/25 lg:pl-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="rounded-xl bg-white p-2.5 border border-[#E4E1D9] shadow-sm">
              {activeQrDataUrl ? (
                <img
                  src={activeQrDataUrl}
                  alt={`Live PNR verification QR code for ${booking.pnr}`}
                  className="h-40 w-40 rounded"
                />
              ) : (
                <div className="h-40 w-40 rounded bg-[#E4E1D9] animate-pulse" />
              )}
            </div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tech font-semibold uppercase tracking-wider text-[#527A00]">
              <QrCode className="h-3.5 w-3.5" />
              <span>Scan for Live PNR Status</span>
            </div>
            <div className="font-mono-tech text-sm text-[#626672]">
              Total Paid: <strong className="text-[#0C0D10]">₹{booking.totalAmount.toLocaleString('en-IN')}</strong>
            </div>
            <div className="text-[10px] font-mono-tech text-[#626672] space-y-0.5">
              <div className="inline-flex items-center gap-1 text-[#0C0D10] font-semibold">
                <ShieldCheck className="h-3 w-3 text-[#527A00]" />
                <span>{RAILNOVA_CONTACT.companyName}</span>
              </div>
              <div>Support: {RAILNOVA_CONTACT.email} · {RAILNOVA_CONTACT.phoneDisplay}</div>
              <div>Rail Helpline: {RAILNOVA_CONTACT.emergencyDisplay}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-(--accent-primary) px-4 py-2.5 text-sm font-semibold text-(--accent-on-primary) cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) px-4 py-2.5 text-sm font-semibold text-(--text-primary) hover:border-(--accent-primary) cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Print Ticket</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) px-4 py-2.5 text-sm font-semibold text-(--text-primary) hover:border-(--accent-primary) cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
            <span>Share Booking</span>
          </button>
        </div>

        <Link
          href={`/pnr?pnr=${booking.pnr}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-(--accent-primary)"
        >
          <span>Verify Live PNR</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {sharedMsg && (
        <div className="text-xs font-mono-tech text-(--success)">{sharedMsg}</div>
      )}
    </motion.div>
  );
}
