import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { CONTACT_EMAIL, CONTACT_PHONE } from '../config/env';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-navy-light/30 bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-center sm:flex-row sm:px-6 sm:py-8 sm:text-left">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-gold sm:text-sm">
            RAGHU ENGINEERING COLLEGE • LEARN • CREATE • INNOVATE
          </p>
          <p className="mt-1.5 text-xs text-slate-300">
            Mega Project Expo 2.0 • Organized by Raghu SCOPE IoT
            {CONTACT_EMAIL && (
              <>
                {' '}
                •{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="underline-offset-2 hover:text-white hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
              </>
            )}
            {CONTACT_PHONE && <> • {CONTACT_PHONE}</>}
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-gold" />
          Admin Portal
        </Link>
      </div>
    </footer>
  );
}
