import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { OwnerInvitation, AuditLog } from '../../types';
import { getAuditLogs, syncInvitationsFromServer, syncAuditLogsFromServer } from '../../services/invitationService';
import {
  UserPlus,
  ShieldCheck,
  Mail,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  Search,
  Filter,
  Plus,
  Trash2,
  ShieldAlert,
  Calendar,
  Lock,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';

export const OwnerInvitations: React.FC = () => {
  const { user, getInvitations, createInvitation, revokeInvitation } = useAuth();

  const [invitations, setInvitations] = useState<OwnerInvitation[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isLoadingList, setIsLoadingList] = useState(false);

  // Toast Notification
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [expiryHours, setExpiryHours] = useState(24);
  const [inviteNotes, setInviteNotes] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Result state after invitation creation
  const [createdResult, setCreatedResult] = useState<{
    inviteUrl: string;
    rawToken: string;
    email: string;
    expiresAt: string;
  } | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);

  // Revoke Confirmation Modal State (NO window.confirm!)
  const [revokeTarget, setRevokeTarget] = useState<OwnerInvitation | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const loadData = useCallback(async () => {
    setIsLoadingList(true);
    try {
      const token = user ? `mock-jwt-token-${user.role.toLowerCase()}-${user.id}` : localStorage.getItem('villare_auth_token');
      const [synced, logs] = await Promise.all([
        syncInvitationsFromServer(token),
        syncAuditLogsFromServer(token),
      ]);
      setInvitations(synced);
      setAuditLogs(logs);
    } catch {
      setInvitations(getInvitations());
      setAuditLogs(getAuditLogs());
    } finally {
      setIsLoadingList(false);
    }
  }, [user, getInvitations]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenModal = () => {
    setInviteEmail('');
    setExpiryHours(24);
    setInviteNotes('');
    setModalError(null);
    setCreatedResult(null);
    setCopiedLink(false);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCreatedResult(null);
    loadData();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setModalLoading(true);

    try {
      const res = await createInvitation(inviteEmail, expiryHours, inviteNotes);
      setModalLoading(false);

      if (res.success && res.inviteUrl && res.rawToken && res.invitation) {
        setCreatedResult({
          inviteUrl: res.inviteUrl,
          rawToken: res.rawToken,
          email: res.invitation.email,
          expiresAt: res.invitation.expiresAt,
        });
        showToast('success', `Undangan untuk ${res.invitation.email} berhasil dibuat!`);
        await loadData();
      } else {
        setModalError(res.error || 'Gagal membuat undangan.');
      }
    } catch {
      setModalLoading(false);
      setModalError('Terjadi kesalahan saat memproses undangan.');
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Open Revoke Modal
  const promptRevoke = (inv: OwnerInvitation) => {
    setRevokeTarget(inv);
    setRevokeError(null);
  };

  // Execute Revoke after user clicks confirmation button
  const executeRevoke = async () => {
    if (!revokeTarget) return;

    setIsRevoking(true);
    setRevokeError(null);

    try {
      const res = await revokeInvitation(revokeTarget.id);
      setIsRevoking(false);

      if (res.success) {
        showToast('success', `Undangan untuk ${revokeTarget.email} berhasil dicabut.`);
        setRevokeTarget(null);
        await loadData();
      } else {
        setRevokeError(res.error || 'Gagal mencabut undangan.');
      }
    } catch {
      setIsRevoking(false);
      setRevokeError('Terjadi kesalahan koneksi saat mencabut undangan.');
    }
  };

  // Metrics
  const totalCount = invitations.length;
  const pendingCount = invitations.filter((i) => i.status === 'PENDING').length;
  const acceptedCount = invitations.filter((i) => i.status === 'ACCEPTED').length;
  const revokedCount = invitations.filter((i) => i.status === 'REVOKED' || i.status === 'EXPIRED').length;

  // Filtered
  const filtered = invitations.filter((inv) => {
    const matchesSearch =
      inv.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.notes && inv.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'ALL' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 shadow-lg transition-all animate-in fade-in slide-in-from-top-2 ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-neutral-400 hover:text-neutral-700 text-xs font-semibold px-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAE8E2]">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#B8935A]" />
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#19201E]">
              Otorisasi & Undangan Owner
            </h1>
          </div>
          <p className="text-xs text-neutral-500 mt-1 max-w-2xl leading-relaxed">
            Sistem registrasi privat berbasis undangan. Hanya pengelola terotorisasi yang dapat
            menerbitkan dan mengelola token undangan untuk calon mitra Owner.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={isLoadingList}
            className="p-2.5 bg-white hover:bg-neutral-50 text-neutral-600 border border-[#EAE8E2] rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
            title="Segarkan Data Server"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingList ? 'animate-spin text-[#B8935A]' : ''}`} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>

          <button
            onClick={handleOpenModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold tracking-wider uppercase transition-all shadow-md shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#B8935A]" />
            <span>Buat Undangan Owner</span>
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-[#EAE8E2] shadow-xs">
          <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Total Undangan</p>
          <p className="text-2xl font-serif font-bold text-[#19201E] mt-1 font-mono">{totalCount}</p>
          <span className="text-[10px] text-neutral-500 mt-0.5 block">Tercatat di server backend</span>
        </div>

        <div className="p-5 bg-amber-50/70 rounded-2xl border border-amber-200/80 shadow-xs">
          <p className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">Menunggu Aktivasi</p>
          <p className="text-2xl font-serif font-bold text-amber-900 mt-1 font-mono">{pendingCount}</p>
          <span className="text-[10px] text-amber-600 mt-0.5 block">Token aktif & valid (UTC)</span>
        </div>

        <div className="p-5 bg-emerald-50/70 rounded-2xl border border-emerald-200/80 shadow-xs">
          <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Berhasil Diaktivasi</p>
          <p className="text-2xl font-serif font-bold text-emerald-900 mt-1 font-mono">{acceptedCount}</p>
          <span className="text-[10px] text-emerald-600 mt-0.5 block">Akun Owner aktif</span>
        </div>

        <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200 shadow-xs">
          <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Dicabut / Kedaluwarsa</p>
          <p className="text-2xl font-serif font-bold text-neutral-700 mt-1 font-mono">{revokedCount}</p>
          <span className="text-[10px] text-neutral-500 mt-0.5 block">Token hangus / tidak aktif</span>
        </div>
      </div>

      {/* Security Governance Notice */}
      <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE8E2] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-white border border-[#EAE8E2] text-[#B8935A] shrink-0 mt-0.5">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[#19201E]">Kebijakan Keamanan Zero Public Owner Registration</h4>
            <p className="text-[11px] text-neutral-500 mt-0.5 max-w-2xl leading-relaxed">
              Masa berlaku undangan dihitung secara konsisten menggunakan waktu server UTC (standar 24 jam).
              Pencabutan undangan (Revoke) langsung berlaku secara realtime pada database server dan menolak tautan seketika.
            </p>
          </div>
        </div>
        <div className="text-[11px] text-neutral-400 font-mono shrink-0">
          Backend Authorizer Active
        </div>
      </div>

      {/* Invitations Table Card */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden">
        {/* Table Controls */}
        <div className="p-5 border-b border-[#EAE8E2] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari email penerima atau catatan..."
              className="w-full pl-9 pr-3 py-2 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs text-neutral-900 focus:outline-none focus:border-[#B8935A]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-neutral-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs text-neutral-700 focus:outline-none focus:border-[#B8935A]"
            >
              <option value="ALL">Semua Status</option>
              <option value="PENDING">Menunggu Aktivasi (Pending)</option>
              <option value="ACCEPTED">Sudah Digunakan (Accepted)</option>
              <option value="REVOKED">Dicabut (Revoked)</option>
              <option value="EXPIRED">Kedaluwarsa (Expired)</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-neutral-500 font-semibold uppercase text-[10px] tracking-wider border-b border-[#EAE8E2]">
              <tr>
                <th className="px-5 py-3.5">Email Penerima</th>
                <th className="px-5 py-3.5">Peran Diberikan</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Dibuat Pada (WIB / UTC)</th>
                <th className="px-5 py-3.5">Masa Berlaku (Expires At)</th>
                <th className="px-5 py-3.5 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-neutral-400 text-xs">
                    {isLoadingList ? 'Memuat data undangan dari server...' : 'Belum ada data undangan Owner yang sesuai dengan filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => {
                  const isPending = inv.status === 'PENDING';
                  const isAccepted = inv.status === 'ACCEPTED';
                  const isRevoked = inv.status === 'REVOKED';
                  const isExpired = inv.status === 'EXPIRED';

                  return (
                    <tr key={inv.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-[#19201E] flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-neutral-400" />
                          <span>{inv.email}</span>
                        </div>
                        {inv.notes && (
                          <p className="text-[11px] text-neutral-500 mt-0.5 line-clamp-1 italic">
                            {inv.notes}
                          </p>
                        )}
                        <span className="text-[9px] text-neutral-400 font-mono mt-0.5 block">
                          Hash: {inv.tokenHash ? inv.tokenHash.substring(0, 16) + '...' : '-'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-neutral-100 text-[#19201E] font-semibold text-[10px]">
                          <ShieldCheck className="w-3 h-3 text-[#B8935A]" />
                          OWNER
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {isPending && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100/80 text-amber-800 text-[10px] font-semibold">
                            <Clock className="w-3 h-3" />
                            Pending
                          </span>
                        )}
                        {isAccepted && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100/80 text-emerald-800 text-[10px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Accepted
                          </span>
                        )}
                        {isRevoked && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100/80 text-rose-800 text-[10px] font-semibold">
                            <XCircle className="w-3 h-3" />
                            Revoked
                          </span>
                        )}
                        {isExpired && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-200 text-neutral-700 text-[10px] font-semibold">
                            <AlertCircle className="w-3 h-3" />
                            Expired
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-neutral-600 font-mono text-[11px]">
                        <div>{new Date(inv.createdAt).toLocaleDateString('id-ID')}</div>
                        <span className="text-[10px] text-neutral-400">
                          {new Date(inv.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-neutral-600 font-mono text-[11px]">
                        <div>{new Date(inv.expiresAt).toLocaleDateString('id-ID')}</div>
                        <span className="text-[10px] text-neutral-400">
                          {new Date(inv.expiresAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        {isPending ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => promptRevoke(inv)}
                              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/60 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                              title="Cabut Undangan"
                            >
                              Cabut Undangan
                            </button>
                          </div>
                        ) : isAccepted ? (
                          <span className="text-[11px] text-emerald-600 font-medium">
                            Digunakan ({inv.usedAt ? new Date(inv.usedAt).toLocaleDateString('id-ID') : '-'})
                          </span>
                        ) : isRevoked ? (
                          <span className="text-[11px] text-rose-600 font-medium">
                            Dicabut ({inv.revokedAt ? new Date(inv.revokedAt).toLocaleDateString('id-ID') : '-'})
                          </span>
                        ) : (
                          <span className="text-[11px] text-neutral-400 italic">Kedaluwarsa</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Audit Log Preview */}
      <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#19201E]">
              Audit Log Autentikasi & Otorisasi
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Riwayat jejak audit setiap penerbitan, pencabutan, dan penerimaan undangan Owner.
            </p>
          </div>
          <span className="text-xs text-neutral-400 font-mono">
            {auditLogs.length} Aktivitas Tercatat
          </span>
        </div>

        <div className="divide-y divide-neutral-100 max-h-64 overflow-y-auto pr-2">
          {auditLogs.slice(0, 8).map((log) => (
            <div key={log.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
              <div>
                <span className="font-semibold text-[#19201E]">{log.action}</span>
                <span className="text-neutral-400 mx-2">·</span>
                <span className="text-neutral-600">{log.user}</span>
                <p className="text-[11px] text-neutral-500 mt-0.5">{log.details}</p>
              </div>
              <span className="text-[10px] text-neutral-400 font-mono shrink-0">
                {new Date(log.timestamp).toLocaleString('id-ID')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Revoke Confirmation Modal (Replacing window.confirm) */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-3xl border border-[#EAE8E2] shadow-2xl p-6 sm:p-7 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-rose-600 pb-2 border-b border-neutral-100">
              <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#19201E]">
                  Revoke this invitation?
                </h3>
                <p className="text-[11px] text-neutral-500">Konfirmasi pencabutan token undangan Owner</p>
              </div>
            </div>

            <div className="text-xs text-neutral-600 space-y-2 leading-relaxed">
              <p>
                The recipient (<strong className="text-neutral-900 font-semibold">{revokeTarget.email}</strong>) will no longer be able to use this invitation link.
              </p>
              <div className="bg-[#FAF8F5] p-3 rounded-xl border border-[#EAE8E2] text-[11px] text-neutral-500">
                Tindakan ini permanen. Token akan langsung dibatalkan pada database server dan tautan tidak dapat diaktifkan kembali.
              </div>
            </div>

            {revokeError && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
                {revokeError}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isRevoking}
                onClick={() => setRevokeTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRevoking}
                onClick={executeRevoke}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow-sm"
              >
                {isRevoking ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Revoking...</span>
                  </>
                ) : (
                  <span>Revoke Invitation</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Invitation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-3xl border border-[#EAE8E2] shadow-2xl p-6 sm:p-8 space-y-6">
            {!createdResult ? (
              <>
                <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#B8935A]" />
                    <h3 className="font-serif text-lg font-semibold text-[#19201E]">
                      Terbitkan Undangan Owner
                    </h3>
                  </div>
                  <button
                    onClick={handleCloseModal}
                    className="p-1 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {modalError && (
                  <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
                    {modalError}
                  </div>
                )}

                <form onSubmit={handleCreateSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Alamat Email Penerima Undangan
                    </label>
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="owner.baru@example.com"
                      className="w-full px-3.5 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                    />
                    <p className="text-[10px] text-neutral-400 mt-1">
                      Akun Owner hanya dapat dibuat dengan email persis yang ditentukan di sini.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Masa Berlaku Token Undangan
                    </label>
                    <select
                      value={expiryHours}
                      onChange={(e) => setExpiryHours(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                    >
                      <option value={24}>24 Jam (Standar UTC Rekomendasi)</option>
                      <option value={48}>48 Jam (2 Hari)</option>
                      <option value={168}>7 Hari (1 Minggu)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Catatan Internal / Nama Properti (Opsional)
                    </label>
                    <input
                      type="text"
                      value={inviteNotes}
                      onChange={(e) => setInviteNotes(e.target.value)}
                      placeholder="Contoh: Mitra Pengelola Villa Sentul Cliffside"
                      className="w-full px-3.5 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="px-4 py-2.5 rounded-xl text-xs font-semibold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={modalLoading}
                      className="px-5 py-2.5 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-2"
                    >
                      {modalLoading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Menerbitkan...</span>
                        </>
                      ) : (
                        <span>Terbitkan Undangan</span>
                      )}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              /* Success Dialog displaying the secure one-time invite URL */
              <div className="space-y-5 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>

                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#19201E]">
                    Undangan Berhasil Diterbitkan!
                  </h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    Token acak 32-byte aman telah dihasilkan dan tersimpan di server.
                  </p>
                </div>

                <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#EAE8E2] text-left space-y-2">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                    Tautan Pendaftaran Mitra Owner:
                  </span>
                  <div className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-neutral-200">
                    <input
                      type="text"
                      readOnly
                      value={createdResult.inviteUrl}
                      className="w-full text-xs font-mono text-neutral-700 bg-transparent focus:outline-none"
                    />
                    <button
                      onClick={() => handleCopy(createdResult.inviteUrl)}
                      className="p-1.5 bg-[#FAF8F5] hover:bg-[#F0EEE6] rounded-lg text-neutral-600 transition-colors shrink-0 cursor-pointer"
                      title="Salin Tautan"
                    >
                      {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Berlaku untuk email: <strong>{createdResult.email}</strong> hingga{' '}
                    <strong>{new Date(createdResult.expiresAt).toLocaleString('id-ID')}</strong>.
                  </p>
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-left text-xs text-amber-800 space-y-1">
                  <p className="font-semibold text-amber-900">Salurkan Tautan ke Calon Mitra:</p>
                  <p className="text-[11px] leading-relaxed">
                    Kirimkan tautan di atas secara langsung ke mitra Owner atau uji coba langsung di browser.
                    Tautan akan valid selama 24 jam penuh dari sekarang.
                  </p>
                </div>

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => handleCopy(createdResult.inviteUrl)}
                    className="flex-1 py-2.5 px-4 bg-[#B8935A] hover:bg-[#A3814D] text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? 'Tersalin ke Clipboard!' : 'Salin Tautan Undangan'}</span>
                  </button>

                  <a
                    href={createdResult.inviteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Uji Coba Link</span>
                  </a>
                </div>

                <button
                  onClick={handleCloseModal}
                  className="w-full text-xs text-neutral-400 hover:text-neutral-600 pt-2 cursor-pointer"
                >
                  Tutup Dialog
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
