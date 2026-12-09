import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { forgotPassword } from '../services/auth';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import BackupResetPasswordModal from '../components/Auth/BackupResetPasswordModal';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [backupReset, setBackupReset] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim()) {
      setErrorMessage('Email wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const response = await forgotPassword(email.trim());
      setSuccessMessage(response?.message || 'Instruksi reset password telah diproses.');
      if (response?.emailSent === false && response?.backupReset?.code) {
        setBackupReset(response.backupReset);
        toast.info('Email API tidak tersedia. Gunakan kode reset backup di pop up.');
      } else {
        toast.success(response?.message || 'Link reset password telah dikirim ke email Anda.');
      }
    } catch (err) {
      const msg = err?.message || 'Gagal memproses permintaan reset password.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Forgot Password | Artery Project</title>
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
          <h2 className="text-3xl font-extrabold text-gray-900">Forgot Password</h2>
          <p className="text-sm text-gray-600">
            Masukkan email akun Anda untuk mereset password.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-lg rounded-xl border border-gray-100">
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && <div className="text-red-500 text-sm">{errorMessage}</div>}
              {successMessage && <div className="text-green-600 text-sm">{successMessage}</div>}

              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                autoFocus
              />

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <LoadingSpinner /> : 'Kirim Reset Password'}
              </Button>

              <div className="text-sm text-center pt-2">
                <Link href="/login" className="font-medium text-primary hover:text-primary-dark">
                  Kembali ke Login
                </Link>
              </div>
            </form>
          </div>
        </div>

        <BackupResetPasswordModal
          isOpen={!!backupReset}
          onClose={() => setBackupReset(null)}
          backupReset={backupReset}
        />
      </div>
    </>
  );
}
