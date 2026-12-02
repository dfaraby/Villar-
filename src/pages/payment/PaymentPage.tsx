import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { useVilla } from '../../context/VillaContext';
import { formatIDR, formatDate } from '../../utils/format';
import {
  QrCode,
  Building,
  CreditCard,
  Wallet,
  CheckCircle2,
  Clock,
  Copy,
  Upload,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  FileCheck,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';

async function readAndCompressProofImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Gagal membaca file gambar.'));
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  // Skip compression if already compact (< 350 KB)
  if (dataUrl.length < 480_000) return dataUrl;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export const PaymentPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { bookings, processPayment } = useVilla();

  const booking = bookings.find((b) => b.id === bookingId);

  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'Bank Transfer' | 'Virtual Account' | 'E-Wallet'>('QRIS');
  const [selectedBank, setSelectedBank] = useState<'BCA' | 'Mandiri' | 'BNI'>('BCA');
  const [selectedEwallet, setSelectedEwallet] = useState<'GoPay' | 'OVO' | 'Dana'>('GoPay');
  const [copied, setCopied] = useState(false);
  const [proofFile, setProofFile] = useState<string | null>(null);
  const [proofFileName, setProofFileName] = useState<string>('');
  const [proofError, setProofError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [qrisDataUrl, setQrisDataUrl] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate dynamic QRIS string data
  useEffect(() => {
    if (booking) {
      // Standard Indonesian QRIS test payload
      const payload = `00020101021226680016ID.CO.VILLARE.WWW01189360098721000000000215${booking.id}520458125303360540${booking.totalPrice}5802ID5914VILLARE BOGOR6005BOGOR62070703A016304`;
      QRCode.toDataURL(payload, { width: 260, margin: 2, color: { dark: '#19201E', light: '#FFFFFF' } })
        .then((url) => setQrisDataUrl(url))
        .catch((err) => console.error(err));
    }
  }, [booking]);

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-[#FBFBFA]">
        <div className="text-center">
          <h2 className="font-serif text-2xl text-neutral-800 mb-2">Pemesanan Tidak Ditemukan</h2>
          <p className="text-xs text-neutral-500 mb-6">ID reservasi #{bookingId} tidak terdaftar di sistem.</p>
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

  // If already paid, provide shortcut to invoice
  const isAlreadyPaid = booking.paymentStatus === 'Paid';
  const isWaitingVerification = booking.paymentStatus === 'Waiting Verification';
  const [showSubmittedModal, setShowSubmittedModal] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setProofError('Format foto harus JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProofError('Ukuran foto maksimal 5MB.');
      return;
    }

    try {
      setProofError(null);
      const encoded = await readAndCompressProofImage(file);
      setProofFile(encoded);
      setProofFileName(file.name);
    } catch {
      setProofError('Gagal memproses foto bukti pembayaran. Silakan pilih file lain.');
    }
  };

  const handleClearProofFile = () => {
    setProofFile(null);
    setProofFileName('');
    setProofError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSimulatePayment = async () => {
    if (!proofFile) {
      setProofError(
        `Mohon unggah foto bukti pembayaran ${paymentMethod} terlebih dahulu agar Owner dapat memastikan pembayaran Anda benar-benar masuk.`
      );
      return;
    }

    const providerLabel =
      paymentMethod === 'QRIS'
        ? 'Villaré QRIS Merchant #98721'
        : paymentMethod === 'Virtual Account'
        ? `${selectedBank} Virtual Account`
        : paymentMethod === 'Bank Transfer'
        ? 'BCA Manual Transfer'
        : `${selectedEwallet} E-Wallet`;

    setProofError(null);
    setIsProcessing(true);
    await processPayment(booking.id, paymentMethod, proofFile, providerLabel);
    setIsProcessing(false);
    setShowSubmittedModal(true);
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] pb-24">
      {/* Header with Back Button */}
      <section className="bg-[#19201E] text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 1) {
                  navigate(-1);
                } else {
                  navigate(`/villas/${booking.propertyId}`);
                }
              }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 hover:text-white border border-white/20 text-xs font-medium transition-all focus:outline-none focus:ring-2 focus:ring-[#B8935A]"
              aria-label="Kembali ke halaman sebelumnya"
            >
              <ArrowLeft className="w-4 h-4 text-[#B8935A]" />
              <span>Kembali</span>
            </button>
            <div className="text-right">
              <p className="text-[11px] text-neutral-400">Booking ID</p>
              <p className="font-mono text-base font-semibold text-white tracking-wide">{booking.id}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-[#B8935A] font-semibold">
                Pembayaran Reservasi
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-light">
                Selesaikan Pembayaran Villa
              </h1>
            </div>
            <p className="text-xs text-neutral-300 max-w-xs">
              Pilih metode transfer, scan QRIS, atau virtual account untuk konfirmasi instan.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Left: Payment Method & Details (7 cols) */}
          <div className="md:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-xl space-y-6">
            <div>
              <h2 className="font-serif text-xl text-[#19201E] mb-1">Pilih Metode Pembayaran</h2>
              <p className="text-xs text-neutral-500">
                Pilih salah satu metode terpercaya di bawah ini.
              </p>
            </div>

            {/* Methods Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('QRIS')}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  paymentMethod === 'QRIS'
                    ? 'border-[#B8935A] bg-[#FAF8F5] text-[#19201E] ring-1 ring-[#B8935A]'
                    : 'border-[#EAE8E2] text-neutral-600 hover:bg-[#F8F7F4]'
                }`}
              >
                <QrCode className="w-5 h-5 text-[#B8935A]" />
                <span className="text-xs font-semibold">QRIS</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('Virtual Account')}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  paymentMethod === 'Virtual Account'
                    ? 'border-[#B8935A] bg-[#FAF8F5] text-[#19201E] ring-1 ring-[#B8935A]'
                    : 'border-[#EAE8E2] text-neutral-600 hover:bg-[#F8F7F4]'
                }`}
              >
                <CreditCard className="w-5 h-5 text-[#B8935A]" />
                <span className="text-xs font-semibold">Virtual Account</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('Bank Transfer')}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  paymentMethod === 'Bank Transfer'
                    ? 'border-[#B8935A] bg-[#FAF8F5] text-[#19201E] ring-1 ring-[#B8935A]'
                    : 'border-[#EAE8E2] text-neutral-600 hover:bg-[#F8F7F4]'
                }`}
              >
                <Building className="w-5 h-5 text-[#B8935A]" />
                <span className="text-xs font-semibold">Transfer Bank</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('E-Wallet')}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  paymentMethod === 'E-Wallet'
                    ? 'border-[#B8935A] bg-[#FAF8F5] text-[#19201E] ring-1 ring-[#B8935A]'
                    : 'border-[#EAE8E2] text-neutral-600 hover:bg-[#F8F7F4]'
                }`}
              >
                <Wallet className="w-5 h-5 text-[#B8935A]" />
                <span className="text-xs font-semibold">E-Wallet</span>
              </button>
            </div>

            {/* Content for QRIS */}
            {paymentMethod === 'QRIS' && (
              <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#EBE3D5] text-center space-y-4">
                <div className="inline-block px-3 py-1 bg-white border border-[#DDD7CC] rounded-full text-[10px] font-semibold text-[#8C734B] uppercase tracking-wider">
                  National Standard QRIS
                </div>

                <div className="flex justify-center">
                  <div className="p-3 bg-white rounded-2xl shadow-md border border-[#E0DACF] inline-block">
                    {qrisDataUrl ? (
                      <img
                        src={qrisDataUrl}
                        alt="QRIS Villaré"
                        className="w-48 h-48 sm:w-56 sm:h-56 mx-auto object-contain"
                      />
                    ) : (
                      <div className="w-48 h-48 flex items-center justify-center text-xs text-neutral-400">
                        Membuat QRIS...
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium text-neutral-800">
                    Scan QR code menggunakan aplikasi pembayaran Anda.
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    BCA Mobile, Livin’ Mandiri, BRImo, GoPay, OVO, ShopeePay, Dana, LinkAja.
                  </p>
                </div>

                <div className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-xl text-[11px] text-amber-800 text-left">
                  <strong>Instruksi QRIS:</strong> QRIS ini dibuat dinamis dengan nominal pas <strong>{formatIDR(booking.totalPrice)}</strong>. Setelah scan & bayar, unggah foto/screenshot bukti pembayaran di kolom bawah agar Owner dapat segera melakukan ACC.
                </div>
              </div>
            )}

            {/* Content for Virtual Account */}
            {paymentMethod === 'Virtual Account' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {(['BCA', 'Mandiri', 'BNI'] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setSelectedBank(b)}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                        selectedBank === b
                          ? 'border-[#B8935A] bg-[#FAF8F5] text-[#19201E]'
                          : 'border-[#EAE8E2] text-neutral-600 hover:bg-[#F8F7F4]'
                      }`}
                    >
                      {b} Virtual Account
                    </button>
                  ))}
                </div>

                <div className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#EBE3D5] space-y-3">
                  <p className="text-[11px] text-neutral-500">Nomor Virtual Account {selectedBank}:</p>
                  <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-[#DDD7CC]">
                    <span className="font-mono text-base font-bold text-neutral-900 tracking-wider">
                      {selectedBank === 'BCA' ? '88019' : selectedBank === 'Mandiri' ? '88902' : '98801'}
                      {booking.id.replace(/[^0-9]/g, '').padEnd(10, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`88019${booking.id.replace(/[^0-9]/g, '')}`)}
                      className="px-3 py-1 bg-[#F5F4F0] hover:bg-[#EAE8E2] rounded-lg text-xs font-medium text-neutral-700 flex items-center gap-1 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#B8935A]" />
                      <span>{copied ? 'Disalin!' : 'Salin'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral-500 leading-relaxed">
                    Pembayaran via Virtual Account akan diverifikasi otomatis oleh sistem dalam 1-2 menit.
                  </p>
                </div>
              </div>
            )}

            {/* Content for Bank Transfer */}
            {paymentMethod === 'Bank Transfer' && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#EBE3D5] space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold text-neutral-900">Bank Central Asia (BCA)</p>
                      <p className="text-xs text-neutral-500">a.n. PT Villaré Hospitality Indonesia</p>
                    </div>
                    <span className="text-[10px] bg-white border border-[#DDD7CC] px-2 py-0.5 rounded text-neutral-700 font-semibold">
                      Cabang Bogor
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-[#DDD7CC]">
                    <span className="font-mono text-base font-bold text-neutral-900 tracking-wider">
                      8320 9182 73
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('8320918273')}
                      className="px-3 py-1 bg-[#F5F4F0] hover:bg-[#EAE8E2] rounded-lg text-xs font-medium text-neutral-700 flex items-center gap-1 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#B8935A]" />
                      <span>{copied ? 'Disalin!' : 'Salin'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Content for E-Wallet */}
            {paymentMethod === 'E-Wallet' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {(['GoPay', 'OVO', 'Dana'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSelectedEwallet(w)}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                        selectedEwallet === w
                          ? 'border-[#B8935A] bg-[#FAF8F5] text-[#19201E]'
                          : 'border-[#EAE8E2] text-neutral-600 hover:bg-[#F8F7F4]'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>

                <div className="p-4 bg-[#FAF8F5] border border-[#EBE3D5] rounded-2xl text-xs text-neutral-700 leading-relaxed">
                  Kirim pembayaran ke akun merchant <strong>Villaré ({selectedEwallet})</strong> sesuai total tagihan menggunakan nomor terdaftar Anda (<strong>{booking.guestPhone || '-'}</strong>), lalu unggah bukti transaksi di bawah.
                </div>
              </div>
            )}

            {/* Upload Foto Bukti Pembayaran (Aktif untuk SEMUA Metode Pembayaran) */}
            <div className="p-5 bg-[#FAF8F5] rounded-2xl border border-dashed border-[#D6CEC0] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#EAE8E2] flex items-center justify-center shrink-0">
                    <Upload className="w-4 h-4 text-[#B8935A]" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#19201E]">
                      Unggah Foto Bukti Pembayaran ({paymentMethod}) <span className="text-rose-600">*</span>
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Wajib lampirkan screenshot / foto struk (JPG, PNG, WEBP maks. 5MB) agar Owner dapat memverifikasi dana masuk.
                    </p>
                  </div>
                </div>
              </div>

              {!proofFile ? (
                <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-[#EAE8E2] text-center space-y-2">
                  <ImageIcon className="w-6 h-6 text-neutral-400" />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={handleProofFileChange}
                    className="text-xs text-neutral-600 max-w-full file:mr-3 file:py-1.5 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#19201E] file:text-white hover:file:bg-[#B8935A] cursor-pointer"
                  />
                </div>
              ) : (
                <div className="p-3 bg-white rounded-xl border border-emerald-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-xs font-semibold text-emerald-700 truncate">
                        Bukti terlampir{proofFileName ? `: ${proofFileName}` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearProofFile}
                      className="px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 rounded-lg inline-flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus / Ganti</span>
                    </button>
                  </div>
                  <div className="rounded-xl overflow-hidden border border-neutral-200 bg-neutral-50 max-h-56 flex items-center justify-center">
                    <img
                      src={proofFile}
                      alt="Pratinjau Bukti Pembayaran"
                      className="max-h-56 w-auto object-contain"
                    />
                  </div>
                </div>
              )}

              {proofError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-700 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{proofError}</span>
                </div>
              )}
            </div>

            {/* Payment Action Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleSimulatePayment}
                disabled={isProcessing}
                className="w-full py-4 bg-[#19201E] hover:bg-[#B8935A] text-white font-medium text-xs uppercase tracking-wider rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50"
              >
                <span>{isProcessing ? 'Memproses Pembayaran...' : `Konfirmasi Pembayaran ${formatIDR(booking.totalPrice)}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-neutral-400 mt-3">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Transaksi dienkripsi 256-bit SSL & aman</span>
              </div>
            </div>
          </div>

          {/* Right: Booking Summary (5 cols) */}
          <div className="md:col-span-5 space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-[#EAE8E2] shadow-xl space-y-5">
              <h3 className="font-serif text-lg font-medium text-[#19201E]">
                Ringkasan Pemesanan
              </h3>

              <div className="space-y-3 pb-4 border-b border-neutral-100 text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Properti</p>
                  <p className="font-medium text-neutral-900">{booking.propertyName}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Tipe Unit</p>
                  <p className="font-medium text-neutral-900">{booking.unitName}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400">Check-in</p>
                    <p className="font-medium text-neutral-800">{formatDate(booking.checkIn)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400">Check-out</p>
                    <p className="font-medium text-neutral-800">{formatDate(booking.checkOut)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400">Durasi</p>
                    <p className="font-medium text-neutral-800">{booking.totalNights} Malam</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400">Jumlah Tamu</p>
                    <p className="font-medium text-neutral-800">{booking.numberOfGuests} Orang</p>
                  </div>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 text-xs text-neutral-600">
                <div className="flex justify-between">
                  <span>Subtotal ({booking.totalNights} malam)</span>
                  <span className="font-mono tabular-nums">{formatIDR(booking.subtotal)}</span>
                </div>
                {booking.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Diskon Menginap</span>
                    <span className="font-mono tabular-nums">-{formatIDR(booking.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Biaya Layanan & Kebersihan</span>
                  <span className="font-mono tabular-nums">{formatIDR(booking.additionalFee)}</span>
                </div>

                <div className="pt-3 border-t border-neutral-200 flex justify-between text-sm font-semibold text-[#19201E]">
                  <span>Total Tagihan (IDR)</span>
                  <span className="font-mono text-base font-bold text-[#19201E] tabular-nums">
                    {formatIDR(booking.totalPrice)}
                  </span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EBE3D5] flex items-center justify-between text-xs">
                <span className="text-neutral-500">Status Pembayaran:</span>
                <span className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                  isAlreadyPaid
                    ? 'bg-emerald-100 text-emerald-800'
                    : isWaitingVerification
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {isWaitingVerification ? 'Menunggu ACC Owner' : booking.paymentStatus}
                </span>
              </div>

              {isWaitingVerification && (
                <div className="p-3.5 bg-purple-50/80 border border-purple-200 rounded-2xl space-y-2 text-xs text-purple-900">
                  <div className="flex items-center gap-2 font-semibold">
                    <Clock className="w-4 h-4 text-purple-600 shrink-0" />
                    <span>Menunggu ACC Pemilik Villa</span>
                  </div>
                  <p className="text-[11px] text-purple-700 leading-relaxed">
                    Bukti transfer Anda sudah diterima sistem. Tiket & invoice resmi akan diterbitkan setelah diverifikasi dan disetujui (ACC) oleh Owner.
                  </p>
                  <Link
                    to="/guest/bookings"
                    className="block w-full py-2 bg-purple-700 hover:bg-purple-800 text-white text-center rounded-xl text-xs font-medium transition-colors"
                  >
                    Pantau di Riwayat Pemesanan
                  </Link>
                </div>
              )}

              {isAlreadyPaid && (
                <Link
                  to={`/invoices/${booking.id}`}
                  className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <FileCheck className="w-4 h-4" />
                  <span>Buka Tiket & Invoice Resmi</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Sukses Kirim Pembayaran (Menunggu ACC Owner) */}
      {showSubmittedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-[#EAE8E2] text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-[#B8935A] flex items-center justify-center mx-auto border border-amber-200">
              <Clock className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800">
                Menunggu Verifikasi & ACC Owner
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#19201E]">
                Bukti Pembayaran Berhasil Dikirim!
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Bukti pembayaran Anda via <strong>{paymentMethod}</strong> sebesar <strong className="text-neutral-900">{formatIDR(booking.totalPrice)}</strong> untuk unit <strong className="text-neutral-900">{booking.unitName}</strong> telah masuk ke antrean verifikasi Owner.
              </p>
            </div>

            <div className="p-3.5 bg-[#FAF8F5] rounded-2xl border border-[#EBE3D5] text-left text-xs space-y-1.5 text-neutral-600">
              <div className="flex justify-between">
                <span>Booking ID:</span>
                <span className="font-mono font-bold text-neutral-900">{booking.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Metode:</span>
                <span className="font-medium text-neutral-900">{paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span>Penerbitan Tiket:</span>
                <span className="font-semibold text-purple-700">Setelah di-ACC Owner</span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => navigate('/guest/bookings')}
                className="w-full py-3 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
              >
                <span>Lihat di Pemesanan Saya</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/guest/payments')}
                className="w-full py-2.5 bg-[#F5F4F0] hover:bg-[#EAE8E2] text-neutral-700 text-xs font-medium rounded-xl transition-colors"
              >
                Buka Riwayat Pembayaran
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
