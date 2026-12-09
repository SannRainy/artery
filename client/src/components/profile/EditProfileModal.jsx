import { XMarkIcon } from '@heroicons/react/24/outline';
import EditProfileForm from './EditProfileForm';

export default function EditProfileModal({ isOpen, onClose, currentUser, onProfileUpdated }) {
  if (!isOpen || !currentUser) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3 mb-4">
          <h2 id="edit-profile-modal-title" className="text-lg font-bold text-gray-900 dark:text-white">
            Edit Profil
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            aria-label="Tutup"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <EditProfileForm
          currentUser={currentUser}
          onProfileUpdated={onProfileUpdated}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
