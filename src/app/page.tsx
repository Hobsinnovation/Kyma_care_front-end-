'use client';

import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { DashboardSummary } from '@/types/api';
import {
  Building2,
  CircleDollarSign,
  FileCheck2,
  ReceiptText,
  RefreshCcw,
  UsersRound,
  WalletCards,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

const currency = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  maximumFractionDigits: 0,
});

export default function DashboardPage() {
  const { user, primaryRole } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSummary(await apiRequest<DashboardSummary>('/dashboard'));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) void loadDashboard();
  }, [user, loadDashboard]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const roleLabel = primaryRole.charAt(0).toUpperCase() + primaryRole.slice(1);

  const cards = [
    { label: 'Expected Rent', value: currency.format(summary?.expected_rent ?? 0), icon: CircleDollarSign },
    { label: 'Rent Collected', value: currency.format(summary?.rent_collected ?? 0), icon: WalletCards },
    { label: 'Outstanding Rent', value: currency.format(summary?.outstanding_rent ?? 0), icon: ReceiptText },
    { label: 'Campus Expenses', value: currency.format(summary?.campus_expenses ?? 0), icon: Building2 },
    { label: 'Active Tenants', value: String(summary?.active_tenants ?? 0), icon: UsersRound },
    { label: 'Pending Approvals', value: String(summary?.pending_approvals ?? 0), icon: FileCheck2 },
    { label: 'Chairman Residence', value: currency.format(summary?.chairman_residence_expenses ?? 0), icon: Building2 },
    { label: 'Fund Balance', value: currency.format(summary?.fund_balance ?? 0), icon: WalletCards },
  ];

  return (
    <AppShell
      eyebrow="Financial overview"
      title={`${greeting}, ${roleLabel}`}
      actions={<button className="secondary-button" onClick={() => void loadDashboard()} disabled={loading}><RefreshCcw size={17} className={loading ? 'spin' : ''} />Refresh</button>}
    >
      {error && <div className="alert error">{error}</div>}

      <div className="cards">
        {cards.map(({ label, value, icon: Icon }) => (
          <article key={label} className={loading ? 'metric-card loading-card' : 'metric-card'}>
            <div><p>{label}</p><h2>{loading ? '—' : value}</h2><small>{summary?.month_label || 'Current month'}</small></div>
            <Icon size={22} />
          </article>
        ))}
      </div>

      <div className="grid dashboard-grid">
        <article className="panel wide">
          <div className="panel-head">
            <div><p>Monthly performance</p><h3>Income vs expenses</h3></div>
            <span>{summary?.month_label || 'Current month'}</span>
          </div>
          <div className="performance-summary">
            <div><span>Collected income</span><strong>{currency.format(summary?.rent_collected ?? 0)}</strong></div>
            <div><span>Approved expenses</span><strong>{currency.format(summary?.total_expenses ?? 0)}</strong></div>
            <div><span>Net movement</span><strong className={(summary?.rent_collected ?? 0) - (summary?.total_expenses ?? 0) < 0 ? 'negative' : 'positive'}>{currency.format((summary?.rent_collected ?? 0) - (summary?.total_expenses ?? 0))}</strong></div>
          </div>
          <div className="comparison-bars">
            <div><span>Rent collected</span><i style={{ width: `${Math.min(100, summary?.expected_rent ? ((summary.rent_collected / summary.expected_rent) * 100) : 0)}%` }} /></div>
            <div><span>Campus expenses</span><i style={{ width: `${Math.min(100, summary?.rent_collected ? ((summary.campus_expenses / summary.rent_collected) * 100) : 0)}%` }} /></div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head"><div><p>Portfolio status</p><h3>Current records</h3></div></div>
          <div className="quick-stat"><span>Active properties</span><strong>{summary?.properties ?? 0}</strong></div>
          <div className="quick-stat"><span>Active tenants</span><strong>{summary?.active_tenants ?? 0}</strong></div>
          <div className="quick-stat"><span>Pending approvals</span><strong>{summary?.pending_approvals ?? 0}</strong></div>
          <div className="quick-stat"><span>Outstanding rent</span><strong>{currency.format(summary?.outstanding_rent ?? 0)}</strong></div>
          <div className="quick-stat"><span>Due bills (7 days)</span><strong>{summary?.due_bills ?? 0}</strong></div>
          <div className="quick-stat"><span>Open tenant follow-ups</span><strong>{summary?.open_followups ?? 0}</strong></div>
        </article>
      </div>

      <article className="panel table-panel">
        <div className="panel-head"><div><p>Recent financial activity</p><h3>Latest transactions</h3></div></div>
        {!summary?.recent_activity?.length ? (
          <div className="empty-state compact"><ReceiptText size={28} /><strong>No transactions recorded yet</strong><span>Rent payments and expenses will appear here automatically.</span></div>
        ) : (
          <div className="activity-list">
            {summary.recent_activity.map((activity) => (
              <div className="activity-row" key={activity.id}>
                <div className={`activity-icon ${activity.type}`}><ReceiptText size={18} /></div>
                <div className="activity-copy"><strong>{activity.title}</strong><span>{activity.subtitle}</span></div>
                <span className={`status-badge ${activity.status}`}>{activity.status.replaceAll('_', ' ')}</span>
                <strong className={activity.type === 'rent' ? 'positive' : ''}>{activity.type === 'rent' ? '+' : '-'} {currency.format(activity.amount)}</strong>
              </div>
            ))}
          </div>
        )}
      </article>
    </AppShell>
  );
}
