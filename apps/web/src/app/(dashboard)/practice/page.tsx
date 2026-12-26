'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Building2, Calendar, UserCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { StatusBadge } from '@/components/status-badge';

export default function PracticePage() {
  const { data: appsData } = useQuery({
    queryKey: ['applications', 'practice'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          status: string;
          company: { name: string; address: string; contactName: string; contactPhone: string };
          practicePeriod: { nameUz: string; startDate: string; endDate: string };
          supervisor?: { firstName: string; lastName: string; email: string } | null;
        }>;
      }>('/applications?limit=5'),
  });

  const { data: attendances = [] } = useQuery({
    queryKey: ['attendance'],
    queryFn: () =>
      apiFetch<Array<{ id: string; date: string; status: string; notes?: string | null }>>(
        '/attendance',
      ),
  });

  const app = appsData?.items?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Amaliyotim</h1>
          <p className="text-sm text-slate-500">
            Biriktirilgan korxona, rahbar va davomat holati
          </p>
        </div>
        <Link
          href="/practice/logbook"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          <BookOpen className="h-4 w-4" />
          Kundaligimga o‘tish
        </Link>
      </div>

      {!app ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Sizda hali faol amaliyot yo‘q.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Building2 className="h-4 w-4 text-blue-800" />
              Korxona ma’lumotlari
            </div>
            <div className="text-sm">
              <div className="font-medium text-slate-900">{app.company.name}</div>
              <div className="text-slate-500">{app.company.address}</div>
              <div className="mt-2 text-xs text-slate-600">
                Mentor/Kontakt: {app.company.contactName} ({app.company.contactPhone})
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <UserCheck className="h-4 w-4 text-blue-800" />
              Muddat va Ilmiy rahbar
            </div>
            <div className="text-sm">
              <div className="font-medium text-slate-900">
                {app.practicePeriod.nameUz}
              </div>
              <div className="text-slate-500">
                {app.practicePeriod.startDate.slice(0, 10)} —{' '}
                {app.practicePeriod.endDate.slice(0, 10)}
              </div>
              <div className="mt-2 text-xs text-slate-600">
                Ilmiy rahbar:{' '}
                {app.supervisor
                  ? `${app.supervisor.lastName} ${app.supervisor.firstName}`
                  : 'Tayinlanmagan'}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Calendar className="h-4 w-4 text-blue-800" />
          Davomat tarixi
        </div>
        {attendances.length === 0 ? (
          <p className="text-sm text-slate-500">Hali davomat qayd etilmagan.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {attendances.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-mono text-slate-700">
                  {a.date.slice(0, 10)}
                </span>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
