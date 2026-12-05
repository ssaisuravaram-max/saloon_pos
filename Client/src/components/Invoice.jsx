import { Scissors } from 'lucide-react';
import { formatDateTime, formatMoney } from '../utils/format';

export default function Invoice({ bill }) {
  return (
    <div id="invoice" className="text-sm">
      <div className="mb-3 text-center">
        <Scissors className="mx-auto mb-1 h-6 w-6 text-berry" />
        <div className="text-xl font-bold">Saloon POS</div>
        <div className="text-navy/60">Invoice {bill.billNumber}</div>
        {bill.status === 'void' && <div className="mt-1 font-bold uppercase text-berry">Void</div>}
      </div>

      <div className="mb-3 flex justify-between text-navy/70">
        <span>Customer: {bill.customerName}</span>
        <span>{formatDateTime(bill.createdAt)}</span>
      </div>

      <table className="w-full">
        <thead>
          <tr className="border-b border-mauve text-left">
            <th className="py-1">Service</th>
            <th className="py-1 text-right">Qty</th>
            <th className="py-1 text-right">Price</th>
            <th className="py-1 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((i) => (
            <tr key={i.service} className="border-b border-mauve/30">
              <td className="py-1">{i.name}</td>
              <td className="py-1 text-right">{i.quantity}</td>
              <td className="py-1 text-right">{formatMoney(i.price)}</td>
              <td className="py-1 text-right">{formatMoney(i.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-3 w-56 space-y-1">
        <Row label="Subtotal" value={formatMoney(bill.subtotal)} />
        {bill.discount > 0 && <Row label="Discount" value={`- ${formatMoney(bill.discount)}`} />}
        {bill.taxAmount > 0 && <Row label={`Tax (${bill.taxRate}%)`} value={formatMoney(bill.taxAmount)} />}
        {bill.tip > 0 && <Row label="Tip" value={formatMoney(bill.tip)} />}
        <div className="flex justify-between border-t border-mauve pt-1 text-base font-bold">
          <dt>Total</dt>
          <dd>{formatMoney(bill.total)}</dd>
        </div>
        <Row label="Paid by" value={bill.paymentMethod.toUpperCase()} />
      </dl>
      <p className="mt-4 text-center text-navy/60">Thank you, visit again!</p>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between">
      <dt className="text-navy/70">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
