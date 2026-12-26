'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export default function AuditPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['audit'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          action: string;
          entityType: string;
          entityId?: string | null;
          createdAt: string;
          user?: { email: string; role: string } | null;
        }>;
      }>('/audit?limit=50'),
  });

  const logs = data?.items ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Audit Log</h1>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Vaqt</th>
              <th className="px-4 py-3">Foydalanuvchi</th>
              <th className="px-4 py-3">Amal</th>
              <th className="px-4 py-3">Obyekt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  Yuklanmoqda...
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {l.createdAt.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {l.user ? `${l.user.email} (${l.user.role})` : 'System'}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-900">
                    {l.action}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {l.entityType} {l.entityId ?? ''}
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
