import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiHome, FiMessageSquare, FiPlus, FiBell, FiUser } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContexts';

const HIDDEN_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'];

export default function MobileNav() {
  const router = useRouter();
  const { user } = useAuth();

  if (HIDDEN_ROUTES.some((prefix) => router.pathname.startsWith(prefix))) {
    return null;
  }

  const isActive = (path) => router.pathname === path;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      aria-label="Mobile Navigation"
    >
      <div className="flex items-center justify-around">
        <Link
          href="/"
          className={`flex flex-col items-center p-2 rounded-lg text-xs ${
            isActive('/') ? 'text-primary font-semibold' : 'text-gray-600 dark:text-gray-400'
          }`}
        >
          <FiHome className="h-5 w-5" />
          <span className="mt-0.5 text-[10px]">Beranda</span>
        </Link>

        <Link
          href={user ? '/messages' : '/login'}
          className={`flex flex-col items-center p-2 rounded-lg text-xs ${
            isActive('/messages') ? 'text-primary font-semibold' : 'text-gray-600 dark:text-gray-400'
          }`}
        >
          <FiMessageSquare className="h-5 w-5" />
          <span className="mt-0.5 text-[10px]">Pesan</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              router.push('/login');
            } else {
              router.push('/?create=1');
            }
          }}
          className="p-3 -mt-4 rounded-full bg-primary text-white shadow-lg hover:bg-primary-dark transition"
          aria-label="Buat Pin"
        >
          <FiPlus className="h-5 w-5" />
        </button>

        <Link
          href={user ? '/notifications' : '/login'}
          className={`flex flex-col items-center p-2 rounded-lg text-xs ${
            isActive('/notifications') ? 'text-primary font-semibold' : 'text-gray-600 dark:text-gray-400'
          }`}
        >
          <FiBell className="h-5 w-5" />
          <span className="mt-0.5 text-[10px]">Notifikasi</span>
        </Link>

        <Link
          href={user ? `/users/${user.id}` : '/login'}
          className={`flex flex-col items-center p-2 rounded-lg text-xs ${
            router.pathname.startsWith('/users') ? 'text-primary font-semibold' : 'text-gray-600 dark:text-gray-400'
          }`}
        >
          <FiUser className="h-5 w-5" />
          <span className="mt-0.5 text-[10px]">{user ? 'Profil' : 'Login'}</span>
        </Link>
      </div>
    </nav>
  );
}
