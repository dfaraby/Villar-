import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useVilla } from '../../context/VillaContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';
import {
  Bell,
  CheckCircle2,
  CalendarCheck,
  CreditCard,
  Building,
  ArrowLeft,
  CheckCheck,
  Shield,
  Layers,
} from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const { notifications, markNotificationAsRead } = useVilla();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');

  const safeNotifications = Array.isArray(notifications)
    ? notifications.filter((n) => Boolean(n && typeof n === 'object'))
    : [];

  const filteredNotifications = safeNotifications.filter((notif) => {
    if (filter === 'unread') return !notif.read;
    if (filter === 'read') return notif.read;
    return true;
  });

  const unreadCount = safeNotifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    safeNotifications.forEach((n) => {
      if (!n.read) markNotificationAsRead(n.id);
    });
  };

  const getIcon = (type: unknown) => {
    switch ((typeof type === 'string' ? type : '').toLowerCase()) {
      case 'booking':
        return <CalendarCheck className="w-4 h-4 text-[#B8935A]" />;
      case 'payment':
        return <CreditCard className="w-4 h-4 text-emerald-600" />;
      case 'property':
        return <Building className="w-4 h-4 text-blue-600" />;
      case 'unit':
        return <Layers className="w-4 h-4 text-purple-600" />;
      default:
        return <Bell className="w-4 h-4 text-[#B8935A]" />;
    }
  };

  const backLink = user?.role === 'OWNER' ? '/owner/dashboard' : '/guest/dashboard';

  return (
    <div className="min-h-screen bg-[#FBFBFA] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to={backLink}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Dashboard {user?.role === 'OWNER' ? 'Owner' : 'Guest'}</span>
            </Link>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#19201E] flex items-center gap-2.5">
              <span>Pusat Notifikasi</span>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 text-xs font-sans font-bold bg-[#B8935A] text-white rounded-full">
                  {unreadCount} baru
                </span>
              )}
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Pembaruan status reservasi, konfirmasi pembayaran, dan aktivitas operasional villa Villaré.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="self-start sm:self-auto px-4 py-2 bg-white border border-[#DDD7CC] hover:bg-[#FAF8F5] text-xs font-semibold text-neutral-800 rounded-xl flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <CheckCheck className="w-4 h-4 text-emerald-600" />
              <span>Tandai Semua Dibaca</span>
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 p-1 bg-[#F5F4F0] rounded-xl border border-[#EAE8E2] w-fit">
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filter === 'all'
                ? 'bg-white text-[#19201E] shadow-sm'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Semua ({safeNotifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filter === 'unread'
                ? 'bg-white text-[#19201E] shadow-sm'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Belum Dibaca ({unreadCount})
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filter === 'read'
                ? 'bg-white text-[#19201E] shadow-sm'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Sudah Dibaca ({safeNotifications.length - unreadCount})
          </button>
        </div>

        {/* Notification List */}
        <div className="bg-white rounded-3xl border border-[#EAE8E2] shadow-sm overflow-hidden divide-y divide-neutral-100">
          {filteredNotifications.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Bell className="w-8 h-8 text-neutral-300 mx-auto" />
              <p className="font-serif text-base text-neutral-700">Tidak ada notifikasi</p>
              <p className="text-xs text-neutral-400">
                {filter === 'unread'
                  ? 'Semua notifikasi Anda sudah dibaca.'
                  : 'Pemberitahuan terkait aktivitas reservasi akan muncul di sini.'}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => {
                  if (!notif.read) markNotificationAsRead(notif.id);
                  if (notif.link) navigate(notif.link);
                }}
                className={`p-4 sm:p-5 flex items-start gap-4 transition-colors cursor-pointer hover:bg-neutral-50/80 ${
                  !notif.read ? 'bg-[#FAF8F5]/80' : ''
                }`}
              >
                <div className="p-2.5 rounded-xl bg-white border border-[#EAE8E2] shadow-xs shrink-0 mt-0.5">
                  {getIcon(notif.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-xs ${!notif.read ? 'font-bold text-neutral-900' : 'font-medium text-neutral-700'}`}>
                      {notif.title}
                    </p>
                    <span className="text-[10px] text-neutral-400 font-mono shrink-0">
                      {formatDate(notif.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-1 leading-relaxed">{notif.message}</p>

                  <div className="mt-2.5 flex items-center gap-3">
                    {notif.link && (
                      <span className="text-[11px] font-semibold text-[#B8935A] hover:underline inline-flex items-center gap-1">
                        <span>Lihat Detail</span>
                        <span>→</span>
                      </span>
                    )}

                    {!notif.read && (
                      <span className="inline-block px-2 py-0.5 text-[9px] font-bold uppercase rounded-full bg-[#B8935A]/10 text-[#8C734B]">
                        Baru
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
