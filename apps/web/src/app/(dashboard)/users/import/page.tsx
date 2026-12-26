'use client';

import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';

export default function BulkImportPage() {
  const [csvText, setCsvText] = useState(
    'email,password,firstName,lastName,role\nstudent.new@tiu.uz,Password123!,Sardor,Aliyev,STUDENT',
  );

  const importMutation = useMutation({
    mutationFn: () => {
      const lines = csvText.trim().split(/\r?\n/);
      const headers = lines[0].split(',').map((h) => h.trim());
      const users = lines.slice(1).map((line) => {
        const vals = line.split(',').map((v) => v.trim());
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => {
          obj[h] = vals[i] ?? '';
        });
        return obj;
      });
      return apiFetch<{ created: number; skipped: number }>('/users/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ users }),
      });
    },
    onSuccess: (res) => {
      toast.success(`Yaratildi: ${res.created}, O‘tkazib yuborildi: ${res.skipped}`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Xatolik'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">
        Foydalanuvchilarni Ommaviy Import Qilish (CSV)
      </h1>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <p className="text-xs text-slate-500">
          CSV formatida kiriting: <code>email,password,firstName,lastName,role</code>
        </p>
        <textarea
          rows={8}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs"
        />
        <button
          onClick={() => importMutation.mutate()}
          disabled={importMutation.isPending}
          className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white"
        >
          Import qilish
        </button>
      </div>
    </div>
  );
}
