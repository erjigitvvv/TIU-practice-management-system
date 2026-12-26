'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export default function AcademicPage() {
  const { data: faculties = [] } = useQuery({
    queryKey: ['faculties'],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          code: string;
          nameUz: string;
          departments: Array<{ id: string; code: string; nameUz: string }>;
        }>
      >('/academic/faculties'),
  });

  const { data: periods = [] } = useQuery({
    queryKey: ['periods'],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          nameUz: string;
          academicYear: string;
          startDate: string;
          endDate: string;
        }>
      >('/academic/periods'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Akademik Tuzilma</h1>

      <div className="grid gap-4 md:grid-cols-2">
        {faculties.map((f) => (
          <div
            key={f.id}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="text-xs font-mono text-blue-800">{f.code}</div>
            <h2 className="text-base font-bold text-slate-900">{f.nameUz}</h2>
            <ul className="mt-3 space-y-1 text-sm text-slate-600">
              {f.departments.map((d) => (
                <li key={d.id}>
                  • {d.nameUz} ({d.code})
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Amaliyot davrlari
        </h2>
        <div className="divide-y divide-slate-100 text-sm">
          {periods.map((p) => (
            <div key={p.id} className="flex justify-between py-2.5">
              <span className="font-medium">{p.nameUz}</span>
              <span className="font-mono text-xs text-slate-500">
                {p.startDate.slice(0, 10)} — {p.endDate.slice(0, 10)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
