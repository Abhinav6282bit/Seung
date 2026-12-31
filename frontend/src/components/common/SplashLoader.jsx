import React from 'react';

export function SplashLoader({ message = 'Loading SEUNG Taekwondo Club...' }) {
  return (
    <div className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-[#12161D] px-6 text-center">
      <div className="flex flex-col items-center gap-6 animate-fade-in">
        <img
          src="/seung-club-logo.png"
          alt="SEUNG Taekwondo Club"
          className="w-72 max-w-[82vw] select-none object-contain transition-transform duration-700 sm:w-96"
        />
        <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 animate-[loadingBar_1.1s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#E53935] via-[#F29999] to-white" />
        </div>
        {message && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
