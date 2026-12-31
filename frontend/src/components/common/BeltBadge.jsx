import React from 'react';

export function BeltBadge({ belt, size = 'sm' }) {
  if (!belt) return <span className="badge bg-neutral-100 text-neutral-500">Unassigned</span>;
  const colour = belt.colour || '#F8FAFC';
  const stripe = belt.stripe || null;
  const isLight = ['#F8FAFC', '#FFFFFF', '#FACC15'].includes(String(colour).toUpperCase());
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white font-semibold text-brand-black ${size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs'}`}>
      <span className={`relative inline-block overflow-hidden rounded-sm ${size === 'lg' ? 'h-3.5 w-8' : 'h-2.5 w-6'} ${isLight ? 'border border-neutral-400' : ''}`} style={{ backgroundColor: colour }}>
        {stripe && <span className="absolute inset-y-0 right-1 w-1.5" style={{ backgroundColor: stripe }} />}
      </span>
      <span>{belt.name}</span>
    </span>
  );
}
