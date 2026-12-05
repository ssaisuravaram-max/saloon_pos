import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export function Alert({ children, type = 'error' }) {
  if (!children) return null;
  const isError = type === 'error';
  const styles = isError ? 'border-berry/30 bg-berry/10 text-berry' : 'border-navy/20 bg-navy/10 text-navy';
  const Icon = isError ? AlertCircle : CheckCircle2;
  return (
    <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function Loading({ text = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 p-6 text-sm text-navy/60">
      {text === 'Loading...' && <Loader2 className="h-4 w-4 animate-spin" />}
      {text}
    </div>
  );
}

export function PageHeader({ title, icon: Icon, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 className="flex items-center gap-3 text-2xl font-bold">
        {Icon && (
          <span className="rounded-xl bg-peach/60 p-2 text-navy">
            <Icon className="h-6 w-6" />
          </span>
        )}
        {title}
      </h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
