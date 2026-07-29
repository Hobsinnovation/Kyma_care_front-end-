'use client';

import { AppShell } from '@/components/AppShell';
import { TenantFormModal } from '@/components/TenantFormModal';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { Paginated, Tenant } from '@/types/api';
import { FileText, Pencil, Phone, Plus, Search, UserRound } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';

export default function TenantsPage() {
  const { user, hasPermission } = useAuth();
  const [records, setRecords] = useState<Paginated<Tenant> | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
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

  function openCreate() {
    setEditingTenant(null);
    setFormOpen(true);
  }

  function openEdit(tenant: Tenant) {
    setEditingTenant(tenant);
    setFormOpen(true);
  }

  async function afterSave(tenant: Tenant, mode: 'create' | 'edit') {
    setSuccess(mode === 'edit'
      ? `${tenant.full_name}'s profile was updated successfully.`
      : `Tenant ${tenant.tenant_code} created successfully. Open the profile to add agreement, CNIC and notes.`);
    await loadTenants(records?.current_page || 1, search, status);
  }

  return (
    <AppShell
      eyebrow="Tenant records"
      title="Tenants"
      actions={hasPermission('tenant.create') ? <button className="primary-button" onClick={openCreate}><Plus size={18} />Add tenant</button> : undefined}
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
              <thead><tr><th>Tenant</th><th>Contact</th><th>Status</th><th>Agreements</th><th>Documents</th><th>Added</th>{hasPermission('tenant.update') && <th aria-label="Actions" />}</tr></thead>
              <tbody>
                {records.data.map((tenant) => (
                  <tr key={tenant.id} className="clickable-row">
                    <td><Link className="table-person" href={`/tenants/${tenant.id}`}><span>{tenant.full_name.slice(0, 1).toUpperCase()}</span><div><strong>{tenant.full_name}</strong><small>{tenant.tenant_code}{tenant.business_name ? ` · ${tenant.business_name}` : ''}</small></div></Link></td>
                    <td><div className="table-contact"><span><Phone size={14} />{tenant.phone}</span><small>{tenant.cnic || 'CNIC not added'}</small></div></td>
                    <td><span className={`status-badge ${tenant.status}`}>{tenant.status.replaceAll('_', ' ')}</span></td>
                    <td>{tenant.agreements_count ?? 0}</td>
                    <td><span className="document-count"><FileText size={15} />{tenant.documents_count ?? 0}</span></td>
                    <td>{new Date(tenant.created_at).toLocaleDateString('en-PK')}</td>
                    {hasPermission('tenant.update') && <td className="row-actions"><button type="button" className="icon-button" title="Edit tenant" aria-label={`Edit ${tenant.full_name}`} onClick={() => openEdit(tenant)}><Pencil size={16} /></button></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {records && records.last_page > 1 && <div className="pagination"><button disabled={!records.prev_page_url} onClick={() => void loadTenants(records.current_page - 1, search, status)}>Previous</button><span>Page {records.current_page} of {records.last_page}</span><button disabled={!records.next_page_url} onClick={() => void loadTenants(records.current_page + 1, search, status)}>Next</button></div>}

      <TenantFormModal
        open={formOpen}
        tenant={editingTenant}
        onClose={() => setFormOpen(false)}
        onSaved={afterSave}
      />
    </AppShell>
  );
}
