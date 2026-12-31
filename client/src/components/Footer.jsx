import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  EVENT_DATE_DISPLAY,
} from '../config/env';
import { Meteors } from './ui/meteors';

const QUICK_LINKS = [
  { label: 'Event Home', href: '/#top' },
  { label: 'Highlights & Features', href: '/#features' },
  { label: 'Requirements & Guidelines', href: '/#requirements' },
  { label: 'Project Expo 1.0 Gallery', href: '/#gallery' },
];

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-gradient-to-br from-[#06122B] via-[#0B2253] to-[#16367A] text-white">
      <Meteors number={22} className="z-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_at_center,rgba(6,18,43,0.55)_0%,rgba(6,18,43,0.25)_70%,transparent_100%)]"
      />
      {/* Subtle gold top accent line */}
      <div
        aria-hidden="true"
        className="relative z-10 h-px w-full bg-gradient-to-r from-transparent via-gold/60 to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand & Event Info */}
          <div className="sm:col-span-2 lg:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
                <img
                  src="/logos/rec-crest.png"
                  alt="Raghu Engineering College Crest"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-sm font-extrabold tracking-tight text-white sm:text-base">
                  MEGA PROJECT EXPO <span className="text-gold">2.0</span>
                </p>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold/90">
                  Learn • Create • Innovate
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              Annual inter-college engineering showcase organized by{' '}
              <span className="font-semibold text-white">Raghu SCOPE IoT</span> at
              Raghu Engineering College — bringing live working prototypes, industry
              jury review, and innovation together.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-slate-100">
              <CalendarDays className="h-3.5 w-3.5 text-gold" />
              <span>{EVENT_DATE_DISPLAY}</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-slate-300 transition-colors hover:text-white"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 font-bold text-gold transition-colors hover:text-amber-300"
                >
                  Register Your Team
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Venue, Contact & Admin */}
          <div className="lg:col-span-4">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
              Venue &amp; Contact
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>Raghu Engineering College</span>
              </li>
              {CONTACT_EMAIL && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="break-all transition-colors hover:text-white hover:underline underline-offset-2"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </li>
              )}
              {CONTACT_PHONE && (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <a
                    href={`tel:${CONTACT_PHONE.replace(/\s+/g, '')}`}
                    className="transition-colors hover:text-white"
                  >
                    {CONTACT_PHONE}
                  </a>
                </li>
              )}
            </ul>

            <Link
              to="/admin"
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-100 transition-colors hover:border-gold/40 hover:bg-white/10 hover:text-white"
            >
              <ShieldCheck className="h-4 w-4 text-gold" />
              Organizer Admin Portal
            </Link>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-5 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} Raghu Engineering College • Mega Project Expo 2.0</p>
          <p className="font-medium text-slate-300/80">Organized by Raghu SCOPE IoT</p>
        </div>
      </div>
    </footer>
  );
}
