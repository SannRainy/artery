import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import Cookies from 'js-cookie'
import { useRouter } from 'next/router'
import {
  login as authLogin,
  demoLogin as authDemoLogin,
  register as authRegister,
  getCurrentUser,
} from '../services/auth'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('token')
    
    if (!token || token === 'undefined' || token === 'null') {
      localStorage.removeItem('token')
      setUser(null)
      setLoading(false)
      return
    }

    try {
      const userData = await getCurrentUser()
      if (!userData) {
        localStorage.removeItem('token')
      }
      setUser(userData)
    } catch (err) {
      localStorage.removeItem('token')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadUser()
  }, [loadUser])

  const login = async (email, password) => {
    try {
      const data = await authLogin(email, password)
      if (!data?.token || !data?.user) {
        throw new Error('Login gagal. Coba lagi.')
      }
      localStorage.setItem('token', data.token)
      setUser(data.user)
      return { success: true }
    } catch (err) {
      const message =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Login gagal. Coba lagi.'
      console.warn('Login gagal:', message)
      throw err
    }
  }

  const loginWithDemo = async () => {
    try {
      const data = await authDemoLogin()
      if (!data?.token || !data?.user) {
        throw new Error('Demo login gagal. Coba lagi.')
      }
      localStorage.setItem('token', data.token)
      setUser(data.user)
      return { success: true }
    } catch (err) {
      console.warn('Demo login gagal:', err?.message)
      throw err
    }
  }

  const register = async (username, email, password) => {
    try {
      const response = await authRegister(username, email, password)
      return {
        ...response,
        success: true,
        message: response?.message,
      }
    } catch (err) {
      const message =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Email mungkin sudah terpakai. Silakan coba lagi.'
      console.warn('Registration error:', message)
      throw err
    }
  }

  const logout = useCallback(() => {
  // Hapus token dari localStorage
  localStorage.removeItem('token');
  
  // Hapus token dari cookie (baik default host maupun domain kustom)
  Cookies.remove('token');
  Cookies.remove('token', { path: '/', domain: '.arteryproject.me', secure: true, sameSite: 'strict' });

  // Hapus state user di context
  setUser(null);

  // Redirect ke halaman utama
  router.push('/');
}, [router]);

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    loginWithDemo,
    register,
    logout,
    refreshUser: loadUser
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)