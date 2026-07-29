'use client';

import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { CampusSummary, LookupData, UtilityAccount } from '@/types/api';
import { Building2, FileClock, Gauge, Mail, Pencil, Phone, Plus, WalletCards, Wifi } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';

const money = (value: number | string | undefined) => `PKR ${Number(value || 0).toLocaleString('en-PK')}`;
const emptyCampus = { name: '', address: '', responsible_person: '', phone: '', email: '', notes: '', is_active: true };
const emptyUtility = {
  utility_type: 'electricity', provider: '', consumer_number: '', meter_number: '', registered_name: '',
  service_address: '', expense_category_id: '', default_amount: '', billing_day: 1, due_day: 15,
  auto_generate: true, is_active: true,
};

export default function CampusesPage() {
  const { user, hasPermission } = useAuth();
  const [rows, setRows] = useState<CampusSummary[]>([]);
  const [lookups, setLookups] = useState<LookupData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<CampusSummary | null>(null);
  const [utilityOpen, setUtilityOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [campusForm, setCampusForm] = useState(emptyCampus);
  const [utility, setUtility] = useState(emptyUtility);
  const [budget, setBudget] = useState({ year: new Date().getFullYear(), month: new Date().getMonth() + 1, amount: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [campuses, lookupData] = await Promise.all([
        apiRequest<CampusSummary[]>('/campuses'),
        apiRequest<LookupData>('/lookups'),
      ]);
      setRows(campuses);
      setLookups(lookupData);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to load campuses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (user) void load(); }, [user, load]);

  function openEdit(campus: CampusSummary) {
    setSelected(campus);
    setCampusForm({
      name: campus.name,
      address: campus.address || '',
      responsible_person: campus.responsible_person || '',
      phone: campus.phone || '',
      email: campus.email || '',
      notes: campus.notes || '',
      is_active: campus.is_active,
    });
    setEditOpen(true);
  }

  async function saveCampus(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true); setError('');
    try {
      await apiRequest(`/campuses/${selected.id}`, { method: 'PUT', body: JSON.stringify(campusForm) });
      setMessage('Campus information updated.');
      setEditOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to update campus.');
    } finally { setSaving(false); }
  }

  async function addUtility(event: FormEvent) {
    event.preventDefault();
    if (!selected?.cost_center) return;
    setSaving(true); setError('');
    try {
      await apiRequest<UtilityAccount>('/utility-accounts', {
        method: 'POST',
        body: JSON.stringify({
          ...utility,
          cost_center_id: selected.cost_center.id,
          expense_category_id: utility.expense_category_id ? Number(utility.expense_category_id) : null,
          default_amount: Number(utility.default_amount || 0),
        }),
      });
      setMessage('Utility consumer account added. Monthly drafts can now be generated automatically.');
      setUtilityOpen(false);
      setUtility(emptyUtility);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to add utility account.');
    } finally { setSaving(false); }
  }

  async function saveBudget(event: FormEvent) {
    event.preventDefault();
    if (!selected?.cost_center) return;
    setSaving(true); setError('');
    try {
      await apiRequest(`/cost-centers/${selected.cost_center.id}/budget`, {
        method: 'PUT', body: JSON.stringify({ ...budget, amount: Number(budget.amount) }),
      });
      setMessage('Monthly campus budget saved.');
      setBudgetOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to save budget.');
    } finally { setSaving(false); }
  }

  return (
    <AppShell eyebrow="Four operational centers" title="Campuses">
      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert success">{message}</div>}

      <div className="campus-grid">
        {rows.map((campus) => (
          <article className="campus-card" key={campus.id}>
            <div className="campus-card-head">
              <span><Building2 size={22} /></span>
              <em className={`status-badge ${campus.is_active ? 'active' : 'inactive'}`}>{campus.is_active ? 'Active' : 'Inactive'}</em>
            </div>
            <small>{campus.code}</small>
            <h2>{campus.name}</h2>
            <p>{campus.address || 'Address not added'}</p>
            {(campus.responsible_person || campus.phone || campus.email) && (
              <div className="campus-contact-row">
                {campus.responsible_person && <span>{campus.responsible_person}</span>}
                {campus.phone && <span><Phone size={12} />{campus.phone}</span>}
                {campus.email && <span><Mail size={12} />{campus.email}</span>}
              </div>
            )}
            <div className="campus-stats">
              <div><WalletCards size={16} /><span>Monthly budget<strong>{money(campus.monthly_budget)}</strong></span></div>
              <div><Gauge size={16} /><span>Approved expenses<strong>{money(campus.monthly_expenses)}</strong></span></div>
              <div><FileClock size={16} /><span>Pending bills<strong>{campus.pending_bills}</strong></span></div>
              <div><Wifi size={16} /><span>Utility accounts<strong>{campus.utility_accounts_count}</strong></span></div>
            </div>
            <div className="card-actions">
              {hasPermission('campus.manage') && <button className="secondary-button" onClick={() => openEdit(campus)}><Pencil size={15} />Edit campus</button>}
              {hasPermission('utility.manage') && <button className="secondary-button" onClick={() => { setSelected(campus); setUtilityOpen(true); }}><Plus size={15} />Utility account</button>}
              {hasPermission('budget.manage') && <button className="secondary-button" onClick={() => { setSelected(campus); setBudget({ ...budget, amount: String(campus.monthly_budget || '') }); setBudgetOpen(true); }}>Set budget</button>}
            </div>
          </article>
        ))}
        {!loading && !rows.length && <div className="empty-state"><Building2 size={35} /><strong>No campuses found</strong></div>}
      </div>

      <Modal open={editOpen} title="Edit campus" eyebrow={selected?.code} onClose={() => setEditOpen(false)} wide>
        <form onSubmit={saveCampus}>
          <div className="modal-body"><div className="form-grid three">
            <label>Campus name *<input required value={campusForm.name} onChange={(e) => setCampusForm({ ...campusForm, name: e.target.value })} /></label>
            <label>Responsible person<input value={campusForm.responsible_person} onChange={(e) => setCampusForm({ ...campusForm, responsible_person: e.target.value })} /></label>
            <label>Phone<input value={campusForm.phone} onChange={(e) => setCampusForm({ ...campusForm, phone: e.target.value })} /></label>
            <label>Email<input type="email" value={campusForm.email} onChange={(e) => setCampusForm({ ...campusForm, email: e.target.value })} /></label>
            <label className="span-2">Complete address<textarea value={campusForm.address} onChange={(e) => setCampusForm({ ...campusForm, address: e.target.value })} /></label>
            <label className="full">Internal notes<textarea value={campusForm.notes} onChange={(e) => setCampusForm({ ...campusForm, notes: e.target.value })} /></label>
            <label className="checkbox-label"><input type="checkbox" checked={campusForm.is_active} onChange={(e) => setCampusForm({ ...campusForm, is_active: e.target.checked })} />Active campus</label>
          </div></div>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setEditOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>Save campus</button></div>
        </form>
      </Modal>

      <Modal open={utilityOpen} title="Add recurring utility account" eyebrow={selected?.name} onClose={() => setUtilityOpen(false)} wide>
        <form onSubmit={addUtility}>
          <div className="modal-body"><div className="form-grid three">
            <label>Utility type *<select value={utility.utility_type} onChange={(e) => setUtility({ ...utility, utility_type: e.target.value })}>{['electricity','internet','water','gas','telephone','sewerage','generator','solar','security','other'].map((value) => <option key={value}>{value}</option>)}</select></label>
            <label>Expense category<select value={utility.expense_category_id} onChange={(e) => setUtility({ ...utility, expense_category_id: e.target.value })}><option value="">Auto select</option>{lookups?.expense_categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <label>Provider *<input required value={utility.provider} onChange={(e) => setUtility({ ...utility, provider: e.target.value })} /></label>
            <label>Consumer number *<input required value={utility.consumer_number} onChange={(e) => setUtility({ ...utility, consumer_number: e.target.value })} /></label>
            <label>Meter number<input value={utility.meter_number} onChange={(e) => setUtility({ ...utility, meter_number: e.target.value })} /></label>
            <label>Registered name<input value={utility.registered_name} onChange={(e) => setUtility({ ...utility, registered_name: e.target.value })} /></label>
            <label>Default monthly amount<input type="number" min="0" step="0.01" value={utility.default_amount} onChange={(e) => setUtility({ ...utility, default_amount: e.target.value })} /></label>
            <label>Bill issue day<input type="number" min="1" max="28" value={utility.billing_day} onChange={(e) => setUtility({ ...utility, billing_day: Number(e.target.value) })} /></label>
            <label>Due day<input type="number" min="1" max="28" value={utility.due_day} onChange={(e) => setUtility({ ...utility, due_day: Number(e.target.value) })} /></label>
            <label className="span-2">Service address<textarea value={utility.service_address} onChange={(e) => setUtility({ ...utility, service_address: e.target.value })} /></label>
            <label className="checkbox-label"><input type="checkbox" checked={utility.auto_generate} onChange={(e) => setUtility({ ...utility, auto_generate: e.target.checked })} />Generate monthly bill draft automatically</label>
          </div></div>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setUtilityOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>Save account</button></div>
        </form>
      </Modal>

      <Modal open={budgetOpen} title="Set monthly budget" eyebrow={selected?.name} onClose={() => setBudgetOpen(false)}>
        <form onSubmit={saveBudget}>
          <div className="modal-body"><div className="form-grid">
            <label>Year<input type="number" value={budget.year} onChange={(e) => setBudget({ ...budget, year: Number(e.target.value) })} /></label>
            <label>Month<select value={budget.month} onChange={(e) => setBudget({ ...budget, month: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i}>{new Date(2026, i, 1).toLocaleString('en', { month: 'long' })}</option>)}</select></label>
            <label className="full">Budget amount *<input type="number" min="0" step="0.01" required value={budget.amount} onChange={(e) => setBudget({ ...budget, amount: e.target.value })} /></label>
          </div></div>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setBudgetOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>Save budget</button></div>
        </form>
      </Modal>
    </AppShell>
  );
}
