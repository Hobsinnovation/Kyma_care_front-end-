'use client';

import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { Paginated, Tenant } from '@/types/api';
import { FileText, Phone, Plus, Search, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';

type TenantForm = {
  full_name: string;
  father_or_husband_name: string;
  cnic: string;
  cnic_expiry: string;
  phone: string;
  alternate_phone: string;
  email: string;
  business_name: string;
  ntn: string;
  permanent_address: string;
  current_address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  status: string;
};

const emptyForm: TenantForm = {
  full_name: '', father_or_husband_name: '', cnic: '', cnic_expiry: '', phone: '', alternate_phone: '', email: '', business_name: '', ntn: '', permanent_address: '', current_address: '', emergency_contact_name: '', emergency_contact_phone: '', status: 'prospect',
};

export default function TenantsPage() {
  const { user, hasPermission } = useAuth();
  const [records, setRecords] = useState<Paginated<Tenant> | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<TenantForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadTenants = useCallback(async (page = 1, term = '', selectedStatus = '') => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ page: String(page), per_page: '15' });
      if (term.trim()) query.set('search', term.trim());
      if (selectedStatus) query.set('status', selectedStatus);
      setRecords(await apiRequest<Paginated<Tenant>>(`/tenants?${query.toString()}`));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load tenants.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) void loadTenants(1, '', '');
  }, [user, loadTenants]);

  async function applyFilters(event: FormEvent) {
    event.preventDefault();
    await loadTenants(1, search, status);
  }

  async function createTenant(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    const payload = Object.fromEntries(Object.entries(form).filter(([, value]) => value !== ''));
    try {
      const tenant = await apiRequest<Tenant>('/tenants', { method: 'POST', body: JSON.stringify(payload) });
      setSuccess(`Tenant ${tenant.tenant_code} created successfully. Open the profile to add agreement, CNIC and notes.`);
      setForm(emptyForm);
      setFormOpen(false);
      await loadTenants(1, search, status);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to create tenant.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      eyebrow="Tenant records"
      title="Tenants"
      actions={hasPermission('tenant.create') ? <button className="primary-button" onClick={() => setFormOpen(true)}><Plus size={18} />Add tenant</button> : undefined}
    >
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <div className="toolbar tenant-toolbar">
        <form className="filter-row" onSubmit={applyFilters}>
          <div className="search-box"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, CNIC, phone or tenant code" /></div>
          <select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option><option value="prospect">Prospect</option><option value="active">Active</option><option value="notice_issued">Notice issued</option><option value="vacated">Vacated</option><option value="archived">Archived</option><option value="blacklisted">Blacklisted</option></select>
          <button className="secondary-button">Apply filters</button>
        </form>
        <span className="record-count">{records?.total ?? 0} tenants</span>
      </div>

      <article className="panel table-panel tenant-table-panel">
        {loading ? (
          <div className="table-loading">Loading tenant records...</div>
        ) : !records?.data.length ? (
          <div className="empty-state compact"><UserRound size={32} /><strong>No tenants found</strong><span>Create a tenant profile to store identity, agreement and conversation history.</span></div>
        ) : (
          <div className="responsive-table">
            <table>
              <thead><tr><th>Tenant</th><th>Contact</th><th>Status</th><th>Agreements</th><th>Documents</th><th>Added</th></tr></thead>
              <tbody>
                {records.data.map((tenant) => (
                  <tr key={tenant.id} className="clickable-row">
                    <td><Link className="table-person" href={`/tenants/${tenant.id}`}><span>{tenant.full_name.slice(0, 1).toUpperCase()}</span><div><strong>{tenant.full_name}</strong><small>{tenant.tenant_code}{tenant.business_name ? ` · ${tenant.business_name}` : ''}</small></div></Link></td>
                    <td><div className="table-contact"><span><Phone size={14} />{tenant.phone}</span><small>{tenant.cnic || 'CNIC not added'}</small></div></td>
                    <td><span className={`status-badge ${tenant.status}`}>{tenant.status.replaceAll('_', ' ')}</span></td>
                    <td>{tenant.agreements_count ?? 0}</td>
                    <td><span className="document-count"><FileText size={15} />{tenant.documents_count ?? 0}</span></td>
                    <td>{new Date(tenant.created_at).toLocaleDateString('en-PK')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {records && records.last_page > 1 && <div className="pagination"><button disabled={!records.prev_page_url} onClick={() => void loadTenants(records.current_page - 1, search, status)}>Previous</button><span>Page {records.current_page} of {records.last_page}</span><button disabled={!records.next_page_url} onClick={() => void loadTenants(records.current_page + 1, search, status)}>Next</button></div>}

      {formOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal-card large" role="dialog" aria-modal="true" aria-label="Add tenant">
            <div className="modal-head sticky-modal-head"><div><p>Digital tenant file</p><h2>Add tenant profile</h2></div><button onClick={() => setFormOpen(false)} aria-label="Close"><X size={20} /></button></div>
            <form onSubmit={createTenant} className="form-grid three-columns">
              <label><span>Full name *</span><input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} required /></label>
              <label><span>Father / Husband name</span><input value={form.father_or_husband_name} onChange={(event) => setForm({ ...form, father_or_husband_name: event.target.value })} /></label>
              <label><span>Status</span><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="prospect">Prospect</option><option value="active">Active</option></select></label>
              <label><span>CNIC</span><input value={form.cnic} onChange={(event) => setForm({ ...form, cnic: event.target.value })} placeholder="35202-1234567-1" pattern="[0-9]{5}-[0-9]{7}-[0-9]{1}" title="Use format 35202-1234567-1" /></label>
              <label><span>CNIC expiry</span><input type="date" value={form.cnic_expiry} onChange={(event) => setForm({ ...form, cnic_expiry: event.target.value })} /></label>
              <label><span>Phone *</span><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required /></label>
              <label><span>Alternate phone</span><input value={form.alternate_phone} onChange={(event) => setForm({ ...form, alternate_phone: event.target.value })} /></label>
              <label><span>Email</span><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <label><span>Business name</span><input value={form.business_name} onChange={(event) => setForm({ ...form, business_name: event.target.value })} /></label>
              <label><span>NTN</span><input value={form.ntn} onChange={(event) => setForm({ ...form, ntn: event.target.value })} /></label>
              <label><span>Emergency contact</span><input value={form.emergency_contact_name} onChange={(event) => setForm({ ...form, emergency_contact_name: event.target.value })} /></label>
              <label><span>Emergency phone</span><input value={form.emergency_contact_phone} onChange={(event) => setForm({ ...form, emergency_contact_phone: event.target.value })} /></label>
              <label className="full"><span>Current address</span><textarea value={form.current_address} onChange={(event) => setForm({ ...form, current_address: event.target.value })} /></label>
              <label className="full"><span>Permanent address</span><textarea value={form.permanent_address} onChange={(event) => setForm({ ...form, permanent_address: event.target.value })} /></label>
              <div className="form-actions full sticky-modal-actions"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Creating profile...' : 'Create tenant profile'}</button></div>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
