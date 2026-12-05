import { useState } from 'react';
import api, { errMsg } from '../api';
import Modal from './Modal';
import { Alert } from './ui';

const empty = { name: '', phone: '', email: '', notes: '', isActive: true };

export default function CustomerForm({ initial = empty, onClose, onSaved }) {
  const [form, setForm] = useState({ ...empty, ...initial });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const payload = { name: form.name, phone: form.phone, email: form.email, notes: form.notes, isActive: form.isActive };
    try {
      const res = initial._id
        ? await api.put(`/customers/${initial._id}`, payload)
        : await api.post('/customers', payload);
      onSaved(res.data.item);
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={initial._id ? 'Edit customer' : 'Add customer'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Alert>{error}</Alert>
        <div>
          <label className="label">Name</label>
          <input className="input" required maxLength={100} autoFocus value={form.name} onChange={set('name')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Mobile number</label>
            <input className="input" type="tel" required value={form.phone} onChange={set('phone')} />
          </div>
          <div>
            <label className="label">Email (optional)</label>
            <input className="input" type="email" value={form.email} onChange={set('email')} />
          </div>
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea className="input" rows={2} maxLength={500} value={form.notes} onChange={set('notes')} />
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
