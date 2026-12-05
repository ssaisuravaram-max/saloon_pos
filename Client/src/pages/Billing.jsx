import { useEffect, useMemo, useState } from 'react';
import { Banknote, CreditCard, Minus, Plus, Printer, ReceiptText, Smartphone, UserPlus, X } from 'lucide-react';
import SearchInput from '../components/SearchInput';
import api, { errMsg } from '../api';
import useDebounce from '../hooks/useDebounce';
import { formatMoney, round2 } from '../utils/format';
import Modal from '../components/Modal';
import Invoice from '../components/Invoice';
import CustomerForm from '../components/CustomerForm';
import { Alert, PageHeader } from '../components/ui';

export default function Billing() {
  const [services, setServices] = useState([]);
  const [serviceSearch, setServiceSearch] = useState('');
  const [cart, setCart] = useState({});
  const [customer, setCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerResults, setCustomerResults] = useState([]);
  const [discount, setDiscount] = useState('0');
  const [taxRate, setTaxRate] = useState('0');
  const [tip, setTip] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [bill, setBill] = useState(null);
  const [newCustomer, setNewCustomer] = useState(null);

  const cq = useDebounce(customerSearch.trim());

  useEffect(() => {
    api
      .get('/services', { params: { active: 'true', limit: 100 } })
      .then((res) => setServices(res.data.items))
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(() => {
    if (!cq || customer) {
      setCustomerResults([]);
      return;
    }
    const controller = new AbortController();
    api
      .get('/customers', { params: { q: cq, active: 'true', limit: 5 }, signal: controller.signal })
      .then((res) => setCustomerResults(res.data.items))
      .catch(() => {});
    return () => controller.abort();
  }, [cq, customer]);

  const visibleServices = useMemo(() => {
    const s = serviceSearch.trim().toLowerCase();
    return s ? services.filter((x) => x.name.toLowerCase().includes(s)) : services;
  }, [services, serviceSearch]);

  const lines = useMemo(
    () => services.filter((s) => cart[s._id]).map((s) => ({ ...s, quantity: cart[s._id] })),
    [services, cart]
  );

  const totals = useMemo(() => {
    const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.quantity, 0));
    const d = Math.max(Number(discount) || 0, 0);
    const taxable = Math.max(round2(subtotal - d), 0);
    const taxAmount = round2((taxable * (Number(taxRate) || 0)) / 100);
    const total = round2(taxable + taxAmount + (Number(tip) || 0));
    return { subtotal, taxAmount, total, invalidDiscount: d > subtotal };
  }, [lines, discount, taxRate, tip]);

  const add = (id) => setCart((c) => ({ ...c, [id]: Math.min((c[id] || 0) + 1, 100) }));
  const setQty = (id, qty) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(qty, 100);
      return next;
    });

  const startNewCustomer = () => {
    const text = customerSearch.trim();
    const isNumber = /^[+\d\s\-()]+$/.test(text);
    setNewCustomer(isNumber ? { phone: text } : { name: text });
  };

  const reset = () => {
    setCart({});
    setCustomer(null);
    setCustomerSearch('');
    setDiscount('0');
    setTaxRate('0');
    setTip('0');
    setNotes('');
    setPaymentMethod('cash');
  };

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await api.post('/bills', {
        customerId: customer?._id || null,
        items: lines.map((l) => ({ serviceId: l._id, quantity: l.quantity })),
        discount: Number(discount) || 0,
        taxRate: Number(taxRate) || 0,
        tip: Number(tip) || 0,
        paymentMethod,
        notes,
      });
      setBill(res.data.item);
      reset();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const canSubmit = lines.length > 0 && !totals.invalidDiscount && !busy;

  return (
    <>
      <PageHeader title="New Bill" icon={ReceiptText} />
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card p-4 lg:col-span-3">
          <SearchInput className="mb-3" placeholder="Search services" value={serviceSearch} onChange={setServiceSearch} />
          {visibleServices.length === 0 && <p className="p-4 text-center text-sm text-navy/60">No active services</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {visibleServices.map((s) => (
              <button
                key={s._id}
                onClick={() => add(s._id)}
                className="rounded-lg border border-mauve/50 p-3 text-left transition hover:border-berry hover:bg-peach/30"
              >
                <div className="font-medium">{s.name}</div>
                <div className="text-sm text-navy/60">
                  {formatMoney(s.price)} &middot; {s.durationMinutes} min
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="card space-y-4 p-4 lg:col-span-2">
          <div>
            <label className="label">Customer</label>
            {customer ? (
              <div className="flex items-center justify-between rounded-lg border border-mauve/50 px-3 py-2 text-sm">
                <span>{customer.name} ({customer.phone})</span>
                <button className="text-berry" aria-label="Remove customer" onClick={() => setCustomer(null)}><X className="h-4 w-4" /></button>
              </div>
            ) : (
              <div className="relative">
                <SearchInput placeholder="Walk-in (search name or mobile)" value={customerSearch} onChange={setCustomerSearch} />
                {customerResults.length > 0 && (
                  <ul className="absolute z-10 mt-1 w-full rounded-lg border border-mauve/50 bg-white shadow">
                    {customerResults.map((c) => (
                      <li key={c._id}>
                        <button
                          className="w-full px-3 py-2 text-left text-sm hover:bg-cream"
                          onClick={() => {
                            setCustomer(c);
                            setCustomerSearch('');
                          }}
                        >
                          {c.name} <span className="text-navy/40">{c.phone}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <button className="mt-1 flex items-center gap-1 text-sm font-medium text-berry hover:underline" onClick={startNewCustomer}>
                  <UserPlus className="h-4 w-4" /> New customer
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="label">Items</label>
            {lines.length === 0 ? (
              <p className="text-sm text-navy/60">Select services from the list</p>
            ) : (
              <ul className="divide-y divide-mauve/30">
                {lines.map((l) => (
                  <li key={l._id} className="flex items-center justify-between py-2 text-sm">
                    <span className="mr-2 min-w-0 flex-1 truncate">{l.name}</span>
                    <div className="flex items-center gap-1">
                      <button className="btn btn-secondary px-2 py-1" aria-label="Decrease" onClick={() => setQty(l._id, l.quantity - 1)}><Minus className="h-3 w-3" /></button>
                      <span className="w-6 text-center">{l.quantity}</span>
                      <button className="btn btn-secondary px-2 py-1" aria-label="Increase" onClick={() => setQty(l._id, l.quantity + 1)}><Plus className="h-3 w-3" /></button>
                    </div>
                    <span className="w-24 text-right">{formatMoney(l.price * l.quantity)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <NumberField label="Discount" value={discount} onChange={setDiscount} />
            <NumberField label="Tax %" value={taxRate} onChange={setTaxRate} max={100} />
            <NumberField label="Tip" value={tip} onChange={setTip} />
          </div>

          <div>
            <label className="label">Payment</label>
            <div className="grid grid-cols-3 gap-2">
              {['cash', 'card', 'upi'].map((m) => (
                <button
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`btn uppercase ${paymentMethod === m ? 'btn-primary' : 'btn-secondary'}`}
                >
                  <PayIcon method={m} />
                  {m}
                </button>
              ))}
            </div>
          </div>

          <textarea className="input" rows={2} maxLength={500} placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />

          <dl className="space-y-1 border-t border-mauve/50 pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(totals.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Tax</dt><dd>{formatMoney(totals.taxAmount)}</dd></div>
            <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{formatMoney(totals.total)}</dd></div>
          </dl>

          {totals.invalidDiscount && <Alert>Discount cannot exceed the subtotal</Alert>}
          <Alert>{error}</Alert>
          <button className="btn btn-primary w-full py-3" disabled={!canSubmit} onClick={submit}>
            <ReceiptText className="h-5 w-5" />
            {busy ? 'Generating...' : 'Generate bill'}
          </button>
        </div>
      </div>

      {newCustomer && (
        <CustomerForm
          initial={newCustomer}
          onClose={() => setNewCustomer(null)}
          onSaved={(c) => {
            setCustomer(c);
            setCustomerSearch('');
            setNewCustomer(null);
          }}
        />
      )}

      {bill && (
        <Modal title="Bill created" onClose={() => setBill(null)} wide>
          <Invoice bill={bill} />
          <div className="mt-4 flex justify-end gap-2 print:hidden">
            <button className="btn btn-secondary" onClick={() => setBill(null)}>Close</button>
            <button className="btn btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</button>
          </div>
        </Modal>
      )}
    </>
  );
}

const PAY_ICONS = { cash: Banknote, card: CreditCard, upi: Smartphone };

function PayIcon({ method }) {
  const Icon = PAY_ICONS[method];
  return <Icon className="h-4 w-4" />;
}

function NumberField({ label, value, onChange, max }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" type="number" min="0" max={max} step="0.01" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
