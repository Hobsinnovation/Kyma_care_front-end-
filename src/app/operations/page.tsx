'use client';

import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { MonthClosureDetail, OperationsSummary } from '@/types/api';
import { CalendarCheck, CircleCheck, FileLock2, Gauge, RefreshCcw, Repeat2, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

const now = new Date();
const money = (value?: number) => `PKR ${Number(value || 0).toLocaleString('en-PK')}`;

export default function OperationsPage() {
  const { user, hasPermission } = useAuth();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [summary, setSummary] = useState<OperationsSummary | null>(null);
  const [closure, setClosure] = useState<MonthClosureDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [operations, period] = await Promise.all([
        apiRequest<OperationsSummary>('/operations/summary'),
        apiRequest<MonthClosureDetail>(`/month-closures/${year}/${month}`),
      ]);
      setSummary(operations); setClosure(period);
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to load operations.'); }
    finally { setLoading(false); }
  }, [year, month]);

  useEffect(() => { if (user) void load(); }, [user, load]);

  async function run(path: string, body?: Record<string, unknown>, success = 'Operation completed.') {
    setSaving(true); setError(''); setMessage('');
    try {
      await apiRequest(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
      setMessage(success); await load();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Operation failed.'); }
    finally { setSaving(false); }
  }

  async function reopen() {
    if (!reason.trim()) return;
    await run(`/month-closures/${year}/${month}/reopen`, { reason }, 'Financial month reopened.');
    setReopenOpen(false); setReason('');
  }

  const checks = closure?.checks;
  const status = closure?.closure.status || 'open';

  return <AppShell eyebrow="Automation and financial control" title="Operations">
    {error && <div className="alert error">{error}</div>}
    {message && <div className="alert success">{message}</div>}
    <div className="filter-bar"><label>Year<input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} /></label><label>Month<select value={month} onChange={(e) => setMonth(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Date(2026, i, 1).toLocaleString('en', { month: 'long' })}</option>)}</select></label><button className="secondary-button" onClick={() => void load()}><RefreshCcw size={15} />Refresh</button></div>

    <div className="finance-metrics"><article className="finance-metric"><span>Automatic utility accounts</span><strong>{summary?.auto_utility_accounts || 0}</strong></article><article className="finance-metric"><span>Rent increases due</span><strong>{summary?.agreements_due_increase || 0}</strong></article><article className="finance-metric danger-metric"><span>Overdue rent/tax</span><strong>{(summary?.overdue_rent || 0) + (summary?.overdue_tax || 0)}</strong></article><article className="finance-metric"><span>Expired agreements</span><strong>{summary?.expired_agreements || 0}</strong></article></div>

    <div className="operations-grid">
      {hasPermission('automation.run') && <section className="panel section-panel"><div className="section-heading"><div><p>One-click recurring workflows</p><h2>Automation controls</h2></div><Zap size={20} /></div><div className="automation-list">
        <article><span><Gauge size={20} /></span><div><h3>Refresh due statuses</h3><p>Marks overdue rent, overdue tax and expired agreements.</p></div><button className="secondary-button" disabled={saving} onClick={() => void run('/operations/refresh-statuses', undefined, 'Statuses refreshed.')}>Run</button></article>
        <article><span><Repeat2 size={20} /></span><div><h3>Generate monthly utility bills</h3><p>Creates draft bills from configured consumer accounts for the selected month.</p></div><button className="secondary-button" disabled={saving} onClick={() => void run('/operations/generate-utility-bills', { year, month }, 'Recurring utility drafts generated.')}>Generate</button></article>
        <article><span><Sparkles size={20} /></span><div><h3>Apply annual rent increases</h3><p>Updates due agreements and preserves the complete rent revision history.</p></div><button className="secondary-button" disabled={saving} onClick={() => void run('/operations/apply-rent-increases', { effective_date: new Date().toISOString().slice(0, 10) }, 'Due rent increases applied.')}>Apply</button></article>
        <article><span><CalendarCheck size={20} /></span><div><h3>Generate monthly rent invoices</h3><p>Creates one invoice for every active tenancy in the selected month.</p></div><button className="secondary-button" disabled={saving} onClick={() => void run('/rent-invoices/generate', { year, month }, 'Monthly rent invoices generated.')}>Generate</button></article>
      </div></section>}

      <section className="panel section-panel"><div className="section-heading"><div><p>Period protection</p><h2>Month closing</h2></div><span className={`status-badge ${status === 'closed' ? 'locked' : status === 'submitted' ? 'submitted' : 'active'}`}>{status}</span></div>
        <div className="closure-summary"><div><span>Expected rent</span><strong>{money(checks?.summary.expected_rent)}</strong></div><div><span>Collected</span><strong>{money(checks?.summary.rent_collected)}</strong></div><div><span>Expenses</span><strong>{money(checks?.summary.expense_total)}</strong></div><div><span>Net movement</span><strong>{money(checks?.summary.net_movement)}</strong></div></div>
        <div className="closure-checks"><p className={checks?.pending_expenses ? 'bad' : 'good'}><CircleCheck size={15} />Pending expense workflow: {checks?.pending_expenses || 0}</p><p className={checks?.has_locked_report ? 'good' : 'bad'}><FileLock2 size={15} />Locked monthly report: {checks?.has_locked_report ? 'Ready' : 'Required'}</p><p><CalendarCheck size={15} />Unpaid rent invoices: {checks?.unpaid_rent_invoices || 0}</p></div>
        <div className="card-actions closure-actions">{status === 'open' && <button className="primary-button" disabled={saving} onClick={() => void run(`/month-closures/${year}/${month}/submit`, undefined, 'Month submitted for closing.')}>Submit month</button>}{status === 'submitted' && <button className="primary-button" disabled={saving} onClick={() => void run(`/month-closures/${year}/${month}/close`, undefined, 'Financial month closed and protected.')}>Close month</button>}{status === 'closed' && <button className="danger-button" onClick={() => setReopenOpen(true)}><RotateCcw size={15} />Reopen month</button>}</div>
      </section>
    </div>

    <div className="scheduler-note"><FileLock2 size={19} /><div><strong>Server scheduler</strong><p>For production, run <code>php artisan schedule:work</code> or configure one cron entry for <code>php artisan schedule:run</code>. Daily statuses, annual increases and first-day monthly generation are already scheduled.</p></div></div>

    <Modal open={reopenOpen} title="Reopen financial month" eyebrow={`${new Date(year, month - 1, 1).toLocaleString('en', { month: 'long' })} ${year}`} onClose={() => setReopenOpen(false)}>
      <div className="modal-body"><label>Reason *<textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain why approved records need correction" /></label></div><div className="modal-actions"><button className="secondary-button" onClick={() => setReopenOpen(false)}>Cancel</button><button className="danger-button" disabled={saving || reason.trim().length < 5} onClick={() => void reopen()}>Reopen month</button></div>
    </Modal>
  </AppShell>;
}
