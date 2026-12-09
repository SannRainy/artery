// client/src/pages/settings/[tab].jsx

import { useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../contexts/AuthContexts';

// Import komponen
import SettingsSidebar from '../../components/settings/SettingsSidebar';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer'; 
import { FiLogOut, FiUser } from 'react-icons/fi';

// Import konten tab
import EditProfileForm from '../../components/profile/EditProfileForm';
import LinkedAccounts from '../../components/settings/LinkedAccounts'; 
import Preferences from '../../components/settings/Preferences';    
import PaymentInformation from '../../components/settings/PaymentInformation';
import SafetySettings from '../../components/settings/SafetySettings';
import NotificationSettings from '../../components/settings/NotificationSettings';

// Komponen Layout untuk Halaman Pengaturan
function SettingsPageLayout({ user, activeTab, onLogout, children }) {
  const sidebarItems = [
    { id: 'profile', label: 'Personal details' },
    { id: 'payment', label: 'Payment Information' }, 
    { id: 'safety', label: 'Safety' },
    { id: 'preferences', label: 'Preferences' },
    { id: 'notifications', label: 'Notifications' }
  ];

  return (
    <>
      <Head>
        <title>{`Settings - ${activeTab}`} | Artery</title>
      </Head>

      <div className="bg-gray-50 dark:bg-gray-950 min-h-screen pt-20 pb-20 md:pb-8 transition-colors">
        <Header />
        <main className="container mx-auto max-w-6xl px-4 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Sidebar Kiri */}
            <div className="lg:col-span-3">
              <div className="p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
                <h3 className="font-bold text-lg mb-4 px-2 text-gray-900 dark:text-white">Profile settings</h3>
                <nav className="flex flex-col space-y-1">
                    <SettingsSidebar active={activeTab} />
                </nav>
                <div className="border-t dark:border-gray-800 my-4"></div>
                <Link
                  href={`/users/${user.id}`}
                  className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl font-semibold text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors mb-2"
                >
                  <FiUser className="h-5 w-5" />
                  <span>Kembali ke Profil</span>
                </Link>
                
                <div className="border-t dark:border-gray-800 my-4"></div>
                <button 
                  onClick={onLogout}
                  className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl font-semibold text-sm text-gray-600 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 transition-colors"
                >
                  <FiLogOut className="h-5 w-5" />
                  <span>Log out</span>
                </button>
              </div>
            </div>

            {/* Konten Kanan */}
            <div className="lg:col-span-9">
              <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-2xl border border-gray-200 dark:border-gray-800 min-h-[400px]">
                {children}
              </div>
            </div>
          </div>
          
          {/* Integrasi Footer */}
          <Footer />
        </main>
      </div>
    </>
  );
}

// Komponen Halaman Dinamis
export default function DynamicSettingsPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const { tab } = router.query;

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(`/login?returnUrl=/settings/profile`);
    }
  }, [user, authLoading, router]);

  if (authLoading || !user || !tab) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <LoadingSpinner />
      </div>
    );
  }

  const renderContent = () => {
    const validTabs = ['profile','payment', 'safety', 'preferences', 'notifications', 'passengers', 'account'];
    if (!validTabs.includes(tab)) {
      return <div className="text-center py-10">
        <h3 className="text-xl font-bold">Halaman Pengaturan Tidak Ditemukan</h3>
        <p className="text-gray-500">Silakan pilih menu pengaturan yang valid dari samping.</p>
      </div>;
    }   
    switch (tab) {
      case 'profile':
        return <EditProfileForm currentUser={user} onProfileUpdated={refreshUser} />;
      case 'payment':
        return <PaymentInformation currentUser={user} />;
      case 'safety':
        return <SafetySettings currentUser={user} />;
      case 'preferences':
        return <Preferences currentUser={user} />;
      case 'notifications':
        return <NotificationSettings currentUser={user} />;
      case 'passengers':
        return <LinkedAccounts currentUser={user} />;
      case 'account':
        return <div>Account Settings Page</div>;
       default:
        return <LoadingSpinner />;
    }
  };

  return (
    <SettingsPageLayout user={user} activeTab={tab} onLogout={logout}>
      {renderContent()}
    </SettingsPageLayout>
  );
}