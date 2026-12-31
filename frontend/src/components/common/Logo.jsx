import React from 'react';
import { useAcademy } from '../../context/AcademyContext';

export function AcademyLogo({ size = 'md', dark = false, showSubtitle = true }) {
  const { academy } = useAcademy();
  const dims = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  return (
    <div className="inline-flex items-center gap-2.5">
      {academy.logoUrl ? (
        <img src={academy.logoUrl} alt={academy.academyName} className={`${dims} rounded-lg border border-brand-gold/50 object-cover`} />
      ) : (
        <div className={`${dims} flex shrink-0 items-center justify-center rounded-lg border border-brand-gold/70 bg-brand-black font-display text-sm font-bold tracking-wider text-white`}>
          <span className="text-brand-red">S</span>T
        </div>
      )}
      <div className="leading-tight">
        <div className={`font-display text-base font-bold tracking-wider ${dark ? 'text-white' : 'text-brand-black'}`}>
          SEUNG <span className="text-brand-red">TAEKWONDO</span>
        </div>
        {showSubtitle && (
          <div className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${dark ? 'text-brand-gold' : 'text-neutral-500'}`}>
            Academy • Kerala
          </div>
        )}
      </div>
    </div>
  );
}
