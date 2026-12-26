import React from 'react';

const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SIGNED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PRESENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  GENERATED: 'bg-blue-50 text-blue-700 border-blue-200',
  SUBMITTED: 'bg-blue-50 text-blue-700 border-blue-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_SUPERVISOR: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_HEAD: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_DEAN: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_CAREER: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_MENTOR: 'bg-amber-50 text-amber-700 border-amber-200',
  LATE: 'bg-amber-50 text-amber-700 border-amber-200',
  REVISION_REQUIRED: 'bg-amber-50 text-amber-700 border-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  ABSENT: 'bg-rose-50 text-rose-700 border-rose-200',
  REVOKED: 'bg-rose-50 text-rose-700 border-rose-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  EXCUSED: 'bg-sky-50 text-sky-700 border-sky-200',
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Qoralama',
  PENDING: 'Kutilmoqda',
  PENDING_SUPERVISOR: 'Rahbar tasdig‘ida',
  PENDING_HEAD: 'Kafedra tasdig‘ida',
  PENDING_DEAN: 'Dekanat tasdig‘ida',
  PENDING_CAREER: 'Karyera markazida',
  PENDING_MENTOR: 'Mentor tasdig‘ida',
  APPROVED: 'Tasdiqlangan',
  REJECTED: 'Rad etilgan',
  GENERATED: 'Chiqarilgan',
  SIGNED: 'Imzolangan',
  REVOKED: 'Bekor qilingan',
  PRESENT: 'Kelgan',
  LATE: 'Kechikkan',
  EXCUSED: 'Sababli',
  ABSENT: 'Kelmagan',
  SUBMITTED: 'Topshirilgan',
  REVISION_REQUIRED: 'Qayta ishlash kerak',
};

export function StatusBadge({ status }: { status: string }) {
  const cls =
    STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
