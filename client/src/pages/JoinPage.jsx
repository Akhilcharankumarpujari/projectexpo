import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ExpoTitle } from '../components/BrandMark';
import { Footer } from '../components/Footer';
import { Meteors } from '../components/ui/meteors';
import { buildApiUrl } from '../config/env';
import { copyText } from '../utils/copyText';

export const JOIN_TOKEN_STORAGE_KEY = 'mpe2_join_token';

const isDevPreview = () =>
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === '1';

export function JoinPage() {
  const [status, setStatus] = useState('checking'); // checking | authorized | locked
  const [teamInfo, setTeamInfo] = useState(null);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [gateError, setGateError] = useState('');

  // Manual lookup state for registered teammates / returning visitors
  const [teamName, setTeamName] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [verifyingForm, setVerifyingForm] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (isDevPreview()) {
      setTeamInfo({
        teamId: 'EXPO2-001',
        teamName: 'Sample Team Preview',
        totalMembers: 2,
        paymentStatus: 'Pending',
      });
      setWhatsappUrl('');
      setStatus('authorized');
      return undefined;
    }

    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token')?.trim();
    const storedToken = sessionStorage.getItem(JOIN_TOKEN_STORAGE_KEY)?.trim();
    const token = urlToken || storedToken;

    if (!token) {
      setStatus('locked');
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    fetch(buildApiUrl('/api/join/verify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Verification failed.');
        }
        if (cancelled) return;
        if (data.joinToken) {
          sessionStorage.setItem(JOIN_TOKEN_STORAGE_KEY, data.joinToken);
        }
        setTeamInfo({
          teamId: data.teamId || '',
          teamName: data.teamName,
          totalMembers: data.totalMembers,
          paymentStatus: data.paymentStatus,
        });
        setWhatsappUrl(data.whatsappUrl || '');
        setStatus('authorized');
      })
      .catch((err) => {
        if (cancelled || err.name === 'AbortError') return;
        sessionStorage.removeItem(JOIN_TOKEN_STORAGE_KEY);
        setGateError(err.message || '');
        setStatus('locked');
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  const handleManualVerify = async (e) => {
    e.preventDefault();
    setGateError('');

    const cleanedName = teamName.trim().replace(/\s+/g, ' ');
    const cleanedUtr = transactionId.replace(/\D/g, '');

    if (cleanedName.length < 3) {
      setGateError('Please enter your registered team name (at least 3 characters).');
      return;
    }
    if (!/^\d{12}$/.test(cleanedUtr)) {
      setGateError('Enter the exact 12-digit numeric Transaction ID (UTR).');
      return;
    }

    setVerifyingForm(true);
    try {
      const res = await fetch(buildApiUrl('/api/join/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamName: cleanedName, transactionId: cleanedUtr }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No matching registration found.');
      }
      if (data.joinToken) {
        sessionStorage.setItem(JOIN_TOKEN_STORAGE_KEY, data.joinToken);
      }
      setTeamInfo({
        teamId: data.teamId || '',
        teamName: data.teamName,
        totalMembers: data.totalMembers,
        paymentStatus: data.paymentStatus,
      });
      setWhatsappUrl(data.whatsappUrl || '');
      setStatus('authorized');
    } catch (err) {
      setGateError(err.message || 'Could not verify registration right now.');
    } finally {
      setVerifyingForm(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between px-3 sm:h-14 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-navy shadow-sm transition-colors hover:bg-slate-50 sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-1.5 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Back to Event Home</span>
            <span className="sm:hidden">Home</span>
          </Link>

          <Link to="/" className="hidden sm:block">
            <ExpoTitle size="compact" className="text-sm" />
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200 sm:px-3 sm:py-1 sm:text-xs">
            <MessageCircle className="h-3.5 w-3.5" />
            Step 3 of 3
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-start px-3 py-4 sm:justify-center sm:px-6 sm:py-10">
        {/* Centered 3-Step Progress Bar (clean on mobile & desktop) */}
        <div className="mb-4 rounded-2xl border border-slate-200 bg-white px-3.5 py-3 shadow-card sm:mb-6 sm:px-8 sm:py-4">
          <div className="grid grid-cols-[auto_1fr_auto_1fr_auto] items-center gap-y-2">
            {[
              { id: 1, label: 'Details', done: true },
              { id: 2, label: 'Payment', done: true },
              { id: 3, label: 'WhatsApp', done: status === 'authorized' },
            ].flatMap((step, idx) => {
              const circle = (
                <div key={`c-${step.id}`} className="flex flex-col items-center gap-1.5">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold transition-all sm:h-9 sm:w-9 sm:text-sm ${
                      step.done
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-navy text-white ring-4 ring-navy/15'
                    }`}
                  >
                    {step.done ? <Check className="h-[18px] w-[18px]" strokeWidth={2.8} /> : step.id}
                  </span>
                  <span
                    className={`whitespace-nowrap text-[11px] font-bold sm:text-xs ${
                      step.done || step.id === 3 ? 'text-navy' : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
              if (idx === 2) return [circle];
              return [
                circle,
                <div
                  key={`line-${step.id}`}
                  className="mx-2 mb-5 h-1 rounded-full bg-emerald-500 sm:mx-3 sm:h-1.5"
                />,
              ];
            })}
          </div>
        </div>

        {status === 'checking' && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-card">
            <Loader2 className="h-8 w-8 animate-spin text-navy" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              Verifying your team registration...
            </p>
          </div>
        )}

        {status === 'authorized' && teamInfo && (
          <div className="animate-fade-up overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
            <div className="relative overflow-hidden bg-gradient-to-br from-[#06122B] via-[#0B2253] to-[#16367A] px-4 py-6 text-center text-white sm:px-8 sm:py-9">
              <Meteors number={24} className="z-0" />
              {/* Soft center radial scrim keeps text crisp when meteors pass behind */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_at_center,rgba(6,18,43,0.68)_0%,rgba(6,18,43,0.22)_62%,transparent_100%)]"
              />
              <div className="relative z-10">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#25D366] to-[#16A34A] text-white shadow-lg ring-4 ring-emerald-400/25 sm:h-14 sm:w-14">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-6 w-6 sm:h-7 sm:w-7"
                  >
                    <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.44-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.75.98 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.89-9.9 9.89Zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
                  </svg>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-gold ring-1 ring-white/15 sm:text-xs">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Registration Verified
                </span>
                <h1 className="mt-2.5 text-xl font-extrabold leading-tight text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] sm:text-2xl">
                  Join Official WhatsApp Group
                </h1>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-200 [text-shadow:0_1px_6px_rgba(0,0,0,0.4)] sm:text-sm">
                  Welcome, <strong className="text-white">{teamInfo.teamName}</strong>! This link has
                  also been emailed to your teammates so they can join too.
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-7">
              {teamInfo.teamId && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-border bg-gold-soft/70 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gold-dark sm:text-[11px]">
                      Your Unique Team ID
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-extrabold tracking-wide text-navy sm:text-xl">
                      {teamInfo.teamId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyText(teamInfo.teamId);
                      if (ok) {
                        setCopiedId(true);
                        setTimeout(() => setCopiedId(false), 1800);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-3 py-2 text-xs font-bold text-navy shadow-sm transition-colors hover:bg-slate-50"
                  >
                    {copiedId ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy ID
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-canvas px-4 py-3 text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 font-bold text-navy">
                  <Users className="h-4 w-4 text-navy/70" />
                  {teamInfo.teamName} ({teamInfo.totalMembers}{' '}
                  {teamInfo.totalMembers === 1 ? 'Member' : 'Members'})
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    teamInfo.paymentStatus === 'Verified'
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : teamInfo.paymentStatus === 'Rejected'
                        ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                        : 'bg-gold-soft text-gold-dark ring-1 ring-gold-border/70'
                  }`}
                >
                  {teamInfo.paymentStatus === 'Verified' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : teamInfo.paymentStatus === 'Rejected' ? (
                    <AlertCircle className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                  Payment:{' '}
                  {teamInfo.paymentStatus === 'Pending'
                    ? 'Pending Verification'
                    : teamInfo.paymentStatus}
                </span>
              </div>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#16A34A] px-6 py-4 text-base font-extrabold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-5 w-5" />
                  Join WhatsApp Group Now
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center text-xs text-amber-900">
                  <p className="font-bold">WhatsApp group invite link is not configured yet.</p>
                  <p className="mt-1 text-amber-800">
                    Organizers: set <code className="font-mono font-bold">WHATSAPP_GROUP_URL</code>{' '}
                    in the backend Vercel environment variables and redeploy.
                  </p>
                </div>
              )}

              <ul className="mt-5 space-y-2 rounded-2xl border border-slate-200 bg-canvas p-4 text-xs leading-relaxed text-slate-600 sm:text-sm">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Ask your teammates to join too so nobody misses event updates.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Please do not share this invite link outside registered teams.</span>
                </li>
              </ul>

              <div className="mt-6 flex justify-center">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-navy transition-colors hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Event Home
                </Link>
              </div>
            </div>
          </div>
        )}

        {status === 'locked' && (
          <div className="animate-fade-up overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-7">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-gold shadow-sm">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-center text-2xl font-extrabold text-navy">
              Registered Teams Only
            </h1>
            <p className="mx-auto mt-2 max-w-md text-center text-sm text-slate-600">
              Complete your Mega Project Expo 2.0 registration to unlock the official WhatsApp group
              invite link.
            </p>

            <div className="mt-6 flex justify-center">
              <Link
                to="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-navy px-6 py-3.5 text-sm font-bold text-white shadow-navy transition-colors hover:bg-navy-hover sm:w-auto sm:text-base"
              >
                Register Your Team
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Already registered?
              </span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleManualVerify} className="space-y-4">
              <div>
                <label htmlFor="join-team" className="mb-1.5 block text-xs font-bold text-slate-700">
                  Team Name
                </label>
                <input
                  id="join-team"
                  type="text"
                  placeholder="Enter your registered team name"
                  value={teamName}
                  onChange={(e) => {
                    setTeamName(e.target.value);
                    setGateError('');
                  }}
                  className="form-input"
                />
              </div>

              <div>
                <label htmlFor="join-utr" className="mb-1.5 block text-xs font-bold text-slate-700">
                  12-Digit UTR Number
                </label>
                <input
                  id="join-utr"
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  placeholder="Enter UTR used during payment"
                  value={transactionId}
                  onChange={(e) => {
                    setTransactionId(e.target.value.replace(/\D/g, '').slice(0, 12));
                    setGateError('');
                  }}
                  className="form-input font-mono tabular-nums tracking-wider"
                />
              </div>

              {gateError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{gateError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={verifyingForm}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-canvas px-4 py-3 text-sm font-bold text-navy transition-colors hover:border-navy/30 hover:bg-navy-soft disabled:opacity-60"
              >
                {verifyingForm ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Verify &amp; Unlock Group Link
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default JoinPage;
