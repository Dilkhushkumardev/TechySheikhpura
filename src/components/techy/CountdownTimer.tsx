import React, { useState, useEffect } from 'react';

// Target: Sep 28, 2026, 09:00:00 AM IST (Event Concluded)
const TARGET_TIMESTAMP = new Date('2026-09-28T09:00:00+05:30').getTime();

export const CountdownTimer: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTime = () => {
      const now = Date.now();
      const difference = TARGET_TIMESTAMP - now;

      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
    };

    calculateTime();
    const timer = setInterval(calculateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const units = [
    { label: 'DAYS', value: String(timeLeft.days).padStart(2, '0') },
    { label: 'HOURS', value: String(timeLeft.hours).padStart(2, '0') },
    { label: 'MINUTES', value: String(timeLeft.minutes).padStart(2, '0') },
    { label: 'SECONDS', value: String(timeLeft.seconds).padStart(2, '0') },
  ];

  return (
    <div className="hud-corners relative inline-flex flex-col items-center p-4 sm:p-6 rounded-2xl bg-gradient-to-b from-[#11081c]/92 via-[#090611]/95 to-[#05030a]/95 backdrop-blur-2xl border border-fuchsia-500/30 shadow-[0_0_45px_rgba(217,70,239,0.16),0_0_25px_rgba(16,185,129,0.1)]">
      {/* Top Status Header */}
      <div className="flex items-center gap-2 mb-3.5 text-[10px] sm:text-[11px] font-mono text-emerald-300 font-bold uppercase tracking-widest">
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span>HACKATHON &amp; ARENAS • EVENT CONCLUDED (SEP 2026)</span>
      </div>

      <div className="flex items-center justify-center gap-2 sm:gap-4 font-mono">
        {units.map((u, idx) => (
          <React.Fragment key={u.label}>
            <div className="flex flex-col items-center">
              <div className="w-16 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-b from-black/90 to-[#0d0618]/90 border border-fuchsia-500/25 hover:border-emerald-400/60 flex items-center justify-center relative overflow-hidden group shadow-[inset_0_1px_12px_rgba(217,70,239,0.14),0_0_20px_rgba(16,185,129,0.1)] transition-all">
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-fuchsia-400/80 via-emerald-400 to-purple-400/80"></div>
                <div className="absolute inset-x-0 top-1/2 h-px bg-white/[0.04] pointer-events-none"></div>

                <span className="text-3xl sm:text-4xl font-black text-white font-display tracking-widest tabular-nums drop-shadow-[0_0_15px_rgba(232,121,249,0.35)]">
                  {u.value}
                </span>

                <div className="absolute bottom-1 text-[9px] text-emerald-400/80 font-mono font-semibold">
                  0{idx + 1}
                </div>
              </div>

              <span className="text-[10px] sm:text-xs text-slate-200 font-bold uppercase tracking-widest mt-2 font-mono">
                {u.label}
              </span>
            </div>

            {idx < units.length - 1 && (
              <span className="text-2xl sm:text-3xl text-fuchsia-400/75 font-bold -mt-6 animate-pulse">
                :
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Concluded Edition Badge */}
      <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-fuchsia-500/15 border border-emerald-400/35 text-emerald-200 font-mono text-[10px] sm:text-[11px] font-bold tracking-wider uppercase shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
        <span>14 Arenas Completed • 100% Free Passes • Results Declared</span>
      </div>
    </div>
  );
};
