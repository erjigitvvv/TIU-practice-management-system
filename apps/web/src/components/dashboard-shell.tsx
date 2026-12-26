'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Home,
  Layers,
  LogOut,
  Menu,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { NavItem, ROLE_LABELS, ROLE_NAVIGATION } from '@/lib/navigation';

function NavIcon({ name }: { name: NavItem['icon'] }) {
  const cls = 'h-4 w-4 shrink-0';
  switch (name) {
    case 'home':
      return <Home className={cls} />;
    case 'briefcase':
      return <Briefcase className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'file-text':
      return <FileText className={cls} />;
    case 'clipboard':
      return <ClipboardCheck className={cls} />;
    case 'building':
      return <Building2 className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'users':
      return <Users className={cls} />;
    case 'calendar':
      return <Calendar className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
  }
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () =>
      apiFetch<Array<{ id: string; isRead: boolean }>>('/notifications'),
    enabled: !!user,
  });

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-900 border-t-transparent" />
      </div>
    );
  }

  const navItems = ROLE_NAVIGATION[user.role] ?? [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-900 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">TIU Practice</div>
            <div className="text-[11px] font-medium text-blue-700">
              {ROLE_LABELS[user.role]}
            </div>
          </div>
        </div>

        <nav className="space-y-1 p-3">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <div key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-blue-50 text-blue-900'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
                {item.children && (
                  <div className="ml-6 mt-1 space-y-1 border-l border-slate-200 pl-3">
                    {item.children.map((sub) => {
                      const subActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setMobileOpen(false)}
                          className={`block rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                            subActive
                              ? 'bg-blue-50 text-blue-900'
                              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {sub.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-3">
        <div className="mb-2 rounded-lg bg-slate-50 px-3 py-2">
          <div className="truncate text-xs font-semibold text-slate-900">
            {user.lastName} {user.firstName}
          </div>
          <div className="truncate text-[11px] text-slate-500">{user.email}</div>
        </div>
        <button
          onClick={() => void logout()}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" />
          <span>Chiqish</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-slate-200 bg-white">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1 text-slate-500"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-800">
              TIU Amaliyot Boshqaruv Tizimi
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
