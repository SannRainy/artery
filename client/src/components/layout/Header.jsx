// client/src/components/layout/Header.jsx
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '../../contexts/AuthContexts';
import { useTheme } from '../../contexts/ThemeContext';
import api from '../../services/api';
import { FiPlus, FiBell, FiMessageSquare, FiChevronDown, FiLogOut, FiUser, FiSun, FiMoon, FiSettings } from 'react-icons/fi';
import { getImageUrl, getDefaultAvatarUrl } from '../../utils/helpers';

export default function Header({ onCreateClick }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;
    const fetchUnread = async () => {
      try {
        const { data } = await api.get('/notifications/unread-count');
        if (!cancelled) {
          setUnreadCount(data?.unreadCount || 0);
        }
      } catch {
        // ignore polling error
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user]);

  const avatarSrc = getImageUrl(user?.avatar_url || getDefaultAvatarUrl());

  return (
    <header className="fixed top-0 left-0 right-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-sm dark:border-b dark:border-gray-800 z-50 transition-colors">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <span className="ml-2 font-bold text-xl hidden sm:inline dark:text-white">Artery Project</span>
            </Link>
          </div>
          
          <div className="flex items-center space-x-2 sm:space-x-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 transition"
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              aria-label="Toggle Dark Mode"
            >
              {theme === 'dark' ? <FiSun className="text-xl" /> : <FiMoon className="text-xl" />}
            </button>
            {user && (
              <>
                <Link href="/notifications" className="relative p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 hidden sm:block" title="Notifikasi">
                  <FiBell className="text-gray-700 dark:text-gray-200 text-xl" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link href="/messages" className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 hidden sm:block" title="Pesan">
                  <FiMessageSquare className="text-gray-700 dark:text-gray-200 text-xl" />
                </Link>
                <button
                  onClick={onCreateClick}
                  className="p-2 rounded-full bg-primary text-white hover:bg-primary-dark"
                  title="Buat Pin Baru"
                >
                  <FiPlus className="text-xl" />
                </button>
                <div className="relative">
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
                    aria-expanded={isProfileOpen} aria-haspopup="true" aria-controls="profile-menu"
                  >
                    <div className="relative w-8 h-8 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700">
                      <Image src={avatarSrc} alt={user.username || 'User Avatar'} layout="fill" objectFit="cover" key={avatarSrc} />
                    </div>
                    <FiChevronDown className="ml-1 text-gray-600 dark:text-gray-300 h-4 w-4" />
                  </button>
                  {isProfileOpen && (
                    <div id="profile-menu" className="absolute right-0 mt-2 w-52 bg-white dark:bg-gray-900 rounded-xl shadow-lg py-1.5 z-50 border border-gray-200 dark:border-gray-800" role="menu">
                      <span className="block px-4 py-2 text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800 mb-1">
                        Login sebagai <strong className="block text-sm text-gray-900 dark:text-white">{user.username}</strong>
                      </span>
                      <Link href={`/users/${user.id}`} className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 w-full text-left" onClick={() => setIsProfileOpen(false)} role="menuitem">
                        <FiUser className="mr-2.5 h-4 w-4" /> Profil Saya
                      </Link>
                      <Link href="/settings/preferences" className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 w-full text-left" onClick={() => setIsProfileOpen(false)} role="menuitem">
                        <FiSettings className="mr-2.5 h-4 w-4" /> Pengaturan
                      </Link>
                      <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                      <button onClick={() => { logout(); setIsProfileOpen(false); }} className="flex items-center w-full px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-left" role="menuitem">
                        <FiLogOut className="mr-2.5 h-4 w-4" /> Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
            {!user && (
              <div className="flex items-center space-x-2">
                <Link href="/login" className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-primary">
                  Login
                </Link>
                <Link href="/register" className="px-3 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-dark">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}