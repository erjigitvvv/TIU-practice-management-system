'use client';

import React, { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { StatusBadge } from '@/components/status-badge';

interface VerifyResponse {
  contractNumber: string;
  verificationCode: string;
  status: string;
  createdAt: string;
  application: {
    student: {
      firstName: string;
      lastName: string;
      middleName?: string | null;
      faculty?: { nameUz: string } | null;
      department?: { nameUz: string } | null;
      studentProfile?: { studentCode: string; groupName: string } | null;
    };
    company: { name: string; tin?: string | null; address: string };
    practicePeriod: { nameUz: string; startDate: string; endDate: string };
  };
}

export default function VerifyContractPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);

  const { data, isLoading, error } = useQuery({
    queryKey: ['verify-contract', code],
    queryFn: () => apiFetch<VerifyResponse>(`/contracts/verify/${code}`),
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-800">
            Tashkent International University
          </div>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Shartnoma Haqiqiyligini Tekshirish
          </h1>
        </div>

        {isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">
            Tekshirilmoqda...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
            <div className="mt-2 font-semibold text-rose-900">
              Hujjat topilmadi
            </div>
            <p className="mt-1 text-xs text-rose-700">
              Kod: <span className="font-mono">{code}</span>
            </p>
          </div>
        )}

        {data && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                <div>
                  <div className="text-sm font-bold text-emerald-900">
                    {data.contractNumber}
                  </div>
                  <div className="text-xs text-emerald-700">
                    Kod: {data.verificationCode}
                  </div>
                </div>
              </div>
              <StatusBadge status={data.status} />
            </div>

            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Talaba</dt>
                <dd className="font-medium text-slate-900">
                  {data.application.student.lastName}{' '}
                  {data.application.student.firstName}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Fakultet / Guruh</dt>
                <dd className="font-medium text-slate-900">
                  {data.application.student.faculty?.nameUz} (
                  {data.application.student.studentProfile?.groupName ?? 'N/A'})
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Korxona</dt>
                <dd className="font-medium text-slate-900">
                  {data.application.company.name}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Amaliyot davri</dt>
                <dd className="font-medium text-slate-900">
                  {data.application.practicePeriod.startDate.slice(0, 10)} —{' '}
                  {data.application.practicePeriod.endDate.slice(0, 10)}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
