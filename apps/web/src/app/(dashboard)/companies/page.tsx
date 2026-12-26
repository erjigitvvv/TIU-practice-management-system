'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Building2, CheckCircle2, Plus } from 'lucide-react';
import { Role } from '@tiu/shared';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

interface Slot {
  id: string;
  titleUz: string;
  quota: number;
  filledCount: number;
  practicePeriodId: string;
}

interface Company {
  id: string;
  name: string;
  tin?: string | null;
  industry?: string | null;
  address: string;
  contactName: string;
  contactPhone: string;
  isVerified: boolean;
  practiceSlots: Slot[];
}

export default function CompaniesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '',
    tin: '',
    industry: '',
    address: '',
    contactName: '',
    contactPhone: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['companies', search],
    queryFn: () =>
      apiFetch<{ items: Company[] }>(
        `/companies?search=${encodeURIComponent(search)}`,
      ),
  });

  const applyMutation = useMutation({
    mutationFn: (slot: Slot) =>
      apiFetch('/applications', {
        method: 'POST',
        body: JSON.stringify({
          practicePeriodId: slot.practicePeriodId,
          practiceSlotId: slot.id,
          submitImmediately: true,
        }),
      }),
    onSuccess: () => {
      toast.success('Arizangiz muvaffaqiyatli yuborildi!');
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  const createCompanyMutation = useMutation({
    mutationFn: () =>
      apiFetch('/companies', {
        method: 'POST',
        body: JSON.stringify(form),
      }),
    onSuccess: () => {
      toast.success('Korxona saqlandi');
      setShowCreate(false);
      setForm({
        name: '',
        tin: '',
        industry: '',
        address: '',
        contactName: '',
        contactPhone: '',
      });
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/companies/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ isVerified: true }),
      }),
    onSuccess: () => {
      toast.success('Korxona tasdiqlandi');
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
    },
  });

  const companies = data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Korxonalar va Amaliyot O‘rinlari
          </h1>
          <p className="text-sm text-slate-500">
            Hamkor tashkilotlar va bo‘sh kvotalar
          </p>
        </div>

        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          {user?.role === Role.STUDENT
            ? 'Yangi korxona taklif qilish'
            : 'Korxona qo‘shish'}
        </button>
      </div>

      {showCreate && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Korxona ma’lumotlari
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              placeholder="Korxona nomi *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="STIR (INN)"
              value={form.tin}
              onChange={(e) => setForm({ ...form, tin: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Soha (IT, FinTech...)"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Manzil *"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Mas’ul shaxs F.I.Sh. *"
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Telefon raqami *"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
            >
              Bekor qilish
            </button>
            <button
              onClick={() => createCompanyMutation.mutate()}
              disabled={createCompanyMutation.isPending}
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white"
            >
              Saqlash
            </button>
          </div>
        </div>
      )}

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Korxona nomi, soha yoki STIR bo‘yicha qidirish..."
        className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
      />

      {isLoading ? (
        <div className="text-sm text-slate-500">Yuklanmoqda...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {companies.map((company) => (
            <div
              key={company.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-900">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {company.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {company.industry ?? 'Tashkilot'} • {company.address}
                      </p>
                    </div>
                  </div>
                  {company.isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Tasdiqlangan
                    </span>
                  ) : (
                    (user?.role === Role.CAREER_CENTER ||
                      user?.role === Role.ADMIN) && (
                      <button
                        onClick={() => verifyMutation.mutate(company.id)}
                        className="rounded-md bg-amber-100 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-200"
                      >
                        Tasdiqlash
                      </button>
                    )
                  )}
                </div>

                <div className="mt-4 space-y-2">
                  {company.practiceSlots.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Hozircha ochiq kvota yo‘q
                    </p>
                  ) : (
                    company.practiceSlots.map((slot) => {
                      const remaining = Math.max(0, slot.quota - slot.filledCount);
                      return (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                        >
                          <div>
                            <div className="text-sm font-medium text-slate-900">
                              {slot.titleUz}
                            </div>
                            <div className="text-xs text-slate-500">
                              Bo‘sh o‘rin: {remaining} / {slot.quota}
                            </div>
                          </div>
                          {user?.role === Role.STUDENT && (
                            <button
                              disabled={remaining === 0 || applyMutation.isPending}
                              onClick={() => applyMutation.mutate(slot)}
                              className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-40"
                            >
                              Ariza topshirish
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
