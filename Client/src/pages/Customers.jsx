import { useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import SearchInput from '../components/SearchInput';
import api, { errMsg } from '../api';
import useDebounce from '../hooks/useDebounce';
import useList from '../hooks/useList';
import { useAuth } from '../context/AuthContext';
import CustomerForm from '../components/CustomerForm';
import Pagination from '../components/Pagination';
import { Alert, Loading, PageHeader } from '../components/ui';

export default function Customers() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim());
  const list = useList('/customers', { q: q || undefined });
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');

  const remove = async (c) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    try {
      const res = await api.delete(`/customers/${c._id}`);
      setNotice(res.data.message);
      list.reload();
    } catch (err) {
      setNotice(errMsg(err));
    }
  };

  return (
    <>
      <PageHeader title="Customers" icon={Users}>
        <SearchInput className="w-56" placeholder="Search name, phone, email" value={search} onChange={setSearch} />
        <button className="btn btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add customer</button>
      </PageHeader>

      {notice && <div className="mb-3"><Alert type="success">{notice}</Alert></div>}
      {list.error && <Alert>{list.error}</Alert>}

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-mauve/50">
            <tr>
              <th className="th">Name</th>
              <th className="th">Phone</th>
              <th className="th">Email</th>
              <th className="th">Status</th>
              <th className="th text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mauve/30">
            {list.items.map((c) => (
              <tr key={c._id}>
                <td className="td">
                  <div className="font-medium">{c.name}</div>
                  {c.notes && <div className="text-xs text-navy/60">{c.notes}</div>}
                </td>
                <td className="td">{c.phone}</td>
                <td className="td">{c.email || '-'}</td>
                <td className="td">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${c.isActive ? 'bg-navy/10 text-navy' : 'bg-mauve/30 text-navy/60'}`}>
                    {c.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="td space-x-2 text-right">
                  <button className="btn btn-secondary" onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /> Edit</button>
                  {isAdmin && <button className="btn btn-danger" onClick={() => remove(c)}><Trash2 className="h-4 w-4" /> Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.loading && <Loading />}
        {!list.loading && list.items.length === 0 && <Loading text="No customers found" />}
        <Pagination page={list.page} pages={list.pages} total={list.total} onChange={list.setPage} />
      </div>

      {editing && (
        <CustomerForm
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

