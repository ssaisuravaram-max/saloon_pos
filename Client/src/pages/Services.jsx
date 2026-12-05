import { useState } from 'react';
import { Pencil, Plus, Scissors, Trash2 } from 'lucide-react';
import SearchInput from '../components/SearchInput';
import api, { errMsg } from '../api';
import useDebounce from '../hooks/useDebounce';
import useList from '../hooks/useList';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/format';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import { Alert, Loading, PageHeader } from '../components/ui';

const empty = { name: '', price: '', durationMinutes: 30, description: '', isActive: true };

export default function Services() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim());
  const list = useList('/services', { q: q || undefined });
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');

  const remove = async (s) => {
    if (!window.confirm(`Delete "${s.name}"?`)) return;
    try {
      const res = await api.delete(`/services/${s._id}`);
      setNotice(res.data.message);
      list.reload();
    } catch (err) {
      setNotice(errMsg(err));
    }
  };

  return (
    <>
      <PageHeader title="Services" icon={Scissors}>
        <SearchInput className="w-56" placeholder="Search services" value={search} onChange={setSearch} />
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setEditing(empty)}>
            <Plus className="h-4 w-4" /> Add service
          </button>
        )}
      </PageHeader>

      {notice && <div className="mb-3"><Alert type="success">{notice}</Alert></div>}
      {list.error && <Alert>{list.error}</Alert>}

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-mauve/50">
            <tr>
              <th className="th">Name</th>
              <th className="th">Price</th>
              <th className="th">Duration</th>
              <th className="th">Status</th>
              {isAdmin && <th className="th text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-mauve/30">
            {list.items.map((s) => (
              <tr key={s._id}>
                <td className="td">
                  <div className="font-medium">{s.name}</div>
                  {s.description && <div className="text-xs text-navy/60">{s.description}</div>}
                </td>
                <td className="td">{formatMoney(s.price)}</td>
                <td className="td">{s.durationMinutes} min</td>
                <td className="td">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${s.isActive ? 'bg-navy/10 text-navy' : 'bg-mauve/30 text-navy/60'}`}>
                    {s.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                {isAdmin && (
                  <td className="td space-x-2 text-right">
                    <button className="btn btn-secondary" onClick={() => setEditing(s)}><Pencil className="h-4 w-4" /> Edit</button>
                    <button className="btn btn-danger" onClick={() => remove(s)}><Trash2 className="h-4 w-4" /> Delete</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {list.loading && <Loading />}
        {!list.loading && list.items.length === 0 && <Loading text="No services found" />}
        <Pagination page={list.page} pages={list.pages} total={list.total} onChange={list.setPage} />
      </div>

      {editing && (
        <ServiceForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice('');
            list.reload();
          }}
        />
      )}
    </>
  );
}

function ServiceForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState({ ...empty, ...initial });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const payload = {
      name: form.name,
      price: form.price,
      durationMinutes: form.durationMinutes,
      description: form.description,
      isActive: form.isActive,
    };
    try {
      if (initial._id) await api.put(`/services/${initial._id}`, payload);
      else await api.post('/services', payload);
      onSaved();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={initial._id ? 'Edit service' : 'Add service'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Alert>{error}</Alert>
        <div>
          <label className="label">Name</label>
          <input className="input" required maxLength={100} value={form.name} onChange={set('name')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Price</label>
            <input className="input" type="number" min="0" step="0.01" required value={form.price} onChange={set('price')} />
          </div>
          <div>
            <label className="label">Duration (min)</label>
            <input className="input" type="number" min="1" required value={form.durationMinutes} onChange={set('durationMinutes')} />
          </div>
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input" rows={2} maxLength={500} value={form.description} onChange={set('description')} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Active
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
