import { useEffect, useMemo, useState } from 'react';
import { Home, Megaphone, MoreHorizontal, Package, Pencil, Plus, Trash2, Users, Wallet, Wrench, Zap } from 'lucide-react';
import api, { errMsg } from '../api';
import useList from '../hooks/useList';
import { formatMoney } from '../utils/format';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import { Alert, Loading, PageHeader } from '../components/ui';

const CATEGORIES = ['rent', 'salary', 'utilities', 'supplies', 'marketing', 'maintenance', 'other'];
const METHODS = ['cash', 'card', 'upi', 'bank'];

const CATEGORY_ICONS = {
  rent: Home,
  salary: Users,
  utilities: Zap,
  supplies: Package,
  marketing: Megaphone,
  maintenance: Wrench,
  other: MoreHorizontal,
};

function CategoryIcon({ category, className = 'h-4 w-4' }) {
  const Icon = CATEGORY_ICONS[category] || MoreHorizontal;
  return <Icon className={className} />;
}

const toInputDate = (d) => new Date(d).toLocaleDateString('en-CA');
const startOfRange = (s) => new Date(`${s}T00:00:00`).toISOString();
const endOfRange = (s) => new Date(`${s}T23:59:59.999`).toISOString();

const monthStart = () => {
  const d = new Date();
  return toInputDate(new Date(d.getFullYear(), d.getMonth(), 1));
};

const blank = () => ({ title: '', category: 'rent', amount: '', date: toInputDate(new Date()), paymentMethod: 'cash', notes: '' });

export default function Expenses() {
  const [category, setCategory] = useState('');
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(toInputDate(new Date()));
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [summary, setSummary] = useState(null);
  const [version, setVersion] = useState(0);

  const params = useMemo(
    () => ({
      category: category || undefined,
      from: from ? startOfRange(from) : undefined,
      to: to ? endOfRange(to) : undefined,
    }),
    [category, from, to]
  );
  const list = useList('/expenses', params);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/expenses/summary', { params, signal: controller.signal })
      .then((res) => setSummary(res.data))
      .catch(() => {});
    return () => controller.abort();
  }, [params, version]);

  const refresh = () => {
    list.reload();
    setVersion((v) => v + 1);
  };

  const remove = async (x) => {
    if (!window.confirm(`Delete "${x.title}"?`)) return;
    try {
      const res = await api.delete(`/expenses/${x._id}`);
      setNotice(res.data.message);
      refresh();
    } catch (err) {
      setNotice(errMsg(err));
    }
  };

  return (
    <>
      <PageHeader title="Expenses" icon={Wallet}>
        <button className="btn btn-primary" onClick={() => setEditing(blank())}><Plus className="h-4 w-4" /> Add expense</button>
      </PageHeader>

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div>
          <label className="label">Category</label>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label">From</label>
          <input className="input" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input className="input" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {summary && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-4">
            <div className="text-sm text-navy/60">Total expenses</div>
            <div className="mt-1 text-2xl font-bold text-berry">{formatMoney(summary.total)}</div>
          </div>
          {summary.byCategory.map((c) => (
            <div key={c.category} className="card p-4">
              <div className="flex items-center gap-1.5 text-sm capitalize text-navy/60">
                <CategoryIcon category={c.category} /> {c.category} ({c.count})
              </div>
              <div className="mt-1 text-xl font-bold">{formatMoney(c.total)}</div>
            </div>
          ))}
        </div>
      )}

      {notice && <div className="mb-3"><Alert type="success">{notice}</Alert></div>}
      {list.error && <Alert>{list.error}</Alert>}

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-mauve/50">
            <tr>
              <th className="th">Date</th>
              <th className="th">Title</th>
              <th className="th">Category</th>
              <th className="th">Paid by</th>
              <th className="th text-right">Amount</th>
              <th className="th text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mauve/30">
            {list.items.map((x) => (
              <tr key={x._id}>
                <td className="td whitespace-nowrap">{new Date(x.date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td>
                <td className="td">
                  <div className="font-medium">{x.title}</div>
                  {x.notes && <div className="text-xs text-navy/60">{x.notes}</div>}
                </td>
                <td className="td capitalize">
                  <span className="inline-flex items-center gap-1.5">
                    <CategoryIcon category={x.category} /> {x.category}
                  </span>
                </td>
                <td className="td uppercase">{x.paymentMethod}</td>
                <td className="td text-right">{formatMoney(x.amount)}</td>
                <td className="td space-x-2 whitespace-nowrap text-right">
                  <button className="btn btn-secondary" onClick={() => setEditing({ ...x, date: toInputDate(x.date) })}><Pencil className="h-4 w-4" /> Edit</button>
                  <button className="btn btn-danger" onClick={() => remove(x)}><Trash2 className="h-4 w-4" /> Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.loading && <Loading />}
        {!list.loading && list.items.length === 0 && <Loading text="No expenses found" />}
        <Pagination page={list.page} pages={list.pages} total={list.total} onChange={list.setPage} />
      </div>

      {editing && (
        <ExpenseForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice('');
            refresh();
          }}
        />
      )}
    </>
  );
}

function ExpenseForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const payload = {
      title: form.title,
      category: form.category,
      amount: form.amount,
      date: new Date(`${form.date}T12:00:00`).toISOString(),
      paymentMethod: form.paymentMethod,
      notes: form.notes,
    };
    try {
      if (initial._id) await api.put(`/expenses/${initial._id}`, payload);
      else await api.post('/expenses', payload);
      onSaved();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={initial._id ? 'Edit expense' : 'Add expense'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Alert>{error}</Alert>
        <div>
          <label className="label">Title</label>
          <input className="input" required maxLength={100} autoFocus placeholder="e.g. November rent" value={form.title} onChange={set('title')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Category</label>
            <select className="input capitalize" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Amount</label>
            <input className="input" type="number" min="0.01" step="0.01" required value={form.amount} onChange={set('amount')} />
          </div>
          <div>
            <label className="label">Date</label>
            <input className="input" type="date" required value={form.date} onChange={set('date')} />
          </div>
          <div>
            <label className="label">Paid by</label>
            <select className="input uppercase" value={form.paymentMethod} onChange={set('paymentMethod')}>
              {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea className="input" rows={2} maxLength={500} value={form.notes} onChange={set('notes')} />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
