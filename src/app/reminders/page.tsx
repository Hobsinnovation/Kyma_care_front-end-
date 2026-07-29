'use client';

import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { ReminderResponse } from '@/types/api';
import { BellRing, CalendarClock, ChevronRight, CircleAlert, Info, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

const icon = { urgent: CircleAlert, warning: TriangleAlert, info: Info };

export default function RemindersPage() {
  const { user } = useAuth();
  const [data, setData] = useState<ReminderResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setData(await apiRequest<ReminderResponse>('/reminders')); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to load reminders.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (user) void load(); }, [user, load]);

  return <AppShell eyebrow="Upcoming actions and compliance" title="Reminders">
    {error && <div className="alert error">{error}</div>}
    <div className="finance-metrics"><article className="finance-metric"><span>All reminders</span><strong>{data?.counts.total || 0}</strong></article><article className="finance-metric danger-metric"><span>Urgent</span><strong>{data?.counts.urgent || 0}</strong></article><article className="finance-metric warning-metric"><span>Due soon</span><strong>{data?.counts.warning || 0}</strong></article><article className="finance-metric"><span>Follow-ups</span><strong>{data?.counts.info || 0}</strong></article></div>
    <section className="panel reminder-list">{data?.items.map((item) => { const Icon = icon[item.severity]; return <Link href={item.href} key={item.id} className={`reminder-row ${item.severity}`}><span><Icon size={19} /></span><div><small>{item.type.replaceAll('_', ' ')}</small><h3>{item.title}</h3><p>{item.description}</p></div><time><CalendarClock size={13} />{item.due_at ? new Date(item.due_at).toLocaleDateString('en-PK') : 'No date'}</time><ChevronRight size={18} /></Link>; })}{!loading && !data?.items.length && <div className="empty-state"><BellRing size={34} /><strong>No upcoming reminders</strong><span>Everything is currently up to date.</span></div>}</section>
  </AppShell>;
}
