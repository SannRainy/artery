// client/src/components/profile/ProfileContent.jsx
import { useState, useEffect } from 'react';
import { getUserPins, getUserActivity } from '../../lib/api/profile';
import api from '../../services/api';
import UserPins from './UserPins';
import UserActivity from './UserActivity';
import UserBoards from './UserBoards';
import LoadingSpinner from '../ui/LoadingSpinner';

const ProfileContent = ({ userId, activeTab, onPinClick }) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab === 'boards') {
      setLoading(false);
      return;
    }

    const fetchContent = async () => {
      try {
        setLoading(true);
        let data;

        if (activeTab === 'pins') {
          data = await getUserPins(userId);
        } else if (activeTab === 'liked') {
          const res = await api.get(`/users/${userId}/liked-pins`);
          data = res.data;
        } else if (activeTab === 'activity') {
          data = await getUserActivity(userId);
        } else {
          data = await getUserPins(userId);
        }

        setContent(data);
      } catch (error) {
        console.error('Error fetching content:', error);
        setContent([]);
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchContent();
    }
  }, [userId, activeTab]);

  if (loading) return <div className="text-center py-8"><LoadingSpinner /></div>;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 md:p-6 w-full">
      {activeTab === 'pins' && <UserPins pins={content} onPinClick={onPinClick} />}
      {activeTab === 'boards' && <UserBoards userId={userId} onPinClick={onPinClick} />}
      {activeTab === 'liked' && <UserPins pins={content} onPinClick={onPinClick} />}
      {activeTab === 'activity' && <UserActivity activities={content} />}
    </div>
  );
};

export default ProfileContent;
