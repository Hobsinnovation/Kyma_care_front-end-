'use client';

import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { Property, PropertyUnit } from '@/types/api';
import { ArrowLeft, Banknote, Building2, Edit3, Gauge, MapPin, Plus, Store, UserRound, Wrench, X } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';

type UnitForm = {
  unit_no: string;
  unit_type: string;
  floor: string;
  area_sqft: string;
  default_monthly_rent: string;
  electricity_meter_number: string;
  water_connection_number: string;
  status: 'vacant' | 'occupied' | 'maintenance';
  notes: string;
};

const emptyUnit: UnitForm = {
  unit_no: '', unit_type: '', floor: '', area_sqft: '', default_monthly_rent: '', electricity_meter_number: '', water_connection_number: '', status: 'vacant', notes: '',
};

function money(value: number | string | undefined) {
  return `PKR ${Number(value || 0).toLocaleString('en-PK')}`;
}

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const propertyId = Number(params.id);
  const { user, hasPermission } = useAuth();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<PropertyUnit | null>(null);
  const [form, setForm] = useState<UnitForm>(emptyUnit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProperty = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setProperty(await apiRequest<Property>(`/properties/${propertyId}`));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load property.');
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    if (user && propertyId) void loadProperty();
  }, [user, propertyId, loadProperty]);

  function openCreate() {
    setEditingUnit(null);
    setForm(emptyUnit);
    setModalOpen(true);
  }

  function openEdit(unit: PropertyUnit) {
    setEditingUnit(unit);
    setForm({
      unit_no: unit.unit_no,
      unit_type: unit.unit_type || '',
      floor: unit.floor || '',
      area_sqft: unit.area_sqft ? String(unit.area_sqft) : '',
      default_monthly_rent: String(unit.default_monthly_rent || ''),
      electricity_meter_number: unit.electricity_meter_number || '',
      water_connection_number: unit.water_connection_number || '',
      status: unit.status,
      notes: unit.notes || '',
    });
    setModalOpen(true);
  }

  async function saveUnit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    const payload = Object.fromEntries(Object.entries(form).filter(([, value]) => value !== ''));
    try {
      if (editingUnit) {
        await apiRequest(`/properties/${propertyId}/units/${editingUnit.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        setSuccess('Unit updated successfully.');
      } else {
        await apiRequest(`/properties/${propertyId}/units`, { method: 'POST', body: JSON.stringify(payload) });
        setSuccess('New property unit created successfully.');
      }
      setModalOpen(false);
      await loadProperty();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to save property unit.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      eyebrow="Property details"
      title={property?.name || 'Property'}
      actions={<div className="detail-actions"><Link href="/properties" className="secondary-button"><ArrowLeft size={17} />Properties</Link>{hasPermission('property_unit.create') && <button className="primary-button" onClick={openCreate}><Plus size={18} />Add unit</button>}</div>}
    >
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      {loading ? <div className="panel detail-loading">Loading property details...</div> : property && (
        <>
          <section className="property-hero panel">
            <div className="property-hero-icon"><Building2 size={28} /></div>
            <div className="property-hero-copy"><span>{property.code} · {property.property_type || 'Property'}</span><h2>{property.name}</h2><p><MapPin size={16} />{property.address}</p></div>
            <div className="property-hero-ref"><small>Ownership reference</small><strong>{property.ownership_reference || 'Not added'}</strong></div>
          </section>

          <div className="detail-stat-grid">
            <article className="detail-stat"><span><Store size={19} /></span><div><small>Total units</small><strong>{property.units_count || 0}</strong></div></article>
            <article className="detail-stat"><span><UserRound size={19} /></span><div><small>Occupied</small><strong>{property.occupied_units_count || 0}</strong></div></article>
            <article className="detail-stat"><span><Gauge size={19} /></span><div><small>Vacant</small><strong>{property.vacant_units_count || 0}</strong></div></article>
            <article className="detail-stat"><span><Wrench size={19} /></span><div><small>Maintenance</small><strong>{property.maintenance_units_count || 0}</strong></div></article>
            <article className="detail-stat wide"><span><Banknote size={19} /></span><div><small>Expected monthly rent</small><strong>{money(property.expected_monthly_rent)}</strong></div></article>
          </div>

          <section className="panel section-panel">
            <div className="section-heading"><div><p>Shops, houses and godowns</p><h2>Property units</h2></div><span>{property.units?.length || 0} records</span></div>
            {!property.units?.length ? (
              <div className="empty-state compact"><Store size={32} /><strong>No units added</strong><span>Add each shop, house, office or godown separately before assigning tenants.</span></div>
            ) : (
              <div className="responsive-table">
                <table className="unit-table">
                  <thead><tr><th>Unit</th><th>Type / Floor</th><th>Default rent</th><th>Status</th><th>Current tenant</th><th>Meters</th><th /></tr></thead>
                  <tbody>{property.units.map((unit) => (
                    <tr key={unit.id}>
                      <td><strong>{unit.unit_no}</strong><small className="cell-subtitle">{unit.area_sqft ? `${Number(unit.area_sqft).toLocaleString()} sq ft` : 'Area not set'}</small></td>
                      <td>{unit.unit_type || '—'}<small className="cell-subtitle">{unit.floor || 'Floor not set'}</small></td>
                      <td><strong>{money(unit.default_monthly_rent)}</strong></td>
                      <td><span className={`status-badge ${unit.status}`}>{unit.status}</span></td>
                      <td>{unit.current_agreement?.tenant ? <Link className="inline-record-link" href={`/tenants/${unit.current_agreement.tenant.id}`}><strong>{unit.current_agreement.tenant.full_name}</strong><small>{unit.current_agreement.tenant.phone}</small></Link> : <span className="muted-text">Not assigned</span>}</td>
                      <td><small className="meter-lines">Electric: {unit.electricity_meter_number || '—'}<br />Water: {unit.water_connection_number || '—'}</small></td>
                      <td>{hasPermission('property_unit.update') && <button className="icon-button" onClick={() => openEdit(unit)} aria-label={`Edit ${unit.unit_no}`}><Edit3 size={16} /></button>}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal-card large" role="dialog" aria-modal="true" aria-label={editingUnit ? 'Edit unit' : 'Add unit'}>
            <div className="modal-head sticky-modal-head"><div><p>Property inventory</p><h2>{editingUnit ? `Edit ${editingUnit.unit_no}` : 'Add property unit'}</h2></div><button onClick={() => setModalOpen(false)} aria-label="Close"><X size={20} /></button></div>
            <form onSubmit={saveUnit} className="form-grid three-columns">
              <label><span>Unit number/name *</span><input value={form.unit_no} onChange={(event) => setForm({ ...form, unit_no: event.target.value })} placeholder="Shop 1" required /></label>
              <label><span>Unit type</span><input value={form.unit_type} onChange={(event) => setForm({ ...form, unit_type: event.target.value })} placeholder="Shop, House, Godown" /></label>
              <label><span>Floor</span><input value={form.floor} onChange={(event) => setForm({ ...form, floor: event.target.value })} placeholder="Ground floor" /></label>
              <label><span>Area (sq ft)</span><input type="number" min="0" step="0.01" value={form.area_sqft} onChange={(event) => setForm({ ...form, area_sqft: event.target.value })} /></label>
              <label><span>Default monthly rent</span><input type="number" min="0" step="0.01" value={form.default_monthly_rent} onChange={(event) => setForm({ ...form, default_monthly_rent: event.target.value })} /></label>
              <label><span>Status</span><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as UnitForm['status'] })}><option value="vacant">Vacant</option><option value="maintenance">Maintenance</option>{editingUnit?.status === 'occupied' && <option value="occupied">Occupied</option>}</select></label>
              <label><span>Electricity meter number</span><input value={form.electricity_meter_number} onChange={(event) => setForm({ ...form, electricity_meter_number: event.target.value })} /></label>
              <label><span>Water connection number</span><input value={form.water_connection_number} onChange={(event) => setForm({ ...form, water_connection_number: event.target.value })} /></label>
              <label className="full"><span>Unit notes</span><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Access, condition, utility or maintenance notes" /></label>
              <div className="form-actions full sticky-modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : editingUnit ? 'Update unit' : 'Create unit'}</button></div>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
