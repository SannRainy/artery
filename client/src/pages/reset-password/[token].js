import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { resetPassword } from '../../services/auth';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { token } = router.query;

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!token) {
      setErrorMessage('Token reset password tidak ditemukan.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMessage('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const response = await resetPassword(token, newPassword);
      const msg = response?.message || 'Password berhasil direset!';
      setSuccessMessage(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err?.message || 'Gagal mereset password.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Reset Password | Artery Project</title>
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
          <h2 className="text-3xl font-extrabold text-gray-900">Reset Password</h2>
          <p className="text-sm text-gray-600">Buat password baru untuk akun Artery Anda.</p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-lg rounded-xl border border-gray-100">
            {successMessage ? (
              <div className="space-y-4 text-center">
                <p className="text-green-600 text-sm">{successMessage}</p>
                <Link
                  href="/login"
                  className="inline-block w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition"
                >
                  Ke Halaman Login
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && <div className="text-red-500 text-sm">{errorMessage}</div>}

                <Input
                  label="Password Baru"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  autoFocus
                />
                <Input
                  label="Konfirmasi Password Baru"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                />

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <LoadingSpinner /> : 'Reset Password'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
