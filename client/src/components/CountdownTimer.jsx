import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { EVENT_DATE_ISO } from '../config/env';

const TARGET_TIMESTAMP = new Date(EVENT_DATE_ISO).getTime();

function computeTimeLeft() {
  const diff = TARGET_TIMESTAMP - Date.now();
  if (diff <= 0) {
    return { expired: true, days: 0, hours: 0, mins: 0, secs: 0 };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);

  return { expired: false, days, hours, mins, secs };
}

const pad = (n) => String(n).padStart(2, '0');

export function CountdownTimer() {
  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft());

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(computeTimeLeft());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (timeLeft.expired) {
    return (
      <div className="mx-auto mt-4 inline-flex items-center gap-2.5 rounded-2xl border border-gold-border bg-gold-soft px-6 py-4 text-base font-bold text-navy shadow-card sm:mt-7 sm:text-lg">
        <Sparkles className="h-5 w-5 text-gold-hover" />
        <span>Mega Project Expo 2.0 is Live Today!</span>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: pad(timeLeft.days) },
    { label: 'Hours', value: pad(timeLeft.hours) },
    { label: 'Mins', value: pad(timeLeft.mins) },
    { label: 'Secs', value: pad(timeLeft.secs) },
  ];

  return (
    <div className="mx-auto mt-4 max-w-xl sm:mt-7" aria-label="Countdown to Mega Project Expo 2.0">
      <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-2 py-3.5 shadow-card sm:px-4 sm:py-5"
          >
            <span className="tabular-nums text-2xl font-extrabold leading-none tracking-tight text-navy sm:text-4xl">
              {unit.value}
            </span>
            <span className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 sm:text-xs">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2.5 text-center text-[11px] font-medium text-slate-500">
        Countdown locked to 23rd February 2027, 9:00 AM IST
      </p>
    </div>
  );
}
