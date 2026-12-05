import { useState } from 'react';
import { Ban, Eye, FileText, Printer } from 'lucide-react';
import SearchInput from '../components/SearchInput';
import api, { errMsg } from '../api';
import useDebounce from '../hooks/useDebounce';
import useList from '../hooks/useList';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, formatMoney } from '../utils/format';
import Modal from '../components/Modal';
import Invoice from '../components/Invoice';
import Pagination from '../components/Pagination';
import { Alert, Loading, PageHeader } from '../components/ui';

export default function Bills() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const q = useDebounce(search.trim());
  const list = useList('/bills', { q: q || undefined, status: status || undefined });
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  const open = async (id) => {
    setError('');
    try {
      const res = await api.get(`/bills/${id}`);
      setSelected(res.data.item);
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const voidBill = async () => {
    if (!window.confirm(`Void bill ${selected.billNumber}?`)) return;
    try {
      const res = await api.patch(`/bills/${selected._id}/void`);
      setSelected({ ...selected, status: res.data.item.status });
      list.reload();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  return (
    <>
      <PageHeader title="Bills" icon={FileText}>
        <SearchInput className="w-56" placeholder="Search bill no. or customer" value={search} onChange={setSearch} />
        <select className="input w-32" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          <option value="paid">Paid</option>
          <option value="void">Void</option>
        </select>
      </PageHeader>

      <Alert>{error || list.error}</Alert>

      <div className="card mt-3 overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-mauve/50">
            <tr>
              <th className="th">Bill no.</th>
              <th className="th">Date</th>
              <th className="th">Customer</th>
              <th className="th">Payment</th>
              <th className="th text-right">Total</th>
              <th className="th">Status</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-mauve/30">
            {list.items.map((b) => (
              <tr key={b._id}>
                <td className="td font-medium">{b.billNumber}</td>
                <td className="td">{formatDateTime(b.createdAt)}</td>
                <td className="td">{b.customerName}</td>
                <td className="td uppercase">{b.paymentMethod}</td>
                <td className="td text-right">{formatMoney(b.total)}</td>
                <td className="td">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${b.status === 'paid' ? 'bg-navy/10 text-navy' : 'bg-berry/10 text-berry'}`}>
                    {b.status}
                  </span>
                </td>
                <td className="td text-right">
                  <button className="btn btn-secondary" onClick={() => open(b._id)}><Eye className="h-4 w-4" /> View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.loading && <Loading />}
        {!list.loading && list.items.length === 0 && <Loading text="No bills found" />}
        <Pagination page={list.page} pages={list.pages} total={list.total} onChange={list.setPage} />
      </div>

      {selected && (
        <Modal title="Bill details" onClose={() => setSelected(null)} wide>
          <Invoice bill={selected} />
          <div className="mt-4 flex justify-end gap-2 print:hidden">
            {isAdmin && selected.status === 'paid' && (
              <button className="btn btn-danger" onClick={voidBill}><Ban className="h-4 w-4" /> Void</button>
            )}
            <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
            <button className="btn btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</button>
          </div>
        </Modal>
      )}
    </>
  );
}
