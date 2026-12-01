import React, { useState } from 'react';
import { useVilla } from '../../context/VillaContext';
import { useAuth } from '../../context/AuthContext';
import { Star, X, CheckCircle2, Sparkles, Building, Bed, AlertCircle } from 'lucide-react';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  propertyName: string;
  unitId?: string;
  unitName?: string;
  bookingId?: string;
  availableUnits?: { id: string; name: string }[];
  onSuccess?: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  onClose,
  propertyId,
  propertyName,
  unitId: initialUnitId,
  unitName: initialUnitName,
  bookingId,
  availableUnits = [],
  onSuccess,
}) => {
  const { addReview } = useVilla();
  const { user } = useAuth();

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [selectedUnitId, setSelectedUnitId] = useState<string>(initialUnitId || availableUnits[0]?.id || '');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentUnitName =
    initialUnitName || availableUnits.find((u) => u.id === selectedUnitId)?.name || 'Unit Villa';

  const ratingDescriptions: Record<number, string> = {
    5: 'Luar Biasa · Sangat Puas',
    4: 'Sangat Bagus · Direkomendasikan',
    3: 'Cukup Baik · Sesuai Ekspektasi',
    2: 'Kurang Memuaskan',
    1: 'Mengecewakan',
  };

  const complimentTags = [
    'Pemandangan Spektakuler',
    'Heated Pool Nyaman',
    'Sangat Bersih & Higienis',
    'Butler & Staf Ramah',
    'Privasi Terjaga',
    'Udara Dingin & Segar',
    'Wi-Fi Cepat & Stabil',
    'Dapur Lengkap',
  ];

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError('Silakan login terlebih dahulu untuk memberikan ulasan.');
      return;
    }

    if (!comment.trim()) {
      setError('Mohon ceritakan pengalaman menginap Anda.');
      return;
    }

    setIsSubmitting(true);

    const finalComment =
      selectedTags.length > 0
        ? `${comment.trim()}\n\n[Hal Menarik: ${selectedTags.join(', ')}]`
        : comment.trim();

    const result = addReview({
      propertyId,
      propertyName,
      unitId: selectedUnitId || initialUnitId,
      unitName: currentUnitName,
      guestId: user.id,
      guestName: user.name,
      guestAvatar: user.avatar,
      rating,
      comment: finalComment,
      bookingId,
    });

    setIsSubmitting(false);

    if (result.success) {
      setIsSubmitted(true);
      setTimeout(() => {
        setIsSubmitted(false);
        onClose();
        if (onSuccess) onSuccess();
      }, 1800);
    } else {
      setError(result.error || 'Gagal menyimpan ulasan.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#EAE8E2] relative overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute top-5 right-5 p-2 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {isSubmitted ? (
          <div className="py-10 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#19201E]">
              Ulasan Berhasil Diterbitkan!
            </h3>
            <p className="text-xs text-neutral-500 max-w-xs mx-auto">
              Terima kasih telah berbagi pengalaman Anda menginap di <strong>{propertyName}</strong>. Ulasan Anda kini tampil secara publik.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Header */}
            <div>
              <div className="flex items-center gap-1.5 text-[#B8935A] text-xs font-semibold uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ulasan Pengalaman Menginap</span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#19201E]">
                {propertyName}
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Unit: <strong className="text-neutral-700">{currentUnitName}</strong>
              </p>
            </div>

            {/* Unit selector if not locked by booking */}
            {availableUnits.length > 1 && !initialUnitId && (
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">
                  Pilih Unit Villa yang Anda Inapi:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {availableUnits.map((u) => (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => setSelectedUnitId(u.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium border text-left transition-all flex items-center gap-2 ${
                        selectedUnitId === u.id
                          ? 'border-[#B8935A] bg-[#FAF8F5] text-[#19201E] ring-1 ring-[#B8935A]'
                          : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                      }`}
                    >
                      <Bed className="w-3.5 h-3.5 text-[#B8935A] shrink-0" />
                      <span className="truncate">{u.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive Star Rating */}
            <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#EBE3D5] text-center space-y-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Berapa Bintang Penilaian Anda?
              </label>

              <div className="flex items-center justify-center gap-2 pt-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = (hoverRating || rating) >= star;
                  return (
                    <button
                      type="button"
                      key={star}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 transition-transform hover:scale-125 focus:outline-none"
                    >
                      <Star
                        className={`w-8 h-8 transition-colors ${
                          isFilled
                            ? 'fill-[#B8935A] text-[#B8935A]'
                            : 'text-neutral-300 hover:text-amber-200'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <p className="text-xs font-semibold text-[#8C734B] h-4">
                {ratingDescriptions[hoverRating || rating]}
              </p>
            </div>

            {/* Quick Compliment Pills */}
            <div>
              <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
                Sorotan Menarik (Pilih yang sesuai):
              </label>
              <div className="flex flex-wrap gap-1.5">
                {complimentTags.map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                        isSelected
                          ? 'bg-[#19201E] text-white border-[#19201E]'
                          : 'bg-[#F8F7F4] text-neutral-600 border-[#EAE8E2] hover:border-neutral-300'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Comment Textarea */}
            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">
                Ceritakan Pengalaman Menginap Anda:
              </label>
              <textarea
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Bagikan kesan Anda tentang kebersihan kamar, pemandangan, kenyamanan fasilitas, dan keramahan staf..."
                className="w-full p-3.5 text-xs bg-[#FBFBFA] rounded-2xl border border-[#EAE8E2] focus:outline-none focus:border-[#B8935A] focus:ring-1 focus:ring-[#B8935A] text-neutral-800 placeholder:text-neutral-400 resize-none"
              />
              <div className="flex justify-between items-center text-[10px] text-neutral-400 mt-1 px-1">
                <span>Ulasan Anda akan membantu tamu lain memilih villa terbaik.</span>
                <span>{comment.length} karakter</span>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="w-1/3 py-3 bg-[#F5F4F0] hover:bg-[#EAE8E2] text-neutral-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-2/3 py-3 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? 'Menerbitkan Ulasan...' : 'Kirim Ulasan & Rating'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
