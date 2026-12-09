// client/src/components/profile/ProfileHeader.jsx
import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContexts';
import Button from '../ui/Button';
import { getImageUrl } from '../../utils/helpers';
import { toggleFollowUser } from '../../lib/api/profile';
import { FiHome, FiEdit2, FiUserPlus, FiUserCheck, FiFlag } from 'react-icons/fi';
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
    const optimisticUser = {
      ...userProfile,
      is_following: !isFollowing,
      followersCount: isFollowing
        ? (userProfile.followersCount ?? userProfile.follower_count ?? 0) - 1
        : (userProfile.followersCount ?? userProfile.follower_count ?? 0) + 1,
      follower_count: isFollowing
        ? (userProfile.follower_count ?? userProfile.followersCount ?? 0) - 1
        : (userProfile.follower_count ?? userProfile.followersCount ?? 0) + 1,
    };
    setUserProfile(optimisticUser);
    try {
      const data = await toggleFollowUser(userProfile.id, !isFollowing);
      setUserProfile(prev => ({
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

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-6">
      <div className="bg-white dark:bg-gray-900 p-5 md:p-6 rounded-2xl border border-gray-200 dark:border-gray-800">
        <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6">
          <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-gray-100 dark:ring-gray-800">
            <Image
              src={getImageUrl(userProfile.avatar_url, '/img/default-avatar.png')}
              alt={userProfile.username}
              fill
              sizes="112px"
              className="object-cover"
              priority
            />
          </div>
          <div className="flex-grow text-center sm:text-left">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{userProfile.fullname || userProfile.username}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">@{userProfile.username}</p>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 max-w-lg mx-auto sm:mx-0">{userProfile.bio || 'Belum ada bio.'}</p>
            <div className="mt-4 flex justify-center sm:justify-start space-x-6 text-sm">
              <div className="text-center sm:text-left">
                <span className="font-bold block text-lg text-gray-900 dark:text-white">{userProfile.pins_count ?? userProfile.pinsCount ?? 0}</span>
                <span className="text-gray-500 dark:text-gray-400 text-xs">Pins</span>
              </div>
              <div className="text-center sm:text-left">
                <span className="font-bold block text-lg text-gray-900 dark:text-white">{userProfile.follower_count ?? userProfile.followersCount ?? 0}</span>
                <span className="text-gray-500 dark:text-gray-400 text-xs">Followers</span>
              </div>
              <div className="text-center sm:text-left">
                <span className="font-bold block text-lg text-gray-900 dark:text-white">{userProfile.following_count ?? userProfile.followingCount ?? 0}</span>
                <span className="text-gray-500 dark:text-gray-400 text-xs">Following</span>
              </div>
            </div>
          </div>
        
        <div className="flex-shrink-0 mt-12 sm:mt-0">
          {isCurrentUser ? (
            <div className="flex items-center space-x-2">
              <Link href="/" passHref>
                <Button variant="light-outline">
                  <FiHome className="w-4 h-4 mr-2" />
                  Beranda
                </Button>
              </Link>
              <Button variant="danger" onClick={onEdit}>
                <FiEdit2 className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Link href="/" passHref>
                <Button variant="light-outline">
                  <FiHome className="w-4 h-4 mr-2" />
                  Beranda
                </Button>
              </Link>
            <Button
            variant={isFollowing ? 'danger-outline' : 'danger'}
            onClick={handleToggleFollow}
            disabled={!currentUser}
          >
            {isFollowing ? (
              <FiUserCheck className="w-4 h-4 mr-2" />
            ) : (
              <FiUserPlus className="w-4 h-4 mr-2" />
            )}
            {isFollowing ? 'Following' : 'Follow'}
          </Button>
          {currentUser && (
            <button
              type="button"
              onClick={() => setIsReportOpen(true)}
              className="p-2 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 transition"
              title="Laporkan Pengguna"
            >
              <FiFlag className="w-4 h-4" />
            </button>
          )}
            </div>
          )}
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
    </div>
  );
};

export default ProfileHeader;