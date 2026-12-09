import { useState } from 'react';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import { resetPassword } from '../../services/auth';
import Input from '../ui/Input';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';

export default function BackupResetPasswordModal({ isOpen, onClose, backupReset }) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !backupReset?.code) return null;

  const code = backupReset.code;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Kode reset password disalin!');
    } catch {
      toast.info('Silakan salin kode secara manual.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await resetPassword(code, newPassword);
      setDone(true);
      toast.success(response?.message || 'Password berhasil direset!');
    } catch (err) {
      const msg = err?.message || 'Gagal mereset password.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-reset-title"
    >
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 relative">
        <div className="flex items-start justify-between">
          <div>
            <h3 id="backup-reset-title" className="text-lg font-bold text-gray-900">
              {done ? 'Password Berhasil Direset!' : 'Reset Password (Mode Backup)'}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              {done
                ? 'Password Anda telah diperbarui. Silakan login dengan password baru.'
                : 'Layanan email API sedang tidak tersedia. Gunakan kode backup berikut untuk langsung membuat password baru.'}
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

        {!done ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Kode Reset Backup
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Salin Kode
                </button>
              </div>
              <p className="font-mono text-xs break-all text-gray-800 bg-white p-2 rounded border border-gray-200 select-all max-h-20 overflow-y-auto">
                {code}
              </p>
            </div>

            <Input
              label="Password Baru"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
            />
            <Input
              label="Konfirmasi Password Baru"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
            />

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="flex gap-2 pt-2">
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <LoadingSpinner /> : 'Simpan Password Baru'}
              </Button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
              >
                Tutup
              </button>
            </div>
          </form>
        ) : (
          <div className="pt-2">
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
