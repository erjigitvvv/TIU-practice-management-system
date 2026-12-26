'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { GraduationCap, Lock, Mail } from 'lucide-react';
import { useAuth } from '@/lib/auth';

const DEMO_ACCOUNTS = [
  { label: 'Talaba', email: 'student1@tiu.uz' },
  { label: 'Ilmiy rahbar', email: 'supervisor@tiu.uz' },
  { label: 'Kafedra mudiri', email: 'head@tiu.uz' },
  { label: 'Dekanat', email: 'dean@tiu.uz' },
  { label: 'Karyera markazi', email: 'career@tiu.uz' },
  { label: 'Korxona mentori', email: 'mentor.uzum@uzum.uz' },
  { label: 'Admin', email: 'admin@tiu.uz' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Password123!');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success('Tizimga muvaffaqiyatli kirdingiz');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kirishda xatolik');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-blue-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
            <GraduationCap className="h-6 w-6" />
          </div>
          <span className="text-lg font-semibold tracking-tight">
            TIU Practice MS
          </span>
        </div>

        <div className="max-w-md space-y-4">
          <h1 className="text-3xl font-bold leading-tight">
            Tashkent International University Yozgi Amaliyot Platformasi
          </h1>
          <p className="text-sm leading-relaxed text-blue-200">
            Ariza topshirish, 5 bosqichli elektron tasdiqlash, QR-kodli
            shartnomalar, kunlik kundalik, davomat va yakuniy baholash — barcha
            jarayonlar yagona tizimda.
          </p>
        </div>

        <div className="text-xs text-blue-300">
          © {new Date().getFullYear()} Tashkent International University
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Tizimga kirish</h2>
            <p className="mt-1 text-sm text-slate-500">
              TIU hisobingiz ma’lumotlarini kiriting
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student1@tiu.uz"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Parol
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-900 py-2.5 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? 'Kirilmoqda...' : 'Kirish'}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-4">
            <p className="mb-2 text-xs font-medium text-slate-500">
              Tezkor demo hisoblar (Parol: Password123!):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => setEmail(acc.email)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
