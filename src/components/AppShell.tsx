'use client';

import { useAuth } from '@/context/AuthContext';
import {
  BadgeDollarSign,
  BellRing,
  Banknote,
  Building2,
  ClipboardCheck,
  FileBarChart,
  FileClock,
  Gauge,
  Home,
  Landmark,
  LogOut,
  Menu,
  ReceiptText,
  ScrollText,
  Settings,
  SlidersHorizontal,
  ShieldCheck,
  UserCog,
  UsersRound,
  WalletCards,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { LoadingScreen } from './LoadingScreen';

type MenuItem = {
  label: string;
  href?: string;
  icon: typeof Gauge;
  permission?: string;
};

const menuItems: MenuItem[] = [
  { label: 'Dashboard', href: '/', icon: Gauge, permission: 'dashboard.view' },
  { label: 'Properties', href: '/properties', icon: Building2, permission: 'property.view' },
  { label: 'Tenants', href: '/tenants', icon: UsersRound, permission: 'tenant.view' },
  { label: 'Rent Collection', href: '/rent-collection', icon: BadgeDollarSign, permission: 'rent.view' },
  { label: 'Campuses', href: '/campuses', icon: Landmark, permission: 'dashboard.view' },
  { label: 'Expenses', href: '/expenses', icon: ReceiptText, permission: 'expense.view' },
  { label: 'Utility Bills', href: '/utility-bills', icon: FileClock, permission: 'expense.view' },
  { label: 'Chairman Residence', href: '/chairman-residence', icon: Home, permission: 'expense.view' },
  { label: 'Taxes & Dues', href: '/taxes', icon: ScrollText, permission: 'tax.view' },
  { label: 'Cash & Bank', href: '/cash-bank', icon: Banknote, permission: 'fund.view' },
  { label: 'Approvals', href: '/approvals', icon: ClipboardCheck },
  { label: 'Reports', href: '/reports', icon: FileBarChart, permission: 'report.view' },
  { label: 'WhatsApp Reports', href: '/reports', icon: WalletCards, permission: 'report.view' },
  { label: 'Reminders', href: '/reminders', icon: BellRing, permission: 'reminder.view' },
  { label: 'Operations', href: '/operations', icon: SlidersHorizontal, permission: 'period.manage' },
  { label: 'Users & Roles', href: '/users', icon: UserCog, permission: 'user.manage' },
  { label: 'Audit Logs', href: '/audit-logs', icon: ShieldCheck, permission: 'audit.view' },
  { label: 'Settings', href: '/settings', icon: Settings, permission: 'settings.manage' },
];

export function AppShell({ children, title, eyebrow, actions }: {
  children: ReactNode;
  title: string;
  eyebrow: string;
  actions?: ReactNode;
}) {
  const { user, loading, logout, hasPermission, primaryRole } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => setMobileMenuOpen(false), [pathname]);

  const availableItems = useMemo(
    () => menuItems.filter((item) => !item.permission || hasPermission(item.permission)),
    [hasPermission],
  );

  if (loading || !user) return <LoadingScreen />;

  const roleLabel = primaryRole.charAt(0).toUpperCase() + primaryRole.slice(1);

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <main className="shell">
      <button className="mobile-menu-button" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu">
        <Menu size={21} />
      </button>

      <aside className={mobileMenuOpen ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-top">
          <div className="brand">
            <span>K</span>
            <div><strong>Kyma Care</strong><small>Finance CRM</small></div>
          </div>
          <button className="mobile-close" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav>
          {availableItems.map((item) => {
            const Icon = item.icon;
            const active = item.href === '/' ? pathname === '/' : Boolean(item.href && pathname.startsWith(item.href));

            if (!item.href) {
              return <span className="nav-link disabled" key={item.label} title="This module is coming in the next development phase"><Icon size={18} />{item.label}<em>Soon</em></span>;
            }

            return <Link className={`nav-link ${active ? 'active' : ''}`} href={item.href} key={item.label}><Icon size={18} />{item.label}</Link>;
          })}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
          <div className="sidebar-user-copy"><strong>{user.name}</strong><small>{roleLabel}</small></div>
          <button onClick={handleLogout} title="Log out" aria-label="Log out"><LogOut size={18} /></button>
        </div>
      </aside>

      {mobileMenuOpen && <button className="sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" />}

      <section className="workspace">
        <header className="page-header">
          <div><p>{eyebrow}</p><h1>{title}</h1></div>
          {actions && <div className="page-actions">{actions}</div>}
        </header>
        {children}
      </section>
    </main>
  );
}
