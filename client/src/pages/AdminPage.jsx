import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ExpoTitle } from '../components/BrandMark';
import { Footer } from '../components/Footer';
import { Toast } from '../components/Toast';
import { CheckInDeskPanel } from '../components/CheckInDeskPanel';
import { buildApiUrl } from '../config/env';

const STORAGE_KEY = 'mpe2_admin_key';
const STATUS_TABS = ['All', 'Pending', 'Verified', 'Rejected'];

const STATUS_BADGE = {
  Pending: 'bg-gold-soft text-gold-dark border-gold-border',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
};

const formatIST = (dateStr) =>
  dateStr
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(dateStr))
    : '—';

const isDevAdminPreview = () =>
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  ['checkin', 'registrations'].includes(
    new URLSearchParams(window.location.search).get('preview') || ''
  );

const getDevPreviewTab = () =>
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === 'checkin'
    ? 'checkin'
    : 'registrations';

const DEV_PREVIEW_REGS = import.meta.env.DEV
  ? [
      {
        _id: 'dev-1',
        teamId: 'EXPO2-001',
        teamName: 'Innovators Hub',
        totalMembers: 3,
        amountPaid: 450,
        transactionId: '123456789012',
        paymentStatus: 'Verified',
        createdAt: new Date().toISOString(),
        teamLead: {
          name: 'Ravi Kumar',
          rollNo: '23981A0401',
          email: 'ravi@college.edu',
          phone: '9876543210',
          year: '3rd Year',
          collegeName: 'Raghu Engineering College',
        },
        teammates: [
          {
            name: 'Priya Sharma',
            phone: '9876543211',
            email: 'priya@college.edu',
            year: '3rd Year',
            collegeName: 'Raghu Engineering College',
          },
          {
            name: 'Kiran Reddy',
            phone: '9876543212',
            email: 'kiran@college.edu',
            year: '3rd Year',
            collegeName: 'Raghu Engineering College',
          },
        ],
        checkIns: [
          {
            memberIndex: 0,
            memberCode: 'EXPO2-001-1',
            checkedInAt: new Date().toISOString(),
            method: 'qr',
          },
        ],
      },
      {
        _id: 'dev-2',
        teamId: 'EXPO2-002',
        teamName: 'Circuit Breakers',
        totalMembers: 2,
        amountPaid: 450,
        transactionId: '987654321098',
        paymentStatus: 'Pending',
        createdAt: new Date().toISOString(),
        teamLead: {
          name: 'Sneha Rao',
          rollNo: '23981A0415',
          email: 'sneha@college.edu',
          phone: '9123456780',
          year: '2nd Year',
          collegeName: 'Raghu Engineering College',
        },
        teammates: [
          {
            name: 'Arjun Nair',
            phone: '9123456781',
            email: 'arjun@college.edu',
            year: '2nd Year',
            collegeName: 'Raghu Engineering College',
          },
        ],
        checkIns: [],
      },
    ]
  : [];

export function AdminPage() {
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem(STORAGE_KEY) || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(() => isDevAdminPreview());
  const [authLoading, setAuthLoading] = useState(() =>
    isDevAdminPreview() ? false : Boolean(sessionStorage.getItem(STORAGE_KEY))
  );
  const [authError, setAuthError] = useState('');

  const [registrations, setRegistrations] = useState(() =>
    isDevAdminPreview() ? DEV_PREVIEW_REGS : []
  );
  const [stats, setStats] = useState(() =>
    isDevAdminPreview()
      ? {
          totalTeams: 2,
          totalParticipants: 5,
          pendingCount: 1,
          verifiedCount: 1,
          rejectedCount: 0,
          totalAmountVerified: 450,
          totalCheckedInMembers: 1,
          checkedInTeams: 1,
        }
      : {
          totalTeams: 0,
          totalParticipants: 0,
          pendingCount: 0,
          verifiedCount: 0,
          rejectedCount: 0,
          totalAmountVerified: 0,
          totalCheckedInMembers: 0,
          checkedInTeams: 0,
        }
  );
  const [activeTab, setActiveTab] = useState(() => getDevPreviewTab()); // registrations | checkin
  const [resendingId, setResendingId] = useState('');
  const [modalBusyKey, setModalBusyKey] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [updatingId, setUpdatingId] = useState('');
  const [exporting, setExporting] = useState(false);

  const [teamModal, setTeamModal] = useState(null);
  const fetchAbortRef = useRef(null);
  const [screenshotModal, setScreenshotModal] = useState(null);
  const [screenshotBlobUrl, setScreenshotBlobUrl] = useState('');
  const [screenshotLoading, setScreenshotLoading] = useState(false);
  const [screenshotError, setScreenshotError] = useState('');
  const [toast, setToast] = useState(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 280);
    return () => clearTimeout(timer);
  }, [search]);

  // Close modals on Escape
  useEffect(() => {
    if (!teamModal && !screenshotModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setTeamModal(null);
        setScreenshotModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [teamModal, screenshotModal]);

  // Fetch protected payment screenshot with x-admin-key header
  useEffect(() => {
    if (!screenshotModal) {
      setScreenshotBlobUrl('');
      setScreenshotError('');
      setScreenshotLoading(false);
      return undefined;
    }

    if (screenshotModal.screenshotUrl && /^https?:\/\//i.test(screenshotModal.screenshotUrl)) {
      setScreenshotBlobUrl(screenshotModal.screenshotUrl);
      setScreenshotError('');
      setScreenshotLoading(false);
      return undefined;
    }

    let cancelled = false;
    let objectUrl = '';
    const controller = new AbortController();

    setScreenshotLoading(true);
    setScreenshotError('');
    setScreenshotBlobUrl('');

    fetch(buildApiUrl(`/api/admin/registrations/${screenshotModal._id}/screenshot`), {
      headers: { 'x-admin-key': adminKey },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || 'Unable to load payment screenshot.');
        }
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setScreenshotBlobUrl(objectUrl);
      })
      .catch((err) => {
        if (cancelled || err.name === 'AbortError') return;
        setScreenshotError(err.message || 'Failed to load payment screenshot.');
      })
      .finally(() => {
        if (!cancelled) setScreenshotLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [screenshotModal, adminKey]);

  const verifyAdminKey = useCallback(async (keyToCheck, silent = false) => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch(buildApiUrl('/api/admin/verify'), {
        headers: { 'x-admin-key': keyToCheck },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Invalid admin password.');
      }
      sessionStorage.setItem(STORAGE_KEY, keyToCheck);
      setAdminKey(keyToCheck);
      setIsAuthenticated(true);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      sessionStorage.removeItem(STORAGE_KEY);
      setIsAuthenticated(false);
      setAdminKey('');
      if (!silent) {
        setAuthError(err.message || 'Authentication failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  // Re-verify stored key on mount
  useEffect(() => {
    if (isDevAdminPreview()) return;
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      verifyAdminKey(stored, true);
    }
  }, [verifyAdminKey]);

  const fetchRegistrations = useCallback(async (forceStats = false) => {
    if (isDevAdminPreview() || !isAuthenticated || !adminKey) return;
    if (fetchAbortRef.current) fetchAbortRef.current.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (debouncedSearch) params.set('search', debouncedSearch);
      // Skip redundant full-collection $group aggregation when only filtering/searching
      if (!forceStats && (debouncedSearch || statusFilter !== 'All')) {
        params.set('includeStats', '0');
      }

      const res = await fetch(
        buildApiUrl(`/api/admin/registrations?${params.toString()}`),
        { headers: { 'x-admin-key': adminKey }, signal: controller.signal }
      );
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        sessionStorage.removeItem(STORAGE_KEY);
        setIsAuthenticated(false);
        setAdminKey('');
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load registrations.');
      }
      setRegistrations(data.registrations || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setToast({ type: 'error', message: err.message || 'Could not load registrations.' });
    } finally {
      if (fetchAbortRef.current === controller) {
        setLoadingList(false);
      }
    }
  }, [adminKey, isAuthenticated, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (!passwordInput.trim()) {
      setAuthError('Please enter the admin password.');
      return;
    }
    verifyAdminKey(passwordInput.trim());
  };

  const handleLogout = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setAdminKey('');
    setPasswordInput('');
    setIsAuthenticated(false);
    setRegistrations([]);
  };

  const handleStatusUpdate = async (id, nextStatus) => {
    setUpdatingId(id);
    try {
      const res = await fetch(buildApiUrl(`/api/admin/registrations/${id}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ paymentStatus: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update status.');
      }
      setRegistrations((prev) => {
        const updated = prev.map((r) => (r._id === id ? data.registration : r));
        if (statusFilter !== 'All') {
          return updated.filter((r) => r.paymentStatus === statusFilter);
        }
        return updated;
      });
      if (data.stats) setStats(data.stats);
      setToast({
        type: 'success',
        message:
          nextStatus === 'Verified'
            ? 'Team verified! Entry QR pass emails dispatched.'
            : `Marked team as ${nextStatus}.`,
      });
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Status update failed.' });
    } finally {
      setUpdatingId('');
    }
  };

  const handleRegistrationUpdated = useCallback((updatedReg, nextStats) => {
    if (nextStats) setStats(nextStats);
    if (!updatedReg) return;
    setRegistrations((prev) =>
      prev.map((r) => (r._id === updatedReg._id ? updatedReg : r))
    );
    setTeamModal((prev) => (prev && prev._id === updatedReg._id ? updatedReg : prev));
  }, []);

  const handleModalMemberCheckIn = async (regId, memberIndex, isUndo = false) => {
    const key = `${regId}-${memberIndex}`;
    setModalBusyKey(key);
    try {
      const endpoint = isUndo ? '/api/admin/checkin/undo' : '/api/admin/checkin';
      const body = isUndo
        ? { registrationId: regId, memberIndex }
        : { registrationId: regId, memberIndex, method: 'manual' };
      const res = await fetch(buildApiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Action failed.');
      handleRegistrationUpdated(data.registration, data.stats);
      setToast({ type: 'success', message: data.message });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setModalBusyKey('');
    }
  };

  const handleResendPass = async (reg) => {
    setResendingId(reg._id);
    try {
      const res = await fetch(buildApiUrl(`/api/admin/registrations/${reg._id}/resend-pass`), {
        method: 'POST',
        headers: { 'x-admin-key': adminKey },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not resend pass email.');
      setToast({ type: 'success', message: data.message });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setResendingId('');
    }
  };

  const handlePrintSheet = () => {
    window.print();
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (debouncedSearch) params.set('search', debouncedSearch);

      const res = await fetch(buildApiUrl(`/api/admin/export?${params.toString()}`), {
        headers: { 'x-admin-key': adminKey },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Excel export failed.');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStamp = new Date().toISOString().slice(0, 10);
      a.download = `mega-project-expo-2-registrations-${dateStamp}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setToast({ type: 'success', message: 'Excel file downloaded.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Export failed.' });
    } finally {
      setExporting(false);
    }
  };

  if (authLoading && !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas">
        <Loader2 className="h-8 w-8 animate-spin text-navy" />
        <p className="mt-3 text-sm font-semibold text-slate-600">Verifying admin session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-navy hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Event Home
            </Link>
            <ExpoTitle size="compact" className="text-sm" />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-card sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-gold shadow-sm">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-center text-2xl font-extrabold text-navy">
              Admin Dashboard
            </h1>
            <p className="mt-1.5 text-center text-sm text-slate-500">
              Enter the organizer password to manage registrations and verify UPI payments.
            </p>

            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-xs font-bold text-slate-700">
                  Admin Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter ADMIN_SECRET"
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setAuthError('');
                  }}
                  className="form-input"
                />
              </div>

              {authError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3 text-sm font-bold text-white shadow-navy transition-colors hover:bg-navy-hover disabled:opacity-70"
              >
                {authLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4 text-gold" />
                    Sign In
                  </>
                )}
              </button>
            </form>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Teams',
      value: stats.totalTeams,
      icon: Users,
      tone: 'bg-navy-soft text-navy',
    },
    {
      label: 'Total Participants',
      value: stats.totalParticipants,
      icon: ShieldCheck,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Pending Verification',
      value: stats.pendingCount,
      icon: Clock,
      tone: 'bg-gold-soft text-gold-dark',
    },
    {
      label: 'Verified Teams',
      value: stats.verifiedCount,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-navy hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Event Home</span>
            </Link>
            <div>
              <h1 className="text-sm font-extrabold text-navy sm:text-base">
                Admin Dashboard
              </h1>
              <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Mega Project Expo 2.0 • Verified Collected: ₹
                {(stats.totalAmountVerified || 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchRegistrations(true)}
              disabled={loadingList}
              title="Refresh registrations"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${loadingList ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-red-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-7">
        {/* Top Stats Row */}
        <div className="no-print grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-card sm:gap-3.5 sm:p-5"
              >
                <div className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${card.tone}`}>
                  <Icon className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="tabular-nums text-2xl font-extrabold leading-tight text-navy sm:text-3xl">
                    {card.value}
                  </p>
                  <p className="text-[11px] font-semibold leading-tight text-slate-500 sm:text-xs">{card.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mode Switcher: Registrations vs Scan Check-In */}
        <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-card">
          <div className="flex flex-1 gap-1.5 sm:flex-none">
            <button
              type="button"
              onClick={() => setActiveTab('registrations')}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors sm:flex-none sm:text-sm ${
                activeTab === 'registrations'
                  ? 'bg-navy text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-navy'
              }`}
            >
              <Users className="h-4 w-4" />
              Registrations
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('checkin')}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors sm:flex-none sm:text-sm ${
                activeTab === 'checkin'
                  ? 'bg-navy text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-navy'
              }`}
            >
              <QrCode className="h-4 w-4" />
              Scan Check-In
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
            <UserCheck className="h-3.5 w-3.5" />
            Checked In: {stats.totalCheckedInMembers || 0} / {stats.totalParticipants || 0}
          </span>
        </div>

        {activeTab === 'checkin' ? (
          <div className="no-print">
            <CheckInDeskPanel
              adminKey={adminKey}
              allRegistrations={registrations}
              onRegistrationUpdated={handleRegistrationUpdated}
              onPrintSheet={handlePrintSheet}
              setToast={setToast}
            />
          </div>
        ) : (
        <>
        {/* Controls Bar */}
        <div className="no-print mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search ID, team, roll no, or UTR..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input pl-10"
              />
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-navy text-white shadow-sm'
                        : 'bg-canvas text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-navy'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintSheet}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-canvas px-3.5 py-2.5 text-sm font-bold text-navy transition-colors hover:bg-slate-100"
            >
              <Printer className="h-4 w-4" />
              Print Sheet
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-70"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
              Download Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Registrations Table */}
        <div className="no-print mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          {loadingList && registrations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-navy" />
              <p className="mt-3 text-sm font-medium">Loading registrations...</p>
            </div>
          ) : registrations.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Users className="h-6 w-6" />
              </div>
              <p className="mt-3 text-base font-bold text-navy">No registrations found</p>
              <p className="mt-1 text-sm text-slate-500">
                {debouncedSearch || statusFilter !== 'All'
                  ? 'Try adjusting your search query or status filter.'
                  : 'New team registrations will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Team Name</th>
                    <th className="px-4 py-3.5">Lead Name &amp; Contact</th>
                    <th className="px-4 py-3.5">Members</th>
                    <th className="px-4 py-3.5">UTR Number</th>
                    <th className="px-4 py-3.5">Proof</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map((reg) => {
                    const isUpdating = updatingId === reg._id;
                    return (
                      <tr key={reg._id} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-4 py-4 align-top">
                          {reg.teamId && (
                            <span className="mb-1 inline-block rounded bg-navy-soft px-1.5 py-0.5 font-mono text-[10px] font-extrabold tracking-wide text-navy">
                              {reg.teamId}
                            </span>
                          )}
                          <p className="font-bold text-navy">{reg.teamName}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {formatIST(reg.createdAt)}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="font-semibold text-slate-900">{reg.teamLead?.name}</p>
                          <p className="font-mono text-xs font-semibold text-navy/80">
                            {reg.teamLead?.rollNo}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">{reg.teamLead?.phone}</p>
                          <p className="text-xs text-slate-500">{reg.teamLead?.email}</p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <span className="inline-flex items-center rounded-lg bg-navy-soft px-2.5 py-1 text-xs font-bold text-navy">
                            {reg.totalMembers} {reg.totalMembers === 1 ? 'Member' : 'Members'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setTeamModal(reg)}
                            className="mt-1.5 flex items-center gap-1 text-xs font-bold text-navy underline-offset-2 hover:underline"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Team
                          </button>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="font-mono text-xs font-bold tabular-nums text-slate-800">
                            {reg.transactionId}
                          </p>
                          <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                            ₹{reg.amountPaid}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <button
                            type="button"
                            onClick={() => setScreenshotModal(reg)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-navy shadow-sm hover:border-navy/30 hover:bg-navy-soft/50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Screenshot
                          </button>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${
                              STATUS_BADGE[reg.paymentStatus] || STATUS_BADGE.Pending
                            }`}
                          >
                            {reg.paymentStatus}
                          </span>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <div className="flex items-center justify-end gap-1.5">
                            {reg.paymentStatus !== 'Verified' && (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleStatusUpdate(reg._id, 'Verified')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {isUpdating ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                Verify
                              </button>
                            )}
                            {reg.paymentStatus !== 'Rejected' && (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleStatusUpdate(reg._id, 'Rejected')}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        </>
        )}

        {/* Offline Printable Check-In Backup Sheet (visible only when printing) */}
        <div className="print-only hidden">
          <h1 className="text-lg font-bold text-black">
            Mega Project Expo 2.0 — Offline Check-In Roster
          </h1>
          <p className="mb-3 text-xs text-slate-600">
            Total Verified Teams: {registrations.filter((r) => r.paymentStatus === 'Verified').length}
          </p>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b-2 border-black text-left">
                <th className="py-1.5 pr-2">Team ID</th>
                <th className="py-1.5 pr-2">Team Name</th>
                <th className="py-1.5 pr-2">Members (Code &amp; Name)</th>
                <th className="py-1.5 pr-2">Lead Phone</th>
                <th className="py-1.5">In</th>
              </tr>
            </thead>
            <tbody>
              {registrations
                .filter((r) => r.paymentStatus === 'Verified')
                .map((r) => {
                  const members = [
                    `${r.teamId ? `${r.teamId}-1` : '1'} ${r.teamLead?.name || ''}`,
                    ...(r.teammates || []).map(
                      (m, i) => `${r.teamId ? `${r.teamId}-${i + 2}` : i + 2} ${m?.name || ''}`
                    ),
                  ];
                  return (
                    <tr key={r._id} className="border-b border-slate-300 align-top">
                      <td className="py-1.5 pr-2 font-mono font-bold">{r.teamId || '—'}</td>
                      <td className="py-1.5 pr-2 font-bold">{r.teamName}</td>
                      <td className="py-1.5 pr-2">{members.join(' • ')}</td>
                      <td className="py-1.5 pr-2 font-mono">{r.teamLead?.phone}</td>
                      <td className="py-1.5">{(r.checkIns || []).length}/{r.totalMembers}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </main>

      {/* View Team Modal */}
      {teamModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Team details for ${teamModal.teamName}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm"
          onClick={() => setTeamModal(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-2xl animate-scale-in overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {teamModal.teamId && (
                    <span className="rounded-md bg-navy px-2 py-0.5 font-mono text-xs font-extrabold tracking-wide text-gold">
                      {teamModal.teamId}
                    </span>
                  )}
                  <h2 className="text-lg font-extrabold text-navy">{teamModal.teamName}</h2>
                </div>
                <p className="text-xs text-slate-500">
                  {teamModal.totalMembers} {teamModal.totalMembers === 1 ? 'Member' : 'Members'} •
                  UTR: <span className="font-mono font-bold">{teamModal.transactionId}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTeamModal(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {teamModal.paymentStatus === 'Verified' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs">
                  <span className="font-bold text-emerald-800">
                    Check-in: {(teamModal.checkIns || []).length} / {teamModal.totalMembers} in
                  </span>
                  <button
                    type="button"
                    disabled={resendingId === teamModal._id}
                    onClick={() => handleResendPass(teamModal)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-[11px] font-bold text-white hover:bg-navy-hover disabled:opacity-60"
                  >
                    {resendingId === teamModal._id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mail className="h-3.5 w-3.5" />
                    )}
                    Resend Pass Email
                  </button>
                </div>
              )}

              {/* Team Lead */}
              <div className="rounded-xl border border-gold-border/80 bg-gold-soft/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {teamModal.teamId && (
                      <span className="rounded bg-navy px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-gold">
                        {teamModal.teamId}-1
                      </span>
                    )}
                    <span className="text-sm font-extrabold text-navy">
                      {teamModal.teamLead?.name}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-gold-dark">
                      Team Lead • {teamModal.teamLead?.rollNo}
                    </span>
                    {teamModal.paymentStatus === 'Verified' && (() => {
                      const rec = (teamModal.checkIns || []).find((c) => c.memberIndex === 0);
                      const busy = modalBusyKey === `${teamModal._id}-0`;
                      return rec ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleModalMemberCheckIn(teamModal._id, 0, true)}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-200"
                        >
                          <RotateCcw className="h-3 w-3" /> In (Undo)
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleModalMemberCheckIn(teamModal._id, 0, false)}
                          className="inline-flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 text-[10px] font-bold text-white hover:bg-navy-hover"
                        >
                          <UserCheck className="h-3 w-3" /> Check In
                        </button>
                      );
                    })()}
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-semibold text-slate-800">{teamModal.teamLead?.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="font-semibold text-slate-800">{teamModal.teamLead?.email}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Year</dt>
                    <dd className="font-semibold text-slate-800">{teamModal.teamLead?.year}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">College</dt>
                    <dd className="font-semibold text-slate-800">
                      {teamModal.teamLead?.collegeName}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Teammates */}
              {teamModal.teammates?.length > 0 ? (
                teamModal.teammates.map((member, idx) => (
                  <div
                    key={`${member.email}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-canvas p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {teamModal.teamId && (
                          <span className="rounded bg-navy px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-gold">
                            {teamModal.teamId}-{idx + 2}
                          </span>
                        )}
                        <span className="text-sm font-bold text-navy">{member.name}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-navy-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-navy">
                          Member {idx + 2}
                        </span>
                        {teamModal.paymentStatus === 'Verified' && (() => {
                          const mIdx = idx + 1;
                          const rec = (teamModal.checkIns || []).find((c) => c.memberIndex === mIdx);
                          const busy = modalBusyKey === `${teamModal._id}-${mIdx}`;
                          return rec ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleModalMemberCheckIn(teamModal._id, mIdx, true)}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-200"
                            >
                              <RotateCcw className="h-3 w-3" /> In (Undo)
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleModalMemberCheckIn(teamModal._id, mIdx, false)}
                              className="inline-flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 text-[10px] font-bold text-white hover:bg-navy-hover"
                            >
                              <UserCheck className="h-3 w-3" /> Check In
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                    <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-slate-500">Phone</dt>
                        <dd className="font-semibold text-slate-800">{member.phone}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Email</dt>
                        <dd className="font-semibold text-slate-800">{member.email}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Year</dt>
                        <dd className="font-semibold text-slate-800">{member.year}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">College</dt>
                        <dd className="font-semibold text-slate-800">{member.collegeName}</dd>
                      </div>
                    </dl>
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                  Solo participant — no additional teammates.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Screenshot Modal */}
      {screenshotModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Payment screenshot for ${screenshotModal.teamName}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/80 p-4 backdrop-blur-sm"
          onClick={() => setScreenshotModal(null)}
        >
          <div
            className="w-full max-w-2xl animate-scale-in overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h2 className="text-base font-extrabold text-navy">
                  {screenshotModal.teamName}
                </h2>
                <p className="font-mono text-xs text-slate-500">
                  UTR: {screenshotModal.transactionId} • ₹{screenshotModal.amountPaid}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScreenshotModal(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex max-h-[65vh] min-h-[220px] items-center justify-center bg-slate-100 p-4">
              {screenshotLoading ? (
                <div className="flex flex-col items-center gap-2 text-slate-500">
                  <Loader2 className="h-7 w-7 animate-spin text-navy" />
                  <p className="text-xs font-semibold">Loading screenshot...</p>
                </div>
              ) : screenshotError ? (
                <div className="flex flex-col items-center gap-2 text-center text-red-600">
                  <AlertCircle className="h-6 w-6" />
                  <p className="text-xs font-semibold">{screenshotError}</p>
                </div>
              ) : screenshotBlobUrl ? (
                <img
                  src={screenshotBlobUrl}
                  alt={`Payment screenshot for ${screenshotModal.teamName}`}
                  className="max-h-[60vh] rounded-lg object-contain shadow-sm"
                />
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-3.5">
              {screenshotBlobUrl ? (
                <a
                  href={screenshotBlobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Full Image
                </a>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                {screenshotBlobUrl && (
                  <a
                    href={screenshotBlobUrl}
                    download={`utr-${screenshotModal.transactionId}.${
                      screenshotModal.screenshotContentType === 'image/png'
                        ? 'png'
                        : screenshotModal.screenshotContentType === 'image/webp'
                          ? 'webp'
                          : 'jpg'
                    }`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-navy hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save
                  </a>
                )}
                {screenshotModal.paymentStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await handleStatusUpdate(screenshotModal._id, 'Verified');
                      setScreenshotModal(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Verify Payment
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
