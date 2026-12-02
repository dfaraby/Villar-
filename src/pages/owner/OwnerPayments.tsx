import React, { useState } from 'react';
import { useVilla } from '../../context/VillaContext';
import { formatIDR, formatDateTime } from '../../utils/format';
import { Payment, PaymentStatus } from '../../types';
import { Search, CheckCircle, XCircle, Eye, ShieldCheck, Filter, AlertCircle, X } from 'lucide-react';

export const OwnerPayments: React.FC = () => {
  const { payments, verifyPayment, rejectPayment } = useVilla();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');

  // Proof Modal State
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [proofImageError, setProofImageError] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const getPaymentDisplayStatus = (status: PaymentStatus) => {
    if (status === 'Paid') return 'Paid';
    if (
      status === 'Waiting Verification' ||
      status === 'Waiting Payment' ||
      status === 'Pending'
    ) {
      return 'Not Confirm';
    }
    return status;
  };

  const isNotConfirmed = (status: PaymentStatus) =>
    status === 'Waiting Verification' ||
    status === 'Waiting Payment' ||
    status === 'Pending';

  const showFeedback = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => {
      setFeedbackMessage((current) => (current === msg ? null : current));
    }, 4000);
  };

  const filtered = payments.filter((p) => {
    if (statusFilter !== 'all') {
      if (statusFilter === 'Paid' && p.status !== 'Paid') return false;
      if (statusFilter === 'Not Confirm' && !isNotConfirmed(p.status)) return false;
      if (
        statusFilter !== 'Paid' &&
        statusFilter !== 'Not Confirm' &&
        p.status !== statusFilter
      ) {
        return false;
      }
    }
    if (methodFilter !== 'all' && p.method !== methodFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        p.id.toLowerCase().includes(term) ||
        p.bookingId.toLowerCase().includes(term) ||
        p.guestName.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const handleVerify = (paymentId: string) => {
    verifyPayment(paymentId);
    setSelectedPayment(null);
    setShowRejectInput(false);
    setRejectReason('');
    setRejectError('');
    showFeedback(`Pembayaran #${paymentId} berhasil disetujui. Status berubah menjadi Paid.`);
  };

  const handleReject = (paymentId: string) => {
    if (!rejectReason.trim()) {
      setRejectError('Mohon masukkan alasan penolakan.');
      return;
    }
    rejectPayment(paymentId, rejectReason.trim());
    setSelectedPayment(null);
    setRejectReason('');
    setRejectError('');
    setShowRejectInput(false);
    showFeedback(`Pembayaran #${paymentId} ditolak.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
            Verifikasi & Manajemen Pembayaran
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Pantau arus transaksi QRIS, Virtual Account, Transfer Bank, dan E-Wallet serta verifikasi foto bukti bayar tamu.
          </p>
        </div>
      </div>

      {feedbackMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-medium flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE8E2] shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full md:max-w-xs">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari ID transaksi, booking, nama..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Method */}
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] cursor-pointer"
          >
            <option value="all">Semua Metode</option>
            <option value="QRIS">QRIS</option>
            <option value="Virtual Account">Virtual Account</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="E-Wallet">E-Wallet</option>
          </select>

          {/* Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="Paid">Paid</option>
            <option value="Not Confirm">Not Confirm</option>
            <option value="Rejected">Rejected</option>
            <option value="Refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] border-b border-neutral-100 text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">ID & Booking</th>
                <th className="py-3.5 px-6">Nama Tamu</th>
                <th className="py-3.5 px-6">Metode & Provider</th>
                <th className="py-3.5 px-6">Waktu Transaksi</th>
                <th className="py-3.5 px-6 text-right">Nominal (IDR)</th>
                <th className="py-3.5 px-6 text-center">Status</th>
                <th className="py-3.5 px-6 text-right">Aksi Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="py-4 px-6">
                    <p className="font-mono font-semibold text-neutral-900">{p.id}</p>
                    <p className="text-[11px] text-neutral-400 font-mono">Book: {p.bookingId}</p>
                  </td>

                  <td className="py-4 px-6 font-medium text-neutral-900">
                    {p.guestName}
                  </td>

                  <td className="py-4 px-6 text-neutral-700">
                    <p className="font-semibold">{p.method}</p>
                    <p className="text-[11px] text-neutral-400">{p.provider || p.bankName || '-'}</p>
                  </td>

                  <td className="py-4 px-6 text-neutral-500">
                    {formatDateTime(p.transactionTime)}
                  </td>

                  <td className="py-4 px-6 text-right font-mono font-bold text-neutral-900 tabular-nums">
                    {formatIDR(p.amount)}
                  </td>

                  <td className="py-4 px-6 text-center">
                    {(() => {
                      const displayStatus = getPaymentDisplayStatus(p.status);
                      return (
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            displayStatus === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : displayStatus === 'Not Confirm'
                              ? 'bg-amber-50 text-amber-700'
                              : displayStatus === 'Refunded'
                              ? 'bg-neutral-100 text-neutral-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {displayStatus}
                        </span>
                      );
                    })()}
                  </td>

                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {(p.proofUrl || isNotConfirmed(p.status)) && (
                        <button
                          onClick={() => {
                            setSelectedPayment(p);
                            setShowRejectInput(false);
                            setRejectReason('');
                            setRejectError('');
                            setProofImageError(false);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors ${
                            p.proofUrl
                              ? 'bg-[#FAF8F5] hover:bg-[#EAE0CD] text-[#544324] border border-[#E8DFC8]'
                              : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5 text-[#B8935A]" />
                          <span>{p.proofUrl ? 'Lihat Bukti Foto' : 'Detail Bayar'}</span>
                        </button>
                      )}

                      {isNotConfirmed(p.status) && (
                        <button
                          onClick={() => handleVerify(p.id)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-sm"
                          title="ACC pembayaran dan terbitkan tiket invoice untuk tamu"
                        >
                          <CheckCircle className="w-3 h-3" />
                          <span>ACC</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal View Proof & Action */}
      {selectedPayment && (() => {
        const activePayment = payments.find((p) => p.id === selectedPayment.id) || selectedPayment;
        const activeDisplayStatus = getPaymentDisplayStatus(activePayment.status);
        const canApprove = isNotConfirmed(activePayment.status);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif text-lg font-semibold text-neutral-900">
                      Bukti Pembayaran #{activePayment.id}
                    </h3>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        activeDisplayStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : activeDisplayStatus === 'Not Confirm'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {activeDisplayStatus}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {activePayment.guestName} · {formatIDR(activePayment.amount)} · {activePayment.method}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedPayment(null)}
                  className="p-1.5 text-neutral-400 hover:text-neutral-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="my-6">
                {activePayment.proofUrl && !proofImageError ? (
                  <div className="rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 max-h-80 flex items-center justify-center">
                    <img
                      src={activePayment.proofUrl}
                      alt="Bukti Pembayaran"
                      onError={() => setProofImageError(true)}
                      className="max-h-80 w-auto object-contain"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 text-center py-8 bg-[#FAF9F6] rounded-2xl border border-dashed border-neutral-200">
                    {proofImageError
                      ? 'Gambar bukti pembayaran tidak dapat dimuat.'
                      : 'Tidak ada file bukti pembayaran terlampir.'}
                  </p>
                )}
              </div>

              {!canApprove ? (
                <div className="flex items-center justify-between gap-3 pt-4 border-t border-neutral-100">
                  <span
                    className={`text-xs font-semibold flex items-center gap-1.5 ${
                      activeDisplayStatus === 'Paid' ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {activeDisplayStatus === 'Paid' ? (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>Pembayaran sudah berstatus Paid</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>
                          Pembayaran ditolak{activePayment.notes ? `: ${activePayment.notes}` : ''}
                        </span>
                      </>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedPayment(null)}
                    className="px-4 py-2 bg-[#19201E] hover:bg-black text-white text-xs font-medium rounded-xl transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              ) : showRejectInput ? (
                <div className="space-y-3 pt-2 border-t border-neutral-100">
                  <label className="block text-xs font-semibold text-neutral-700">
                    Alasan Penolakan Bukti Pembayaran:
                  </label>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => {
                      setRejectReason(e.target.value);
                      if (rejectError) setRejectError('');
                    }}
                    placeholder="Contoh: Nominal tidak sesuai, struk buram..."
                    className="w-full px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-rose-400"
                  />
                  {rejectError && (
                    <p className="text-[11px] text-rose-600 font-medium">{rejectError}</p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowRejectInput(false)}
                      className="px-3 py-1.5 text-xs text-neutral-600 hover:bg-neutral-100 rounded-lg"
                    >
                      Batal
                    </button>
                    <button
                      onClick={() => handleReject(activePayment.id)}
                      className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium rounded-lg"
                    >
                      Konfirmasi Tolak
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 pt-4 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => setShowRejectInput(true)}
                    className="px-4 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium rounded-xl transition-colors"
                  >
                    Tolak Bukti
                  </button>

                  <button
                    type="button"
                    onClick={() => handleVerify(activePayment.id)}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>ACC & Terbitkan Tiket Invoice</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
