'use client';

import { apiRequest, ApiError } from '@/lib/api';
import type { Tenant } from '@/types/api';
import { X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';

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
  full_name: '',
  father_or_husband_name: '',
  cnic: '',
  cnic_expiry: '',
  phone: '',
  alternate_phone: '',
  email: '',
  business_name: '',
  ntn: '',
  permanent_address: '',
  current_address: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  status: 'prospect',
};

function fromTenant(tenant?: Tenant | null): TenantForm {
  if (!tenant) return emptyForm;

  return {
    full_name: tenant.full_name || '',
    father_or_husband_name: tenant.father_or_husband_name || '',
    cnic: tenant.cnic || '',
    cnic_expiry: tenant.cnic_expiry ? tenant.cnic_expiry.slice(0, 10) : '',
    phone: tenant.phone || '',
    alternate_phone: tenant.alternate_phone || '',
    email: tenant.email || '',
    business_name: tenant.business_name || '',
    ntn: tenant.ntn || '',
    permanent_address: tenant.permanent_address || '',
    current_address: tenant.current_address || '',
    emergency_contact_name: tenant.emergency_contact_name || '',
    emergency_contact_phone: tenant.emergency_contact_phone || '',
    status: tenant.status || 'prospect',
  };
}

function flattenErrors(error: ApiError): string {
  if (Array.isArray(error.errors)) return error.errors.join(' ');
  return Object.values(error.errors).flat().join(' ');
}

export function TenantFormModal({
  open,
  tenant,
  onClose,
  onSaved,
}: {
  open: boolean;
  tenant?: Tenant | null;
  onClose: () => void;
  onSaved: (tenant: Tenant, mode: 'create' | 'edit') => void | Promise<void>;
}) {
  const mode = tenant ? 'edit' : 'create';
  const [form, setForm] = useState<TenantForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(fromTenant(tenant));
      setError('');
    }
  }, [open, tenant]);

  const title = useMemo(() => mode === 'edit' ? 'Edit tenant profile' : 'Add tenant profile', [mode]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const nullableFields = new Set([
      'father_or_husband_name', 'cnic', 'cnic_expiry', 'alternate_phone', 'email',
      'business_name', 'ntn', 'permanent_address', 'current_address',
      'emergency_contact_name', 'emergency_contact_phone',
    ]);

    const payload = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [
        key,
        nullableFields.has(key) && value.trim() === '' ? null : value.trim(),
      ]),
    );

    try {
      const saved = await apiRequest<Tenant>(tenant ? `/tenants/${tenant.id}` : '/tenants', {
        method: tenant ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      await onSaved(saved, mode);
      onClose();
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(flattenErrors(caught) || caught.message);
      } else {
        setError(`Unable to ${mode === 'edit' ? 'update' : 'create'} tenant.`);
      }
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="modal-card large" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head sticky-modal-head">
          <div>
            <p>Digital tenant file</p>
            <h2>{title}</h2>
            {tenant && <small>{tenant.tenant_code} · The tenant code cannot be changed.</small>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>

        {error && <div className="alert error tenant-form-error">{error}</div>}

        <form onSubmit={submit} className="form-grid three-columns">
          <label><span>Full name *</span><input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} required /></label>
          <label><span>Father / Husband name</span><input value={form.father_or_husband_name} onChange={(event) => setForm({ ...form, father_or_husband_name: event.target.value })} /></label>
          <label><span>Status</span><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="prospect">Prospect</option><option value="active">Active</option><option value="notice_issued">Notice issued</option><option value="vacated">Vacated</option><option value="archived">Archived</option><option value="blacklisted">Blacklisted</option></select></label>
          <label><span>CNIC</span><input value={form.cnic} onChange={(event) => setForm({ ...form, cnic: event.target.value })} placeholder="35202-1234567-1" /></label>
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
          <div className="form-actions full sticky-modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            <button className="primary-button" disabled={saving}>{saving ? 'Saving...' : mode === 'edit' ? 'Save tenant changes' : 'Create tenant profile'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
