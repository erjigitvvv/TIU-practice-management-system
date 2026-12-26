'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { Role } from '@tiu/shared';
import { apiFetch } from '@/lib/api';
import { ROLE_LABELS } from '@/lib/navigation';

export default function UsersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          email: string;
          firstName: string;
          lastName: string;
          role: Role;
          isActive: boolean;
        }>;
      }>('/users?limit=50'),
  });

  const users = data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Foydalanuvchilar</h1>
        <Link
          href="/users/import"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white"
        >
          <Upload className="h-4 w-4" />
          Ommaviy Import (CSV)
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">F.I.Sh.</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Holat</th>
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
              users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium">
                    {u.lastName} {u.firstName}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3 text-xs font-medium text-blue-800">
                    {ROLE_LABELS[u.role]}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {u.isActive ? 'Faol' : 'Nofaol'}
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
