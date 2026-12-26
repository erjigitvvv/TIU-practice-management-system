'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, Plus, X } from 'lucide-react';
import { Role } from '@tiu/shared';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { StatusBadge } from '@/components/status-badge';

interface LogbookItem {
  id: string;
  entryDate: string;
  tasksCompleted: string;
  skillsLearned?: string | null;
  hoursSpent: number;
  status: string;
  mentorApproved: boolean;
  supervisorApproved: boolean;
  student: { firstName: string; lastName: string };
}

export default function LogbookPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [tasksCompleted, setTasksCompleted] = useState('');
  const [skillsLearned, setSkillsLearned] = useState('');
  const [hoursSpent, setHoursSpent] = useState(8);

  const { data: appsData } = useQuery({
    queryKey: ['applications', 'logbook'],
    queryFn: () =>
      apiFetch<{ items: Array<{ id: string; status: string }> }>('/applications?limit=5'),
    enabled: user?.role === Role.STUDENT,
  });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['logbook'],
    queryFn: () => apiFetch<LogbookItem[]>('/logbook'),
  });

  const approvedApp = appsData?.items?.find((a) => a.status === 'APPROVED');

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/logbook', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: approvedApp?.id,
          entryDate,
          tasksCompleted,
          skillsLearned: skillsLearned || undefined,
          hoursSpent,
        }),
      }),
    onSuccess: () => {
      toast.success('Kundalik yozuvi qo‘shildi');
      setShowForm(false);
      setTasksCompleted('');
      setSkillsLearned('');
      void queryClient.invalidateQueries({ queryKey: ['logbook'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) =>
      apiFetch(`/logbook/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      toast.success('Kundalik holati yangilandi');
      void queryClient.invalidateQueries({ queryKey: ['logbook'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  const canReview =
    user?.role === Role.COMPANY_MENTOR ||
    user?.role === Role.SUPERVISOR ||
    user?.role === Role.ADMIN;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Amaliyot Kundaligi</h1>
          <p className="text-sm text-slate-500">
            Bajarilgan ishlar va Mentor/Rahbar tasdig‘i
          </p>
        </div>

        {user?.role === Role.STUDENT && approvedApp && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            Yangi yozuv qo‘shish
          </button>
        )}
      </div>

      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Sana
              </label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Sarflangan soat
              </label>
              <input
                type="number"
                min={0.5}
                max={24}
                step={0.5}
                value={hoursSpent}
                onChange={(e) => setHoursSpent(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Bajarilgan ishlar *
            </label>
            <textarea
              rows={3}
              value={tasksCompleted}
              onChange={(e) => setTasksCompleted(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
              placeholder="Bugun qanday vazifalar bajarildi..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              O‘rganilgan ko‘nikmalar
            </label>
            <input
              value={skillsLearned}
              onChange={(e) => setSkillsLearned(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
            >
              Bekor qilish
            </button>
            <button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white"
            >
              Saqlash
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {isLoading ? (
          <div className="text-sm text-slate-500">Yuklanmoqda...</div>
        ) : entries.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Kundalik yozuvlari hali mavjud emas.
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-900">
                      {entry.entryDate.slice(0, 10)}
                    </span>
                    <span className="text-xs text-slate-500">
                      • {entry.hoursSpent} soat
                    </span>
                    {user?.role !== Role.STUDENT && (
                      <span className="text-xs font-medium text-slate-700">
                        • {entry.student.lastName} {entry.student.firstName}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-slate-800">
                    {entry.tasksCompleted}
                  </p>
                  {entry.skillsLearned && (
                    <p className="mt-1 text-xs text-slate-500">
                      Ko‘nikmalar: {entry.skillsLearned}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={entry.status} />
                  <div className="flex gap-2 text-[11px] text-slate-500">
                    <span>Mentor: {entry.mentorApproved ? '✓' : '⏳'}</span>
                    <span>Rahbar: {entry.supervisorApproved ? '✓' : '⏳'}</span>
                  </div>
                  {canReview && (
                    <div className="flex gap-1.5">
                      <button
                        onClick={() =>
                          reviewMutation.mutate({ id: entry.id, status: 'APPROVED' })
                        }
                        className="rounded-md bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                        title="Tasdiqlash"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          reviewMutation.mutate({ id: entry.id, status: 'REJECTED' })
                        }
                        className="rounded-md bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                        title="Rad etish"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
