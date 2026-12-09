import { useState } from 'react';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import api from '../../services/api';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';

export default function BackupVerificationModal({ isOpen, onClose, backupVerification, onVerified }) {
  const router = useRouter();
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !backupVerification?.code) return null;

  const code = backupVerification.code;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Kode verifikasi disalin!');
    } catch {
      toast.info('Silakan salin kode secara manual.');
    }
  };

  const handleVerifyNow = async () => {
    setVerifying(true);
    setError('');
    try {
      const response = await api.get(`/users/verify-email/${code}`);
      setVerified(true);
      toast.success(response.data?.message || 'Email berhasil diverifikasi!');
      if (onVerified) {
        onVerified();
      }
    } catch (err) {
      const msg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        'Gagal memverifikasi akun. Kode mungkin sudah kedaluwarsa.';
      setError(msg);
      toast.error(msg);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-verification-title"
    >
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 relative">
        <div className="flex items-start justify-between">
          <div>
            <h3 id="backup-verification-title" className="text-lg font-bold text-gray-900">
              {verified ? 'Akun Terverifikasi!' : 'Kode Verifikasi Backup'}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              {verified
                ? 'Akun Anda sudah aktif dan siap digunakan untuk login.'
                : 'Layanan email API sedang tidak tersedia. Gunakan kode verifikasi backup di bawah ini untuk mengaktifkan akun Anda.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none px-1"
            aria-label="Tutup pop up"
          >
            &times;
          </button>
        </div>

        {!verified ? (
          <>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Kode Verifikasi
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Salin Kode
                </button>
              </div>
              <p className="font-mono text-xs break-all text-gray-800 bg-white p-2 rounded border border-gray-200 select-all">
                {code}
              </p>
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                onClick={handleVerifyNow}
                className="w-full"
                disabled={verifying}
              >
                {verifying ? <LoadingSpinner /> : 'Verifikasi Sekarang'}
              </Button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
              >
                Tutup
              </button>
            </div>
          </>
        ) : (
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              onClick={() => {
                onClose();
                router.push('/login');
              }}
              className="w-full"
            >
              Lanjut ke Login
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
