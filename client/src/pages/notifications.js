// client/src/pages/notifications.js
import { useState, useEffect, useCallback, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '../contexts/AuthContexts';
import { getNotifications, markNotificationsAsRead } from '../services/notifications';
import { formatDate, getImageUrl } from '../utils/helpers';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Header from '../components/layout/Header';
import { BellIcon as BellOutlineIcon, ArrowLeftIcon, CheckIcon } from '@heroicons/react/24/outline';
import { UserGroupIcon, HeartIcon, ChatBubbleBottomCenterTextIcon, MegaphoneIcon } from '@heroicons/react/24/solid';

const NotificationBadgeIcon = ({ type }) => {
  const iconClass = 'h-3.5 w-3.5 text-white';
  switch (type) {
    case 'follow':
      return <span className="p-1.5 bg-blue-500 rounded-full ring-2 ring-white dark:ring-gray-900"><UserGroupIcon className={iconClass} /></span>;
    case 'like':
      return <span className="p-1.5 bg-red-500 rounded-full ring-2 ring-white dark:ring-gray-900"><HeartIcon className={iconClass} /></span>;
    case 'comment':
      return <span className="p-1.5 bg-green-500 rounded-full ring-2 ring-white dark:ring-gray-900"><ChatBubbleBottomCenterTextIcon className={iconClass} /></span>;
    case 'reply':
      return <span className="p-1.5 bg-indigo-500 rounded-full ring-2 ring-white dark:ring-gray-900"><ChatBubbleBottomCenterTextIcon className={iconClass} /></span>;
    case 'repost':
      return <span className="p-1.5 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-gray-900"><MegaphoneIcon className={iconClass} /></span>;
    default:
      return <span className="p-1.5 bg-gray-500 rounded-full ring-2 ring-white dark:ring-gray-900"><BellOutlineIcon className={iconClass} /></span>;
  }
};

const NotificationItem = ({ notif }) => {
  let message = 'memberi notifikasi baru.';
  let link = '/';

  switch (notif.type) {
    case 'follow':
      message = 'mulai mengikuti Anda.';
      link = `/users/${notif.actorId}`;
      break;
    case 'like':
      message = 'menyukai pin Anda.';
      link = `/pins/${notif.entity_id}`;
      break;
    case 'comment':
      message = 'mengomentari pin Anda.';
      link = `/pins/${notif.entity_id}`;
      break;
    case 'reply':
      message = 'membalas komentar Anda.';
      link = `/pins/${notif.entity_id}`;
      break;
    case 'repost':
      message = 'me-repost pin Anda.';
      link = `/pins/${notif.entity_id}`;
      break;
    default:
      break;
  }

  const actorAvatarSrc = getImageUrl(notif.actorAvatar, '/img/default-avatar.png');
  const pinThumbnailSrc = notif.pinThumbnail ? getImageUrl(notif.pinThumbnail) : null;

  return (
    <Link
      href={link}
      className={`flex items-center justify-between px-4 py-3.5 gap-3 transition-colors ${
        notif.is_read
          ? 'hover:bg-gray-50 dark:hover:bg-gray-800/60'
          : 'bg-red-50/50 dark:bg-red-950/20 hover:bg-red-50 dark:hover:bg-red-950/30'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="relative flex-shrink-0">
          <div className="relative w-11 h-11 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
            <Image src={actorAvatarSrc} fill sizes="44px" className="object-cover" alt={notif.actorUsername} />
          </div>
          <div className="absolute -bottom-1 -right-1">
            <NotificationBadgeIcon type={notif.type} />
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-sm text-gray-800 dark:text-gray-100 leading-snug">
            <span className="font-semibold">{notif.actorUsername}</span>{' '}
            <span className="text-gray-600 dark:text-gray-300">{message}</span>
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{formatDate(notif.created_at)}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 flex-shrink-0">
        {!notif.is_read && <span className="w-2 h-2 rounded-full bg-primary" />}
        {notif.type !== 'follow' && pinThumbnailSrc && (
          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <Image src={pinThumbnailSrc} fill sizes="48px" className="object-cover" alt="Pin thumbnail" />
          </div>
        )}
      </div>
    </Link>
  );
};

export default function NotificationsPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const markAsRead = useCallback(async () => {
    const hasUnread = notifications.some((n) => !n.is_read);
    if (!hasUnread) return;
    try {
      await markNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      console.error('Gagal menandai notifikasi:', err);
    }
  }, [notifications]);

  useEffect(() => {
    if (isAuthenticated) {
      setLoading(true);
      getNotifications()
        .then((data) => setNotifications(Array.isArray(data) ? data : []))
        .catch((err) => console.error('Gagal memuat notifikasi:', err))
        .finally(() => setLoading(false));
    }
  }, [isAuthenticated]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const visibleNotifications = useMemo(
    () => (filter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications),
    [notifications, filter]
  );

  if (authLoading || !isAuthenticated) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-950 min-h-screen transition-colors">
      <Header />
      <Head>
        <title>Aktivitas & Notifikasi | Artery Project</title>
      </Head>

      <main className="container mx-auto max-w-2xl px-4 pt-24 pb-24 md:pb-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
              aria-label="Kembali ke beranda"
            >
              <ArrowLeftIcon className="h-5 w-5 text-gray-800 dark:text-gray-200" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Aktivitas</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Interaksi terbaru pada pin dan profil Anda
              </p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAsRead}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:bg-primary/10 px-3 py-1.5 rounded-full transition"
            >
              <CheckIcon className="h-4 w-4" />
              Tandai dibaca
            </button>
          )}
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 dark:border-gray-800">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                filter === 'all'
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                filter === 'unread'
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              Belum Dibaca
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-primary text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {loading ? (
            <div className="p-10 flex justify-center">
              <LoadingSpinner />
            </div>
          ) : visibleNotifications.length > 0 ? (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {visibleNotifications.map((notif) => (
                <NotificationItem key={notif.id} notif={notif} />
              ))}
            </div>
          ) : (
            <div className="text-center py-14 px-6">
              <BellOutlineIcon className="h-10 w-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {filter === 'unread' ? 'Semua notifikasi sudah dibaca.' : 'Belum ada aktivitas terbaru.'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Like, komentar, repost, dan pengikut baru akan muncul di sini.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
