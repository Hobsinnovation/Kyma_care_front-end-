'use client';

import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { Paginated, Property } from '@/types/api';
import { Building2, MapPin, Plus, Search, X } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';

type PropertyForm = {
  code: string;
  name: string;
  address: string;
  property_type: string;
  ownership_reference: string;
};

const emptyForm: PropertyForm = { code: '', name: '', address: '', property_type: '', ownership_reference: '' };

export default function PropertiesPage() {
  const { user, hasPermission } = useAuth();
  const [records, setRecords] = useState<Paginated<Property> | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PropertyForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProperties = useCallback(async (page = 1, term = '') => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ page: String(page), per_page: '12' });
      if (term.trim()) query.set('search', term.trim());
      setRecords(await apiRequest<Paginated<Property>>(`/properties?${query.toString()}`));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load properties.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) void loadProperties(1, '');
  }, [user, loadProperties]);

  async function submitSearch(event: FormEvent) {
    event.preventDefault();
    await loadProperties(1, search);
  }

  async function createProperty(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await apiRequest<Property>('/properties', { method: 'POST', body: JSON.stringify(form) });
      setSuccess('Property created successfully.');
      setForm(emptyForm);
      setFormOpen(false);
      await loadProperties(1, search);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to create property.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      eyebrow="Property portfolio"
      title="Properties"
      actions={hasPermission('property.create') ? <button className="primary-button" onClick={() => setFormOpen(true)}><Plus size={18} />Add property</button> : undefined}
    >
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <div className="toolbar">
        <form className="search-box" onSubmit={submitSearch}><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by property name, code or address" /><button>Search</button></form>
        <span className="record-count">{records?.total ?? 0} properties</span>
      </div>

      {loading ? (
        <div className="card-grid">{Array.from({ length: 6 }).map((_, index) => <div className="entity-card skeleton" key={index} />)}</div>
      ) : !records?.data.length ? (
        <div className="empty-state"><Building2 size={34} /><strong>No properties found</strong><span>Add the first income-generating property to begin rent management.</span></div>
      ) : (
        <>
          <div className="card-grid">
            {records.data.map((property) => (
              <article className="entity-card" key={property.id}>
                <div className="entity-card-head"><div className="entity-icon"><Building2 size={20} /></div><span className={`status-badge ${property.is_active ? 'active' : 'inactive'}`}>{property.is_active ? 'Active' : 'Inactive'}</span></div>
                <span className="entity-code">{property.code}</span>
                <h3>{property.name}</h3>
                <p><MapPin size={15} />{property.address}</p>
                <div className="entity-meta"><span><small>Type</small><strong>{property.property_type || 'Not specified'}</strong></span><span><small>Units</small><strong>{property.units_count ?? 0}</strong></span></div>
              </article>
            ))}
          </div>
          <div className="pagination"><button disabled={!records.prev_page_url} onClick={() => void loadProperties(records.current_page - 1)}>Previous</button><span>Page {records.current_page} of {records.last_page}</span><button disabled={!records.next_page_url} onClick={() => void loadProperties(records.current_page + 1)}>Next</button></div>
        </>
      )}

      {formOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal-card" role="dialog" aria-modal="true" aria-label="Add property">
            <div className="modal-head"><div><p>New record</p><h2>Add property</h2></div><button onClick={() => setFormOpen(false)} aria-label="Close"><X size={20} /></button></div>
            <form onSubmit={createProperty} className="form-grid">
              <label><span>Property code *</span><input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="PROP-001" required /></label>
              <label><span>Property name *</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Main Market Plaza" required /></label>
              <label><span>Property type</span><input value={form.property_type} onChange={(event) => setForm({ ...form, property_type: event.target.value })} placeholder="Commercial, Residential..." /></label>
              <label><span>Ownership reference</span><input value={form.ownership_reference} onChange={(event) => setForm({ ...form, ownership_reference: event.target.value })} placeholder="Registry or file number" /></label>
              <label className="full"><span>Complete address *</span><textarea value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Property address" required /></label>
              <div className="form-actions full"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save property'}</button></div>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
