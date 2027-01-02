import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Printer,
  RotateCcw,
  Search,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { QrScannerPanel } from './QrScannerPanel';
import { buildApiUrl } from '../config/env';

const formatTimeIST = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      day: '2-digit',
      month: 'short',
    }).format(new Date(dateStr));
  } catch {
    return '—';
  }
};

// Lightweight synthesized feedback tone (no external audio assets)
const playFeedbackTone = (type) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.11);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.start();
      osc.stop(ctx.currentTime + 0.19);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(type === 'warn' ? 380 : 240, ctx.currentTime);
      gain.gain.setValueAtTime(0.09, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
    setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {
    // Ignore audio blocked errors
  }
};

const vibrate = (pattern) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Ignore vibrate errors
  }
};

const getTeamMembersList = (reg) => {
  if (!reg) return [];
  const list = [
    {
      memberIndex: 0,
      memberCode: reg.teamId ? `${reg.teamId}-1` : '#1',
      name: reg.teamLead?.name || 'Team Lead',
      role: 'Team Lead',
      rollNo: reg.teamLead?.rollNo || '',
    },
  ];
  (reg.teammates || []).forEach((m, idx) => {
    list.push({
      memberIndex: idx + 1,
      memberCode: reg.teamId ? `${reg.teamId}-${idx + 2}` : `#${idx + 2}`,
      name: m?.name || `Member ${idx + 2}`,
      role: `Member ${idx + 2}`,
      rollNo: '',
    });
  });
  return list;
};

export function CheckInDeskPanel({
  adminKey,
  allRegistrations = [],
  onRegistrationUpdated,
  onPrintSheet,
  setToast,
}) {
  const [processing, setProcessing] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [recentScans, setRecentScans] = useState([]);

  // Manual code & fallback search
  const [codeInput, setCodeInput] = useState('');
  const [manualQuery, setManualQuery] = useState('');
  const [manualLoading, setManualLoading] = useState(false);
  const [manualTeams, setManualTeams] = useState([]);
  const [busyKey, setBusyKey] = useState('');

  const pushRecent = (entry) => {
    setRecentScans((prev) => [entry, ...prev].slice(0, 8));
  };

  const performCheckIn = useCallback(
    async (payload) => {
      setProcessing(true);
      try {
        const res = await fetch(buildApiUrl('/api/admin/checkin'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-key': adminKey,
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));

        const outcome = data.outcome || (res.ok ? 'checked_in' : 'invalid');
        const resultObj = {
          outcome,
          message: data.message || (res.ok ? 'Checked in.' : 'Invalid pass.'),
          registrationId: data.registrationId || null,
          teamId: data.teamId || '',
          teamName: data.teamName || '',
          member: data.member || null,
          checkedInAt: data.checkedInAt || null,
          checkedInCount: data.checkedInCount,
          totalMembers: data.totalMembers,
          at: Date.now(),
        };

        setLastResult(resultObj);
        pushRecent(resultObj);

        if (outcome === 'checked_in') {
          playFeedbackTone('success');
          vibrate(60);
        } else if (outcome === 'already_checked_in') {
          playFeedbackTone('warn');
          vibrate([50, 60, 50]);
        } else {
          playFeedbackTone('error');
          vibrate([90, 60, 90]);
        }

        if (data.registration || data.stats) {
          onRegistrationUpdated?.(data.registration, data.stats);
          if (data.registration) {
            setManualTeams((prev) =>
              prev.map((t) => (t._id === data.registration._id ? data.registration : t))
            );
          }
        }
      } catch {
        setLastResult({
          outcome: 'invalid',
          message: 'Network error while checking in. Please retry or use the offline sheet.',
          at: Date.now(),
        });
        playFeedbackTone('error');
      } finally {
        setProcessing(false);
      }
    },
    [adminKey, onRegistrationUpdated]
  );

  const handleQrScan = useCallback(
    (rawData) => {
      if (processing) return;
      performCheckIn({ qrData: rawData });
    },
    [performCheckIn, processing]
  );

  const handleCodeSubmit = (e) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) return;
    performCheckIn({ memberCode: cleaned });
    setCodeInput('');
  };

  const handleUndo = async (registrationId, memberIndex) => {
    if (!registrationId || !Number.isInteger(memberIndex)) return;
    const key = `${registrationId}-${memberIndex}`;
    setBusyKey(key);
    try {
      const res = await fetch(buildApiUrl('/api/admin/checkin/undo'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ registrationId, memberIndex }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not undo check-in.');

      onRegistrationUpdated?.(data.registration, data.stats);
      setManualTeams((prev) =>
        prev.map((t) => (t._id === data.registration?._id ? data.registration : t))
      );
      if (
        lastResult?.registrationId === registrationId &&
        lastResult?.member?.memberIndex === memberIndex
      ) {
        setLastResult(null);
      }
      setToast?.({ type: 'info', message: 'Check-in undone.' });
    } catch (err) {
      setToast?.({ type: 'error', message: err.message });
    } finally {
      setBusyKey('');
    }
  };

  const handleCheckInTeam = async (reg) => {
    setBusyKey(`team-${reg._id}`);
    try {
      const res = await fetch(buildApiUrl('/api/admin/checkin/team'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ registrationId: reg._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not check in team.');

      playFeedbackTone('success');
      vibrate(70);
      onRegistrationUpdated?.(data.registration, data.stats);
      setManualTeams((prev) =>
        prev.map((t) => (t._id === data.registration?._id ? data.registration : t))
      );
      setToast?.({ type: 'success', message: data.message });
    } catch (err) {
      setToast?.({ type: 'error', message: err.message });
    } finally {
      setBusyKey('');
    }
  };

  // Hybrid instant search: shows 0ms local matches immediately, then confirms fresh server data
  // with AbortController cancellation so rapid typing never flashes stale results.
  useEffect(() => {
    const q = manualQuery.trim();
    if (!q) {
      setManualTeams([]);
      setManualLoading(false);
      return undefined;
    }

    const ql = q.toLowerCase();
    const localMatches = allRegistrations.filter((reg) => {
      if (reg.teamId?.toLowerCase().includes(ql)) return true;
      if (reg.teamName?.toLowerCase().includes(ql)) return true;
      if (reg.transactionId?.toLowerCase().includes(ql)) return true;
      const lead = reg.teamLead || {};
      if (
        lead.name?.toLowerCase().includes(ql) ||
        lead.rollNo?.toLowerCase().includes(ql) ||
        lead.phone?.toLowerCase().includes(ql) ||
        lead.email?.toLowerCase().includes(ql)
      ) {
        return true;
      }
      if (
        (reg.teammates || []).some(
          (m) =>
            m?.name?.toLowerCase().includes(ql) ||
            m?.phone?.toLowerCase().includes(ql) ||
            m?.email?.toLowerCase().includes(ql)
        )
      ) {
        return true;
      }
      return (reg.checkIns || []).some((c) => c?.memberCode?.toLowerCase().includes(ql));
    });
    if (localMatches.length > 0) {
      setManualTeams(localMatches);
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setManualLoading(true);
      try {
        const params = new URLSearchParams({ search: q, status: 'All', includeStats: '0' });
        const res = await fetch(buildApiUrl(`/api/admin/registrations?${params.toString()}`), {
          headers: { 'x-admin-key': adminKey },
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setManualTeams(data.registrations || []);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
      } finally {
        if (!controller.signal.aborted) setManualLoading(false);
      }
    }, 220);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [manualQuery, adminKey, allRegistrations]);

  const bannerTone =
    lastResult?.outcome === 'checked_in'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
      : lastResult?.outcome === 'already_checked_in'
        ? 'border-amber-300 bg-amber-50 text-amber-950'
        : 'border-red-300 bg-red-50 text-red-950';

  return (
    <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Left: Camera Scanner + Instant Result Banner */}
      <div className="space-y-4">
        <QrScannerPanel onScan={handleQrScan} disabled={processing} />

        {processing && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-navy shadow-card">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying pass…
          </div>
        )}

        {lastResult && !processing && (
          <div
            role="status"
            aria-live="assertive"
            className={`animate-scale-in rounded-2xl border-2 p-4 shadow-card ${bannerTone}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {lastResult.outcome === 'checked_in' ? (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                ) : lastResult.outcome === 'already_checked_in' ? (
                  <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
                ) : (
                  <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-extrabold">
                    {lastResult.outcome === 'checked_in'
                      ? 'Checked In!'
                      : lastResult.outcome === 'already_checked_in'
                        ? 'Already Checked In'
                        : 'Check-In Blocked'}
                  </p>
                  {lastResult.member ? (
                    <div className="mt-1 space-y-0.5 text-xs">
                      <p className="font-bold">
                        <span className="mr-1.5 rounded bg-navy px-1.5 py-0.5 font-mono text-[11px] text-gold">
                          {lastResult.member.memberCode}
                        </span>
                        {lastResult.member.name} ({lastResult.member.role})
                      </p>
                      <p className="opacity-85">
                        Team: <strong>{lastResult.teamName}</strong>
                        {lastResult.checkedInCount != null && lastResult.totalMembers != null
                          ? ` • ${lastResult.checkedInCount}/${lastResult.totalMembers} in`
                          : ''}
                      </p>
                      {lastResult.checkedInAt && (
                        <p className="font-semibold opacity-90">
                          {lastResult.outcome === 'already_checked_in'
                            ? `Checked in at ${formatTimeIST(lastResult.checkedInAt)}`
                            : `Time: ${formatTimeIST(lastResult.checkedInAt)}`}
                        </p>
                      )}
                      {lastResult.outcome === 'unverified' && (
                        <p className="font-semibold">{lastResult.message}</p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs font-medium">{lastResult.message}</p>
                  )}
                </div>
              </div>

              {lastResult.outcome === 'checked_in' &&
                lastResult.registrationId &&
                Number.isInteger(lastResult.member?.memberIndex) && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUndo(lastResult.registrationId, lastResult.member.memberIndex)
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-sm hover:bg-emerald-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Undo
                  </button>
                )}
            </div>
          </div>
        )}

        {/* Recent Scans Log */}
        {recentScans.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Recent Scans (This Session)
            </h3>
            <ul className="mt-2 divide-y divide-slate-100">
              {recentScans.map((entry, idx) => (
                <li
                  key={`${entry.at}-${idx}`}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                >
                  <span className="min-w-0 truncate">
                    <span
                      className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
                        entry.outcome === 'checked_in'
                          ? 'bg-emerald-500'
                          : entry.outcome === 'already_checked_in'
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                      }`}
                    />
                    <strong className="text-navy">
                      {entry.member?.memberCode || 'Invalid'}
                    </strong>{' '}
                    {entry.member?.name ? `• ${entry.member.name}` : `• ${entry.message}`}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-slate-500">
                    {formatTimeIST(entry.at)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right: Manual Fallbacks (Forgot QR, Camera Denied, Direct Code, Print Sheet) */}
      <div className="space-y-4">
        {/* Direct Pass Code Fallback */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-navy">Quick Code Check-In</h2>
              <p className="text-xs text-slate-500">Type a member code if QR won&apos;t scan</p>
            </div>
            <button
              type="button"
              onClick={onPrintSheet}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-canvas px-3 py-1.5 text-xs font-bold text-navy hover:bg-slate-100"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Sheet
            </button>
          </div>
          <form onSubmit={handleCodeSubmit} className="mt-3 flex gap-2">
            <input
              type="text"
              placeholder="e.g., EXPO2-001-1"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              className="form-input flex-1 font-mono uppercase"
            />
            <button
              type="submit"
              disabled={!codeInput.trim() || processing}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy-hover disabled:opacity-60"
            >
              <UserCheck className="h-4 w-4" />
              Check In
            </button>
          </form>
        </div>

        {/* Forgot-QR Team / Member Search Fallback */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
          <h2 className="text-sm font-extrabold text-navy">Forgot QR? Manual Desk Lookup</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Search Team ID, Name, Roll No, Phone, Email, or Team Name
          </p>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search team or member…"
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              className="form-input pl-10"
            />
          </div>

          <div className="mt-3 space-y-3">
            {manualLoading && (
              <div className="flex items-center gap-2 py-4 text-xs font-medium text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-navy" />
                Searching registrations…
              </div>
            )}

            {!manualLoading && manualQuery.trim() && manualTeams.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-500">
                No matching teams found for &ldquo;{manualQuery.trim()}&rdquo;.
              </p>
            )}

            {manualTeams.map((reg) => {
              const members = getTeamMembersList(reg);
              const checkInMap = new Map(
                (reg.checkIns || []).map((c) => [c.memberIndex, c])
              );
              const isVerified = reg.paymentStatus === 'Verified';
              const allCheckedIn = checkInMap.size >= members.length;

              return (
                <div
                  key={reg._id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-canvas"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {reg.teamId && (
                          <span className="rounded bg-navy px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-gold">
                            {reg.teamId}
                          </span>
                        )}
                        <span className="truncate text-sm font-extrabold text-navy">
                          {reg.teamName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Status:{' '}
                        <strong
                          className={
                            isVerified
                              ? 'text-emerald-700'
                              : reg.paymentStatus === 'Rejected'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }
                        >
                          {reg.paymentStatus}
                        </strong>{' '}
                        • {checkInMap.size}/{members.length} checked in
                      </p>
                    </div>

                    {isVerified && !allCheckedIn && (
                      <button
                        type="button"
                        disabled={busyKey === `team-${reg._id}`}
                        onClick={() => handleCheckInTeam(reg)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Check In Team
                      </button>
                    )}
                  </div>

                  <ul className="divide-y divide-slate-200/70">
                    {members.map((m) => {
                      const record = checkInMap.get(m.memberIndex);
                      const rowBusy = busyKey === `${reg._id}-${m.memberIndex}`;
                      return (
                        <li
                          key={m.memberIndex}
                          className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-800">
                              <span className="mr-1.5 font-mono text-[10px] font-extrabold text-navy/80">
                                {m.memberCode}
                              </span>
                              {m.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {m.role}
                              {m.rollNo ? ` • ${m.rollNo}` : ''}
                              {record?.checkedInAt
                                ? ` • In at ${formatTimeIST(record.checkedInAt)}`
                                : ''}
                            </p>
                          </div>

                          {!isVerified ? (
                            <span className="shrink-0 rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              Locked
                            </span>
                          ) : record ? (
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => handleUndo(reg._id, m.memberIndex)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Undo
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={rowBusy || processing}
                              onClick={() =>
                                performCheckIn({
                                  registrationId: reg._id,
                                  memberIndex: m.memberIndex,
                                  method: 'manual',
                                })
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-navy px-2.5 py-1 text-[11px] font-bold text-white hover:bg-navy-hover disabled:opacity-60"
                            >
                              <UserCheck className="h-3 w-3" />
                              Check In
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CheckInDeskPanel;
