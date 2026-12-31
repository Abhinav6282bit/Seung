import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWA';

export function PWAInstallBanner() {
  const { canInstall, isIOS, isInstalled, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem('seung-pwa-dismissed') === '1'; } catch { return false; }
  });

  if (isInstalled || dismissed || (!canInstall && !isIOS)) return null;

  const dismiss = () => {
    setDismissed(true);
    try { sessionStorage.setItem('seung-pwa-dismissed', '1'); } catch {}
  };

  return (
    <div className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-md rounded-2xl border border-brand-gold/40 bg-[#12161D] p-3.5 text-white shadow-2xl lg:bottom-5 lg:left-auto lg:right-5 no-print">
      <div className="flex items-center gap-3">
        <img
          src="/icons/icon-192.png"
          alt="SEUNG TKD"
          className="h-11 w-11 shrink-0 rounded-xl border border-brand-gold/40 object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold uppercase tracking-wide text-white">Install SEUNG App</p>
          {canInstall ? (
            <p className="text-[11px] text-neutral-300">Fast access from your home screen — works like a native app.</p>
          ) : (
            <p className="flex items-center gap-1 text-[11px] text-neutral-300">
              Tap <Share className="inline h-3.5 w-3.5 text-brand-gold" /> then <strong>Add to Home Screen</strong>.
            </p>
          )}
        </div>
        {canInstall && (
          <button
            type="button"
            onClick={async () => {
              const accepted = await install();
              if (accepted) dismiss();
            }}
            className="btn-gold shrink-0 px-3 py-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Install
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="shrink-0 rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function PWAUpdateBanner() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    const onUpdate = () => setUpdateReady(true);
    window.addEventListener('seung-sw-update', onUpdate);
    return () => window.removeEventListener('seung-sw-update', onUpdate);
  }, []);

  if (!updateReady) return null;

  return (
    <div className="fixed inset-x-3 top-3 z-[120] mx-auto max-w-md rounded-xl border border-brand-red/50 bg-[#12161D] px-4 py-3 text-white shadow-2xl no-print">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs">
          <p className="font-bold uppercase tracking-wide text-brand-gold">Update Available</p>
          <p className="text-neutral-300">A newer version of SEUNG TKD is ready.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (typeof window.__seungUpdateSW === 'function') window.__seungUpdateSW(true);
            else window.location.reload();
          }}
          className="btn-primary shrink-0 px-3 py-1.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reload
        </button>
      </div>
    </div>
  );
}
