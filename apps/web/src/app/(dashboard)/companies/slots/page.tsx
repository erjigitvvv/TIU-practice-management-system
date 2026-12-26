'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';

export default function SlotsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    companyId: '',
    practicePeriodId: '',
    titleUz: '',
    titleRu: '',
    titleEn: '',
    quota: 5,
  });

  const { data: companiesData } = useQuery({
    queryKey: ['companies-list'],
    queryFn: () => apiFetch<{ items: Array<{ id: string; name: string }> }>('/companies?limit=100'),
  });
  const { data: periods = [] } = useQuery({
    queryKey: ['periods-list'],
    queryFn: () => apiFetch<Array<{ id: string; nameUz: string }>>('/academic/periods'),
  });
  const { data: slots = [] } = useQuery({
    queryKey: ['slots-list'],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          titleUz: string;
          quota: number;
          filledCount: number;
          company: { name: string };
          practicePeriod: { nameUz: string };
        }>
      >('/companies/slots'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/companies/slots', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          titleRu: form.titleRu || form.titleUz,
          titleEn: form.titleEn || form.titleUz,
        }),
      }),
    onSuccess: () => {
      toast.success('Kvota yaratildi');
      void queryClient.invalidateQueries({ queryKey: ['slots-list'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Amaliyot Kvotalari</h1>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">
          Yangi kvota ochish
        </h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <select
            value={form.companyId}
            onChange={(e) => setForm({ ...form, companyId: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Korxona tanlang</option>
            {(companiesData?.items ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={form.practicePeriodId}
            onChange={(e) =>
              setForm({ ...form, practicePeriodId: e.target.value })
            }
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Amaliyot davri</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameUz}
              </option>
            ))}
          </select>
          <input
            placeholder="Yo‘nalish nomi (mas. Backend Intern)"
            value={form.titleUz}
            onChange={(e) => setForm({ ...form, titleUz: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={1}
            value={form.quota}
            onChange={(e) =>
              setForm({ ...form, quota: Number(e.target.value) })
            }
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={() => createMutation.mutate()}
          className="mt-4 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white"
        >
          Kvota yaratish
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Korxona</th>
              <th className="px-4 py-3">Lavozim / Yo‘nalish</th>
              <th className="px-4 py-3">Davr</th>
              <th className="px-4 py-3">Band / Kvota</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {slots.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium">{s.company.name}</td>
                <td className="px-4 py-3">{s.titleUz}</td>
                <td className="px-4 py-3 text-slate-500">
                  {s.practicePeriod.nameUz}
                </td>
                <td className="px-4 py-3 font-mono">
                  {s.filledCount} / {s.quota}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
