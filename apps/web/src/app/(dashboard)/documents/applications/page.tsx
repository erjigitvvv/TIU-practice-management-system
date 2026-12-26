'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, X } from 'lucide-react';
import { Role } from '@tiu/shared';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/navigation';
import { StatusBadge } from '@/components/status-badge';

interface AppDetail {
  id: string;
  status: string;
  currentStep: number;
  motivation?: string | null;
  rejectionReason?: string | null;
  student: {
    firstName: string;
    lastName: string;
    email: string;
    studentProfile?: { groupName: string; studentCode: string } | null;
  };
  company: { name: string };
  practicePeriod: { nameUz: string };
  supervisor?: { id: string; firstName: string; lastName: string } | null;
  approvalSteps: Array<{
    stepOrder: number;
    role: string;
    decision: string;
    comment?: string | null;
  }>;
}

export default function ApplicationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<AppDetail | null>(null);
  const [comment, setComment] = useState('');
  const [supervisorId, setSupervisorId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['applications', 'list'],
    queryFn: () => apiFetch<{ items: AppDetail[] }>('/applications?limit=50'),
  });

  const { data: supervisors = [] } = useQuery({
    queryKey: ['supervisors-list'],
    queryFn: () =>
      apiFetch<Array<{ id: string; firstName: string; lastName: string }>>(
        '/users/supervisors',
      ),
    enabled:
      user?.role === Role.HEAD_OF_DEPARTMENT || user?.role === Role.ADMIN,
  });

  const decisionMutation = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string;
      decision: 'APPROVED' | 'REJECTED';
    }) =>
      apiFetch(`/applications/${id}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          comment: comment || undefined,
          supervisorId: supervisorId || undefined,
        }),
      }),
    onSuccess: () => {
      toast.success('Qaror saqlandi');
      setSelected(null);
      setComment('');
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  const apps = data?.items ?? [];

  const canActOnSelected =
    selected &&
    user &&
    selected.status !== 'APPROVED' &&
    selected.status !== 'REJECTED' &&
    (user.role === Role.ADMIN ||
      selected.approvalSteps.find((s) => s.stepOrder === selected.currentStep)
        ?.role === user.role);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Arizalar</h1>
        <p className="text-sm text-slate-500">
          Amaliyot arizalari va 5 bosqichli tasdiqlash jarayoni
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Talaba</th>
              <th className="px-4 py-3">Korxona</th>
              <th className="px-4 py-3">Bosqich</th>
              <th className="px-4 py-3">Holat</th>
              <th className="px-4 py-3 text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  Yuklanmoqda...
                </td>
              </tr>
            ) : apps.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  Arizalar topilmadi
                </td>
              </tr>
            ) : (
              apps.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">
                      {app.student.lastName} {app.student.firstName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {app.student.studentProfile?.groupName ?? app.student.email}
                    </div>
                  </td>
                  <td className="px-4 py-3">{app.company.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {app.currentStep} / 5
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelected(app)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Batafsil
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-white p-6 shadow-xl">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {selected.student.lastName} {selected.student.firstName}
                  </h2>
                  <p className="text-xs text-slate-500">{selected.company.name}</p>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500">
                  Tasdiqlash bosqichlari
                </div>
                {selected.approvalSteps.map((s) => (
                  <div
                    key={s.stepOrder}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span>
                      {s.stepOrder}. {ROLE_LABELS[s.role as Role] ?? s.role}
                    </span>
                    <StatusBadge status={s.decision} />
                  </div>
                ))}
              </div>

              {canActOnSelected && (
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  {(user?.role === Role.HEAD_OF_DEPARTMENT ||
                    user?.role === Role.ADMIN) && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Ilmiy rahbar biriktirish
                      </label>
                      <select
                        value={supervisorId}
                        onChange={(e) => setSupervisorId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="">O‘zgarishsiz</option>
                        {supervisors.map((sup) => (
                          <option key={sup.id} value={sup.id}>
                            {sup.lastName} {sup.firstName}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Izoh (Rad etishda majburiy)
                    </label>
                    <textarea
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                      placeholder="Izoh yozing..."
                    />
                  </div>
                </div>
              )}
            </div>

            {canActOnSelected && (
              <div className="mt-6 flex gap-2 border-t border-slate-200 pt-4">
                <button
                  onClick={() =>
                    decisionMutation.mutate({
                      id: selected.id,
                      decision: 'REJECTED',
                    })
                  }
                  disabled={decisionMutation.isPending}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
                >
                  <X className="h-4 w-4" /> Rad etish
                </button>
                <button
                  onClick={() =>
                    decisionMutation.mutate({
                      id: selected.id,
                      decision: 'APPROVED',
                    })
                  }
                  disabled={decisionMutation.isPending}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  <Check className="h-4 w-4" /> Tasdiqlash
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
