import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import { useGallery } from '../context/GalleryContext';

interface AdminLoginModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminLoginModal({ onClose, onSuccess }: AdminLoginModalProps) {
  const { loginAdmin } = useGallery();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await loginAdmin(email, password);
      if (!res.ok) {
        setError(res.error ?? 'Gagal login.');
        return;
      }
      onSuccess();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="animate-modal-in bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 relative overflow-hidden">
        <img
          src="/assets/star-yellow.png"
          alt=""
          className="pointer-events-none select-none absolute -top-2 right-12 w-12 opacity-60 animate-twinkle"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img src="/assets/logo-gdgoc.png" alt="GDGoC" className="w-9 h-6 object-contain" />
            <div>
              <h3 className="text-base font-extrabold text-[#000000]">Studio Creative Media</h3>
              <p className="text-[11px] text-[#747474]">
                Login Admin untuk mengelola album &amp; password subfolder
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-full hover:bg-black/6 text-[#747474] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-bold text-[#000000] mb-1.5"
            >
              Email Admin
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#747474] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Masukkan email admin"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-2xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] focus:ring-3 focus:ring-[#4385F3]/20 outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-bold text-[#000000] mb-1.5"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#747474] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full pl-10 pr-11 py-2.5 text-sm rounded-2xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] focus:ring-3 focus:ring-[#4385F3]/20 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Tampilkan kata sandi"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#747474] hover:text-[#000000] cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FEECEB] border border-[#EA4335]/30 px-3.5 py-2.5 text-xs font-semibold text-[#C43225]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-glow-blue w-full py-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Memverifikasi...' : 'Masuk Studio Creative Media'}
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="pt-3 border-t border-black/6 flex items-center gap-2 text-[11px] text-[#747474]">
          <ShieldCheck className="w-4 h-4 text-[#00914A] shrink-0" />
          <span>Khusus akun Admin Creative Media GDGoC Universitas Hasanuddin.</span>
        </div>
      </div>
    </div>
  );
}
