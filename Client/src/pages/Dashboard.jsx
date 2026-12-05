import { useEffect, useState } from 'react';
import { IndianRupee, LayoutDashboard, Receipt, Scissors, TrendingDown, TrendingUp, Users, Wallet } from 'lucide-react';
import api, { errMsg } from '../api';
import { formatMoney } from '../utils/format';
import { Alert, Loading, PageHeader } from '../components/ui';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/dashboard', { signal: controller.signal })
      .then((res) => setData(res.data))
      .catch((err) => err.code !== 'ERR_CANCELED' && setError(errMsg(err)));
    return () => controller.abort();
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Loading />;

  const max = Math.max(...data.series.map((d) => d.revenue), 1);

  return (
    <>
      <PageHeader title="Dashboard" icon={LayoutDashboard} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Today's revenue" icon={IndianRupee} value={formatMoney(data.todayRevenue)} />
        <Stat label="Today's bills" icon={Receipt} value={data.todayBills} />
        <Stat label="Customers" icon={Users} value={data.customers} />
        <Stat label="Active services" icon={Scissors} value={data.services} />
      </div>

      {data.month && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Stat label="This month's revenue" icon={TrendingUp} value={formatMoney(data.month.revenue)} />
          <Stat label="This month's expenses" icon={Wallet} value={formatMoney(data.month.expenses)} />
          <Stat
            label="This month's profit"
            icon={data.month.profit < 0 ? TrendingDown : TrendingUp}
            value={formatMoney(data.month.profit)}
            className={data.month.profit < 0 ? 'text-berry' : ''}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Revenue, last 7 days</h2>
          <div className="flex h-48 items-end gap-3">
            {data.series.map((d) => (
              <div key={d.date} className="flex flex-1 flex-col items-center justify-end gap-1" title={formatMoney(d.revenue)}>
                <span className="text-xs text-navy/60">{d.revenue ? Math.round(d.revenue) : ''}</span>
                <div className="w-full rounded-t bg-berry" style={{ height: `${(d.revenue / max) * 100}%`, minHeight: d.revenue ? 4 : 0 }} />
                <span className="text-xs text-navy/60">{d.date.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 font-semibold">Top services (7 days)</h2>
          {data.topServices.length === 0 ? (
            <p className="text-sm text-navy/60">No sales yet</p>
          ) : (
            <ul className="space-y-3">
              {data.topServices.map((s) => (
                <li key={s.name} className="flex justify-between text-sm">
                  <span>
                    {s.name} <span className="text-navy/40">x{s.count}</span>
                  </span>
                  <span className="font-medium">{formatMoney(s.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

function Stat({ label, value, icon: Icon, className = '' }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="rounded-xl bg-peach/60 p-3 text-navy">
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <div className="text-sm text-navy/60">{label}</div>
        <div className={`mt-0.5 text-2xl font-bold ${className}`}>{value}</div>
      </div>
    </div>
  );
}
