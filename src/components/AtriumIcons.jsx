import React from 'react';

export function BrailleDots({ pattern = [1, 0, 0, 0, 0, 0], active = false }) {
  const cells = [];
  for (let i = 0; i < pattern.length; i += 6) {
    cells.push(pattern.slice(i, i + 6));
  }

  return (
    <div className="flex items-center gap-[5px]" aria-hidden="true">
      {cells.map((cell, cIdx) => (
        <div key={cIdx} className="grid grid-cols-2 gap-[2.5px]">
          {[0, 3, 1, 4, 2, 5].map((dotIdx) => {
            const raised = cell[dotIdx] === 1;
            return (
              <span
                key={dotIdx}
                className={`block h-[3px] w-[3px] rounded-full ${
                  raised
                    ? active
                      ? 'bg-[#38BDF8]'
                      : 'bg-[#475569]/80'
                    : active
                      ? 'bg-white/20'
                      : 'bg-[#CBD5E1]'
                }`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function LiftDoorsEmblem({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <line x1="12" y1="3" x2="12" y2="21" />
      <polyline points="9 10 7 12 9 14" />
      <polyline points="15 10 17 12 15 14" />
    </svg>
  );
}

export function DoorOpenGlyph({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="4" x2="12" y2="20" />
      <polyline points="8 8 4 12 8 16" />
      <polyline points="16 8 20 12 16 16" />
    </svg>
  );
}

export function DoorCloseGlyph({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="4" x2="12" y2="20" />
      <polyline points="4 8 8 12 4 16" />
      <polyline points="20 8 16 12 20 16" />
    </svg>
  );
}

export function VoiceWaveGlyph({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="4" y1="10" x2="4" y2="14" />
      <line x1="8" y1="7" x2="8" y2="17" />
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="16" y1="7" x2="16" y2="17" />
      <line x1="20" y1="10" x2="20" y2="14" />
    </svg>
  );
}
