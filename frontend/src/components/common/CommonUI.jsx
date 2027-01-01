import React from 'react';
import { AlertTriangle, Download, Loader2, RefreshCw, WifiOff, X } from 'lucide-react';
import { STATUS_COLORS } from '../../utils/formatters';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWA';

export function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  return <span className={`badge capitalize ${STATUS_COLORS[key] || 'bg-neutral-100 text-neutral-700'}`}>{String(status || '—').replace(/_/g, ' ')}</span>;
}

export function StatCard({ label, value, subtitle, icon: Icon, accent = 'dark' }) {
  const accentMap = {
    dark: 'bg-brand-black text-white',
    red: 'bg-brand-red text-white',
    gold: 'bg-brand-gold/20 text-brand-black border border-brand-gold/50',
    emerald: 'bg-emerald-600 text-white',
  };
  return (
    <div className="card flex items-start justify-between gap-3 transition hover:border-neutral-300">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{label}</p>
        <p className="mt-1.5 font-display text-2xl font-bold text-brand-black sm:text-3xl">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-neutral-500">{subtitle}</p>}
      </div>
      {Icon && <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accentMap[accent]}`}><Icon className="h-5 w-5" /></div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-brand-black sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-neutral-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-neutral-500">
      <Loader2 className="h-7 w-7 animate-spin text-brand-red" />
      <p className="mt-3 text-sm font-medium">{message}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-brand-surface/50 px-6 py-12 text-center">
      {Icon && <Icon className="h-10 w-10 text-neutral-400" />}
      <h3 className="mt-3 text-base font-semibold text-brand-black">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-neutral-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <AlertTriangle className="h-8 w-8 text-brand-red" />
      <p className="mt-2 text-sm font-semibold text-red-900">{message || 'Failed to load data.'}</p>
      {onRetry && <button onClick={onRetry} className="btn-secondary mt-4"><RefreshCw className="h-4 w-4" /> Retry</button>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, size = 'lg' }) {
  if (!open) return null;
  const maxW = size === 'sm' ? 'max-w-md' : size === 'xl' ? 'max-w-4xl' : 'max-w-2xl';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-elevated ${maxW}`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-4">
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-brand-black">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-brand-black"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function NetworkBanner() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <div className="sticky top-0 z-[100] flex items-center justify-center gap-2 bg-brand-red px-4 py-2 text-xs font-semibold text-white no-print">
      <WifiOff className="h-4 w-4" />
      <span>You are offline. Live data is unavailable and changes will not be submitted until reconnected.</span>
    </div>
  );
}

export function InstallPWAButton({ compact = false }) {
  const { canInstall, install } = usePWAInstall();
  if (!canInstall) return null;
  return (
    <button onClick={install} className={compact ? 'btn-gold px-3 py-1.5 text-xs' : 'btn-gold'}>
      <Download className="h-4 w-4" />
      <span>Install App</span>
    </button>
  );
}

export function SmartAvatar({ src, name = 'U', className = 'h-16 w-16 rounded-xl' }) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => { setFailed(false); }, [src]);
  if (!src || failed) {
    return (
      <div className={`flex shrink-0 items-center justify-center bg-brand-black font-display text-xl font-bold text-brand-gold ${className}`}>
        {String(name || 'U').trim().charAt(0).toUpperCase()}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className={`shrink-0 border border-neutral-200 object-cover dark:border-neutral-700 ${className}`}
    />
  );
}
