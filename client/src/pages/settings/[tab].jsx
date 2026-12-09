// client/src/pages/settings/[tab].jsx
import { useEffect } from 'react';
import Head from 'next/head';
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

function SettingsPageLayout({ activeTab, onLogout, children }) {
  return (
    <>
      <Head>
        <title>Pengaturan | Artery Project</title>
      </Head>

      <div className="bg-gray-50 dark:bg-gray-950 min-h-screen pt-20 pb-24 md:pb-12 transition-colors">
        <Header />
        <main className="container mx-auto max-w-4xl px-4 py-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
                aria-label="Kembali ke Beranda"
              >
                <FiArrowLeft className="h-5 w-5 text-gray-800 dark:text-gray-200" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Pengaturan</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Kelola preferensi akun, keamanan, dan notifikasi
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
            >
              <FiLogOut className="h-4 w-4" />
              Logout
            </button>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <aside className="w-full lg:w-56 flex-shrink-0">
              <SettingsSidebar active={activeTab} />
            </aside>

            <section className="flex-1 w-full bg-white dark:bg-gray-900 p-6 md:p-8 rounded-2xl border border-gray-200 dark:border-gray-800 min-h-[400px]">
              {children}
            </section>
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
    <SettingsPageLayout activeTab={tab} onLogout={logout}>
      {renderContent()}
    </SettingsPageLayout>
  );
}
