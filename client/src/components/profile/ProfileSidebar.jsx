// client/src/components/profile/ProfileSidebar.jsx
import { FiMapPin, FiFlag, FiCalendar } from 'react-icons/fi';

const ProfileSidebar = ({ user, activeTab, setActiveTab }) => { 
  const tabs = [ 
    { id: 'pins', label: 'Pins' }, 
    { id: 'boards', label: 'Boards' },
    { id: 'liked', label: 'Disukai' },
    { id: 'activity', label: 'Activity' }, 
  ];

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4">
      <div className="space-y-1.5">
        {tabs.map((tab) => ( 
          <button
            key={tab.id} 
            onClick={() => setActiveTab(tab.id)} 
            className={`flex items-center gap-3 w-full px-4 py-2 rounded-xl transition font-medium text-sm ${
              activeTab === tab.id 
                ? 'bg-primary text-white'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      
      <div className="mt-6 pt-5 border-t border-gray-200 dark:border-gray-800">
        <h3 className="font-bold text-gray-900 dark:text-white mb-4 text-base">Details</h3>
        <ul className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
          {user.location && (
            <li className="flex items-center gap-3">
              <FiMapPin className="h-4 w-4 text-gray-400" />
              <span>{user.location}</span>
            </li>
          )}
          {user.nationality && (
            <li className="flex items-center gap-3">
              <FiFlag className="h-4 w-4 text-gray-400" />
              <span>{user.nationality}</span>
            </li>
          )}
          {user.date_of_birth && (
            <li className="flex items-center gap-3">
              <FiCalendar className="h-4 w-4 text-gray-400" />
              <span>Lahir {formatDate(user.date_of_birth)}</span>
            </li>
          )}
           <li className="flex items-center gap-3">
              <FiCalendar className="h-4 w-4 text-gray-400" />
              <span>Bergabung {formatDate(user.created_at)}</span>
            </li>
        </ul>
      </div>
    </div>
  );
};

export default ProfileSidebar;