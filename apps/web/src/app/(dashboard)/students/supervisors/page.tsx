'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export default function SupervisorsWorkloadPage() {
  const { data: supervisors = [], isLoading } = useQuery({
    queryKey: ['supervisors-workload'],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          firstName: string;
          lastName: string;
          email: string;
          _count: { supervisedApplications: number };
        }>
      >('/users/supervisors'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">
        O‘qituvchilar (Ilmiy rahbarlar) yuklamasi
      </h1>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">F.I.Sh.</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Biriktirilgan talabalar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                  Yuklanmoqda...
                </td>
              </tr>
            ) : (
              supervisors.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium">
                    {s.lastName} {s.firstName}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{s.email}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-blue-900">
                    {s._count.supervisedApplications}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
