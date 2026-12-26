'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AttendanceStatus } from '@tiu/shared';
import { apiFetch } from '@/lib/api';
import { StatusBadge } from '@/components/status-badge';

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const { data: appsData } = useQuery({
    queryKey: ['applications', 'attendance-mark'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          status: string;
          student: { firstName: string; lastName: string };
        }>;
      }>('/applications?status=APPROVED&limit=50'),
  });

  const { data: records = [] } = useQuery({
    queryKey: ['attendance'],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          date: string;
          status: string;
          student: { firstName: string; lastName: string };
        }>
      >('/attendance'),
  });

  const markMutation = useMutation({
    mutationFn: ({
      applicationId,
      status,
    }: {
      applicationId: string;
      status: AttendanceStatus;
    }) =>
      apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({ applicationId, date, status }),
      }),
    onSuccess: () => {
      toast.success('Davomat belgilandi');
      void queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  const approvedApps = appsData?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-slate-900">Davomat Jurnali</h1>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Amaliyotchilarni belgilash ({date})
        </h2>
        <div className="divide-y divide-slate-100">
          {approvedApps.map((app) => (
            <div
              key={app.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <span className="font-medium">
                {app.student.lastName} {app.student.firstName}
              </span>
              <div className="flex gap-1.5">
                {[
                  AttendanceStatus.PRESENT,
                  AttendanceStatus.LATE,
                  AttendanceStatus.EXCUSED,
                  AttendanceStatus.ABSENT,
                ].map((st) => (
                  <button
                    key={st}
                    onClick={() =>
                      markMutation.mutate({ applicationId: app.id, status: st })
                    }
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs hover:bg-slate-50"
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Oxirgi qaydlar
        </h2>
        <div className="divide-y divide-slate-100">
          {records.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
              <span>
                {r.student.lastName} {r.student.firstName} —{' '}
                <span className="font-mono text-xs text-slate-500">
                  {r.date.slice(0, 10)}
                </span>
              </span>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
