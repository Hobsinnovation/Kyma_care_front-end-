'use client';

import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { SystemSettings } from '@/types/api';
import { Building2, MessageCircle, Save, Settings2 } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';

const defaults: SystemSettings = { organization_name: 'Kyma Care', organization_address: '', organization_phone: '', chairman_whatsapp_number: '', monthly_report_day: 5, currency_code: 'PKR' };

export default function SettingsPage() {
  const { user } = useAuth();
  const [form, setForm] = useState<SystemSettings>(defaults);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setForm({ ...defaults, ...(await apiRequest<SystemSettings>('/settings')) }); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to load settings.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (user) void load(); }, [user, load]);

  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError('');
    try { await apiRequest('/settings', { method: 'PUT', body: JSON.stringify(form) }); setMessage('Organization settings saved.'); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to save settings.'); }
    finally { setSaving(false); }
  }

  return <AppShell eyebrow="Organization configuration" title="Settings">
    {error && <div className="alert error">{error}</div>}{message && <div className="alert success">{message}</div>}
    {!loading && <form className="settings-layout" onSubmit={save}>
      <section className="panel settings-card"><div className="section-heading"><div><p>Identity shown on reports</p><h2>Organization</h2></div><Building2 size={21} /></div><div className="settings-body"><label>Organization name<input value={form.organization_name || ''} onChange={(e) => setForm({ ...form, organization_name: e.target.value })} /></label><label>Phone<input value={form.organization_phone || ''} onChange={(e) => setForm({ ...form, organization_phone: e.target.value })} /></label><label>Currency code<input value={form.currency_code || ''} onChange={(e) => setForm({ ...form, currency_code: e.target.value })} /></label><label className="full">Complete address<textarea value={form.organization_address || ''} onChange={(e) => setForm({ ...form, organization_address: e.target.value })} /></label></div></section>
      <section className="panel settings-card"><div className="section-heading"><div><p>Chairman delivery defaults</p><h2>WhatsApp reports</h2></div><MessageCircle size={21} /></div><div className="settings-body single"><label>Chairman WhatsApp number<input placeholder="923001234567" value={form.chairman_whatsapp_number || ''} onChange={(e) => setForm({ ...form, chairman_whatsapp_number: e.target.value.replace(/\D/g, '') })} /><small>International format without the plus sign.</small></label><label>Monthly report target day<input type="number" min="1" max="28" value={form.monthly_report_day || 5} onChange={(e) => setForm({ ...form, monthly_report_day: Number(e.target.value) })} /></label></div></section>
      <div className="settings-submit"><Settings2 size={18} /><span>Changes apply to future reports and WhatsApp delivery.</span><button className="primary-button" disabled={saving}><Save size={16} />Save settings</button></div>
    </form>}
  </AppShell>;
}
