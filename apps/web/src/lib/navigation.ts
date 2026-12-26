import { Role } from '@tiu/shared';

export interface NavItem {
  label: string;
  href: string;
  icon:
    | 'home'
    | 'briefcase'
    | 'book'
    | 'file-text'
    | 'clipboard'
    | 'building'
    | 'award'
    | 'users'
    | 'calendar'
    | 'shield'
    | 'layers';
  children?: Array<{ label: string; href: string }>;
}

export const ROLE_LABELS: Record<Role, string> = {
  [Role.STUDENT]: 'Talaba',
  [Role.SUPERVISOR]: 'Ilmiy rahbar',
  [Role.HEAD_OF_DEPARTMENT]: 'Kafedra mudiri',
  [Role.DEAN_OFFICE]: 'Dekanat',
  [Role.CAREER_CENTER]: 'Karyera markazi',
  [Role.COMPANY_MENTOR]: 'Korxona mentori',
  [Role.ADMIN]: 'Administrator',
};

export const ROLE_NAVIGATION: Record<Role, NavItem[]> = {
  [Role.STUDENT]: [
    { label: 'Bosh sahifa', href: '/dashboard', icon: 'home' },
    {
      label: 'Amaliyotim',
      href: '/practice',
      icon: 'briefcase',
      children: [{ label: 'Kundaligim', href: '/practice/logbook' }],
    },
    {
      label: 'Hujjatlarim',
      href: '/documents',
      icon: 'file-text',
      children: [{ label: 'Arizalarim', href: '/documents/applications' }],
    },
    { label: 'Korxonalar', href: '/companies', icon: 'building' },
    { label: 'Hisobotlarim', href: '/reports', icon: 'award' },
  ],
  [Role.SUPERVISOR]: [
    { label: 'Bosh sahifa', href: '/dashboard', icon: 'home' },
    {
      label: 'Talabalarim',
      href: '/students',
      icon: 'users',
      children: [{ label: 'Arizalar', href: '/documents/applications' }],
    },
    { label: 'Kundaliklar', href: '/practice/logbook', icon: 'book' },
    { label: 'Hisobotlar', href: '/reports', icon: 'file-text' },
    { label: 'Baholash', href: '/evaluations', icon: 'award' },
  ],
  [Role.HEAD_OF_DEPARTMENT]: [
    { label: 'Bosh sahifa', href: '/dashboard', icon: 'home' },
    { label: 'Arizalar', href: '/documents/applications', icon: 'clipboard' },
    {
      label: 'Kafedra talabalari',
      href: '/students',
      icon: 'users',
      children: [{ label: 'O‘qituvchilar yuklamasi', href: '/students/supervisors' }],
    },
    { label: 'Kvotalar va Korxonalar', href: '/companies', icon: 'building' },
    { label: 'Baholash va Natijalar', href: '/evaluations', icon: 'award' },
  ],
  [Role.DEAN_OFFICE]: [
    { label: 'Bosh sahifa', href: '/dashboard', icon: 'home' },
    { label: 'Arizalar', href: '/documents/applications', icon: 'clipboard' },
    { label: 'Fakultet talabalari', href: '/students', icon: 'users' },
    { label: 'Hisobotlar va Natijalar', href: '/evaluations', icon: 'award' },
  ],
  [Role.CAREER_CENTER]: [
    { label: 'Bosh sahifa', href: '/dashboard', icon: 'home' },
    {
      label: 'Korxonalar',
      href: '/companies',
      icon: 'building',
      children: [{ label: 'Kvotalar', href: '/companies/slots' }],
    },
    { label: 'Arizalar', href: '/documents/applications', icon: 'clipboard' },
    { label: 'Shartnomalar', href: '/documents', icon: 'file-text' },
  ],
  [Role.COMPANY_MENTOR]: [
    { label: 'Bosh sahifa', href: '/dashboard', icon: 'home' },
    { label: 'Arizalar', href: '/documents/applications', icon: 'clipboard' },
    {
      label: 'Amaliyotchilar',
      href: '/students',
      icon: 'users',
      children: [
        { label: 'Kundaliklar', href: '/practice/logbook' },
        { label: 'Davomat', href: '/practice/attendance' },
      ],
    },
    { label: 'Baholash', href: '/evaluations', icon: 'award' },
  ],
  [Role.ADMIN]: [
    { label: 'Bosh sahifa', href: '/dashboard', icon: 'home' },
    { label: 'Akademik tuzilma', href: '/academic', icon: 'layers' },
    {
      label: 'Foydalanuvchilar',
      href: '/users',
      icon: 'users',
      children: [{ label: 'Ommaviy Import', href: '/users/import' }],
    },
    { label: 'Korxonalar va Arizalar', href: '/companies', icon: 'building' },
    { label: 'Shartnomalar', href: '/documents', icon: 'file-text' },
    { label: 'Audit Log', href: '/audit', icon: 'shield' },
  ],
};
