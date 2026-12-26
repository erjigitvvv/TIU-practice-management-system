'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Role } from '@tiu/shared';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { StatusBadge } from '@/components/status-badge';

interface ReportItem {
  id: string;
  title: string;
  summary: string;
  status: string;
  supervisorFeedback?: string | null;
  student: { firstName: string; lastName: string };
}

export default function ReportsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState('');

  const { data: appsData } = useQuery({
    queryKey: ['applications', 'reports'],
    queryFn: () =>
      apiFetch<{ items: Array<{ id: string; status: string }> }>('/applications?limit=5'),
    enabled: user?.role === Role.STUDENT,
  });

  const { data: reports = [] } = useQuery({
    queryKey: ['reports'],
    queryFn: () => apiFetch<ReportItem[]>('/reports'),
  });

  const approvedApp = appsData?.items?.find((a) => a.status === 'APPROVED');

  const submitMutation = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append('applicationId', approvedApp?.id ?? '');
      formData.append('title', title);
      formData.append('summary', summary);
      if (file) formData.append('file', file);
      return apiFetch('/reports', { method: 'POST', body: formData });
    },
    onSuccess: () => {
      toast.success('Yakuniy hisobot yuborildi');
      setTitle('');
      setSummary('');
      setFile(null);
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  const reviewMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'APPROVED' | 'REVISION_REQUIRED';
    }) =>
      apiFetch(`/reports/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status, supervisorFeedback: feedback || undefined }),
      }),
    onSuccess: () => {
      toast.success('Hisobot ko‘rib chiqildi');
      setFeedback('');
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Yakuniy Hisobotlar</h1>

      {user?.role === Role.STUDENT && approvedApp && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Hisobot topshirish
          </h2>
          <input
            placeholder="Hisobot mavzusi *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            placeholder="Amaliyot bo‘yicha umumiy xulosa *"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm text-slate-600"
          />
          <div>
            <button
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending}
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white"
            >
              Hisobotni yuborish
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {reports.map((r) => (
          <div
            key={r.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">{r.title}</h3>
                <p className="text-xs text-slate-500">
                  {r.student.lastName} {r.student.firstName}
                </p>
              </div>
              <StatusBadge status={r.status} />
            </div>
            <p className="text-sm text-slate-700">{r.summary}</p>
            {r.supervisorFeedback && (
              <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                Rahbar izohi: {r.supervisorFeedback}
              </div>
            )}

            {(user?.role === Role.SUPERVISOR ||
              user?.role === Role.HEAD_OF_DEPARTMENT ||
              user?.role === Role.ADMIN) && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <input
                  placeholder="Izoh (ixtiyoriy)"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button
                  onClick={() =>
                    reviewMutation.mutate({
                      id: r.id,
                      status: 'REVISION_REQUIRED',
                    })
                  }
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800"
                >
                  Qayta ishlashga
                </button>
                <button
                  onClick={() =>
                    reviewMutation.mutate({ id: r.id, status: 'APPROVED' })
                  }
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
                >
                  Tasdiqlash
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
