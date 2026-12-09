// client/src/components/Auth/LoginForm.jsx

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'react-toastify';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../contexts/AuthContexts';
import { resendVerificationEmail } from '../../services/auth';
import Input from '../ui/Input';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';
import BackupVerificationModal from './BackupVerificationModal';

const schema = yup.object().shape({
  email: yup.string().email('Format email tidak valid').required('Email wajib diisi'),
  password: yup.string().required('Password wajib diisi'),
  remember: yup.boolean(),
});

export default function LoginForm() {
  const router = useRouter();
  const { login, loginWithDemo } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showResend, setShowResend] = useState(false);
  const [backupVerification, setBackupVerification] = useState(null);
  
  const { register, handleSubmit, formState: { errors }, getValues } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async ({ email, password }) => {
    setLoading(true);
    setErrorMessage('');
    setShowResend(false);

    try {
      const result = await login(email, password);
      if (result?.success === false) {
        throw new Error(result.message || 'Login gagal, silakan coba lagi.');
      }
      toast.success('Login berhasil!');
      router.push('/');
    } catch (err) {
      const message =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Login gagal, silakan coba lagi.';
      setErrorMessage(message);
      
      if (message.toLowerCase().includes('belum diverifikasi') || message.toLowerCase().includes('not verified')) {
        setShowResend(true);
      }
      
      toast.error(`Login Gagal: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const email = getValues('email'); 
    if (!email) {
      toast.error('Silakan masukkan alamat email Anda di form terlebih dahulu.');
      return;
    }
    
    setLoading(true);
    setErrorMessage('');
    
    try {
      const response = await resendVerificationEmail(email);
      if (response?.emailSent === false && response?.backupVerification?.code) {
        setBackupVerification(response.backupVerification);
        toast.info('Email API tidak tersedia. Gunakan kode verifikasi backup di pop up.');
      } else {
        toast.success(response.message || 'Email verifikasi baru telah dikirim.');
        setShowResend(false);
      }
    } catch (err) {
      const message = err.response?.data?.error?.message || 'Gagal mengirim ulang email.';
      toast.error(message);
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      await loginWithDemo();
      toast.success('Masuk dengan akun demo!');
      router.push('/');
    } catch (err) {
      const message = err?.message || 'Gagal masuk ke akun demo.';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {errorMessage && <div className="text-red-500 text-sm mb-4">{errorMessage}</div>}

      <Input
        label="Email"
        type="email"
        autoFocus
        {...register('email')}
        error={errors.email}
      />

      <Input
        label="Password"
        type="password"
        {...register('password')}
        error={errors.password} 
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <input
            id="remember-me"
            type="checkbox"
            className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
            {...register('remember')}
          />
          <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
            Remember me
          </label>
        </div>
        <div className="text-sm">
          <Link href="/forgot-password" className="font-medium text-primary hover:text-primary-dark">
            Forgot password?
          </Link>
        </div>
      </div>

      {showResend && (
        <div className="text-sm text-center">
          <button
            type="button"
            onClick={handleResendVerification}
            className="font-medium text-primary hover:underline disabled:text-gray-400"
            disabled={loading}
          >
            Kirim ulang email verifikasi
          </button>
        </div>
      )}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? <LoadingSpinner /> : 'Sign in'}
      </Button>

      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={loading}
        className="w-full py-2.5 px-4 border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 transition disabled:opacity-50"
      >
        Masuk dengan Akun Demo (1-Klik)
      </button>

      <div className="text-sm text-center">
        Don't have an account?{' '}
        <Link href="/register" className="font-medium text-primary hover:text-primary-dark">
          Register
        </Link>
      </div>

      <BackupVerificationModal
        isOpen={!!backupVerification}
        onClose={() => setBackupVerification(null)}
        backupVerification={backupVerification}
        onVerified={() => {
          setShowResend(false);
          setErrorMessage('');
        }}
      />
    </form>
  );
}