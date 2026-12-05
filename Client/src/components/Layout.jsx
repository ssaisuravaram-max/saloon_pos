import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogOut, ReceiptText, FileText, Moon, Scissors, Sun, UserRound, Users, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/billing', label: 'New Bill', icon: ReceiptText },
  { to: '/bills', label: 'Bills', icon: FileText },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/services', label: 'Services', icon: Scissors },
  { to: '/expenses', label: 'Expenses', icon: Wallet, adminOnly: true },
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-linear-to-br from-pink-50 via-white to-purple-50 md:flex">
      <aside className="flex flex-col bg-linear-to-b from-purple-950 to-purple-800 text-white md:w-60 md:shrink-0">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-pink-300">
            <Scissors className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-bold leading-tight">Saloon POS</div>
            <div className="text-[11px] text-pink-200/80">Look Good &middot; Feel Great</div>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {links.filter((l) => !l.adminOnly || isAdmin).map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex items-center gap-3 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-linear-to-r from-pink-500 to-fuchsia-600 text-white shadow-lg shadow-pink-900/30'
                    : 'text-purple-100 hover:bg-white/10'
                }`
              }
            >
              <l.icon className="h-4 w-4" />
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden px-5 py-4 text-center text-xs text-purple-200/70 md:block">Version 1.0.0</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm md:px-6">
          {pathname === '/' ? <Greeting /> : <div />}
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 text-navy/70">
              <UserRound className="h-4 w-4" />
              {user?.name}
              <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-pink-700">{user?.role}</span>
            </span>
            <button className="btn btn-secondary rounded-xl shadow-sm" onClick={logout}>
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </header>
        <main className="flex-1 px-4 pb-6 md:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Greeting() {
  const hour = new Date().getHours();
  const [text, Icon] = hour < 12 ? ['Good Morning', Sun] : hour < 17 ? ['Good Afternoon', Sun] : ['Good Evening', Moon];
  return (
    <div className="flex items-center gap-3">
      <div className="rounded-2xl bg-amber-100 p-2.5 text-amber-500">
        <Icon className="h-7 w-7" />
      </div>
      <div>
        <h1 className="text-xl font-bold text-purple-950">{text}!</h1>
        <p className="text-sm text-navy/60">Here's what's happening at your salon today.</p>
      </div>
    </div>
  );
}
