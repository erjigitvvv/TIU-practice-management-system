'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { StatusBadge } from '@/components/status-badge';

export default function StudentsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['applications', 'students-view'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          status: string;
          student: {
            firstName: string;
            lastName: string;
            email: string;
            studentProfile?: { studentCode: string; groupName: string } | null;
          };
          company: { name: string };
          supervisor?: { firstName: string; lastName: string } | null;
        }>;
      }>('/applications?limit=50'),
  });

  const apps = data?.items ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">
        Talabalar va Amaliyotchilar
      </h1>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Talaba</th>
              <th className="px-4 py-3">Guruh</th>
              <th className="px-4 py-3">Korxona</th>
              <th className="px-4 py-3">Ilmiy rahbar</th>
              <th className="px-4 py-3">Holat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  Yuklanmoqda...
                </td>
              </tr>
            ) : (
              apps.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-medium">
                    {a.student.lastName} {a.student.firstName}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {a.student.studentProfile?.groupName ?? '—'}
                  </td>
                  <td className="px-4 py-3">{a.company.name}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {a.supervisor
                      ? `${a.supervisor.lastName} ${a.supervisor.firstName}`
                      : 'Tayinlanmagan'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} />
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
