import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Loader2,
  Lock,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { ExpoTitle } from '../components/BrandMark';
import { Footer } from '../components/Footer';
import { Meteors } from '../components/ui/meteors';
import { buildApiUrl } from '../config/env';

const isDevPreview = () =>
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === '1';

const formatIST = (dateStr) => {
  if (!dateStr) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(dateStr));
  } catch {
    return '';
  }
};

export function PassPage() {
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [errorMsg, setErrorMsg] = useState('');
  const [paymentState, setPaymentState] = useState('');
  const [pass, setPass] = useState(null);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (isDevPreview()) {
      setPass({
        teamId: 'EXPO2-001',
        teamName: 'Sample Team Preview',
        totalMembers: 2,
        memberIndex: 0,
        memberCode: 'EXPO2-001-1',
        name: 'Preview Lead',
        role: 'Team Lead',
        collegeName: 'Raghu Engineering College',
        rollNo: '23981A0401',
        year: '3rd Year',
        checkinToken: 'MPE2:EXPO2-001:0:PREVIEWTOKEN',
        checkedIn: false,
        checkedInAt: null,
      });
      setStatus('ready');
      return undefined;
    }

    const token = new URLSearchParams(window.location.search).get('token')?.trim();
    if (!token) {
      setErrorMsg(
        'This entry pass page requires the personal link from your Payment Verified email.'
      );
      setStatus('error');
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    fetch(buildApiUrl('/api/pass/verify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          if (data.status) setPaymentState(data.status);
          throw new Error(data.message || 'Could not load your entry pass.');
        }
        if (cancelled) return;
        setPass(data.pass);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled || err.name === 'AbortError') return;
        setErrorMsg(err.message || 'Could not verify your pass right now.');
        setStatus('error');
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!pass?.checkinToken) {
      setQrUrl('');
      return undefined;
    }
    let active = true;
    import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(pass.checkinToken, {
          width: 480,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: { dark: '#000000', light: '#FFFFFF' },
        })
      )
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        // Ignore QR generation error
      });
    return () => {
      active = false;
    };
  }, [pass?.checkinToken]);

  const handleDownload = () => {
    if (!qrUrl || !pass?.memberCode) return;
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `${pass.memberCode}-entry-pass.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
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

          <span className="inline-flex items-center gap-1 rounded-full bg-navy-soft px-2.5 py-0.5 text-[11px] font-bold text-navy sm:px-3 sm:py-1 sm:text-xs">
            <ShieldCheck className="h-3.5 w-3.5" />
            Entry Pass
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-3 py-5 sm:px-6 sm:py-10">
        {status === 'loading' && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-card">
            <Loader2 className="h-8 w-8 animate-spin text-navy" />
            <p className="mt-3 text-sm font-bold text-navy">Loading your digital entry pass…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-card sm:p-8">
            <div
              className={`mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl ${
                paymentState === 'Pending'
                  ? 'bg-gold-soft text-gold-dark'
                  : 'bg-red-50 text-red-600'
              }`}
            >
              {paymentState === 'Pending' ? (
                <AlertCircle className="h-6 w-6" />
              ) : (
                <Lock className="h-6 w-6" />
              )}
            </div>
            <h1 className="mt-4 text-lg font-extrabold text-navy">
              {paymentState === 'Pending'
                ? 'Pass Waiting for Verification'
                : 'Entry Pass Unavailable'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">{errorMsg}</p>
            <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
              Forgot or lost your email pass? No problem — just tell the volunteers your{' '}
              <strong className="text-navy">Team ID, Name, or Roll Number</strong> at the check-in
              desk on event day.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-navy-hover sm:text-sm"
            >
              Back to Event Home
            </Link>
          </div>
        )}

        {status === 'ready' && pass && (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
            <div className="relative overflow-hidden bg-gradient-to-br from-[#06122B] via-[#0B2253] to-[#16367A] px-5 py-5 text-center text-white">
              <Meteors number={12} className="z-0" />
              <div className="relative z-10">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                  Mega Project Expo 2.0 • Entry Pass
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold tracking-wide text-white">
                  {pass.memberCode}
                </p>
                <p className="mt-0.5 text-xs text-slate-200">{pass.teamName}</p>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {pass.checkedIn && (
                <div className="mb-3 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Checked In{pass.checkedInAt ? ` • ${formatIST(pass.checkedInAt)}` : ''}
                  </span>
                </div>
              )}

              <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-canvas p-3">
                <div className="w-full max-w-[260px] overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
                  {qrUrl ? (
                    <img
                      src={qrUrl}
                      alt={`Entry QR Pass ${pass.memberCode}`}
                      className="block aspect-square w-full object-contain"
                    />
                  ) : (
                    <div className="flex aspect-square w-full items-center justify-center text-slate-400">
                      <Loader2 className="h-7 w-7 animate-spin" />
                    </div>
                  )}
                </div>
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                  Turn screen brightness up at the check-in desk
                </p>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Member
                  </p>
                  <p className="mt-0.5 truncate font-extrabold text-navy">{pass.name}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Role
                  </p>
                  <p className="mt-0.5 font-bold text-slate-800">{pass.role}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Team ID
                  </p>
                  <p className="mt-0.5 font-mono font-extrabold text-navy">{pass.teamId}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Event Date
                  </p>
                  <p className="mt-0.5 font-bold text-slate-800">23 Feb 2027</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!qrUrl}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-navy-hover disabled:opacity-60"
              >
                <Download className="h-4 w-4 text-gold" />
                Download Pass PNG (Offline)
              </button>

              <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500">
                This QR is unique to <strong className="text-navy">{pass.name}</strong>. Do not
                share screenshots outside your team.
              </p>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default PassPage;
