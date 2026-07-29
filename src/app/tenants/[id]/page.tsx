'use client';

import { AppShell } from '@/components/AppShell';
import { TenantFormModal } from '@/components/TenantFormModal';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError, downloadDocument } from '@/lib/api';
import type { Agreement, DocumentRecord, Paginated, Property, PropertyUnit, Tenant, TenantNote } from '@/types/api';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarClock,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  History,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Plus,
  Pencil,
  ShieldCheck,
  Store,
  UserRound,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

type Tab = 'overview' | 'agreements' | 'documents' | 'notes';

type AgreementForm = {
  property_id: string;
  property_unit_id: string;
  agreement_no: string;
  start_date: string;
  end_date: string;
  monthly_rent: string;
  security_deposit: string;
  due_day: string;
  annual_increase_percent: string;
  notice_period_days: string;
  special_terms: string;
  witness_one_name: string;
  witness_one_cnic: string;
  witness_two_name: string;
  witness_two_cnic: string;
  status: 'draft' | 'active';
};

const emptyAgreement: AgreementForm = {
  property_id: '', property_unit_id: '', agreement_no: '', start_date: '', end_date: '', monthly_rent: '', security_deposit: '', due_day: '5', annual_increase_percent: '', notice_period_days: '30', special_terms: '', witness_one_name: '', witness_one_cnic: '', witness_two_name: '', witness_two_cnic: '', status: 'active',
};

type NoteForm = {
  medium: TenantNote['medium'];
  subject: string;
  note: string;
  occurred_at: string;
  follow_up_at: string;
  priority: TenantNote['priority'];
};

const emptyNote = (): NoteForm => ({
  medium: 'phone', subject: '', note: '', occurred_at: new Date().toISOString().slice(0, 16), follow_up_at: '', priority: 'normal',
});

function money(value: number | string | undefined) {
  return `PKR ${Number(value || 0).toLocaleString('en-PK')}`;
}

function readable(value?: string | null, withTime = false) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-PK', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
}

export default function TenantDetailPage() {
  const params = useParams<{ id: string }>();
  const tenantId = Number(params.id);
  const { user, hasPermission } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [vacantUnits, setVacantUnits] = useState<PropertyUnit[]>([]);
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [agreementForm, setAgreementForm] = useState<AgreementForm>(emptyAgreement);
  const [documentOpen, setDocumentOpen] = useState(false);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('CNIC Front');
  const [documentNumber, setDocumentNumber] = useState('');
  const [documentExpiry, setDocumentExpiry] = useState('');
  const [documentRemarks, setDocumentRemarks] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteForm, setNoteForm] = useState<NoteForm>(emptyNote());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadTenant = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTenant(await apiRequest<Tenant>(`/tenants/${tenantId}`));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load tenant profile.');
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  const loadProperties = useCallback(async () => {
    try {
      const response = await apiRequest<Paginated<Property>>('/properties?per_page=100&status=active');
      setProperties(response.data);
    } catch {
      setProperties([]);
    }
  }, []);

  useEffect(() => {
    if (user && tenantId) {
      void loadTenant();
      void loadProperties();
    }
  }, [user, tenantId, loadTenant, loadProperties]);

  const activeAgreement = useMemo(() => tenant?.agreements?.find((agreement) => agreement.status === 'active'), [tenant]);

  async function chooseProperty(propertyId: string) {
    setAgreementForm((current) => ({ ...current, property_id: propertyId, property_unit_id: '', monthly_rent: '' }));
    if (!propertyId) {
      setVacantUnits([]);
      return;
    }
    try {
      setVacantUnits(await apiRequest<PropertyUnit[]>(`/properties/${propertyId}/units?status=vacant`));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load vacant units.');
    }
  }

  function chooseUnit(unitId: string) {
    const selected = vacantUnits.find((unit) => unit.id === Number(unitId));
    setAgreementForm((current) => ({
      ...current,
      property_unit_id: unitId,
      monthly_rent: selected ? String(selected.default_monthly_rent || '') : current.monthly_rent,
    }));
  }

  async function saveAgreement(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    const payload = Object.fromEntries(Object.entries({ ...agreementForm, tenant_id: tenantId }).filter(([key, value]) => key !== 'property_id' && value !== ''));
    try {
      await apiRequest<Agreement>('/agreements', { method: 'POST', body: JSON.stringify(payload) });
      setAgreementOpen(false);
      setAgreementForm(emptyAgreement);
      setSuccess('Agreement created and the selected unit has been marked occupied.');
      setTab('agreements');
      await loadTenant();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to create agreement.');
    } finally {
      setSaving(false);
    }
  }

  async function uploadDocument(event: FormEvent) {
    event.preventDefault();
    if (!documentFile) {
      setError('Select a PDF or image before uploading.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    const data = new FormData();
    data.append('file', documentFile);
    data.append('document_type', documentType);
    if (documentNumber) data.append('document_number', documentNumber);
    if (documentExpiry) data.append('expires_at', documentExpiry);
    if (documentRemarks) data.append('remarks', documentRemarks);
    try {
      await apiRequest<DocumentRecord>(`/documents/tenant/${tenantId}`, { method: 'POST', body: data });
      setDocumentOpen(false);
      setDocumentFile(null);
      setDocumentType('CNIC Front');
      setDocumentNumber('');
      setDocumentExpiry('');
      setDocumentRemarks('');
      setSuccess('Document uploaded to the tenant’s secure digital file.');
      setTab('documents');
      await loadTenant();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to upload document.');
    } finally {
      setSaving(false);
    }
  }

  async function saveNote(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    const payload = Object.fromEntries(Object.entries(noteForm).filter(([, value]) => value !== ''));
    try {
      await apiRequest<TenantNote>(`/tenants/${tenantId}/notes`, { method: 'POST', body: JSON.stringify(payload) });
      setNoteOpen(false);
      setNoteForm(emptyNote());
      setSuccess('Conversation note and follow-up have been saved.');
      setTab('notes');
      await loadTenant();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to save tenant note.');
    } finally {
      setSaving(false);
    }
  }

  async function completeNote(note: TenantNote) {
    try {
      await apiRequest(`/tenants/${tenantId}/notes/${note.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) });
      setSuccess('Follow-up marked completed.');
      await loadTenant();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to update follow-up.');
    }
  }

  async function handleDownload(document: DocumentRecord) {
    try {
      await downloadDocument(document.id, document.original_name);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to download document.');
    }
  }

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    setDocumentFile(event.target.files?.[0] || null);
  }

  return (
    <AppShell
      eyebrow="Digital tenant file"
      title={tenant?.full_name || 'Tenant profile'}
      actions={<div className="detail-actions"><Link href="/tenants" className="secondary-button"><ArrowLeft size={17} />Tenants</Link>{hasPermission('tenant.update') && tenant && <button className="secondary-button" onClick={() => setEditOpen(true)}><Pencil size={17} />Edit tenant</button>}{hasPermission('agreement.create') && !activeAgreement && <button className="primary-button" onClick={() => setAgreementOpen(true)}><Plus size={17} />New agreement</button>}</div>}
    >
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      {loading ? <div className="panel detail-loading">Loading tenant file...</div> : tenant && (
        <>
          <section className="tenant-profile-hero panel">
            <div className="tenant-profile-avatar">{tenant.full_name.slice(0, 1).toUpperCase()}</div>
            <div className="tenant-profile-copy"><span>{tenant.tenant_code}{tenant.business_name ? ` · ${tenant.business_name}` : ''}</span><h2>{tenant.full_name}</h2><div><span><Phone size={14} />{tenant.phone}</span>{tenant.email && <span><Mail size={14} />{tenant.email}</span>}<span><ShieldCheck size={14} />{tenant.cnic || 'CNIC pending'}</span></div></div>
            <span className={`status-badge large ${tenant.status}`}>{tenant.status.replaceAll('_', ' ')}</span>
          </section>

          <nav className="record-tabs" aria-label="Tenant sections">
            {(['overview', 'agreements', 'documents', 'notes'] as Tab[]).map((item) => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item === 'overview' ? 'Overview' : item === 'agreements' ? `Agreements (${tenant.agreements?.length || 0})` : item === 'documents' ? `Documents (${tenant.documents?.length || 0})` : `Notes (${tenant.notes?.length || 0})`}</button>)}
          </nav>

          {tab === 'overview' && (
            <div className="tenant-detail-grid">
              <section className="panel section-panel">
                <div className="section-heading"><div><p>Identity and contact</p><h2>Tenant information</h2></div></div>
                <dl className="detail-list">
                  <div><dt>Father / Husband</dt><dd>{tenant.father_or_husband_name || '—'}</dd></div>
                  <div><dt>CNIC expiry</dt><dd>{readable(tenant.cnic_expiry)}</dd></div>
                  <div><dt>Alternate phone</dt><dd>{tenant.alternate_phone || '—'}</dd></div>
                  <div><dt>NTN</dt><dd>{tenant.ntn || '—'}</dd></div>
                  <div className="full"><dt>Current address</dt><dd>{tenant.current_address || '—'}</dd></div>
                  <div className="full"><dt>Permanent address</dt><dd>{tenant.permanent_address || '—'}</dd></div>
                  <div><dt>Emergency contact</dt><dd>{tenant.emergency_contact_name || '—'}</dd></div>
                  <div><dt>Emergency phone</dt><dd>{tenant.emergency_contact_phone || '—'}</dd></div>
                </dl>
              </section>

              <section className="panel section-panel active-tenancy-card">
                <div className="section-heading"><div><p>Current occupancy</p><h2>Active tenancy</h2></div></div>
                {activeAgreement ? <>
                  <div className="tenancy-location"><span><Building2 size={22} /></span><div><strong>{activeAgreement.unit?.property?.name}</strong><small><Store size={13} />{activeAgreement.unit?.unit_no} · {activeAgreement.unit?.unit_type || 'Unit'}</small><small><MapPin size={13} />{activeAgreement.unit?.property?.address}</small></div></div>
                  <div className="tenancy-money"><div><small>Monthly rent</small><strong>{money(activeAgreement.monthly_rent)}</strong></div><div><small>Security deposit</small><strong>{money(activeAgreement.security_deposit)}</strong></div></div>
                  <div className="tenancy-dates"><span><CalendarClock size={15} />{readable(activeAgreement.start_date)} — {readable(activeAgreement.end_date)}</span><span>Due on day {activeAgreement.due_day}</span></div>
                </> : <div className="empty-state compact"><Store size={29} /><strong>No active tenancy</strong><span>Create an agreement to assign this tenant to a vacant property unit.</span></div>}
              </section>
            </div>
          )}

          {tab === 'agreements' && (
            <section className="panel section-panel">
              <div className="section-heading"><div><p>Rent contracts and renewals</p><h2>Agreement history</h2></div>{hasPermission('agreement.create') && !activeAgreement && <button className="secondary-button" onClick={() => setAgreementOpen(true)}><FilePlus2 size={16} />Create agreement</button>}</div>
              {!tenant.agreements?.length ? <div className="empty-state compact"><FileText size={31} /><strong>No agreement available</strong><span>Select a vacant unit and create the tenant’s first rental agreement.</span></div> : <div className="agreement-list">{tenant.agreements.map((agreement) => (
                <article className="agreement-card" key={agreement.id}>
                  <div className="agreement-card-head"><div><small>{agreement.agreement_no} · Version {agreement.version}</small><h3>{agreement.unit?.property?.name} — {agreement.unit?.unit_no}</h3></div><span className={`status-badge ${agreement.status}`}>{agreement.status}</span></div>
                  <div className="agreement-facts"><span><small>Period</small><strong>{readable(agreement.start_date)} — {readable(agreement.end_date)}</strong></span><span><small>Monthly rent</small><strong>{money(agreement.monthly_rent)}</strong></span><span><small>Security</small><strong>{money(agreement.security_deposit)}</strong></span><span><small>Increase</small><strong>{Number(agreement.annual_increase_percent || 0)}%</strong></span></div>
                  {agreement.special_terms && <p>{agreement.special_terms}</p>}
                  <div className="agreement-footer"><span><History size={14} />Created {readable(agreement.created_at)}</span><span>{agreement.documents?.length || 0} attached documents</span></div>
                </article>
              ))}</div>}
            </section>
          )}

          {tab === 'documents' && (
            <section className="panel section-panel">
              <div className="section-heading"><div><p>Secure identity file</p><h2>Documents</h2></div>{hasPermission('document.upload') && <button className="secondary-button" onClick={() => setDocumentOpen(true)}><FilePlus2 size={16} />Upload document</button>}</div>
              {!tenant.documents?.length ? <div className="empty-state compact"><FileText size={31} /><strong>No documents uploaded</strong><span>Upload CNIC front/back, tenant photo, guarantor documents or address proof.</span></div> : <div className="document-grid">{tenant.documents.map((document) => (
                <article className="document-card" key={document.id}>
                  <div className="document-icon"><FileText size={20} /></div>
                  <div className="document-copy"><small>{document.document_type}</small><strong>{document.original_name}</strong><span>{document.document_number || 'No document number'} · {document.size_bytes ? `${Math.ceil(document.size_bytes / 1024)} KB` : 'Size unavailable'}</span>{document.expires_at && <span>Expires: {readable(document.expires_at)}</span>}</div>
                  <div className="document-actions"><span className={`verification-dot ${document.is_verified ? 'verified' : ''}`} title={document.is_verified ? 'Verified' : 'Not verified'}>{document.is_verified ? <CheckCircle2 size={16} /> : <ShieldCheck size={16} />}</span><button className="icon-button" onClick={() => void handleDownload(document)} aria-label={`Download ${document.original_name}`}><Download size={17} /></button></div>
                </article>
              ))}</div>}
            </section>
          )}

          {tab === 'notes' && (
            <section className="panel section-panel">
              <div className="section-heading"><div><p>Calls, WhatsApp and meetings</p><h2>Conversation timeline</h2></div>{hasPermission('tenant_note.create') && <button className="secondary-button" onClick={() => setNoteOpen(true)}><MessageSquarePlus size={16} />Add note</button>}</div>
              {!tenant.notes?.length ? <div className="empty-state compact"><MessageSquarePlus size={31} /><strong>No conversation notes</strong><span>Store every important promise, discussion and future follow-up here.</span></div> : <div className="timeline-list">{tenant.notes.map((note) => (
                <article className={`timeline-item priority-${note.priority}`} key={note.id}>
                  <div className="timeline-marker" />
                  <div className="timeline-content"><div className="timeline-head"><div><small>{note.medium.replaceAll('_', ' ')} · {readable(note.occurred_at, true)}</small><h3>{note.subject}</h3></div><span className={`status-badge ${note.status}`}>{note.status}</span></div><p>{note.note}</p><div className="timeline-footer"><span>Added by {note.author?.name || 'User'} · Priority {note.priority}</span>{note.follow_up_at && <span><CalendarClock size={14} />Follow-up {readable(note.follow_up_at, true)}</span>}{note.status === 'open' && hasPermission('tenant_note.update') && <button onClick={() => void completeNote(note)}>Mark completed</button>}</div></div>
                </article>
              ))}</div>}
            </section>
          )}
        </>
      )}


      <TenantFormModal
        open={editOpen}
        tenant={tenant}
        onClose={() => setEditOpen(false)}
        onSaved={async (saved) => {
          setTenant((current) => current ? { ...current, ...saved } : saved);
          setSuccess('Tenant profile updated successfully.');
          await loadTenant();
        }}
      />

      {agreementOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal-card large" role="dialog" aria-modal="true" aria-label="Create agreement">
            <div className="modal-head sticky-modal-head"><div><p>Tenant assignment</p><h2>Create rental agreement</h2></div><button onClick={() => setAgreementOpen(false)} aria-label="Close"><X size={20} /></button></div>
            <form onSubmit={saveAgreement} className="form-grid three-columns">
              <label><span>Property *</span><select value={agreementForm.property_id} onChange={(event) => void chooseProperty(event.target.value)} required><option value="">Select property</option>{properties.map((property) => <option value={property.id} key={property.id}>{property.name} ({property.code})</option>)}</select></label>
              <label><span>Vacant unit *</span><select value={agreementForm.property_unit_id} onChange={(event) => chooseUnit(event.target.value)} required disabled={!agreementForm.property_id}><option value="">Select vacant unit</option>{vacantUnits.map((unit) => <option value={unit.id} key={unit.id}>{unit.unit_no} · {unit.unit_type || 'Unit'} · {money(unit.default_monthly_rent)}</option>)}</select></label>
              <label><span>Agreement number *</span><input value={agreementForm.agreement_no} onChange={(event) => setAgreementForm({ ...agreementForm, agreement_no: event.target.value })} placeholder="AGR-2026-001" required /></label>
              <label><span>Start date *</span><input type="date" value={agreementForm.start_date} onChange={(event) => setAgreementForm({ ...agreementForm, start_date: event.target.value })} required /></label>
              <label><span>End date *</span><input type="date" value={agreementForm.end_date} onChange={(event) => setAgreementForm({ ...agreementForm, end_date: event.target.value })} required /></label>
              <label><span>Agreement status</span><select value={agreementForm.status} onChange={(event) => setAgreementForm({ ...agreementForm, status: event.target.value as AgreementForm['status'] })}><option value="active">Active immediately</option><option value="draft">Save as draft</option></select></label>
              <label><span>Monthly rent *</span><input type="number" min="0" step="0.01" value={agreementForm.monthly_rent} onChange={(event) => setAgreementForm({ ...agreementForm, monthly_rent: event.target.value })} required /></label>
              <label><span>Security deposit</span><input type="number" min="0" step="0.01" value={agreementForm.security_deposit} onChange={(event) => setAgreementForm({ ...agreementForm, security_deposit: event.target.value })} /></label>
              <label><span>Monthly due day</span><input type="number" min="1" max="28" value={agreementForm.due_day} onChange={(event) => setAgreementForm({ ...agreementForm, due_day: event.target.value })} /></label>
              <label><span>Annual increase %</span><input type="number" min="0" max="100" step="0.01" value={agreementForm.annual_increase_percent} onChange={(event) => setAgreementForm({ ...agreementForm, annual_increase_percent: event.target.value })} /></label>
              <label><span>Notice period (days)</span><input type="number" min="0" value={agreementForm.notice_period_days} onChange={(event) => setAgreementForm({ ...agreementForm, notice_period_days: event.target.value })} /></label>
              <label><span>Witness 1 name</span><input value={agreementForm.witness_one_name} onChange={(event) => setAgreementForm({ ...agreementForm, witness_one_name: event.target.value })} /></label>
              <label><span>Witness 1 CNIC</span><input value={agreementForm.witness_one_cnic} onChange={(event) => setAgreementForm({ ...agreementForm, witness_one_cnic: event.target.value })} /></label>
              <label><span>Witness 2 name</span><input value={agreementForm.witness_two_name} onChange={(event) => setAgreementForm({ ...agreementForm, witness_two_name: event.target.value })} /></label>
              <label><span>Witness 2 CNIC</span><input value={agreementForm.witness_two_cnic} onChange={(event) => setAgreementForm({ ...agreementForm, witness_two_cnic: event.target.value })} /></label>
              <label className="full"><span>Special terms and conditions</span><textarea value={agreementForm.special_terms} onChange={(event) => setAgreementForm({ ...agreementForm, special_terms: event.target.value })} /></label>
              <div className="form-actions full sticky-modal-actions"><button type="button" className="secondary-button" onClick={() => setAgreementOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Creating...' : 'Create agreement'}</button></div>
            </form>
          </section>
        </div>
      )}

      {documentOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal-card" role="dialog" aria-modal="true" aria-label="Upload document">
            <div className="modal-head sticky-modal-head"><div><p>Private document storage</p><h2>Upload tenant document</h2></div><button onClick={() => setDocumentOpen(false)} aria-label="Close"><X size={20} /></button></div>
            <form onSubmit={uploadDocument} className="form-grid">
              <label><span>Document type *</span><select value={documentType} onChange={(event) => setDocumentType(event.target.value)}><option>CNIC Front</option><option>CNIC Back</option><option>Tenant Photo</option><option>Guarantor CNIC</option><option>Address Proof</option><option>Business Registration</option><option>Other</option></select></label>
              <label><span>Document number</span><input value={documentNumber} onChange={(event) => setDocumentNumber(event.target.value)} /></label>
              <label><span>Expiry date</span><input type="date" value={documentExpiry} onChange={(event) => setDocumentExpiry(event.target.value)} /></label>
              <label className="full"><span>PDF or image *</span><input className="file-input" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={selectFile} required /></label>
              <label className="full"><span>Remarks</span><textarea value={documentRemarks} onChange={(event) => setDocumentRemarks(event.target.value)} /></label>
              <div className="form-actions full sticky-modal-actions"><button type="button" className="secondary-button" onClick={() => setDocumentOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Uploading...' : 'Upload securely'}</button></div>
            </form>
          </section>
        </div>
      )}

      {noteOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal-card" role="dialog" aria-modal="true" aria-label="Add tenant note">
            <div className="modal-head sticky-modal-head"><div><p>Permanent conversation history</p><h2>Add interaction note</h2></div><button onClick={() => setNoteOpen(false)} aria-label="Close"><X size={20} /></button></div>
            <form onSubmit={saveNote} className="form-grid">
              <label><span>Communication medium *</span><select value={noteForm.medium} onChange={(event) => setNoteForm({ ...noteForm, medium: event.target.value as TenantNote['medium'] })}><option value="phone">Phone call</option><option value="whatsapp">WhatsApp</option><option value="meeting">In-person meeting</option><option value="email">Email</option><option value="written_notice">Written notice</option><option value="other">Other</option></select></label>
              <label><span>Priority</span><select value={noteForm.priority} onChange={(event) => setNoteForm({ ...noteForm, priority: event.target.value as TenantNote['priority'] })}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
              <label className="full"><span>Subject *</span><input value={noteForm.subject} onChange={(event) => setNoteForm({ ...noteForm, subject: event.target.value })} required /></label>
              <label><span>Occurred at *</span><input type="datetime-local" value={noteForm.occurred_at} onChange={(event) => setNoteForm({ ...noteForm, occurred_at: event.target.value })} required /></label>
              <label><span>Follow-up reminder</span><input type="datetime-local" value={noteForm.follow_up_at} onChange={(event) => setNoteForm({ ...noteForm, follow_up_at: event.target.value })} /></label>
              <label className="full"><span>Complete note *</span><textarea value={noteForm.note} onChange={(event) => setNoteForm({ ...noteForm, note: event.target.value })} placeholder="What was discussed, promised or decided?" required /></label>
              <div className="form-actions full sticky-modal-actions"><button type="button" className="secondary-button" onClick={() => setNoteOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save note & reminder'}</button></div>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
