'use client';

import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { ActivityLog, Paginated } from '@/types/api';
import { Activity, FileClock, Search, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

function subjectName(value?: string | null) {
  return (value || 'System').split('\\').pop()?.replace(/([a-z])([A-Z])/g, '$1 $2') || 'System';
}

export default function AuditLogsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ per_page: '100' });
      if (search) params.set('search', search);
      if (action) params.set('action', action);
      const response = await apiRequest<Paginated<ActivityLog>>(`/activity-logs?${params}`);
      setRows(response.data);
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to load audit logs.'); }
    finally { setLoading(false); }
  }, [search, action]);

  useEffect(() => { if (user) void load(); }, [user, load]);

  return <AppShell eyebrow="Immutable change history" title="Audit Logs">
    {error && <div className="alert error">{error}</div>}
    <div className="toolbar"><div className="search-box"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search user, model or action" /></div><div className="toolbar-actions"><select value={action} onChange={(e) => setAction(e.target.value)}><option value="">All actions</option><option value="created">Created</option><option value="updated">Updated</option><option value="deleted">Deleted</option></select></div></div>
    <section className="panel audit-list">{rows.map((row) => <article key={row.id}>
      <span className={`audit-icon ${row.action}`}><Activity size={18} /></span>
      <div><small>{subjectName(row.subject_type)} #{row.subject_id || '—'}</small><h3>{row.user?.name || 'System'} {row.action} a record</h3><p>{row.user?.email || 'Automated task'} · {row.ip_address || 'No IP'}</p></div>
      <span className={`status-badge ${row.action === 'deleted' ? 'rejected' : 'active'}`}>{row.action}</span>
      <time><FileClock size={13} />{new Date(row.created_at).toLocaleString('en-PK')}</time>
      <details><summary>Changes</summary><pre>{JSON.stringify({ old: row.old_values, new: row.new_values }, null, 2)}</pre></details>
    </article>)}{!loading && !rows.length && <div className="empty-state"><ShieldCheck size={34} /><strong>No audit entries found</strong></div>}</section>
  </AppShell>;
}
