// client/src/components/profile/ProfileHeader.jsx
import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContexts';
import { getImageUrl } from '../../utils/helpers';
import { toggleFollowUser } from '../../lib/api/profile';
import {
  FiEdit2,
  FiUserPlus,
  FiUserCheck,
  FiFlag,
  FiSettings,
  FiMapPin,
  FiCalendar,
  FiMessageSquare,
  FiArrowLeft,
} from 'react-icons/fi';
import ReportModal from '../moderation/ReportModal';

const ProfileHeader = ({ userProfile, setUserProfile, onEdit }) => {
  const { user: currentUser } = useAuth();
  const [isReportOpen, setIsReportOpen] = useState(false);

  if (!userProfile) return null;

  const isCurrentUser = currentUser?.id === userProfile.id;
  const isFollowing = userProfile.is_following;

  const handleToggleFollow = async () => {
    if (!currentUser) return;
    const originalProfile = { ...userProfile };
    const currentFollowers = userProfile.follower_count ?? userProfile.followersCount ?? 0;
    const nextFollowers = isFollowing ? Math.max(0, currentFollowers - 1) : currentFollowers + 1;

    setUserProfile({
      ...userProfile,
      is_following: !isFollowing,
      followersCount: nextFollowers,
      follower_count: nextFollowers,
    });

    try {
      const data = await toggleFollowUser(userProfile.id, !isFollowing);
      setUserProfile((prev) => ({
        ...prev,
        is_following: data.following,
        followersCount: data.follower_count,
        follower_count: data.follower_count,
      }));
    } catch (error) {
      console.error('Failed to toggle follow:', error);
      setUserProfile(originalProfile);
    }
  };

  const joinedDate = userProfile.created_at
    ? new Date(userProfile.created_at).toLocaleDateString('id-ID', {
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
      <div className="relative w-full h-44 sm:h-60 md:h-64 rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800">
        <Image
          src="/img/default-bg.jpg"
          alt="Profile Cover"
          fill
          sizes="(max-width: 1280px) 100vw, 1152px"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-black/25" />
        <Link
          href="/"
          className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/50 hover:bg-black/70 text-white text-xs font-semibold backdrop-blur-sm transition"
        >
          <FiArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>
      </div>

      <div className="px-2 sm:px-4 -mt-12 sm:-mt-14 relative z-10 flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-6">
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden flex-shrink-0 ring-4 ring-gray-50 dark:ring-gray-950 bg-gray-100 dark:bg-gray-800 shadow-md">
          <Image
            src={getImageUrl(userProfile.avatar_url, '/img/default-avatar.png')}
            alt={userProfile.username}
            fill
            sizes="112px"
            className="object-cover"
            priority
          />
        </div>

        <div className="flex-1 min-w-0 w-full text-center sm:text-left sm:pb-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                {userProfile.fullname || userProfile.username}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">@{userProfile.username}</p>
            </div>

            <div className="flex items-center justify-center sm:justify-end gap-2">
              {isCurrentUser ? (
                <>
                  <button
                    type="button"
                    onClick={onEdit}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold bg-gray-900 text-white dark:bg-white dark:text-gray-900 hover:opacity-90 transition"
                  >
                    <FiEdit2 className="w-4 h-4" />
                    Edit Profil
                  </button>
                  <Link
                    href="/settings/preferences"
                    className="p-2 rounded-full border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                    title="Pengaturan"
                  >
                    <FiSettings className="w-4 h-4" />
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleToggleFollow}
                    disabled={!currentUser}
                    className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-semibold transition disabled:opacity-50 ${
                      isFollowing
                        ? 'bg-gray-200 dark:bg-gray-800 text-gray-900 dark:text-white hover:bg-gray-300 dark:hover:bg-gray-700'
                        : 'bg-primary text-white hover:bg-primary-dark'
                    }`}
                  >
                    {isFollowing ? <FiUserCheck className="w-4 h-4" /> : <FiUserPlus className="w-4 h-4" />}
                    {isFollowing ? 'Mengikuti' : 'Ikuti'}
                  </button>
                  {currentUser && (
                    <>
                      <Link
                        href="/messages"
                        className="p-2 rounded-full border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                        title="Kirim Pesan"
                      >
                        <FiMessageSquare className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setIsReportOpen(true)}
                        className="p-2 rounded-full border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-red-600 hover:border-red-300 transition"
                        title="Laporkan Pengguna"
                      >
                        <FiFlag className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {userProfile.bio && (
            <p className="mt-3 text-sm text-gray-700 dark:text-gray-300 max-w-xl mx-auto sm:mx-0 whitespace-pre-line">
              {userProfile.bio}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
            {userProfile.location && (
              <span className="inline-flex items-center gap-1">
                <FiMapPin className="w-3.5 h-3.5" />
                {userProfile.location}
              </span>
            )}
            {joinedDate && (
              <span className="inline-flex items-center gap-1">
                <FiCalendar className="w-3.5 h-3.5" />
                Bergabung {joinedDate}
              </span>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center sm:justify-start gap-6 text-sm">
            <div>
              <span className="font-bold text-gray-900 dark:text-white">
                {userProfile.pins_count ?? userProfile.pinsCount ?? 0}
              </span>{' '}
              <span className="text-gray-500 dark:text-gray-400">Pins</span>
            </div>
            <div>
              <span className="font-bold text-gray-900 dark:text-white">
                {userProfile.follower_count ?? userProfile.followersCount ?? 0}
              </span>{' '}
              <span className="text-gray-500 dark:text-gray-400">Pengikut</span>
            </div>
            <div>
              <span className="font-bold text-gray-900 dark:text-white">
                {userProfile.following_count ?? userProfile.followingCount ?? 0}
              </span>{' '}
              <span className="text-gray-500 dark:text-gray-400">Mengikuti</span>
            </div>
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        targetType="user"
        targetId={userProfile.id}
        targetLabel={`@${userProfile.username}`}
      />
    </section>
  );
};

export default ProfileHeader;
