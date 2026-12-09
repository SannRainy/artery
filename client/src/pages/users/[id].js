// client/src/pages/users/[id].js
import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuth } from '../../contexts/AuthContexts';
import ProfileHeader from '../../components/profile/ProfileHeader';
import ProfileContent from '../../components/profile/ProfileContent';
import EditProfileModal from '../../components/profile/EditProfileModal';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { getUserProfile } from '../../lib/api/profile';
import PinDetailModal from '../../components/pins/PinDetailModal';
import Header from '../../components/layout/Header';
import { toast } from 'react-toastify';

const PROFILE_TABS = [
  { id: 'pins', label: 'Pins' },
  { id: 'boards', label: 'Boards' },
  { id: 'liked', label: 'Disukai' },
  { id: 'activity', label: 'Aktivitas' },
];

export default function ProfilePage() {
  const router = useRouter();
  const { id: userId } = router.query;
  const { refreshUser } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pins');
  const [selectedPin, setSelectedPin] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!userId) return;

      setLoading(true);
      try {
        const data = await getUserProfile(userId);
        setProfileUser(data);

        if (data.profile_default_tab) {
          setActiveTab(data.profile_default_tab);
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
        toast.error('Gagal memuat profil pengguna.');
        router.push('/404');
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [userId, router]);

  const handleOpenPinDetail = useCallback((pin) => {
    setSelectedPin(pin);
  }, []);

  const handleClosePinDetail = useCallback(() => {
    setSelectedPin(null);
  }, []);

  const handleProfileUpdated = (updatedUser) => {
    setProfileUser((prev) => ({
      ...prev,
      ...updatedUser,
    }));
    if (refreshUser) refreshUser();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-950">
        <LoadingSpinner />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="text-center py-20 bg-gray-50 dark:bg-gray-950 min-h-screen">
        <h1 className="text-2xl font-bold dark:text-white">Profil tidak ditemukan</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Pengguna yang Anda cari mungkin tidak ada atau terjadi kesalahan.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-950 min-h-screen pt-16 pb-24 md:pb-12 transition-colors">
      <Head>
        <title>{profileUser.username} | Artery Project</title>
      </Head>
      <Header />

      <ProfileHeader
        userProfile={profileUser}
        setUserProfile={setProfileUser}
        onEdit={() => setIsEditModalOpen(true)}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-gray-200 dark:border-gray-800 mb-6 flex items-center gap-6 overflow-x-auto scrollbar-hide">
          {PROFILE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'border-gray-900 text-gray-900 dark:border-white dark:text-white'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <ProfileContent
          userId={profileUser.id}
          activeTab={activeTab}
          onPinClick={handleOpenPinDetail}
        />
      </div>

      {selectedPin && (
        <PinDetailModal
          pin={selectedPin}
          isOpen={!!selectedPin}
          onClose={handleClosePinDetail}
        />
      )}

      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        currentUser={profileUser}
        onProfileUpdated={handleProfileUpdated}
      />
    </div>
  );
}
