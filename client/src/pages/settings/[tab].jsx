// client/src/pages/settings/[tab].jsx
import { useEffect } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../contexts/AuthContexts';
import SettingsSidebar from '../../components/settings/SettingsSidebar';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Header from '../../components/layout/Header';
import { FiArrowLeft, FiLogOut } from 'react-icons/fi';
import LinkedAccounts from '../../components/settings/LinkedAccounts';
import Preferences from '../../components/settings/Preferences';
import SafetySettings from '../../components/settings/SafetySettings';
import NotificationSettings from '../../components/settings/NotificationSettings';

function SettingsPageLayout({ user, activeTab, onLogout, children }) {
  return (
    <>
      <Head>
        <title>Pengaturan | Artery Project</title>
      </Head>

      <div className="bg-gray-50 dark:bg-gray-950 min-h-screen pt-16 lg:pt-20 pb-24 md:pb-8 transition-colors">
        <Header />
        <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-6">
          <div className="flex items-center justify-between mb-4 lg:mb-6">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-2 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                aria-label="Kembali ke Beranda"
              >
                <FiArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Beranda</span>
              </Link>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Pengaturan</h1>
                <p className="hidden sm:block text-xs text-gray-500 dark:text-gray-400">
                  Kelola preferensi akun, keamanan, dan notifikasi
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
            >
              <FiLogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch lg:min-h-[calc(100vh-11.5rem)]">
            <aside className="lg:col-span-2">
              <SettingsSidebar active={activeTab} />
            </aside>

            <section className="lg:col-span-5 bg-white dark:bg-gray-900 p-5 sm:p-6 md:p-8 rounded-2xl border border-gray-200 dark:border-gray-800">
              {children}
            </section>

            <aside className="hidden lg:flex lg:col-span-5">
              <div className="relative w-full min-h-[280px] lg:min-h-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800 shadow-sm">
                <Image
                  src="/img/default-bg.jpg"
                  alt="Artery Visual Showcase"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 text-white space-y-2">
                  <span className="inline-block px-3 py-1 text-[11px] font-semibold tracking-wide uppercase rounded-full bg-white/20 backdrop-blur-sm">
                    Artery Studio
                  </span>
                  <h2 className="text-2xl font-bold leading-snug">
                    No Art, No Game, No Life.
                  </h2>
                  <p className="text-xs text-white/80">
                    Masuk sebagai <span className="font-semibold text-white">@{user?.username}</span>
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </>
  );
}

export default function DynamicSettingsPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { tab } = router.query;

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login?returnUrl=/settings/preferences');
    } else if (tab === 'profile') {
      router.replace('/settings/preferences');
    }
  }, [user, authLoading, tab, router]);

  if (authLoading || !user || !tab || tab === 'profile') {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50 dark:bg-gray-950">
        <LoadingSpinner />
      </div>
    );
  }

  const renderContent = () => {
    switch (tab) {
      case 'preferences':
        return <Preferences currentUser={user} />;
      case 'safety':
        return <SafetySettings currentUser={user} />;
      case 'notifications':
        return <NotificationSettings currentUser={user} />;
      case 'linked-accounts':
        return <LinkedAccounts currentUser={user} />;
      default:
        return (
          <div className="text-center py-10 space-y-2">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Halaman Pengaturan Tidak Ditemukan
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Silakan pilih menu pengaturan di samping.
            </p>
          </div>
        );
    }
  };

  return (
    <SettingsPageLayout user={user} activeTab={tab} onLogout={logout}>
      {renderContent()}
    </SettingsPageLayout>
  );
}
