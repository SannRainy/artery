import { useState } from 'react';
import { toast } from 'react-toastify';
import { XMarkIcon, FlagIcon } from '@heroicons/react/24/outline';
import { submitReport } from '../../services/pins';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';

const REASONS = [
  { id: 'spam', label: 'Spam atau promosi menyesatkan' },
  { id: 'inappropriate', label: 'Konten tidak pantas / NSFW' },
  { id: 'harassment', label: 'Pelecehan atau ujaran kebencian' },
  { id: 'copyright', label: 'Pelanggaran hak cipta' },
  { id: 'other', label: 'Lainnya' },
];

export default function ReportModal({ isOpen, onClose, targetType, targetId, targetLabel = '' }) {
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !targetId) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await submitReport({ targetType, targetId, reason, details });
      toast.success(res?.message || 'Laporan berhasil dikirim.');
      setDetails('');
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Gagal mengirim laporan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2 text-red-600">
            <FlagIcon className="h-5 w-5" />
            <h3 className="text-lg font-bold text-gray-900">Laporkan {targetLabel || targetType}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 p-1 rounded-full"
            aria-label="Tutup"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Alasan</p>
            {REASONS.map((r) => (
              <label
                key={r.id}
                className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-gray-50 cursor-pointer text-sm text-gray-700"
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={r.id}
                  checked={reason === r.id}
                  onChange={() => setReason(r.id)}
                  className="text-primary focus:ring-primary"
                />
                {r.label}
              </label>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Detail Tambahan (opsional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Jelaskan masalahnya..."
              className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <LoadingSpinner /> : 'Kirim Laporan'}
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
