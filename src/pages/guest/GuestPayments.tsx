import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useVilla } from '../../context/VillaContext';
import { formatIDR, formatDateTime } from '../../utils/format';
import { CreditCard, QrCode, FileText, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

export const GuestPayments: React.FC = () => {
  const { user } = useAuth();
  const { payments, bookings } = useVilla();

  // Filter only current guest's payments
  const safeBookings = Array.isArray(bookings)
    ? bookings.filter((b) => Boolean(b && typeof b === 'object'))
    : [];
  const safePayments = Array.isArray(payments)
    ? payments.filter((p) => Boolean(p && typeof p === 'object'))
    : [];
  const cleanUserEmail = (typeof user?.email === 'string' ? user.email : '').trim().toLowerCase();
  const myBookingIds = new Set(
    safeBookings
      .filter(
        (b) =>
          (Boolean(user?.id) && b.guestId === user?.id) ||
          (Boolean(cleanUserEmail) &&
            (typeof b.guestEmail === 'string' ? b.guestEmail : '').trim().toLowerCase() === cleanUserEmail)
      )
      .map((b) => b.id)
  );
  const myPayments = safePayments.filter(
    (p) =>
      (Boolean(user?.id) && p.guestId === user?.id) ||
      myBookingIds.has(p.bookingId)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#19201E]">
          Riwayat Pembayaran & Tagihan
        </h1>
        <p className="text-xs text-neutral-500 mt-1">
          Daftar seluruh transaksi pembayaran reservasi villa Anda, status verifikasi, dan invoice resmi.
        </p>
      </div>

      {myPayments.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-[#EAE8E2] space-y-3">
          <CreditCard className="w-8 h-8 text-neutral-300 mx-auto" />
          <h3 className="font-serif text-lg text-neutral-700">Belum Ada Transaksi Pembayaran</h3>
          <p className="text-xs text-neutral-400">
            Transaksi pembayaran Anda akan tercatat di sini setelah Anda melakukan reservasi.
          </p>
          <Link
            to="/villas"
            className="inline-block mt-2 px-5 py-2 bg-[#19201E] text-white text-xs font-medium rounded-xl hover:bg-[#B8935A] transition-colors"
          >
            Pilih Villa Sekarang
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-neutral-100 text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">ID Transaksi & Booking</th>
                  <th className="py-3.5 px-6">Metode Bayar</th>
                  <th className="py-3.5 px-6">Waktu Transaksi</th>
                  <th className="py-3.5 px-6 text-right">Nominal (IDR)</th>
                  <th className="py-3.5 px-6 text-center">Status</th>
                  <th className="py-3.5 px-6 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {myPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="py-4 px-6 font-mono">
                      <p className="font-semibold text-neutral-900">{p.id}</p>
                      <p className="text-[11px] text-neutral-400">Booking: {p.bookingId}</p>
                    </td>

                    <td className="py-4 px-6 text-neutral-800">
                      <div className="flex items-center gap-1.5 font-medium">
                        {p.method === 'QRIS' ? (
                          <QrCode className="w-3.5 h-3.5 text-[#B8935A]" />
                        ) : (
                          <CreditCard className="w-3.5 h-3.5 text-[#B8935A]" />
                        )}
                        <span>{p.method}</span>
                      </div>
                      <span className="text-[11px] text-neutral-400">{p.provider || p.bankName || '-'}</span>
                    </td>

                    <td className="py-4 px-6 text-neutral-500">
                      {formatDateTime(p.transactionTime)}
                    </td>

                    <td className="py-4 px-6 text-right font-mono font-bold text-neutral-900 tabular-nums">
                      {formatIDR(p.amount)}
                    </td>

                    <td className="py-4 px-6 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        p.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : p.status === 'Waiting Verification' || p.status === 'Waiting Payment' || p.status === 'Pending'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}>
                        {p.status === 'Paid'
                          ? 'Paid'
                          : p.status === 'Waiting Verification' || p.status === 'Waiting Payment' || p.status === 'Pending'
                          ? 'Not Confirm'
                          : p.status}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      {p.status === 'Paid' ? (
                        <Link
                          to={`/invoices/${p.bookingId}`}
                          className="px-3 py-1.5 bg-[#19201E] hover:bg-[#B8935A] text-white rounded-lg text-[11px] font-semibold transition-colors inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <FileText className="w-3 h-3 text-[#B8935A]" />
                          <span>Tiket & Invoice</span>
                        </Link>
                      ) : p.status === 'Waiting Verification' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                          <Clock className="w-3 h-3 text-purple-600 animate-pulse" />
                          <span>Menunggu ACC</span>
                        </span>
                      ) : (
                        <Link
                          to={`/payment/${p.bookingId}`}
                          className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-medium transition-colors"
                        >
                          Bayar
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
