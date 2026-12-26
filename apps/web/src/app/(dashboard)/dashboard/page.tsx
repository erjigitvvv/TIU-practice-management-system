'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Users,
} from 'lucide-react';
import { Role } from '@tiu/shared';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/navigation';
import { StatusBadge } from '@/components/status-badge';

interface AppItem {
  id: string;
  status: string;
  currentStep: number;
  company: { name: string };
  practicePeriod: { nameUz: string; startDate: string; endDate: string };
  student: { firstName: string; lastName: string };
  approvalSteps: Array<{
    stepOrder: number;
    role: string;
    decision: string;
  }>;
  contract?: { id: string; contractNumber: string; verificationCode: string } | null;
}

export default function DashboardPage() {
  const { user } = useAuth();

  const { data: appsData } = useQuery({
    queryKey: ['applications', 'dashboard'],
    queryFn: () => apiFetch<{ items: AppItem[]; total: number }>('/applications?limit=10'),
    enabled: !!user,
  });

  const { data: pendingData } = useQuery({
    queryKey: ['applications', 'pendingForMe'],
    queryFn: () =>
      apiFetch<{ items: AppItem[]; total: number }>(
        '/applications?pendingForMe=true&limit=10',
      ),
    enabled: !!user && user.role !== Role.STUDENT,
  });

  if (!user) return null;

  const apps = appsData?.items ?? [];
  const latestApp = apps[0];
  const pendingApps = pendingData?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Xush kelibsiz, {user.firstName}!
          </h1>
          <p className="text-sm text-slate-500">
            Kabinet: <span className="font-medium text-blue-800">{ROLE_LABELS[user.role]}</span>
          </p>
        </div>

        {user.role === Role.STUDENT && !latestApp && (
          <Link
            href="/companies"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Building2 className="h-4 w-4" />
            Korxona tanlash va ariza topshirish
          </Link>
        )}
      </div>

      {user.role === Role.STUDENT ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Joriy amaliyot arizasi holati
              </h2>
              {latestApp && <StatusBadge status={latestApp.status} />}
            </div>

            {latestApp ? (
              <div className="space-y-6">
                <div className="grid gap-3 sm:grid-cols-5">
                  {latestApp.approvalSteps.map((step) => {
                    const done = step.decision === 'APPROVED';
                    const rejected = step.decision === 'REJECTED';
                    const current =
                      step.stepOrder === latestApp.currentStep &&
                      latestApp.status !== 'APPROVED' &&
                      latestApp.status !== 'REJECTED';
                    return (
                      <div
                        key={step.stepOrder}
                        className={`rounded-xl border p-3 ${
                          done
                            ? 'border-emerald-200 bg-emerald-50/60'
                            : rejected
                              ? 'border-rose-200 bg-rose-50/60'
                              : current
                                ? 'border-blue-300 bg-blue-50/60'
                                : 'border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <div className="text-[11px] font-semibold text-slate-500">
                          {step.stepOrder}-bosqich
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-slate-900">
                          {ROLE_LABELS[step.role as Role] ?? step.role}
                        </div>
                        <div className="mt-2">
                          <StatusBadge status={step.decision} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-sm">
                  <div>
                    <span className="text-slate-500">Korxona: </span>
                    <span className="font-semibold text-slate-900">
                      {latestApp.company.name}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href="/practice/logbook"
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Kundalik yozish
                    </Link>
                    <Link
                      href="/documents"
                      className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                    >
                      Hujjatlarim
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Sizda hali faol ariza mavjud emas. Boshlash uchun Korxonalar
                bo‘limidan amaliyot o‘rnini tanlang.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">Tasdiq kutayotganlar</span>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {pendingData?.total ?? 0}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">Jami arizalar</span>
                <FileText className="h-4 w-4 text-blue-700" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {appsData?.total ?? 0}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">Tasdiqlanganlar</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {apps.filter((a) => a.status === 'APPROVED').length}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Mening tasdig‘imni kutayotgan arizalar
              </h2>
              <Link
                href="/documents/applications"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:underline"
              >
                Barchasi <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {pendingApps.length === 0 ? (
              <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
                <Users className="h-4 w-4" />
                Hozircha tasdiqlash uchun ariza yo‘q.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingApps.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {app.student.lastName} {app.student.firstName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {app.company.name} • {app.practicePeriod.nameUz}
                      </div>
                    </div>
                    <Link
                      href="/documents/applications"
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Ko‘rish
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
