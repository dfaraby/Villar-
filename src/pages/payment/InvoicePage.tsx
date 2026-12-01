import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { useVilla } from '../../context/VillaContext';
import { useAuth } from '../../context/AuthContext';
import { formatIDR, formatDate, formatDateTime } from '../../utils/format';
import {
  Download,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Clock,
  Ticket,
  Calendar,
  Building,
  User,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';

export const InvoicePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { bookings, payments, verifyPayment, updateBookingStatus } = useVilla();
  const { user } = useAuth();

  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfSuccess, setPdfSuccess] = useState(false);

  const booking = bookings.find((b) => b.id === id);
  const payment = payments.find((p) => p.bookingId === id);

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-[#FBFBFA]">
        <div className="text-center">
          <h2 className="font-serif text-2xl text-neutral-800 mb-2">Invoice Tidak Ditemukan</h2>
          <p className="text-xs text-neutral-500 mb-6">ID reservasi #{id} tidak valid.</p>
          <Link
            to="/villas"
            className="px-6 py-2.5 bg-[#19201E] text-white text-xs font-medium rounded-xl hover:bg-[#B8935A] transition-colors"
          >
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = booking.paymentStatus === 'Paid';
  const isWaitingVerification = booking.paymentStatus === 'Waiting Verification';
  const invoiceNumber = `INV-${booking.id.replace('VL-', '')}-${new Date().getFullYear()}`;
  const paymentDate = payment?.verifiedAt || payment?.transactionTime || booking.updatedAt;

  // Clean ASCII-safe string sanitizer for jsPDF to prevent corrupt / garbled glyphs
  const safeStr = (str: string): string => {
    return str
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/[\u00B7]/g, '|')
      .replace(/[éèêë]/g, 'e')
      .replace(/[áàâä]/g, 'a')
      .replace(/[íìîï]/g, 'i')
      .replace(/[óòôö]/g, 'o')
      .replace(/[úùûü]/g, 'u')
      .replace(/Villaré/g, 'Villare')
      .replace(/villaré/g, 'villare')
      .replace(/\u00a0/g, ' ')
      .trim();
  };

  // High-Quality E-Ticket & Official Invoice PDF Generation
  const handleGeneratePDF = async () => {
    if (!isPaid) {
      setPdfError('Tiket invoice hanya dapat diunduh setelah pembayaran disetujui (ACC) oleh Owner.');
      return;
    }

    setPdfGenerating(true);
    setPdfError(null);
    setPdfSuccess(false);

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      // 1. TOP HEADER BANNER (Luxury Dark Card)
      doc.setFillColor(20, 26, 24); // #141A18
      doc.roundedRect(15, 14, 180, 28, 2, 2, 'F');

      // Brand Wordmark
      doc.setFont('times', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(255, 255, 255);
      doc.text('VILLARE', 22, 26);

      // Gold Tagline
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(184, 147, 90); // #B8935A
      doc.text('STAY BETTER, LIVE BEAUTIFULLY - BOGOR, INDONESIA', 22, 32);

      doc.setFontSize(7.5);
      doc.setTextColor(156, 163, 175);
      doc.text('PT Villare Hospitality Indonesia | concierge@villare.id', 22, 38);

      // Header Right: E-Ticket Voucher Badge
      doc.setFillColor(4, 120, 87); // Emerald 700
      doc.roundedRect(125, 20, 62, 8, 1.5, 1.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      doc.text('E-TIKET & INVOICE RESMI', 156, 25.5, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(209, 213, 219);
      doc.text('STATUS: TELAH DI-ACC OWNER (LUNAS)', 156, 34, { align: 'center' });

      // 2. TICKET KEY METRICS BAR
      doc.setFillColor(248, 246, 240);
      doc.setDrawColor(225, 218, 205);
      doc.setLineWidth(0.4);
      doc.roundedRect(15, 46, 180, 16, 2, 2, 'FD');

      // Metric 1: Booking ID
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('KODE BOOKING (REFERENCE):', 20, 52);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(25, 32, 30);
      doc.text(safeStr(booking.id), 20, 58);

      // Metric 2: Invoice No
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('NOMOR INVOICE:', 85, 52);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(25, 32, 30);
      doc.text(safeStr(invoiceNumber), 85, 58);

      // Metric 3: Tanggal Terbit
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('TANGGAL TERBIT:', 145, 52);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(25, 32, 30);
      doc.text(safeStr(formatDate(paymentDate)), 145, 58);

      // 3. CHECK-IN & CHECK-OUT PASS BOXES
      // Check-in Box
      doc.setFillColor(243, 244, 246);
      doc.setDrawColor(229, 231, 235);
      doc.roundedRect(15, 66, 88, 20, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(184, 147, 90);
      doc.text('JADWAL CHECK-IN', 20, 72);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(25, 32, 30);
      doc.text(safeStr(formatDate(booking.checkIn)), 20, 78);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(75, 85, 99);
      doc.text('Pukul 14:00 WIB', 20, 83);

      // Check-out Box
      doc.setFillColor(243, 244, 246);
      doc.roundedRect(107, 66, 88, 20, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(184, 147, 90);
      doc.text('JADWAL CHECK-OUT', 112, 72);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(25, 32, 30);
      doc.text(safeStr(formatDate(booking.checkOut)), 112, 78);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(75, 85, 99);
      doc.text('Maksimal Pukul 12:00 WIB', 112, 83);

      // 4. TWO-COLUMN: GUEST & PROPERTY INFORMATION
      // Left: Guest Info
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('DATA TAMU UTAMA (GUEST):', 15, 93);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(25, 32, 30);
      doc.text(safeStr(booking.guestName), 15, 99);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Email: ${safeStr(booking.guestEmail)}`, 15, 104);
      doc.text(`Telepon: ${safeStr(booking.guestPhone)}`, 15, 109);

      // Right: Property Info
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('DETAIL AKOMODASI VILLA:', 107, 93);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(25, 32, 30);
      doc.text(safeStr(booking.propertyName), 107, 99);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Unit: ${safeStr(booking.unitName)}`, 107, 104);
      doc.text(`Kapasitas: ${booking.numberOfGuests} Tamu | Durasi: ${booking.totalNights} Malam`, 107, 109);
      doc.text(`Lokasi: Bogor, Jawa Barat, Indonesia`, 107, 114);

      // 5. LINE ITEMS TABLE HEADER
      const tableY = 122;
      doc.setFillColor(245, 244, 240);
      doc.rect(15, tableY, 180, 8, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.line(15, tableY + 8, 195, tableY + 8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('DESKRIPSI PEMESANAN', 20, tableY + 5.5);
      doc.text('DURASI', 115, tableY + 5.5, { align: 'center' });
      doc.text('TARIF / MALAM', 150, tableY + 5.5, { align: 'right' });
      doc.text('SUBTOTAL', 190, tableY + 5.5, { align: 'right' });

      // Table Row
      const rowY = tableY + 14;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(25, 32, 30);
      doc.text(safeStr(booking.propertyName), 20, rowY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`${safeStr(booking.unitName)} | ${booking.numberOfGuests} Tamu Terdaftar`, 20, rowY + 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(25, 32, 30);
      doc.text(`${booking.totalNights} Malam`, 115, rowY + 2, { align: 'center' });
      doc.text(safeStr(formatIDR(booking.pricePerNight)), 150, rowY + 2, { align: 'right' });
      doc.text(safeStr(formatIDR(booking.subtotal)), 190, rowY + 2, { align: 'right' });

      doc.setDrawColor(241, 245, 249);
      doc.line(15, rowY + 9, 195, rowY + 9);

      // 6. TOTALS BREAKDOWN (Generous column widths preventing overlap)
      let curY = rowY + 17;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text('Subtotal Sewa:', 115, curY);
      doc.text(safeStr(formatIDR(booking.subtotal)), 190, curY, { align: 'right' });

      if (booking.discount > 0) {
        curY += 6;
        doc.setTextColor(5, 150, 105);
        doc.text('Diskon Menginap:', 115, curY);
        doc.text(`-${safeStr(formatIDR(booking.discount))}`, 190, curY, { align: 'right' });
      }

      curY += 6;
      doc.setTextColor(71, 85, 105);
      doc.text('Biaya Layanan & Kebersihan:', 115, curY);
      doc.text(safeStr(formatIDR(booking.additionalFee)), 190, curY, { align: 'right' });

      curY += 6;
      doc.setDrawColor(203, 213, 225);
      doc.line(110, curY - 2, 195, curY - 2);

      // Grand Total Highlight Box
      doc.setFillColor(250, 248, 245);
      doc.rect(110, curY, 85, 9, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(25, 32, 30);
      doc.text('TOTAL TAGIHAN (LUNAS):', 115, curY + 6);
      doc.text(safeStr(formatIDR(booking.totalPrice)), 190, curY + 6, { align: 'right' });

      // 7. OWNER APPROVAL & VERIFIED PAYMENT BOX
      const payBoxY = curY + 15;
      doc.setFillColor(240, 253, 244); // Emerald 50
      doc.setDrawColor(187, 247, 208); // Emerald 200
      doc.roundedRect(15, payBoxY, 180, 22, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(4, 120, 87);
      doc.text('STATUS PEMBAYARAN: LUNAS & TERKONFIRMASI (DISETUJUI / ACC OWNER)', 22, payBoxY + 7);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(`Metode: ${safeStr(booking.paymentMethod || 'Transfer Bank / QRIS')}`, 22, payBoxY + 13);
      doc.text(`Waktu Transaksi / ACC: ${safeStr(formatDateTime(paymentDate))}`, 22, payBoxY + 18);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(4, 120, 87);
      doc.text('VERIFIKASI RESMI: ACC VALID', 188, payBoxY + 13, { align: 'right' });

      // 8. IMPORTANT CHECK-IN INSTRUCTIONS
      const noteBoxY = payBoxY + 27;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(15, noteBoxY, 180, 24, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text('KETENTUAN PENTING & CHECK-IN:', 20, noteBoxY + 6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('1. Tunjukkan E-Tiket & Invoice ini beserta kartu identitas (KTP/Passport) saat tiba di lokasi properti.', 20, noteBoxY + 11);
      doc.text('2. Check-in mulai pukul 14:00 WIB dan Check-out paling lambat pukul 12:00 WIB.', 20, noteBoxY + 15.5);
      doc.text('3. Ketenangan malam (quiet hours) mulai 22:00 WIB demi kenyamanan seluruh tamu villa.', 20, noteBoxY + 20);

      // 9. FOOTER LEGAL & CONCIERGE
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(156, 163, 175);
      doc.text('Villaré Bogor | Jl. Pajajaran No. 88, Bogor, Jawa Barat | Hotline: +62 251 888 999 | www.villare.id', 105, 275, { align: 'center' });
      doc.text('Dokumen ini merupakan tiket voucher dan bukti pelunasan resmi dari PT Villare Hospitality Indonesia.', 105, 279, { align: 'center' });

      // Save file with clean informative filename
      const pdfFilename = `VILLARE-TIKET-INV-${booking.id}.pdf`;
      doc.save(pdfFilename);
      setPdfGenerating(false);
      setPdfSuccess(true);
      setTimeout(() => setPdfSuccess(false), 5000);
    } catch (err: any) {
      console.error('Gagal generate tiket invoice PDF:', err);
      setPdfGenerating(false);
      setPdfError('Failed to download invoice PDF. Please try again.');
    }
  };

  const handleOwnerQuickVerify = () => {
    if (payment) {
      verifyPayment(payment.id);
    } else if (booking) {
      updateBookingStatus(
        booking.id,
        booking.bookingStatus === 'Pending' ? 'Confirmed' : booking.bookingStatus
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] py-12 px-4 sm:px-6 lg:px-8">
      {/* Top Controls */}
      <div className="max-w-3xl mx-auto mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/guest/bookings"
          className="flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Riwayat Pemesanan</span>
        </Link>

        {isPaid && (
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleGeneratePDF}
              disabled={pdfGenerating}
              className="px-5 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 active:scale-95"
              title="Download PDF Tiket & Invoice"
            >
              {pdfGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#B8935A]" />
                  <span>Membuat PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-[#B8935A]" />
                  <span>Download PDF Tiket</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* PDF Success / Error Toast */}
      {pdfSuccess && (
        <div className="max-w-3xl mx-auto mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-medium">Invoice PDF downloaded successfully.</span>
        </div>
      )}

      {pdfError && (
        <div className="max-w-3xl mx-auto mb-4 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-medium">{pdfError}</span>
        </div>
      )}

      {/* HOLDING STATE: IF PAYMENT NOT YET PAID / ACC'D BY OWNER */}
      {!isPaid ? (
        <div className="max-w-3xl mx-auto bg-white p-8 sm:p-12 rounded-3xl border border-[#EAE8E2] shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8 animate-pulse" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800">
              {isWaitingVerification ? 'Menunggu ACC Pemilik Villa (Owner)' : 'Menunggu Pembayaran'}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#19201E]">
              Tiket & Invoice Belum Diterbitkan
            </h2>
            <p className="text-xs text-neutral-600 leading-relaxed">
              {isWaitingVerification
                ? 'Bukti transfer pembayaran Anda telah diterima sistem dan sedang dalam antrean verifikasi & ACC oleh Owner. Tiket reservasi dan invoice resmi akan langsung dapat diakses dan diunduh begitu disetujui.'
                : 'Pemesanan ini belum dibayar. Silakan lakukan pembayaran terlebih dahulu agar tiket reservasi dapat diproses.'}
            </p>
          </div>

          <div className="max-w-md mx-auto p-4 bg-[#FAF8F5] rounded-2xl border border-[#EBE3D5] text-left text-xs space-y-2 text-neutral-600">
            <div className="flex justify-between">
              <span>Kode Booking:</span>
              <span className="font-mono font-bold text-neutral-900">{booking.id}</span>
            </div>
            <div className="flex justify-between">
              <span>Properti:</span>
              <span className="font-medium text-neutral-900">{booking.propertyName}</span>
            </div>
            <div className="flex justify-between">
              <span>Unit:</span>
              <span className="font-medium text-neutral-900">{booking.unitName}</span>
            </div>
            <div className="flex justify-between">
              <span>Total Tagihan:</span>
              <span className="font-mono font-bold text-neutral-900">{formatIDR(booking.totalPrice)}</span>
            </div>
            <div className="flex justify-between">
              <span>Status Pembayaran:</span>
              <span className="font-semibold text-purple-700">
                {isWaitingVerification ? 'Menunggu ACC Owner' : booking.paymentStatus}
              </span>
            </div>
          </div>

          {/* Quick Owner shortcut if user is logged in as OWNER */}
          {user?.role === 'OWNER' && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl max-w-md mx-auto space-y-2">
              <p className="text-xs text-emerald-800 font-semibold">
                Mode Pemilik Villa (Owner):
              </p>
              <p className="text-[11px] text-emerald-700">
                Sebagai Owner, Anda dapat menyetujui (ACC) pembayaran ini sekarang untuk menerbitkan tiket invoice tamu:
              </p>
              <button
                type="button"
                onClick={handleOwnerQuickVerify}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>ACC Pembayaran Ini Sekarang</span>
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/guest/bookings"
              className="w-full sm:w-auto px-6 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-medium rounded-xl transition-colors"
            >
              Lihat di Pemesanan Saya
            </Link>
            <Link
              to="/guest/payments"
              className="w-full sm:w-auto px-6 py-2.5 bg-[#F5F4F0] hover:bg-[#EAE8E2] text-neutral-700 text-xs font-medium rounded-xl transition-colors"
            >
              Buka Riwayat Pembayaran
            </Link>
          </div>
        </div>
      ) : (
        /* OFFICIAL TICKET & INVOICE VOUCHER CONTAINER */
        <div className="max-w-3xl mx-auto bg-white p-8 sm:p-12 rounded-3xl border border-[#EAE8E2] shadow-xl text-neutral-800 space-y-8">
          {/* Header Card */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between pb-8 border-b border-neutral-200 gap-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-3xl font-semibold tracking-wider text-[#19201E]">
                  Villaré
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FAF4E6] text-[#8C734B] border border-[#EAE0CD]">
                  Official Voucher
                </span>
              </div>
              <p className="text-[9px] tracking-[0.25em] text-[#B8935A] uppercase mt-0.5 font-sans font-medium">
                Stay Better, Live Beautifully.
              </p>
              <p className="text-xs text-neutral-500 mt-3 leading-relaxed">
                PT Villaré Hospitality Indonesia<br />
                Jl. Pajajaran No. 88, Baranangsiang, Kota Bogor<br />
                Jawa Barat 16143 · concierge@villare.id
              </p>
            </div>

            <div className="text-left sm:text-right space-y-1.5">
              <span className="inline-block px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200 shadow-sm">
                ✓ LUNAS & TERKONFIRMASI (DI-ACC OWNER)
              </span>
              <p className="font-mono text-sm font-bold text-neutral-900 pt-2">{invoiceNumber}</p>
              <p className="text-xs text-neutral-500">Tanggal Terbit: {formatDate(paymentDate)}</p>
              <p className="font-mono text-xs text-[#B8935A] font-semibold">Ref: {booking.id}</p>
            </div>
          </div>

          {/* Ticket Highlights: Check-in & Check-out Passes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-[#F8F7F4] rounded-2xl border border-[#EAE8E2] flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#19201E] text-white flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-[#B8935A]" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Jadwal Check-In</p>
                <p className="font-serif text-base font-semibold text-neutral-900">{formatDate(booking.checkIn)}</p>
                <p className="text-[11px] text-neutral-500">Mulai pukul 14:00 WIB</p>
              </div>
            </div>

            <div className="p-4 bg-[#F8F7F4] rounded-2xl border border-[#EAE8E2] flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#19201E] text-white flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-[#B8935A]" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Jadwal Check-Out</p>
                <p className="font-serif text-base font-semibold text-neutral-900">{formatDate(booking.checkOut)}</p>
                <p className="text-[11px] text-neutral-500">Maksimal pukul 12:00 WIB</p>
              </div>
            </div>
          </div>

          {/* Invoice Metadata (Bill To & Booking Details) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 py-6 border-y border-neutral-200 text-xs">
            <div>
              <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Diterbitkan Untuk (Tamu Utama):
              </p>
              <p className="font-bold text-sm text-neutral-900 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#B8935A]" />
                <span>{booking.guestName}</span>
              </p>
              <p className="text-neutral-600 mt-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-neutral-400" />
                <span>{booking.guestEmail}</span>
              </p>
              <p className="text-neutral-600 flex items-center gap-1.5 mt-0.5">
                <Phone className="w-3.5 h-3.5 text-neutral-400" />
                <span>{booking.guestPhone}</span>
              </p>
            </div>

            <div>
              <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Detail Akomodasi Villa:
              </p>
              <p className="font-semibold text-sm text-neutral-900 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-[#B8935A]" />
                <span>{booking.propertyName}</span>
              </p>
              <p className="text-neutral-600 mt-1">
                Unit: <strong>{booking.unitName}</strong> ({booking.numberOfGuests} Tamu)
              </p>
              <p className="text-neutral-600 flex items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                <span>Bogor, Jawa Barat, Indonesia</span>
              </p>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="py-2">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="pb-3">Deskripsi Akomodasi</th>
                  <th className="pb-3 text-center">Durasi</th>
                  <th className="pb-3 text-right">Tarif / Malam</th>
                  <th className="pb-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                <tr>
                  <td className="py-4">
                    <p className="font-semibold text-neutral-900">{booking.propertyName}</p>
                    <p className="text-[11px] text-neutral-500">{booking.unitName} · {booking.numberOfGuests} Tamu</p>
                  </td>
                  <td className="py-4 text-center font-mono tabular-nums">{booking.totalNights} Malam</td>
                  <td className="py-4 text-right font-mono tabular-nums">{formatIDR(booking.pricePerNight)}</td>
                  <td className="py-4 text-right font-mono font-medium text-neutral-900 tabular-nums">
                    {formatIDR(booking.subtotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="pt-2 border-t border-neutral-200">
            <div className="w-full sm:w-80 ml-auto space-y-2 text-xs text-neutral-600">
              <div className="flex justify-between">
                <span>Subtotal Sewa</span>
                <span className="font-mono tabular-nums">{formatIDR(booking.subtotal)}</span>
              </div>

              {booking.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Diskon Menginap</span>
                  <span className="font-mono tabular-nums">-{formatIDR(booking.discount)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Biaya Layanan & Kebersihan</span>
                <span className="font-mono tabular-nums">{formatIDR(booking.additionalFee)}</span>
              </div>

              <div className="pt-3 border-t border-neutral-300 flex justify-between text-sm font-bold text-[#19201E]">
                <span>Total Lunas (IDR)</span>
                <span className="font-mono text-base tabular-nums text-[#19201E]">
                  {formatIDR(booking.totalPrice)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Confirmation & Owner ACC Stamp */}
          <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-emerald-800 font-bold">
                Status Pembayaran & Persetujuan
              </p>
              <p className="font-semibold text-neutral-900 mt-0.5">
                {booking.paymentMethod || 'Transfer Bank'} · Disetujui & Di-ACC oleh Owner
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                Waktu Transaksi: {formatDateTime(paymentDate)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-800 font-semibold bg-white px-3 py-1.5 rounded-xl border border-emerald-200 shadow-sm shrink-0">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Resmi & Sah (ACC Valid)</span>
            </div>
          </div>

          {/* Footer Note */}
          <div className="pt-4 border-t border-neutral-100 text-[11px] text-center text-neutral-400 leading-relaxed">
            Terima kasih telah memilih Villaré. Tunjukkan tiket invoice ini beserta kartu identitas saat proses check-in di properti villa.
          </div>
        </div>
      )}
    </div>
  );
};
