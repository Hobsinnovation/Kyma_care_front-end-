'use client';

import { Modal } from '@/components/Modal';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { LookupData, UtilityAccount } from '@/types/api';
import { Pencil, Plus, Repeat2, Wifi } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';

const empty = {
  cost_center_id: '', expense_category_id: '', utility_type: 'electricity', provider: '',
  consumer_number: '', meter_number: '', registered_name: '', service_address: '',
  default_amount: '', billing_day: 1, due_day: 15, auto_generate: true, is_active: true,
};

export function UtilityAccountsPanel() {
  const { user, hasPermission } = useAuth();
  const [rows, setRows] = useState<UtilityAccount[]>([]);
  const [lookups, setLookups] = useState<LookupData | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UtilityAccount | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const [accounts, lookupData] = await Promise.all([
        apiRequest<UtilityAccount[]>('/utility-accounts'), apiRequest<LookupData>('/lookups'),
      ]);
      setRows(accounts); setLookups(lookupData);
      if (!form.cost_center_id && lookupData.cost_centers[0]) setForm((current) => ({ ...current, cost_center_id: String(lookupData.cost_centers[0].id) }));
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to load utility accounts.'); }
  }, [form.cost_center_id]);

  useEffect(() => { if (user) void load(); }, [user, load]);

  function add() { setEditing(null); setForm({ ...empty, cost_center_id: lookups?.cost_centers[0] ? String(lookups.cost_centers[0].id) : '' }); setOpen(true); }
  function edit(row: UtilityAccount) {
    setEditing(row);
    setForm({
      cost_center_id: String(row.cost_center_id), expense_category_id: row.expense_category_id ? String(row.expense_category_id) : '',
      utility_type: row.utility_type, provider: row.provider, consumer_number: row.consumer_number,
      meter_number: row.meter_number || '', registered_name: row.registered_name || '', service_address: row.service_address || '',
      default_amount: String(row.default_amount || ''), billing_day: row.billing_day || 1, due_day: row.due_day || 15,
      auto_generate: row.auto_generate ?? true, is_active: row.is_active,
    });
    setOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await apiRequest(editing ? `/utility-accounts/${editing.id}` : '/utility-accounts', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...form, cost_center_id: Number(form.cost_center_id),
          expense_category_id: form.expense_category_id ? Number(form.expense_category_id) : null,
          default_amount: Number(form.default_amount || 0),
        }),
      });
      setMessage(editing ? 'Utility account updated.' : 'Utility account saved.');
      setOpen(false); await load();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to save utility account.'); }
    finally { setSaving(false); }
  }

  return <section className="panel section-panel utility-account-panel">
    {error && <div className="alert error panel-alert">{error}</div>}{message && <div className="alert success panel-alert">{message}</div>}
    <div className="section-heading"><div><p>Permanent consumer, meter and schedule records</p><h2>Utility accounts</h2></div>{hasPermission('utility.manage') && <button className="secondary-button" onClick={add}><Plus size={16} />Add account</button>}</div>
    <div className="utility-account-grid">{rows.map((row) => <article key={row.id}>
      <span><Wifi size={18} /></span><div><small>{row.utility_type} · {row.cost_center?.name}</small><strong>{row.provider}</strong><p>Consumer: {row.consumer_number}{row.meter_number ? ` · Meter: ${row.meter_number}` : ''}</p><p>{row.auto_generate ? `Auto draft: day ${row.billing_day} · Due ${row.due_day}` : 'Manual monthly entry'}</p></div>
      <div className="utility-account-actions"><em className={`status-badge ${row.is_active ? 'active' : 'inactive'}`}>{row.auto_generate && <Repeat2 size={11} />}{row.is_active ? 'Active' : 'Inactive'}</em>{hasPermission('utility.manage') && <button className="icon-button" onClick={() => edit(row)}><Pencil size={14} /></button>}</div>
    </article>)}{!rows.length && <div className="empty-state compact"><Wifi size={29} /><strong>No utility accounts</strong><span>Add electricity, internet, water or gas details once, then generate monthly drafts.</span></div>}</div>

    <Modal open={open} title={editing ? 'Edit utility account' : 'Add utility account'} eyebrow="Consumer, amount and recurrence" onClose={() => setOpen(false)} wide>
      <form onSubmit={save}><div className="modal-body"><div className="form-grid three">
        <label>Cost center *<select required value={form.cost_center_id} onChange={(e) => setForm({ ...form, cost_center_id: e.target.value })}><option value="">Select</option>{lookups?.cost_centers.map((center) => <option value={center.id} key={center.id}>{center.name}</option>)}</select></label>
        <label>Utility type *<select value={form.utility_type} onChange={(e) => setForm({ ...form, utility_type: e.target.value })}>{['electricity','internet','water','gas','telephone','sewerage','generator','solar','security','other'].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Expense category<select value={form.expense_category_id} onChange={(e) => setForm({ ...form, expense_category_id: e.target.value })}><option value="">Auto select</option>{lookups?.expense_categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label>Provider *<input required value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} /></label>
        <label>Consumer number *<input required value={form.consumer_number} onChange={(e) => setForm({ ...form, consumer_number: e.target.value })} /></label>
        <label>Meter number<input value={form.meter_number} onChange={(e) => setForm({ ...form, meter_number: e.target.value })} /></label>
        <label>Registered name<input value={form.registered_name} onChange={(e) => setForm({ ...form, registered_name: e.target.value })} /></label>
        <label>Default amount<input type="number" min="0" step="0.01" value={form.default_amount} onChange={(e) => setForm({ ...form, default_amount: e.target.value })} /></label>
        <label>Bill issue day<input type="number" min="1" max="28" value={form.billing_day} onChange={(e) => setForm({ ...form, billing_day: Number(e.target.value) })} /></label>
        <label>Due day<input type="number" min="1" max="28" value={form.due_day} onChange={(e) => setForm({ ...form, due_day: Number(e.target.value) })} /></label>
        <label className="span-2">Service address<textarea value={form.service_address} onChange={(e) => setForm({ ...form, service_address: e.target.value })} /></label>
        <label className="checkbox-label"><input type="checkbox" checked={form.auto_generate} onChange={(e) => setForm({ ...form, auto_generate: e.target.checked })} />Automatic monthly draft</label>
        <label className="checkbox-label"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active account</label>
      </div></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>Save account</button></div></form>
    </Modal>
  </section>;
}
