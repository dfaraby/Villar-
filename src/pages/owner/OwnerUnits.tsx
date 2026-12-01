import React, { useState } from 'react';
import { useVilla } from '../../context/VillaContext';
import { Unit, UnitStatus } from '../../types';
import { formatIDR } from '../../utils/format';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Bed,
  Bath,
  Users,
  X,
  Image as ImageIcon,
  Upload,
  Check,
  Sparkles,
  Star,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

// Preset sample photos showcasing both the villa architecture and scenery
const PRESET_VILLA_PHOTOS = [
  {
    title: 'Villa Modern Puncak & Infinity Pool',
    category: 'Puncak Mountain View',
    url: '/images/villa_puncak_view_1790904213657.jpg',
  },
  {
    title: 'Sentul Glass Cliff Villa & Lembah',
    category: 'Sentul Cliff & Pool',
    url: '/images/villa_sentul_cliff_1790904230568.jpg',
  },
  {
    title: 'Cisarua Timber Chalet & Hutan Pinus',
    category: 'Cisarua Pine Forest',
    url: '/images/villa_cisarua_timber_1790904244840.jpg',
  },
  {
    title: 'Manor Kolonial Modern Gunung Salak',
    category: 'Gunung Salak View',
    url: '/images/villa_salak_manor_1790904258712.jpg',
  },
  {
    title: 'Glass Pavilion Sentul Hills',
    category: 'Modern Glass Architecture',
    url: '/images/villa_sentul_glass_1790733718193.jpg',
  },
  {
    title: 'Villa Kolam Cisarua Lembah Hijau',
    category: 'Cisarua Valley & Deck',
    url: '/images/villa_cisarua_pool_1790733705663.jpg',
  },
  {
    title: 'Heritage Estate Kolonial Ciawi',
    category: 'Ciawi Heritage Estate',
    url: '/images/villa_ciawi_colonial_1790737285383.jpg',
  },
  {
    title: 'Lodge Arsitektur Batu Alami Megamendung',
    category: 'Riverside Stone Lodge',
    url: '/images/villa_megamendung_river_1790737270155.jpg',
  },
  {
    title: 'Sanctuary Kebun Teh Puncak',
    category: 'Puncak Tea Plantation',
    url: '/images/dest_puncak_tea_1790733733540.jpg',
  },
  {
    title: 'Villa Mewah Bogor Grand Pavilion',
    category: 'Luxury Tropical Villa',
    url: '/images/hero_bogor_luxury_villa_1790733690294.jpg',
  },
  {
    title: 'Hillside Modern Villa & Valley Pool',
    category: 'Contemporary Valley Villa',
    url: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Chalet Kayu Cozy Pegunungan Pinus',
    category: 'Cozy Timber Chalet',
    url: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Manor Padang Golf Megah & Kolam Lapang',
    category: 'Golfside Estate Manor',
    url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Villa Teras Sawah & Siluet Gunung',
    category: 'Rice Terrace Villa',
    url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
  },
];

export const OwnerUnits: React.FC = () => {
  const { properties, units, addUnit, updateUnit, deleteUnit } = useVilla();

  const [selectedPropertyFilter, setSelectedPropertyFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);

  // Custom Image URL Input State
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [showPresetGallery, setShowPresetGallery] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    propertyId: properties[0]?.id || '',
    name: '',
    unitNumber: '',
    description: '',
    price: 1500000,
    capacity: 4,
    bedrooms: 2,
    bathrooms: 2,
    amenities: 'Private Pool, Wi-Fi 100Mbps, Breakfast Included, BBQ Set',
    images: ['/images/villa_puncak_view_1790904213657.jpg'] as string[],
    status: 'Available' as UnitStatus,
  });

  const filteredUnits = units.filter((u) => {
    if (selectedPropertyFilter !== 'all' && u.propertyId !== selectedPropertyFilter) return false;
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        u.name.toLowerCase().includes(term) ||
        u.unitNumber.toLowerCase().includes(term) ||
        u.propertyName.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const openCreateModal = () => {
    setEditingUnit(null);
    setCustomImageUrl('');
    setShowPresetGallery(false);

    // Pick a distinct default preset photo
    const randomPreset = PRESET_VILLA_PHOTOS[Math.floor(Math.random() * PRESET_VILLA_PHOTOS.length)].url;

    setFormData({
      propertyId: properties[0]?.id || '',
      name: '',
      unitNumber: `U-${Math.floor(10 + Math.random() * 90)}`,
      description: '',
      price: 1850000,
      capacity: 4,
      bedrooms: 2,
      bathrooms: 2,
      amenities: 'Private Pool, Wi-Fi 100Mbps, Breakfast Included, BBQ Set',
      images: [randomPreset],
      status: 'Available',
    });
    setModalOpen(true);
  };

  const openEditModal = (unit: Unit) => {
    setEditingUnit(unit);
    setCustomImageUrl('');
    setShowPresetGallery(false);

    // Ensure unit has valid images when opening edit modal
    const currentImages =
      Array.isArray(unit.images) && unit.images.length > 0 && unit.images.some(Boolean)
        ? [...unit.images]
        : ['/images/villa_puncak_view_1790904213657.jpg'];

    setFormData({
      propertyId: unit.propertyId,
      name: unit.name,
      unitNumber: unit.unitNumber,
      description: unit.description,
      price: unit.price,
      capacity: unit.capacity,
      bedrooms: unit.bedrooms,
      bathrooms: unit.bathrooms,
      amenities: unit.amenities.join(', '),
      images: currentImages,
      status: unit.status,
    });
    setModalOpen(true);
  };

  // Image manipulation handlers
  const handleAddPresetImage = (url: string) => {
    if (!formData.images.includes(url)) {
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, url],
      }));
    }
  };

  const handleAddCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customImageUrl.trim()) return;
    const url = customImageUrl.trim();
    if (!formData.images.includes(url)) {
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, url],
      }));
    }
    setCustomImageUrl('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      if (!rawDataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1280;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setFormData((prev) => ({
            ...prev,
            images: prev.images.includes(rawDataUrl) ? prev.images : [rawDataUrl, ...prev.images],
          }));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        setFormData((prev) => ({
          ...prev,
          images: prev.images.includes(compressed) ? prev.images : [compressed, ...prev.images],
        }));
      };
      img.onerror = () => {
        setSaveFeedback({ type: 'error', message: 'File gambar tidak valid atau gagal diproses.' });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = (indexToRemove: number) => {
    // If removing the only image, replace with safe default so it's never empty
    if (formData.images.length <= 1) {
      const fallback = '/images/villa_puncak_view_1790904213657.jpg';
      setFormData((prev) => ({
        ...prev,
        images: [fallback],
      }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleSetPrimaryImage = (indexToPrimary: number) => {
    setFormData((prev) => {
      const target = prev.images[indexToPrimary];
      const rest = prev.images.filter((_, idx) => idx !== indexToPrimary);
      return {
        ...prev,
        images: [target, ...rest],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveFeedback(null);
    setIsSaving(true);
    const amenitiesArr = formData.amenities.split(',').map((a) => a.trim()).filter(Boolean);

    // Guaranteed safe images array: never empty!
    let finalImages = formData.images.filter(Boolean);
    if (finalImages.length === 0) {
      const parentProp = properties.find((p) => p.id === formData.propertyId);
      finalImages =
        parentProp?.images && parentProp.images.length > 0
          ? parentProp.images
          : ['/images/villa_puncak_view_1790904213657.jpg'];
    }

    const res = editingUnit
      ? await updateUnit(editingUnit.id, {
          propertyId: formData.propertyId,
          name: formData.name,
          unitNumber: formData.unitNumber,
          description: formData.description,
          price: Number(formData.price),
          capacity: Number(formData.capacity),
          bedrooms: Number(formData.bedrooms),
          bathrooms: Number(formData.bathrooms),
          amenities: amenitiesArr,
          images: finalImages,
          status: formData.status,
        })
      : await addUnit({
          propertyId: formData.propertyId,
          name: formData.name,
          unitNumber: formData.unitNumber,
          description: formData.description,
          price: Number(formData.price),
          capacity: Number(formData.capacity),
          bedrooms: Number(formData.bedrooms),
          bathrooms: Number(formData.bathrooms),
          amenities: amenitiesArr,
          images: finalImages,
          status: formData.status,
        });

    setIsSaving(false);
    setModalOpen(false);
    if (res.success) {
      setSaveFeedback({
        type: 'success',
        message: `Unit "${formData.name}" berhasil disimpan dan disinkronkan ke database.`,
      });
    } else {
      setSaveFeedback({
        type: 'error',
        message: res.error || 'Perubahan gagal disinkronkan ke database.',
      });
    }
  };

  const handleQuickStatusChange = async (id: string, newStatus: UnitStatus) => {
    setSaveFeedback(null);
    const res = await updateUnit(id, { status: newStatus });
    if (res.success) {
      setSaveFeedback({
        type: 'success',
        message: 'Status unit berhasil diperbarui dan disinkronkan ke database.',
      });
    } else {
      setSaveFeedback({
        type: 'error',
        message: res.error || 'Gagal menyinkronkan perubahan status unit ke database.',
      });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Yakin ingin menghapus unit "${name}"?`)) {
      setSaveFeedback(null);
      const res = await deleteUnit(id);
      if (res.success) {
        setSaveFeedback({
          type: 'success',
          message: `Unit "${name}" berhasil dihapus dari database.`,
        });
      } else {
        setSaveFeedback({
          type: 'error',
          message: res.error || 'Gagal menghapus unit dari database.',
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
            Manajemen Unit Villa
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Kelola {units.length} unit, foto arsitektur & pemandangan alam, nomor kamar, kapasitas, dan tarif sewa.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-medium rounded-xl flex items-center gap-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Unit Baru</span>
        </button>
      </div>

      {saveFeedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
            saveFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {saveFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{saveFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveFeedback(null)}
            className="text-neutral-400 hover:text-neutral-700"
          >
            <X className="w-4 h-4" />
          </button>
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
            placeholder="Cari unit atau nama properti..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Filter by Property */}
          <select
            value={selectedPropertyFilter}
            onChange={(e) => setSelectedPropertyFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] cursor-pointer"
          >
            <option value="all">Semua Properti</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Filter by Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A] cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="Available">Available (Tersedia)</option>
            <option value="Occupied">Occupied (Ditempati)</option>
            <option value="Maintenance">Maintenance (Perawatan)</option>
            <option value="Inactive">Inactive (Non-aktif)</option>
          </select>
        </div>
      </div>

      {/* Units Table */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] border-b border-neutral-100 text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Foto Unit</th>
                <th className="py-3.5 px-6">Unit & Nomor</th>
                <th className="py-3.5 px-6">Properti & Lokasi</th>
                <th className="py-3.5 px-6">Kapasitas</th>
                <th className="py-3.5 px-6 text-right">Tarif / Malam (IDR)</th>
                <th className="py-3.5 px-6 text-center">Status Operasional</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredUnits.map((u) => {
                const primaryImage =
                  u.images && u.images[0]
                    ? u.images[0]
                    : '/images/villa_puncak_view_1790904213657.jpg';

                return (
                  <tr key={u.id} className="hover:bg-neutral-50 transition-colors">
                    {/* Unit Photo Thumbnail */}
                    <td className="py-3.5 px-6">
                      <div className="relative w-16 h-12 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200/80 shrink-0 group shadow-2xs">
                        <img
                          src={primaryImage}
                          alt={u.name}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              '/images/villa_puncak_view_1790904213657.jpg';
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {u.images && u.images.length > 1 && (
                          <span className="absolute bottom-1 right-1 bg-black/75 backdrop-blur-xs text-white text-[9px] font-semibold px-1 rounded font-mono">
                            {u.images.length}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <p className="font-semibold text-neutral-900">{u.name}</p>
                      <span className="text-[10px] text-neutral-400 font-mono">No. {u.unitNumber}</span>
                    </td>
                    <td className="py-4 px-6">
                      <p className="font-medium text-neutral-800">{u.propertyName}</p>
                      <p className="text-[11px] text-neutral-400">{u.propertyLocation}</p>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3 text-neutral-600">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#B8935A]" /> {u.capacity}
                        </span>
                        <span className="flex items-center gap-1">
                          <Bed className="w-3.5 h-3.5 text-[#B8935A]" /> {u.bedrooms}
                        </span>
                        <span className="flex items-center gap-1">
                          <Bath className="w-3.5 h-3.5 text-[#B8935A]" /> {u.bathrooms}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right font-mono font-semibold text-neutral-900 tabular-nums">
                      {formatIDR(u.price)}
                    </td>
                    <td className="py-4 px-6 text-center">
                      <select
                        value={u.status}
                        onChange={(e) => handleQuickStatusChange(u.id, e.target.value as UnitStatus)}
                        className={`text-[11px] font-semibold px-2 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                          u.status === 'Available'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : u.status === 'Occupied'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : u.status === 'Maintenance'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                        }`}
                      >
                        <option value="Available">Available</option>
                        <option value="Occupied">Occupied</option>
                        <option value="Maintenance">Maintenance</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-1.5 hover:bg-neutral-100 rounded-lg text-neutral-600 transition-colors"
                          title="Edit Unit & Foto"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(u.id, u.name)}
                          className="p-1.5 hover:bg-rose-50 rounded-lg text-rose-500 transition-colors"
                          title="Hapus Unit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit Unit with Full Photo Management */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-neutral-100">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
              <div>
                <h3 className="font-serif text-xl font-semibold text-neutral-900">
                  {editingUnit ? 'Edit Data Unit Villa' : 'Tambah Unit Villa Baru'}
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Foto unit menampilkan bangunan villa dan panorama pemandangan alam sekitarnya.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 mt-6">
              {/* Photo Management Section (Paling Atas & Interaktif) */}
              <div className="bg-[#FAF9F6] p-4 sm:p-5 rounded-2xl border border-[#EAE8E2] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#B8935A]" />
                    <label className="text-xs font-semibold uppercase tracking-wider text-neutral-800">
                      Foto Unit Villa & Pemandangan ({formData.images.length} Foto)
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPresetGallery(!showPresetGallery)}
                    className="text-xs text-[#B8935A] hover:underline font-medium flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{showPresetGallery ? 'Tutup Pilihan Foto' : 'Pilih Foto Contoh Villa'}</span>
                  </button>
                </div>

                {/* Active Selected Photos Previews */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {formData.images.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-xl overflow-hidden aspect-[16/10] bg-neutral-200 border border-neutral-300 shadow-xs"
                    >
                      <img
                        src={imgUrl}
                        alt={`Unit Photo ${idx + 1}`}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            '/images/villa_puncak_view_1790904213657.jpg';
                        }}
                        className="w-full h-full object-cover"
                      />

                      {/* Primary Badge */}
                      {idx === 0 && (
                        <div className="absolute top-2 left-2 bg-[#B8935A] text-white text-[9px] font-bold px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current" />
                          <span>FOTO UTAMA</span>
                        </div>
                      )}

                      {/* Action Overlay */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-2">
                        {idx !== 0 && (
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryImage(idx)}
                            className="p-1.5 bg-white text-neutral-800 hover:bg-[#B8935A] hover:text-white rounded-lg text-[10px] font-medium transition-colors shadow"
                            title="Jadikan Foto Utama"
                          >
                            Utama
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="p-1.5 bg-rose-600 text-white hover:bg-rose-700 rounded-lg text-[10px] font-medium transition-colors shadow"
                          title="Hapus Foto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick Add Tools: Upload Device & Custom URL */}
                <div className="pt-2 border-t border-neutral-200/70 flex flex-col sm:flex-row gap-3">
                  {/* Upload from Device */}
                  <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-white border border-[#EAE8E2] hover:border-[#B8935A] rounded-xl text-xs text-neutral-700 cursor-pointer transition-colors shadow-2xs">
                    <Upload className="w-3.5 h-3.5 text-[#B8935A]" />
                    <span className="font-medium">Upload dari Perangkat</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Add URL */}
                  <div className="flex-1 flex items-center gap-1">
                    <input
                      type="url"
                      value={customImageUrl}
                      onChange={(e) => setCustomImageUrl(e.target.value)}
                      placeholder="Tempel URL gambar (https://...)"
                      className="flex-1 px-3 py-2 text-xs bg-white border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomUrl}
                      disabled={!customImageUrl.trim()}
                      className="px-3 py-2 bg-[#19201E] disabled:opacity-40 text-white rounded-xl text-xs font-medium hover:bg-[#B8935A] transition-colors"
                    >
                      Tambah
                    </button>
                  </div>
                </div>

                {/* Preset Gallery Picker (Villa Architecture + Scenery) */}
                {showPresetGallery && (
                  <div className="mt-3 pt-3 border-t border-neutral-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold text-neutral-700">
                        Pilih Contoh Foto Villa & Pemandangan Alam:
                      </p>
                      <span className="text-[10px] text-neutral-400">Klik untuk menambahkan</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto p-1">
                      {PRESET_VILLA_PHOTOS.map((preset, pIdx) => {
                        const isAlreadyAdded = formData.images.includes(preset.url);

                        return (
                          <div
                            key={pIdx}
                            onClick={() => handleAddPresetImage(preset.url)}
                            className={`relative rounded-xl overflow-hidden aspect-[16/10] cursor-pointer border-2 transition-all group ${
                              isAlreadyAdded
                                ? 'border-[#B8935A] ring-2 ring-[#B8935A]/30'
                                : 'border-transparent hover:border-neutral-400'
                            }`}
                          >
                            <img
                              src={preset.url}
                              alt={preset.title}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  '/images/villa_puncak_view_1790904213657.jpg';
                              }}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2 flex flex-col justify-end">
                              <span className="text-[10px] text-white font-medium line-clamp-1">
                                {preset.title}
                              </span>
                              <span className="text-[8px] text-[#D4AF37] font-mono">
                                {preset.category}
                              </span>
                            </div>

                            {isAlreadyAdded && (
                              <div className="absolute top-1.5 right-1.5 bg-[#B8935A] text-white p-0.5 rounded-full shadow">
                                <Check className="w-3 h-3" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Property & Name */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Pilih Properti Induk
                </label>
                <select
                  value={formData.propertyId}
                  onChange={(e) => setFormData({ ...formData, propertyId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.location})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Nama Unit
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Contoh: The Royal Highland Villa"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Nomor / Kode Unit
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.unitNumber}
                    onChange={(e) => setFormData({ ...formData, unitNumber: e.target.value })}
                    placeholder="Contoh: V-01"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Tarif per Malam (IDR)
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                  />
                  <p className="text-[10px] text-neutral-400 mt-0.5">Format: angka murni (e.g. 1850000)</p>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Status Operasional
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as UnitStatus })}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                  >
                    <option value="Available">Available (Tersedia)</option>
                    <option value="Occupied">Occupied (Ditempati)</option>
                    <option value="Maintenance">Maintenance (Perawatan)</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Kapasitas Tamu
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Kamar Tidur
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.bedrooms}
                    onChange={(e) => setFormData({ ...formData, bedrooms: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Kamar Mandi
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.bathrooms}
                    onChange={(e) => setFormData({ ...formData, bathrooms: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Deskripsi Unit
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ceritakan keistimewaan unit villa, pemandangan, dan interior..."
                  className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Amenities Unit (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={formData.amenities}
                  onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
                  placeholder="Private Pool, Free Breakfast, Wi-Fi 100Mbps, Bathtub"
                  className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-neutral-200 rounded-xl text-xs text-neutral-700 hover:bg-neutral-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-[#19201E] hover:bg-[#B8935A] disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSaving ? 'Menyimpan...' : 'Simpan Unit'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
