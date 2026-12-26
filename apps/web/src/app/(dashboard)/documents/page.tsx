'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Download, ExternalLink, FileText } from 'lucide-react';
import { apiFetch, getAccessToken, getApiBaseUrl } from '@/lib/api';
import { StatusBadge } from '@/components/status-badge';

interface ContractItem {
  id: string;
  contractNumber: string;
  verificationCode: string;
  status: string;
  createdAt: string;
  application: {
    student: { firstName: string; lastName: string };
    company: { name: string };
    practicePeriod: { nameUz: string };
  };
}

export default function DocumentsPage() {
  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ['contracts'],
    queryFn: () => apiFetch<ContractItem[]>('/contracts'),
  });

  const handleDownload = async (id: string, contractNumber: string) => {
    const token = getAccessToken();
    const res = await fetch(`${getApiBaseUrl()}/contracts/${id}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${contractNumber}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Hujjatlar va Shartnomalar
        </h1>
        <p className="text-sm text-slate-500">
          QR-kodli elektron shartnomalar va yo‘llanmalar
        </p>
      </div>

      {isLoading ? (
        <div className="text-sm text-slate-500">Yuklanmoqda...</div>
      ) : contracts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Hozircha shakllantirilgan shartnomalar mavjud emas. Ariza 5 ta
          bosqichdan o‘tgach avtomatik yaratiladi.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {contracts.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-900">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-mono text-sm font-bold text-slate-900">
                      {c.contractNumber}
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.application.student.lastName}{' '}
                      {c.application.student.firstName} •{' '}
                      {c.application.company.name}
                    </div>
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <Link
                  href={`/verify/${c.verificationCode}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:underline"
                >
                  QR Verifikatsiya ({c.verificationCode})
                  <ExternalLink className="h-3 w-3" />
                </Link>

                <button
                  onClick={() => void handleDownload(c.id, c.contractNumber)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF yuklab olish
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
