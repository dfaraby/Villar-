import React, { useState } from 'react';
import { useVilla } from '../../context/VillaContext';
import { Property, PropertyStatus } from '../../types';
import { Plus, Edit2, Trash2, Search, MapPin, X, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export const OwnerProperties: React.FC = () => {
  const { properties, addProperty, updateProperty, deleteProperty } = useVilla();

  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    location: 'Puncak, Bogor',
    address: '',
    latitude: -6.6987,
    longitude: 106.9782,
    facilities: 'Heated Pool, Wi-Fi 100Mbps, Butler 24/7, Private BBQ',
    rules: 'Check-in 14:00, Check-out 12:00, Quiet hours 22:00',
    images: '/images/hero_bogor_luxury_villa_1790733690294.jpg',
    status: 'Active' as PropertyStatus,
  });

  const filtered = properties.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openCreateModal = () => {
    setEditingProperty(null);
    setFormData({
      name: '',
      description: '',
      location: 'Puncak, Bogor',
      address: '',
      latitude: -6.6987,
      longitude: 106.9782,
      facilities: 'Heated Pool, Wi-Fi, Private BBQ, Firepit Lounge',
      rules: 'Check-in 14:00, Check-out 12:00',
      images: '/images/hero_bogor_luxury_villa_1790733690294.jpg',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEditModal = (prop: Property) => {
    setEditingProperty(prop);
    setFormData({
      name: prop.name,
      description: prop.description,
      location: prop.location,
      address: prop.address,
      latitude: prop.latitude,
      longitude: prop.longitude,
      facilities: prop.facilities.join(', '),
      rules: prop.rules.join(', '),
      images: prop.images.join(', '),
      status: prop.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveFeedback(null);
    setIsSaving(true);

    const facilitiesArray = formData.facilities.split(',').map((f) => f.trim()).filter(Boolean);
    const rulesArray = formData.rules.split(',').map((r) => r.trim()).filter(Boolean);
    let imagesArray = formData.images.split(',').map((i) => i.trim()).filter(Boolean);

    if (imagesArray.length === 0) {
      if (editingProperty && editingProperty.images && editingProperty.images.length > 0) {
        imagesArray = editingProperty.images;
      } else {
        imagesArray = ['/images/villa_puncak_view_1790904213657.jpg'];
      }
    }

    const res = editingProperty
      ? await updateProperty(editingProperty.id, {
          name: formData.name,
          description: formData.description,
          location: formData.location,
          address: formData.address,
          latitude: Number(formData.latitude),
          longitude: Number(formData.longitude),
          facilities: facilitiesArray,
          rules: rulesArray,
          images: imagesArray,
          status: formData.status,
        })
      : await addProperty({
          name: formData.name,
          description: formData.description,
          location: formData.location,
          address: formData.address,
          latitude: Number(formData.latitude),
          longitude: Number(formData.longitude),
          facilities: facilitiesArray,
          rules: rulesArray,
          images: imagesArray,
          status: formData.status,
        });

    setIsSaving(false);
    setModalOpen(false);
    if (res.success) {
      setSaveFeedback({
        type: 'success',
        message: `Properti "${formData.name}" berhasil disimpan dan disinkronkan ke database.`,
      });
    } else {
      setSaveFeedback({
        type: 'error',
        message: res.error || 'Gagal menyinkronkan properti ke database.',
      });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Yakin ingin menghapus properti "${name}"?`)) {
      setSaveFeedback(null);
      const res = await deleteProperty(id);
      if (res.success) {
        setSaveFeedback({
          type: 'success',
          message: `Properti "${name}" berhasil dihapus dari database.`,
        });
      } else {
        setSaveFeedback({
          type: 'error',
          message: res.error || 'Gagal menghapus properti dari database.',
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
            Manajemen Properti Villa
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Kelola data properti, lokasi, alamat, fasilitas, dan tata tertib.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-medium rounded-xl flex items-center gap-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Properti Baru</span>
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

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE8E2] shadow-sm flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari berdasarkan nama properti atau area..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
          />
        </div>
        <span className="text-xs text-neutral-500 hidden sm:inline">
          Total: <strong className="text-neutral-800">{properties.length}</strong> Properti
        </span>
      </div>

      {/* Property Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((prop) => (
          <div
            key={prop.id}
            className="bg-white rounded-3xl border border-[#EAE8E2] overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div>
              <div className="relative aspect-[16/10] overflow-hidden bg-neutral-100">
                <img
                  src={prop.images[0] || '/images/hero_bogor_luxury_villa_1790733690294.jpg'}
                  alt={prop.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-0.5 rounded text-[11px] font-semibold text-neutral-800 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#B8935A]" />
                  <span>{prop.location}</span>
                </div>
                <div className="absolute top-3 right-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                    prop.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-neutral-200 text-neutral-700'
                  }`}>
                    {prop.status}
                  </span>
                </div>
              </div>

              <div className="p-5">
                <h3 className="font-serif text-lg font-medium text-[#19201E] line-clamp-1 mb-1">
                  {prop.name}
                </h3>
                <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed mb-3">
                  {prop.description}
                </p>

                <div className="text-[11px] text-neutral-400 space-y-1">
                  <p className="truncate"><strong>Alamat:</strong> {prop.address}</p>
                  <p><strong>Fasilitas:</strong> {prop.facilities.slice(0, 3).join(', ')}...</p>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-100 bg-[#FAF9F6] flex items-center justify-between">
              <span className="text-xs text-neutral-500">ID: {prop.id}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openEditModal(prop)}
                  className="p-1.5 bg-white border border-[#EAE8E2] rounded-lg text-neutral-600 hover:text-neutral-900 transition-colors"
                  title="Edit Properti"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(prop.id, prop.name)}
                  className="p-1.5 bg-white border border-[#EAE8E2] rounded-lg text-rose-500 hover:text-rose-700 transition-colors"
                  title="Hapus Properti"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
              <h3 className="font-serif text-xl font-semibold text-neutral-900">
                {editingProperty ? 'Edit Data Properti' : 'Tambah Properti Baru'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-6">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Nama Properti
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Villaré Puncak Tea Sanctuary"
                  className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Wilayah / Lokasi di Bogor
                  </label>
                  <select
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                  >
                    <option value="Puncak, Bogor">Puncak, Bogor</option>
                    <option value="Cisarua, Bogor">Cisarua, Bogor</option>
                    <option value="Sentul, Bogor">Sentul, Bogor</option>
                    <option value="Megamendung, Bogor">Megamendung, Bogor</option>
                    <option value="Ciawi, Bogor">Ciawi, Bogor</option>
                    <option value="Babakan Madang, Bogor">Babakan Madang, Bogor</option>
                    <option value="Tamansari, Bogor">Tamansari, Bogor</option>
                    <option value="Citeureup, Bogor">Citeureup, Bogor</option>
                    <option value="Sukaraja, Bogor">Sukaraja, Bogor</option>
                    <option value="Ciomas, Bogor">Ciomas, Bogor</option>
                    <option value="Dramaga, Bogor">Dramaga, Bogor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Status Operasional
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as PropertyStatus })}
                    className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                  >
                    <option value="Active">Active (Aktif)</option>
                    <option value="Draft">Draft (Konsep)</option>
                    <option value="Inactive">Inactive (Non-aktif)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Alamat Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Jl. Raya Puncak Km 88, Bogor"
                  className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Deskripsi Properti
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Fasilitas Utama (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={formData.facilities}
                  onChange={(e) => setFormData({ ...formData, facilities: e.target.value })}
                  placeholder="Infinity Pool, Heated Water, Butler 24/7, Wi-Fi"
                  className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Tata Tertib (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={formData.rules}
                  onChange={(e) => setFormData({ ...formData, rules: e.target.value })}
                  placeholder="Check-in 14:00, Check-out 12:00, Dilarang merokok"
                  className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Foto Properti (URL dipisahkan koma)
                </label>
                <input
                  type="text"
                  value={formData.images}
                  onChange={(e) => setFormData({ ...formData, images: e.target.value })}
                  placeholder="/images/hero_bogor_luxury_villa_1790733690294.jpg, /images/dest_puncak_tea_1790733733540.jpg"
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
                  className="px-5 py-2 bg-[#19201E] hover:bg-[#B8935A] disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSaving ? 'Menyimpan...' : 'Simpan Properti'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
