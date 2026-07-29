'use client';

import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { ManagedUser, Paginated, Role } from '@/types/api';
import { Pencil, Plus, Search, ShieldCheck, UserCog, UserRoundCheck, UserRoundX } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';

const emptyForm = { name: '', email: '', phone: '', role: 'manager', password: '', password_confirmation: '', is_active: true };

export default function UsersPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ per_page: '100' });
      if (search) params.set('search', search);
      if (roleFilter) params.set('role', roleFilter);
      const [users, roleRows] = await Promise.all([
        apiRequest<Paginated<ManagedUser>>(`/users?${params.toString()}`),
        apiRequest<Role[]>('/users/roles'),
      ]);
      setRows(users.data); setRoles(roleRows);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to load users.');
    } finally { setLoading(false); }
  }, [search, roleFilter]);

  useEffect(() => { if (user) void load(); }, [user, load]);

  function addUser() {
    setEditing(null); setForm(emptyForm); setOpen(true);
  }

  function editUser(row: ManagedUser) {
    setEditing(row);
    setForm({
      name: row.name, email: row.email, phone: row.phone || '', role: row.roles[0]?.name || 'manager',
      password: '', password_confirmation: '', is_active: row.is_active,
    });
    setOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const payload: Record<string, unknown> = { ...form };
      if (editing && !form.password) {
        delete payload.password; delete payload.password_confirmation;
      }
      await apiRequest(editing ? `/users/${editing.id}` : '/users', {
        method: editing ? 'PUT' : 'POST', body: JSON.stringify(payload),
      });
      setMessage(editing ? 'User updated.' : 'User account created.');
      setOpen(false); await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to save user.');
    } finally { setSaving(false); }
  }

  return (
    <AppShell eyebrow="Access and accountability" title="Users & Roles" actions={<button className="primary-button" onClick={addUser}><Plus size={17} />Add user</button>}>
      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert success">{message}</div>}
      <div className="toolbar">
        <div className="search-box"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or phone" /></div>
        <div className="toolbar-actions"><select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}><option value="">All roles</option>{roles.map((role) => <option key={role.id} value={role.name}>{role.name}</option>)}</select></div>
      </div>
      <section className="panel table-wrap">
        <table className="data-table user-table"><thead><tr><th>User</th><th>Role</th><th>Phone</th><th>Status</th><th>Permissions</th><th /></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}>
            <td><strong>{row.name}</strong><small>{row.email}</small></td>
            <td><span className="status-badge active"><ShieldCheck size={12} />{row.roles[0]?.name || 'No role'}</span></td>
            <td>{row.phone || '—'}</td>
            <td>{row.is_active ? <span className="status-badge active"><UserRoundCheck size={12} />Active</span> : <span className="status-badge rejected"><UserRoundX size={12} />Inactive</span>}</td>
            <td>{row.roles[0]?.permissions?.length || 0}</td>
            <td><div className="row-actions"><button className="icon-button" onClick={() => editUser(row)} title="Edit user"><Pencil size={16} /></button></div></td>
          </tr>)}</tbody>
        </table>
        {!loading && !rows.length && <div className="empty-state"><UserCog size={34} /><strong>No users found</strong></div>}
      </section>

      <Modal open={open} title={editing ? 'Edit user' : 'Add user'} eyebrow="Role-based access" onClose={() => setOpen(false)} wide>
        <form onSubmit={save}>
          <div className="modal-body"><div className="form-grid three">
            <label>Full name *<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Email *<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label>Role *<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roles.map((role) => <option key={role.id} value={role.name}>{role.name}</option>)}</select></label>
            <label>{editing ? 'New password' : 'Password *'}<input type="password" required={!editing} minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
            <label>Confirm password<input type="password" required={!editing || Boolean(form.password)} value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} /></label>
            <label className="checkbox-label"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Account active</label>
          </div></div>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>Save user</button></div>
        </form>
      </Modal>
    </AppShell>
  );
}
