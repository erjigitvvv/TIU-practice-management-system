'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Role } from '@tiu/shared';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

interface EvalRow {
  id: string;
  applicationId: string;
  mentorScore?: number | null;
  supervisorScore?: number | null;
  headScore?: number | null;
  totalScore?: number | null;
  finalGrade?: string | null;
  student: { firstName: string; lastName: string };
  application: { company: { name: string } };
}

export default function EvaluationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [scores, setScores] = useState<Record<string, number>>({});

  const { data: appsData } = useQuery({
    queryKey: ['applications', 'eval'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          student: { firstName: string; lastName: string };
          company: { name: string };
          evaluation?: {
            mentorScore?: number | null;
            supervisorScore?: number | null;
            headScore?: number | null;
            totalScore?: number | null;
            finalGrade?: string | null;
          } | null;
        }>;
      }>('/applications?status=APPROVED&limit=50'),
  });

  const { data: evals = [] } = useQuery({
    queryKey: ['evaluations'],
    queryFn: () => apiFetch<EvalRow[]>('/evaluations'),
  });

  const gradeMutation = useMutation({
    mutationFn: ({ applicationId, score }: { applicationId: string; score: number }) =>
      apiFetch(`/evaluations/${applicationId}`, {
        method: 'POST',
        body: JSON.stringify({ score }),
      }),
    onSuccess: () => {
      toast.success('Baho saqlandi');
      void queryClient.invalidateQueries({ queryKey: ['evaluations'] });
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  const canGrade =
    user?.role === Role.COMPANY_MENTOR ||
    user?.role === Role.SUPERVISOR ||
    user?.role === Role.HEAD_OF_DEPARTMENT;

  const apps = appsData?.items ?? [];

  const rows: Array<{
    appId: string;
    studentName: string;
    companyName: string;
    mentorScore?: number | null;
    supervisorScore?: number | null;
    headScore?: number | null;
    totalScore?: number | null;
    finalGrade?: string | null;
  }> = canGrade
    ? apps.map((a) => ({
        appId: a.id,
        studentName: `${a.student.lastName} ${a.student.firstName}`,
        companyName: a.company.name,
        mentorScore: a.evaluation?.mentorScore,
        supervisorScore: a.evaluation?.supervisorScore,
        headScore: a.evaluation?.headScore,
        totalScore: a.evaluation?.totalScore,
        finalGrade: a.evaluation?.finalGrade,
      }))
    : evals.map((e) => ({
        appId: e.applicationId,
        studentName: `${e.student.lastName} ${e.student.firstName}`,
        companyName: e.application.company.name,
        mentorScore: e.mentorScore,
        supervisorScore: e.supervisorScore,
        headScore: e.headScore,
        totalScore: e.totalScore,
        finalGrade: e.finalGrade,
      }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Baholash (40% Mentor + 40% Rahbar + 20% Kafedra)
        </h1>
        <p className="text-sm text-slate-500">
          0–100 ball shkalasi bo‘yicha yakuniy natijalar
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Talaba</th>
              <th className="px-4 py-3">Korxona</th>
              <th className="px-4 py-3">Mentor (40%)</th>
              <th className="px-4 py-3">Rahbar (40%)</th>
              <th className="px-4 py-3">Kafedra (20%)</th>
              <th className="px-4 py-3">Umumiy / Baho</th>
              {canGrade && <th className="px-4 py-3 text-right">Baho qo‘yish</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.appId}>
                <td className="px-4 py-3 font-medium">{row.studentName}</td>
                <td className="px-4 py-3 text-slate-500">{row.companyName}</td>
                <td className="px-4 py-3 font-mono">{row.mentorScore ?? '—'}</td>
                <td className="px-4 py-3 font-mono">{row.supervisorScore ?? '—'}</td>
                <td className="px-4 py-3 font-mono">{row.headScore ?? '—'}</td>
                <td className="px-4 py-3 font-mono font-bold text-blue-900">
                  {row.totalScore ?? '—'}{' '}
                  {row.finalGrade ? `(${row.finalGrade})` : ''}
                </td>
                {canGrade && (
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        placeholder="0-100"
                        value={scores[row.appId] ?? ''}
                        onChange={(e) =>
                          setScores({
                            ...scores,
                            [row.appId]: Number(e.target.value),
                          })
                        }
                        className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs"
                      />
                      <button
                        onClick={() =>
                          gradeMutation.mutate({
                            applicationId: row.appId,
                            score: scores[row.appId] ?? 0,
                          })
                        }
                        className="rounded-md bg-blue-900 px-2.5 py-1 text-xs font-medium text-white"
                      >
                        Saqlash
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
