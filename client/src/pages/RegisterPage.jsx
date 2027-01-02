import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Loader2,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  User,
  Users,
} from 'lucide-react';
import { ExpoTitle } from '../components/BrandMark';
import { Footer } from '../components/Footer';
import { Toast } from '../components/Toast';
import { RippleButtonShader, NAVY_BUTTON_SHADER } from '../components/ui/ripple-button-shader';
import { Confetti } from '../components/ui/confetti';
import { Meteors } from '../components/ui/meteors';
import {
  ORIGINAL_FEE,
  REGISTRATION_FEE,
  UPI_ID,
  UPI_PAYEE_NAME,
  buildApiUrl,
  buildUpiIntentUrl,
} from '../config/env';
import { copyText } from '../utils/copyText';

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const TEAM_SIZE_LABELS = { 1: 'Solo', 2: 'Duo', 3: 'Trio', 4: 'Squad' };
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\d{10}$/;
const UTR_REGEX = /^\d{12}$/;
const TEAM_NAME_REGEX = /^[A-Za-z0-9\s\-&'.]+$/;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 2 * 1024 * 1024;

const cleanTeamName = (value) => value.trim().replace(/\s+/g, ' ');

const validateTeamNameFormat = (raw) => {
  const cleaned = cleanTeamName(raw);
  if (!cleaned) return { status: 'idle', message: '' };
  if (cleaned.length < 3) {
    return { status: 'invalid', message: 'Team name must be at least 3 characters.' };
  }
  if (cleaned.length > 50) {
    return { status: 'invalid', message: 'Team name must be 50 characters or fewer.' };
  }
  if (!TEAM_NAME_REGEX.test(cleaned)) {
    return {
      status: 'invalid',
      message: "Team name can only contain letters, numbers, spaces, and - & ' .",
    };
  }
  return { status: 'valid', message: '' };
};

const createEmptyTeammate = () => ({
  name: '',
  phone: '',
  email: '',
  year: '',
  collegeName: '',
  sameCollege: false,
});

const formatIST = (dateStr) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateStr));

function FieldError({ message, shakeKey }) {
  if (!message) return null;
  return (
    <p
      key={shakeKey}
      className="animate-shake mt-1 flex items-center gap-1 text-xs font-medium text-red-600"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {message}
    </p>
  );
}

function Stepper({ currentStep }) {
  if (currentStep === 3) return null;
  const steps = [
    { id: 1, title: 'Team Details', short: 'Details' },
    { id: 2, title: 'UPI Payment', short: 'Payment' },
    { id: 3, title: 'Join WhatsApp', short: 'WhatsApp' },
  ];

  return (
    <div className="mb-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-card sm:mb-6 sm:px-8 sm:py-5">
      <div className="grid grid-cols-[auto_1fr_auto_1fr_auto] items-center">
        {steps.flatMap((step, idx) => {
          const isCompleted = currentStep > step.id;
          const isActive = currentStep === step.id;
          const circle = (
            <div key={`c-${step.id}`} className="flex flex-col items-center gap-1.5">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold transition-all duration-300 sm:h-9 sm:w-9 sm:text-sm ${
                  isCompleted
                    ? 'scale-100 bg-emerald-600 text-white shadow-sm'
                    : isActive
                      ? 'scale-105 bg-navy text-white ring-4 ring-navy/15'
                      : 'scale-95 bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-[18px] w-[18px] animate-pop-bounce" strokeWidth={2.8} />
                ) : (
                  step.id
                )}
              </div>
              <span
                className={`whitespace-nowrap text-[11px] font-bold transition-colors duration-300 sm:text-xs ${
                  isActive || isCompleted ? 'text-navy' : 'text-slate-500'
                }`}
              >
                <span className="hidden sm:inline">{step.title}</span>
                <span className="sm:hidden">{step.short}</span>
              </span>
            </div>
          );
          if (idx === steps.length - 1) return [circle];
          return [
            circle,
            <div
              key={`line-${step.id}`}
              className="mx-2 mb-5 h-1 overflow-hidden rounded-full bg-slate-200 sm:mx-3 sm:h-1.5"
            >
              <div
                className={`h-full rounded-full bg-gradient-to-r from-navy to-[#6D28D9] transition-all duration-500 ease-out ${
                  currentStep > step.id ? 'w-full' : 'w-0'
                }`}
              />
            </div>,
          ];
        })}
      </div>
    </div>
  );
}

const DEV_PREVIEW_RECORD = import.meta.env.DEV
  ? {
      teamId: 'EXPO2-001',
      teamName: 'Sample Team Preview',
      totalMembers: 2,
      amountPaid: REGISTRATION_FEE,
      transactionId: '123456789012',
      paymentStatus: 'Pending',
      createdAt: new Date().toISOString(),
      teamLead: {
        name: 'Preview Lead',
        rollNo: '23981A0401',
        email: 'lead@college.edu',
        phone: '9876543210',
        year: '3rd Year',
        collegeName: 'Raghu Engineering College',
      },
      teammates: [
        {
          name: 'Preview Member 2',
          phone: '9876543211',
          email: 'member2@college.edu',
          year: '3rd Year',
          collegeName: 'Raghu Engineering College',
        },
      ],
    }
  : null;

const isDevConfirmedPreview = () =>
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === 'confirmed';

const isDevPaymentPreview = () =>
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === 'payment';

export function RegisterPage() {
  const [step, setStep] = useState(() =>
    isDevConfirmedPreview() ? 3 : isDevPaymentPreview() ? 2 : 1
  );
  const [stepDirection, setStepDirection] = useState('forward');
  const [shakeNonce, setShakeNonce] = useState(0);
  const [toast, setToast] = useState(null);

  // Step 1 form state
  const [teamName, setTeamName] = useState(() =>
    isDevPaymentPreview() ? 'Sample Team Preview' : ''
  );
  const [teamNameStatus, setTeamNameStatus] = useState('idle'); // idle | checking | available | taken | invalid | error
  const [teamNameFeedback, setTeamNameFeedback] = useState('');
  const [checkRetryNonce, setCheckRetryNonce] = useState(0);
  const teamNameInputRef = useRef(null);
  const skipNextCheckRef = useRef(false);
  const [totalMembers, setTotalMembers] = useState(2);
  const [teamLead, setTeamLead] = useState({
    name: '',
    rollNo: '',
    email: '',
    phone: '',
    year: '',
    collegeName: '',
  });
  // Always keep 3 slots so toggling team size (3 -> 2 -> 3) preserves entered data
  const [teammateSlots, setTeammateSlots] = useState([
    createEmptyTeammate(),
    createEmptyTeammate(),
    createEmptyTeammate(),
  ]);
  const [errors, setErrors] = useState({});

  // Step 2 payment state
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitErrorField, setSubmitErrorField] = useState('');
  const fileInputRef = useRef(null);

  // Reserved unique Team ID shown during Step 2 payment
  const [reservedTeamId, setReservedTeamId] = useState(() =>
    isDevPaymentPreview() ? 'EXPO2-001' : ''
  );
  const paymentNote = useMemo(() => {
    const cleaned = cleanTeamName(teamName);
    if (reservedTeamId && cleaned) return `${reservedTeamId}: ${cleaned}`;
    if (reservedTeamId) return reservedTeamId;
    return cleaned || '';
  }, [reservedTeamId, teamName]);
  const upiIntentUrl = useMemo(() => buildUpiIntentUrl(paymentNote), [paymentNote]);
  const [reservedTeamIdToken, setReservedTeamIdToken] = useState('');
  const [showMembers, setShowMembers] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);

  // Dynamic QR default (auto-fills ₹450 & Team ID note); static PhonePe QR fallback
  const STATIC_QR_SRC = '/payment-qr.png';
  const [useStaticQr, setUseStaticQr] = useState(() => !UPI_ID);
  const [dynamicQrUrl, setDynamicQrUrl] = useState('');
  const showingDynamicQr = Boolean(UPI_ID) && !useStaticQr;
  const activeQrSrc = showingDynamicQr ? dynamicQrUrl || STATIC_QR_SRC : STATIC_QR_SRC;

  // Step 3 confirmation state
  const [submittedRecord, setSubmittedRecord] = useState(() =>
    isDevConfirmedPreview() ? DEV_PREVIEW_RECORD : null
  );
  const confettiRef = useRef(null);

  // Preload static official PhonePe QR silently so fallback switch is instant (0ms)
  useEffect(() => {
    const img = new Image();
    img.src = STATIC_QR_SRC;
  }, []);

  // Generate dynamic UPI QR (lazy-loads qrcode so Step 1 stays ultra-light)
  useEffect(() => {
    if (!upiIntentUrl) {
      setDynamicQrUrl('');
      return undefined;
    }
    let active = true;
    import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(upiIntentUrl, {
          width: 496,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF',
          },
        })
      )
      .then((url) => {
        if (active) setDynamicQrUrl(url);
      })
      .catch(() => {
        if (active) setUseStaticQr(true);
      });
    return () => {
      active = false;
    };
  }, [upiIntentUrl]);

  // Keep synced teammate college names updated when Lead college changes
  useEffect(() => {
    setTeammateSlots((prev) =>
      prev.map((slot) =>
        slot.sameCollege ? { ...slot, collegeName: teamLead.collegeName } : slot
      )
    );
  }, [teamLead.collegeName]);

  // Cleanup object URL for image preview
  useEffect(() => {
    return () => {
      if (screenshotPreview) {
        URL.revokeObjectURL(screenshotPreview);
      }
    };
  }, [screenshotPreview]);

  // Debounced live team-name availability check (450 ms, stale-request safe)
  useEffect(() => {
    if (skipNextCheckRef.current) {
      skipNextCheckRef.current = false;
      return undefined;
    }

    const cleaned = cleanTeamName(teamName);
    const localCheck = validateTeamNameFormat(teamName);

    if (localCheck.status === 'idle') {
      setTeamNameStatus('idle');
      setTeamNameFeedback('');
      return undefined;
    }

    if (localCheck.status === 'invalid') {
      setTeamNameStatus('invalid');
      setTeamNameFeedback(localCheck.message);
      return undefined;
    }

    const controller = new AbortController();
    setTeamNameStatus('checking');
    setTeamNameFeedback('Checking availability...');

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          buildApiUrl(`/api/register/check-team-name?name=${encodeURIComponent(cleaned)}`),
          { signal: controller.signal, cache: 'no-store' }
        );
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setTeamNameStatus('error');
          setTeamNameFeedback(
            data.message ||
              'Could not verify availability right now. You can retry or continue—availability will be checked on submission.'
          );
          return;
        }

        if (data.valid === false) {
          setTeamNameStatus('invalid');
          setTeamNameFeedback(data.message || 'Please enter a valid team name.');
        } else if (data.available) {
          setTeamNameStatus('available');
          setTeamNameFeedback(data.message || 'Team name is available');
        } else {
          setTeamNameStatus('taken');
          setTeamNameFeedback(
            data.message || 'This team name is already taken. Please choose another name.'
          );
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        setTeamNameStatus('error');
        setTeamNameFeedback(
          'Could not check availability due to a network issue. You can retry or continue—availability will be confirmed on submission.'
        );
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [teamName, checkRetryNonce]);

  const activeTeammateCount = Math.max(0, totalMembers - 1);

  const clearError = (key) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const updateLeadField = (field, value) => {
    const nextValue =
      field === 'rollNo'
        ? value.toUpperCase()
        : field === 'phone'
          ? value.replace(/\D/g, '').slice(0, 10)
          : value;
    setTeamLead((prev) => ({ ...prev, [field]: nextValue }));
    clearError(`lead.${field}`);
  };

  const updateTeammateField = (slotIndex, field, value) => {
    setTeammateSlots((prev) =>
      prev.map((slot, idx) => {
        if (idx !== slotIndex) return slot;
        if (field === 'sameCollege') {
          return {
            ...slot,
            sameCollege: value,
            collegeName: value ? teamLead.collegeName : slot.collegeName,
          };
        }
        const nextValue =
          field === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value;
        return {
          ...slot,
          [field]: nextValue,
          ...(field === 'collegeName' ? { sameCollege: false } : {}),
        };
      })
    );
    clearError(`m${slotIndex}.${field}`);
    if (field === 'sameCollege' && value) {
      clearError(`m${slotIndex}.collegeName`);
    }
  };

  const validateStep1 = () => {
    const nextErrors = {};

    const nameCheck = validateTeamNameFormat(teamName);
    if (nameCheck.status === 'idle') {
      nextErrors.teamName = 'Please enter a team name (3–50 characters).';
    } else if (nameCheck.status === 'invalid') {
      nextErrors.teamName = nameCheck.message;
    } else if (teamNameStatus === 'taken') {
      nextErrors.teamName =
        teamNameFeedback || 'This team name is already taken. Please choose another name.';
    } else if (teamNameStatus === 'checking') {
      nextErrors.teamName = 'Please wait while we check team name availability.';
    }

    if (!teamLead.name.trim() || teamLead.name.trim().length < 2) {
      nextErrors['lead.name'] = 'Team Lead full name is required.';
    }
    if (!teamLead.rollNo.trim() || teamLead.rollNo.trim().length < 3) {
      nextErrors['lead.rollNo'] = 'Roll number is required.';
    }
    if (!EMAIL_REGEX.test(teamLead.email.trim())) {
      nextErrors['lead.email'] = 'Enter a valid email address.';
    }
    if (!PHONE_REGEX.test(teamLead.phone.trim())) {
      nextErrors['lead.phone'] = 'Enter a 10-digit WhatsApp/phone number.';
    }
    if (!teamLead.year) {
      nextErrors['lead.year'] = 'Select year of study.';
    }
    if (!teamLead.collegeName.trim() || teamLead.collegeName.trim().length < 2) {
      nextErrors['lead.collegeName'] = 'College name is required.';
    }

    for (let i = 0; i < activeTeammateCount; i += 1) {
      const m = teammateSlots[i];
      if (!m.name.trim() || m.name.trim().length < 2) {
        nextErrors[`m${i}.name`] = 'Full name is required.';
      }
      if (!PHONE_REGEX.test(m.phone.trim())) {
        nextErrors[`m${i}.phone`] = 'Enter a 10-digit phone number.';
      }
      if (!EMAIL_REGEX.test(m.email.trim())) {
        nextErrors[`m${i}.email`] = 'Enter a valid email address.';
      }
      if (!m.year) {
        nextErrors[`m${i}.year`] = 'Select year of study.';
      }
      if (!m.collegeName.trim() || m.collegeName.trim().length < 2) {
        nextErrors[`m${i}.collegeName`] = 'College name is required.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleProceedToPayment = (e) => {
    e.preventDefault();
    const cleaned = cleanTeamName(teamName);
    if (cleaned !== teamName) {
      skipNextCheckRef.current = true;
      setTeamName(cleaned);
    }
    if (!validateStep1()) {
      setShakeNonce((prev) => prev + 1);
      setToast({
        type: 'error',
        message: 'Please fix the highlighted team details before proceeding.',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSubmitError('');
    setSubmitErrorField('');
    setStepDirection('forward');
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (!reservedTeamId && !isDevPaymentPreview()) {
      fetch(buildApiUrl('/api/register/reserve-team-id'), { method: 'POST' })
        .then((res) => res.json().catch(() => ({})))
        .then((data) => {
          if (data?.success && data.teamId) {
            setReservedTeamId(data.teamId);
            if (data.teamIdToken) setReservedTeamIdToken(data.teamIdToken);
          }
        })
        .catch(() => {
          // Graceful fallback: server generates Team ID on final submit
        });
    }
  };

  // Silently downscale/compress oversized mobile screenshots so uploads are faster
  // and MongoDB Atlas storage stretches ~3x further while keeping text razor-sharp.
  const compressScreenshot = (file) =>
    new Promise((resolve) => {
      if (file.size <= 850 * 1024) {
        resolve(file);
        return;
      }
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const MAX_DIM = 1400;
        const scale = Math.min(1, MAX_DIM / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round((img.width || 1) * scale));
        const targetH = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'payment-proof';
            resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.84
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });

  const processSelectedFile = async (rawFile) => {
    if (!rawFile) return;
    if (!ALLOWED_IMAGE_TYPES.includes(rawFile.type)) {
      setErrors((prev) => ({
        ...prev,
        screenshot: 'Only JPG, PNG, or WebP images are allowed.',
      }));
      return;
    }
    if (rawFile.size > 10 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        screenshot: 'File is too large. Please select an image under 10 MB.',
      }));
      return;
    }

    const file = await compressScreenshot(rawFile);

    if (file.size > MAX_FILE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        screenshot: 'File is still over 2 MB. Please crop or take a smaller screenshot.',
      }));
      return;
    }

    if (screenshotPreview) {
      URL.revokeObjectURL(screenshotPreview);
    }

    setScreenshotFile(file);
    setScreenshotPreview(URL.createObjectURL(file));
    clearError('screenshot');
    setSubmitError('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    processSelectedFile(file);
  };

  const handleCopyUpi = async () => {
    if (!UPI_ID) {
      setToast({ type: 'info', message: 'UPI payment details are not configured yet.' });
      return;
    }
    const ok = await copyText(UPI_ID);
    setToast({
      type: ok ? 'success' : 'info',
      message: ok ? `Copied UPI ID: ${UPI_ID}` : `Long-press to copy: ${UPI_ID}`,
    });
  };

  const handleDownloadQr = () => {
    if (!activeQrSrc) {
      setToast({ type: 'error', message: 'QR code is still loading. Please try again.' });
      return;
    }
    const link = document.createElement('a');
    link.href = activeQrSrc;
    link.download = 'mega-project-expo-2-upi-qr.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setToast({ type: 'success', message: 'UPI QR code downloaded.' });
  };

  const handleSubmitRegistration = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!screenshotFile) {
      nextErrors.screenshot = 'Please upload your UPI payment screenshot.';
    }
    if (!UTR_REGEX.test(transactionId)) {
      nextErrors.transactionId = 'Enter the exact 12-digit numeric Transaction ID (UTR).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...nextErrors }));
      setShakeNonce((prev) => prev + 1);
      setToast({ type: 'error', message: 'Please provide screenshot and 12-digit UTR number.' });
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    setSubmitErrorField('');

    try {
      const cleanedName = cleanTeamName(teamName);
      const formData = new FormData();
      formData.append('teamName', cleanedName);
      formData.append('totalMembers', String(totalMembers));
      formData.append(
        'teamLead',
        JSON.stringify({
          name: teamLead.name.trim(),
          rollNo: teamLead.rollNo.trim().toUpperCase(),
          email: teamLead.email.trim().toLowerCase(),
          phone: teamLead.phone.trim(),
          year: teamLead.year,
          collegeName: teamLead.collegeName.trim(),
        })
      );
      formData.append(
        'teammates',
        JSON.stringify(
          teammateSlots.slice(0, activeTeammateCount).map((m) => ({
            name: m.name.trim(),
            phone: m.phone.trim(),
            email: m.email.trim().toLowerCase(),
            year: m.year,
            collegeName: m.collegeName.trim(),
          }))
        )
      );
      formData.append('transactionId', transactionId);
      formData.append('screenshot', screenshotFile);
      if (reservedTeamIdToken) {
        formData.append('teamIdToken', reservedTeamIdToken);
      }

      const response = await fetch(buildApiUrl('/api/register'), {
        method: 'POST',
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 409 && data.field === 'teamName') {
          const conflictMessage =
            data.message ||
            'This team name is already registered. Please choose another name. If you already completed payment, do not pay again—go back to Step 1, change only the team name, and resubmit with the same screenshot and UTR.';
          setSubmitErrorField('teamName');
          setSubmitError(conflictMessage);
          setTeamNameStatus('taken');
          setTeamNameFeedback(conflictMessage);
          setToast({ type: 'error', message: 'Team name already registered. Do not pay again.' });
          return;
        }

        if (response.status === 409 && data.field === 'transactionId') {
          const utrMessage =
            data.message || 'This Transaction ID (UTR) has already been registered.';
          setSubmitErrorField('transactionId');
          setSubmitError(utrMessage);
          setErrors((prev) => ({ ...prev, transactionId: utrMessage }));
          setToast({ type: 'error', message: utrMessage });
          return;
        }

        throw new Error(data.message || 'Unable to submit registration. Please try again.');
      }

      if (data.joinToken) {
        sessionStorage.setItem('mpe2_join_token', data.joinToken);
      }
      setSubmittedRecord(data.registration);
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitErrorField('');
      setSubmitError(err.message || 'Network error. Please check your connection and try again.');
      setToast({ type: 'error', message: err.message || 'Submission failed.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeTeamNameFromConflict = () => {
    skipNextCheckRef.current = true;
    setStepDirection('back');
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => teamNameInputRef.current?.focus(), 180);
  };

  const resetForNewTeam = () => {
    setTeamName('');
    setTeamNameStatus('idle');
    setTeamNameFeedback('');
    setTotalMembers(2);
    setTeamLead({ name: '', rollNo: '', email: '', phone: '', year: '', collegeName: '' });
    setTeammateSlots([createEmptyTeammate(), createEmptyTeammate(), createEmptyTeammate()]);
    setErrors({});
    if (screenshotPreview) URL.revokeObjectURL(screenshotPreview);
    setScreenshotFile(null);
    setScreenshotPreview('');
    setTransactionId('');
    setSubmitError('');
    setSubmitErrorField('');
    setSubmittedRecord(null);
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Top Bar */}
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

          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#D97706] bg-gradient-to-r from-[#FDE68A] to-[#FBBF24] px-2.5 py-0.5 text-[11px] font-extrabold text-navy shadow-sm sm:px-3 sm:py-1 sm:text-xs">
            <span className="hidden rounded bg-[#6D28D9] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white sm:inline">
              Early Bird
            </span>
            <span>₹{REGISTRATION_FEE}</span>
            {ORIGINAL_FEE > REGISTRATION_FEE && (
              <span className="text-[10px] font-bold text-slate-600 line-through decoration-red-500">
                ₹{ORIGINAL_FEE}
              </span>
            )}
          </span>
        </div>
      </header>

      <main className="animate-page-enter mx-auto w-full max-w-4xl flex-1 px-3 py-2.5 sm:px-6 sm:py-6">
        {step !== 3 && (
          <div className="mb-3 sm:mb-5">
            <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-3xl">
              Team Registration
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:mt-1 sm:text-sm">
              Complete your Mega Project Expo 2.0 entry in three quick steps.
            </p>
          </div>
        )}

        <Stepper currentStep={step} />

        {/* STEP 1: TEAM DETAILS */}
        {step === 1 && (
          <form
            key="step-1"
            onSubmit={handleProceedToPayment}
            noValidate
            className={`space-y-4 sm:space-y-6 ${
              stepDirection === 'back' ? 'animate-step-back' : 'animate-step-forward'
            }`}
          >
            {/* Team Info Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-7">
              <div className="mb-4 flex items-center gap-2.5 sm:mb-5">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-navy-soft text-navy">
                  <Users className="h-[18px] w-[18px]" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-navy">Team Information</h2>
                  <p className="text-xs text-slate-600">Choose your team name and size (1–4 members)</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5">
                <div>
                  <label htmlFor="teamName" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                    Team Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    ref={teamNameInputRef}
                    id="teamName"
                    type="text"
                    maxLength={50}
                    placeholder="e.g., Innovators Hub"
                    value={teamName}
                    onChange={(e) => {
                      setTeamName(e.target.value);
                      clearError('teamName');
                      if (submitErrorField === 'teamName') {
                        setSubmitError('');
                        setSubmitErrorField('');
                      }
                    }}
                    onBlur={() => {
                      const cleaned = cleanTeamName(teamName);
                      if (cleaned !== teamName) {
                        skipNextCheckRef.current = true;
                        setTeamName(cleaned);
                      }
                    }}
                    aria-describedby="teamName-feedback"
                    className={`form-input ${
                      errors.teamName || teamNameStatus === 'taken' || teamNameStatus === 'invalid'
                        ? 'form-input-error'
                        : teamNameStatus === 'available'
                          ? 'border-emerald-400 focus:border-emerald-500 focus:ring-emerald-100'
                          : ''
                    }`}
                  />
                  <div id="teamName-feedback" className="mt-1 min-h-0 sm:min-h-[18px]" aria-live="polite">
                    {teamNameStatus === 'checking' && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-navy" />
                        <span>Checking availability...</span>
                      </p>
                    )}
                    {teamNameStatus === 'available' && (
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>{teamNameFeedback || 'Team name is available'}</span>
                      </p>
                    )}
                    {(teamNameStatus === 'taken' || teamNameStatus === 'invalid') && (
                      <p className="flex items-start gap-1.5 text-xs font-medium text-red-600">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{teamNameFeedback || errors.teamName}</span>
                      </p>
                    )}
                    {teamNameStatus === 'error' && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-amber-700">
                        <span className="inline-flex items-start gap-1.5">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{teamNameFeedback}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setCheckRetryNonce((n) => n + 1)}
                          className="font-bold text-navy underline underline-offset-2 hover:text-navy-hover"
                        >
                          Retry
                        </button>
                      </div>
                    )}
                    {teamNameStatus === 'idle' && <FieldError message={errors.teamName} />}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                    Total Members <span className="text-red-500">*</span>
                  </span>
                  <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Total team members">
                    {[1, 2, 3, 4].map((count) => {
                      const active = totalMembers === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setTotalMembers(count)}
                          aria-pressed={active}
                          className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border py-2 text-sm font-bold transition-all ${
                            active
                              ? 'border-[#0B2253] bg-gradient-to-br from-[#06122B] via-[#0B2253] to-[#16367A] text-white shadow-md shadow-[#0B2253]/25'
                              : 'border-slate-300 bg-slate-50 text-slate-900 hover:border-[#0B2253]/50 hover:bg-white'
                          }`}
                        >
                          {active && (
                            <>
                              <Meteors
                                number={5}
                                travel={150}
                                minLength={16}
                                maxLength={28}
                                maxDelay={3.0}
                                minDuration={2.2}
                                durationSpread={1.6}
                                className="z-0 opacity-75"
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_center,rgba(6,18,43,0.68)_0%,rgba(6,18,43,0.2)_62%,transparent_100%)]"
                              />
                            </>
                          )}
                          <span
                            className={`relative z-10 leading-tight ${
                              active ? 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]' : ''
                            }`}
                          >
                            {count}
                          </span>
                          <span
                            className={`relative z-10 mt-0.5 text-[10px] leading-tight ${
                              active
                                ? 'font-semibold text-amber-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]'
                                : 'font-medium text-slate-600'
                            }`}
                          >
                            {TEAM_SIZE_LABELS[count]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Team Lead Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2 sm:mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-gold-dark">
                    <User className="h-[18px] w-[18px]" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-navy">Team Lead (Member 1)</h2>
                    <p className="text-xs text-slate-600">Primary point of contact for event updates</p>
                  </div>
                </div>
                <span className="rounded-full bg-navy-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy">
                  Lead
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
                <div>
                  <label htmlFor="lead-name" className="mb-1.5 block text-xs font-bold text-slate-700">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lead-name"
                    type="text"
                    placeholder="Enter full name"
                    value={teamLead.name}
                    onChange={(e) => updateLeadField('name', e.target.value)}
                    className={`form-input ${errors['lead.name'] ? 'form-input-error' : ''}`}
                  />
                  <FieldError message={errors['lead.name']} />
                </div>

                <div>
                  <label htmlFor="lead-roll" className="mb-1.5 block text-xs font-bold text-slate-700">
                    Roll Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lead-roll"
                    type="text"
                    placeholder="e.g., 23981A0401"
                    value={teamLead.rollNo}
                    onChange={(e) => updateLeadField('rollNo', e.target.value)}
                    className={`form-input uppercase ${errors['lead.rollNo'] ? 'form-input-error' : ''}`}
                  />
                  <FieldError message={errors['lead.rollNo']} />
                </div>

                <div>
                  <label htmlFor="lead-email" className="mb-1.5 block text-xs font-bold text-slate-700">
                    Email ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    placeholder="lead@college.edu"
                    value={teamLead.email}
                    onChange={(e) => updateLeadField('email', e.target.value)}
                    className={`form-input ${errors['lead.email'] ? 'form-input-error' : ''}`}
                  />
                  <FieldError message={errors['lead.email']} />
                </div>

                <div>
                  <label htmlFor="lead-phone" className="mb-1.5 block text-xs font-bold text-slate-700">
                    Phone / WhatsApp Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lead-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={teamLead.phone}
                    onChange={(e) => updateLeadField('phone', e.target.value)}
                    className={`form-input tabular-nums ${errors['lead.phone'] ? 'form-input-error' : ''}`}
                  />
                  <FieldError message={errors['lead.phone']} />
                </div>

                <div>
                  <label htmlFor="lead-year" className="mb-1.5 block text-xs font-bold text-slate-700">
                    Year of Study <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="lead-year"
                    value={teamLead.year}
                    onChange={(e) => updateLeadField('year', e.target.value)}
                    className={`form-input ${errors['lead.year'] ? 'form-input-error' : ''}`}
                  >
                    <option value="">Select year</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors['lead.year']} />
                </div>

                <div>
                  <label htmlFor="lead-college" className="mb-1.5 block text-xs font-bold text-slate-700">
                    College Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lead-college"
                    type="text"
                    placeholder="e.g., Raghu Engineering College"
                    value={teamLead.collegeName}
                    onChange={(e) => updateLeadField('collegeName', e.target.value)}
                    className={`form-input ${errors['lead.collegeName'] ? 'form-input-error' : ''}`}
                  />
                  <FieldError message={errors['lead.collegeName']} />
                </div>
              </div>
            </div>

            {/* Dynamic Teammates Section (Members 2 to N) */}
            {activeTeammateCount > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-navy">
                    Teammate Details ({activeTeammateCount}{' '}
                    {activeTeammateCount === 1 ? 'Additional Member' : 'Additional Members'})
                  </h2>
                  <span className="text-xs text-slate-500">All fields required</span>
                </div>

                {teammateSlots.slice(0, activeTeammateCount).map((member, slotIdx) => {
                  const memberNum = slotIdx + 2;
                  return (
                    <div
                      key={memberNum}
                      style={{ animationDelay: `${slotIdx * 60}ms` }}
                      className="animate-teammate-in rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition-colors duration-200 hover:border-[#0B2253]/25 sm:p-6"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-navy text-xs font-extrabold text-white">
                            {memberNum}
                          </span>
                          <h3 className="text-sm font-bold text-navy">Member {memberNum}</h3>
                        </div>

                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-navy-soft hover:text-navy">
                          <input
                            type="checkbox"
                            checked={member.sameCollege}
                            onChange={(e) =>
                              updateTeammateField(slotIdx, 'sameCollege', e.target.checked)
                            }
                            className="h-3.5 w-3.5 rounded border-slate-300 text-navy focus:ring-navy"
                          />
                          Same college as Team Lead
                        </label>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
                        <div>
                          <label
                            htmlFor={`m${memberNum}-name`}
                            className="mb-1.5 block text-xs font-bold text-slate-700"
                          >
                            Full Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            id={`m${memberNum}-name`}
                            type="text"
                            placeholder="Enter full name"
                            value={member.name}
                            onChange={(e) =>
                              updateTeammateField(slotIdx, 'name', e.target.value)
                            }
                            className={`form-input ${errors[`m${slotIdx}.name`] ? 'form-input-error' : ''}`}
                          />
                          <FieldError message={errors[`m${slotIdx}.name`]} />
                        </div>

                        <div>
                          <label
                            htmlFor={`m${memberNum}-phone`}
                            className="mb-1.5 block text-xs font-bold text-slate-700"
                          >
                            Phone Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            id={`m${memberNum}-phone`}
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="10-digit mobile number"
                            value={member.phone}
                            onChange={(e) =>
                              updateTeammateField(slotIdx, 'phone', e.target.value)
                            }
                            className={`form-input tabular-nums ${errors[`m${slotIdx}.phone`] ? 'form-input-error' : ''}`}
                          />
                          <FieldError message={errors[`m${slotIdx}.phone`]} />
                        </div>

                        <div>
                          <label
                            htmlFor={`m${memberNum}-email`}
                            className="mb-1.5 block text-xs font-bold text-slate-700"
                          >
                            Email ID <span className="text-red-500">*</span>
                          </label>
                          <input
                            id={`m${memberNum}-email`}
                            type="email"
                            placeholder="member@college.edu"
                            value={member.email}
                            onChange={(e) =>
                              updateTeammateField(slotIdx, 'email', e.target.value)
                            }
                            className={`form-input ${errors[`m${slotIdx}.email`] ? 'form-input-error' : ''}`}
                          />
                          <FieldError message={errors[`m${slotIdx}.email`]} />
                        </div>

                        <div>
                          <label
                            htmlFor={`m${memberNum}-year`}
                            className="mb-1.5 block text-xs font-bold text-slate-700"
                          >
                            Year of Study <span className="text-red-500">*</span>
                          </label>
                          <select
                            id={`m${memberNum}-year`}
                            value={member.year}
                            onChange={(e) =>
                              updateTeammateField(slotIdx, 'year', e.target.value)
                            }
                            className={`form-input ${errors[`m${slotIdx}.year`] ? 'form-input-error' : ''}`}
                          >
                            <option value="">Select year</option>
                            {YEARS.map((y) => (
                              <option key={y} value={y}>
                                {y}
                              </option>
                            ))}
                          </select>
                          <FieldError message={errors[`m${slotIdx}.year`]} />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`m${memberNum}-college`}
                            className="mb-1.5 block text-xs font-bold text-slate-700"
                          >
                            College Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            id={`m${memberNum}-college`}
                            type="text"
                            placeholder="Enter college name"
                            value={member.collegeName}
                            disabled={member.sameCollege}
                            onChange={(e) =>
                              updateTeammateField(slotIdx, 'collegeName', e.target.value)
                            }
                            className={`form-input ${
                              member.sameCollege ? 'cursor-not-allowed bg-slate-50 text-slate-600' : ''
                            } ${errors[`m${slotIdx}.collegeName`] ? 'form-input-error' : ''}`}
                          />
                          <FieldError message={errors[`m${slotIdx}.collegeName`]} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col-reverse items-stretch justify-between gap-3 pt-2 sm:flex-row sm:items-center">
              <p className="text-center text-xs text-slate-500 sm:text-left">
                Amount payable in Step 2:{' '}
                <strong className="font-extrabold text-navy">₹{REGISTRATION_FEE}</strong> per team
              </p>
              <RippleButtonShader
                type="submit"
                shader={NAVY_BUTTON_SHADER}
                borderRadius={16}
                disabled={
                  teamNameStatus === 'checking' ||
                  teamNameStatus === 'taken' ||
                  teamNameStatus === 'invalid'
                }
                className="group inline-flex items-center justify-center rounded-2xl border-0 bg-navy px-7 py-3.5 text-sm font-bold tracking-tight text-white shadow-[0_1px_1px_#0005,0_14px_26px_-12px_#7a4dff99,-26px_12px_24px_-18px_#19d3ff80,26px_12px_24px_-18px_#ff4d8d80] transition-[transform,filter,opacity] duration-200 ease-out [text-shadow:0_1px_3px_#000a] hover:[filter:brightness(1.08)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 active:opacity-100 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 sm:text-base"
              >
                <span className="inline-flex items-center gap-2">
                  {teamNameStatus === 'checking' ? (
                    <>
                      <Loader2 className="h-[18px] w-[18px] animate-spin" />
                      Checking Team Name...
                    </>
                  ) : (
                    <>
                      Proceed to Payment
                      <ArrowRight className="h-[18px] w-[18px] motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
                    </>
                  )}
                </span>
              </RippleButtonShader>
            </div>
          </form>
        )}

        {/* STEP 2: UPI PAYMENT & VERIFICATION */}
        {step === 2 && (
          <form
            key="step-2"
            onSubmit={handleSubmitRegistration}
            noValidate
            className="animate-step-forward space-y-3 sm:space-y-5"
          >
            {/* Mini Summary Bar */}
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-card sm:px-5 sm:py-4">
              {/* Row 1 (mobile): Team ID + Edit Details */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 sm:hidden">
                <div>
                  <span className="mb-1.5 block text-[10px] font-bold uppercase leading-none tracking-wider text-slate-500">
                    Team ID
                  </span>
                  <span className="inline-flex h-7 items-center rounded-md bg-navy px-2.5 font-mono text-xs font-extrabold tracking-wide text-gold">
                    {reservedTeamId || 'Assigning…'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStepDirection('back');
                    setStep(1);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-canvas px-3 text-xs font-bold text-navy transition-colors hover:bg-slate-100"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Edit Details
                </button>
              </div>

              {/* Main aligned row (mobile row 2 + full desktop row) */}
              <div className="flex items-center justify-between gap-4 pt-3 sm:pt-0">
                <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-start gap-x-4 sm:flex sm:w-auto sm:flex-wrap sm:items-start sm:gap-x-7 sm:gap-y-2">
                  <div className="hidden sm:block">
                    <span className="mb-1.5 block text-[10px] font-bold uppercase leading-none tracking-wider text-slate-500">
                      Team ID
                    </span>
                    <span className="inline-flex h-7 items-center rounded-md bg-navy px-2.5 font-mono text-xs font-extrabold tracking-wide text-gold sm:text-sm">
                      {reservedTeamId || 'Assigning…'}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <span className="mb-1.5 block text-[10px] font-bold uppercase leading-none tracking-wider text-slate-500">
                      Team Name
                    </span>
                    <div className="flex h-7 items-center">
                      <span className="truncate text-xs font-bold text-navy sm:text-sm">
                        {cleanTeamName(teamName)}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <span className="mb-1.5 block text-[10px] font-bold uppercase leading-none tracking-wider text-slate-500">
                      Members
                    </span>
                    <div className="flex h-7 items-center gap-1.5">
                      <span className="text-xs font-bold text-navy sm:text-sm">
                        {totalMembers}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMembers((v) => !v)}
                        aria-expanded={showMembers}
                        className="text-[11px] font-bold text-[#1D4ED8] underline decoration-[#1D4ED8]/40 underline-offset-2 transition-colors hover:text-navy"
                      >
                        {showMembers ? '(Hide)' : '(View)'}
                      </button>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <span className="mb-1.5 block text-[10px] font-bold uppercase leading-none tracking-wider text-slate-500">
                      Fee
                    </span>
                    <span className="inline-flex h-7 items-center rounded-md bg-gold-soft px-2.5 text-xs font-extrabold text-navy ring-1 ring-gold-border/60 sm:text-sm">
                      ₹{REGISTRATION_FEE}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStepDirection('back');
                    setStep(1);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hidden h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-canvas px-3.5 text-xs font-bold text-navy transition-colors hover:bg-slate-100 sm:inline-flex"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Edit Details
                </button>
              </div>

              {/* Expandable team roster */}
              {showMembers && (
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-canvas">
                    <li className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <span className="min-w-0 truncate font-bold text-navy">
                        {teamLead.name.trim() ||
                          (isDevPaymentPreview() ? 'Preview Lead' : '—')}
                      </span>
                      <span className="shrink-0 rounded bg-gold-soft px-1.5 py-0.5 text-[10px] font-extrabold text-gold-dark">
                        Team Lead
                      </span>
                    </li>
                    {teammateSlots.slice(0, activeTeammateCount).map((m, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <span className="min-w-0 truncate font-semibold text-slate-800">
                          {m.name.trim() ||
                            (isDevPaymentPreview() ? `Preview Member ${idx + 2}` : '—')}
                        </span>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                          Member {idx + 2}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:gap-6 lg:grid-cols-2">
              {/* UPI Payment Box */}
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-card sm:p-6">
                <div className="mb-3 flex items-center gap-2.5 sm:mb-4">
                  <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-soft text-navy">
                    <Smartphone className="h-[18px] w-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold leading-tight text-navy">
                      Scan &amp; Pay via UPI
                    </h2>
                    <p className="text-xs text-slate-500">
                      GPay, PhonePe, Paytm, BHIM, or any UPI app
                    </p>
                  </div>
                </div>

                {/* Copy-pasteable payment note right above QR */}
                <div className="mb-3 rounded-xl border border-gold-border bg-gold-soft/75 px-3 py-2 text-[11px] leading-snug text-amber-950">
                  <p>
                    <strong className="text-navy">Important:</strong> Paste this in the{' '}
                    <strong>payment message / note</strong> before paying:
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-navy/15 bg-white px-2.5 py-1.5">
                    <code className="min-w-0 select-all truncate font-mono text-xs font-extrabold text-navy">
                      {paymentNote || 'Team ID: Team Name'}
                    </code>
                    {paymentNote && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyText(paymentNote);
                          if (ok) {
                            setCopiedNote(true);
                            setTimeout(() => setCopiedNote(false), 1800);
                          }
                          setToast({
                            type: ok ? 'success' : 'info',
                            message: ok
                              ? `Copied note: ${paymentNote}`
                              : `Long-press to copy: ${paymentNote}`,
                          });
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-navy-hover active:scale-95"
                      >
                        {copiedNote ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-300" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Compact high-contrast QR container (dynamic default + static fallback) */}
                <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-canvas px-3 py-3 sm:p-4">
                  <div className="w-full max-w-[248px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <img
                      src={activeQrSrc}
                      alt={
                        showingDynamicQr
                          ? 'Dynamic UPI Payment QR Code'
                          : 'Official PhonePe UPI Payment QR Code'
                      }
                      width="248"
                      height="248"
                      loading="eager"
                      fetchPriority="high"
                      className="block aspect-square w-full object-contain"
                    />
                  </div>

                  {UPI_ID && (
                    <button
                      type="button"
                      onClick={() => setUseStaticQr((v) => !v)}
                      className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                        showingDynamicQr
                          ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                          : 'border border-slate-200 bg-white text-navy hover:bg-slate-50'
                      }`}
                    >
                      {showingDynamicQr ? (
                        <>Error? Try this (Static QR) →</>
                      ) : (
                        <>← Switch back to Dynamic QR</>
                      )}
                    </button>
                  )}

                  <div className="mt-2.5 flex w-full flex-wrap items-center justify-between gap-2 px-1">
                    {UPI_PAYEE_NAME ? (
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          Account Name
                        </p>
                        <p className="truncate text-xs font-extrabold text-navy sm:text-sm">
                          {UPI_PAYEE_NAME}
                        </p>
                      </div>
                    ) : (
                      <span />
                    )}
                    <p className="shrink-0 rounded-full bg-gold-soft px-2.5 py-1 text-xs font-extrabold text-gold-dark ring-1 ring-gold-border/70">
                      Exact: ₹{REGISTRATION_FEE}
                    </p>
                  </div>

                  {UPI_ID && (
                    <div className="mt-2 w-full border-t border-slate-200/80 pt-2 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        UPI ID
                      </p>
                      <p className="mt-0.5 select-all font-mono text-xs font-bold text-navy sm:text-sm">
                        {UPI_ID}
                      </p>
                    </div>
                  )}
                </div>

                <div className={`mt-3 grid gap-2 ${UPI_ID ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {UPI_ID && (
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-navy transition-colors hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy UPI ID
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-navy transition-colors hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download QR
                  </button>

                  {UPI_ID && (
                    <a
                      href={upiIntentUrl}
                      className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-navy-hover sm:text-sm"
                    >
                      <ExternalLink className="h-4 w-4 text-gold" />
                      Open UPI App (Pay ₹{REGISTRATION_FEE})
                    </a>
                  )}
                </div>

                <ul className="mt-3 space-y-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-600">
                  <li>
                    <strong className="text-navy">Same phone?</strong> Tap <em>Download QR</em> → open
                    PhonePe / GPay / Paytm → <em>Scan → Gallery</em>.
                  </li>
                  <li>
                    <strong className="text-navy">Single transfer:</strong> Pay exact{' '}
                    <strong>₹{REGISTRATION_FEE}</strong> (do not split the payment).
                  </li>
                  <li>
                    <strong className="text-navy">Receipt:</strong> Screenshot the transfer details
                    showing the <strong>amount</strong> and <strong>12-digit UTR</strong>.
                  </li>
                </ul>
              </div>

              {/* Payment Proof Upload & UTR */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
                <div className="space-y-5">
                  <div className="flex items-center gap-2.5">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-gold-dark">
                      <ShieldCheck className="h-[18px] w-[18px]" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-navy">Upload Payment Proof</h2>
                      <p className="text-xs text-slate-500">
                        Verified by our organizing team before stall confirmation
                      </p>
                    </div>
                  </div>

                  {/* Screenshot Upload Dropzone */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Payment Screenshot <span className="text-red-500">*</span>
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => processSelectedFile(e.target.files?.[0])}
                    />

                    {screenshotPreview ? (
                      <div
                        key={screenshotPreview}
                        className="animate-pop-bounce overflow-hidden rounded-2xl border border-slate-200 bg-canvas"
                      >
                        <div className="relative flex max-h-52 items-center justify-center bg-slate-100 p-2">
                          <img
                            src={screenshotPreview}
                            alt="Uploaded payment screenshot preview"
                            className="max-h-48 rounded-lg object-contain"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3.5 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-800">
                              {screenshotFile?.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {((screenshotFile?.size || 0) / 1024).toFixed(0)} KB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-canvas px-3 py-1.5 text-xs font-bold text-navy hover:bg-slate-100"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Change Image
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        key={errors.screenshot ? `ss-err-${shakeNonce}` : 'ss-ok'}
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                          isDragging
                            ? 'border-navy bg-navy-soft'
                            : errors.screenshot
                              ? 'animate-shake border-red-300 bg-red-50/40'
                              : 'border-slate-300 bg-canvas hover:border-navy/50 hover:bg-navy-soft/40'
                        }`}
                      >
                        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-navy shadow-sm ring-1 ring-slate-200">
                          <ImagePlus className="h-6 w-6" />
                        </div>
                        <p className="mt-3 text-sm font-bold text-navy">
                          Tap to upload or drag &amp; drop
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          JPG, PNG, or WebP • Max 2 MB
                        </p>
                      </button>
                    )}
                    <FieldError message={errors.screenshot} />
                  </div>

                  {/* UTR Number */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="utr" className="text-xs font-bold text-slate-700">
                        UTR / UPI Ref / Transaction Number <span className="text-red-500">*</span>
                      </label>
                      <span
                        className={`tabular-nums text-xs font-bold ${
                          transactionId.length === 12 ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        {transactionId.length}/12
                      </span>
                    </div>
                    <input
                      key={errors.transactionId ? `utr-err-${shakeNonce}` : 'utr-ok'}
                      id="utr"
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      placeholder="Enter 12-digit numeric UTR"
                      value={transactionId}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                        setTransactionId(digits);
                        clearError('transactionId');
                        setSubmitError('');
                      }}
                      className={`form-input font-mono tabular-nums tracking-wider ${
                        errors.transactionId ? 'form-input-error animate-shake' : ''
                      }`}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Enter the 12-digit number shown on your payment receipt.
                    </p>
                    <FieldError message={errors.transactionId} />
                  </div>

                  {submitError && submitErrorField === 'teamName' ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        <div className="space-y-2">
                          <p className="text-sm font-extrabold text-red-700">
                            Team name already taken — Do not pay again
                          </p>
                          <p className="leading-relaxed text-amber-900">{submitError}</p>
                          <button
                            type="button"
                            onClick={handleChangeTeamNameFromConflict}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-navy-hover"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Change Team Name
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : submitError ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  ) : null}
                </div>

                <RippleButtonShader
                  type="submit"
                  shader={NAVY_BUTTON_SHADER}
                  borderRadius={16}
                  disabled={isSubmitting}
                  className="group mt-6 inline-flex w-full items-center justify-center rounded-2xl border-0 bg-navy px-6 py-4 text-sm font-bold tracking-tight text-white shadow-[0_1px_1px_#0005,0_14px_26px_-12px_#7a4dff99,-26px_12px_24px_-18px_#19d3ff80,26px_12px_24px_-18px_#ff4d8d80] transition-[transform,filter,opacity] duration-200 ease-out [text-shadow:0_1px_3px_#000a] hover:[filter:brightness(1.08)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 active:opacity-100 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-70 sm:text-base"
                >
                  <span className="inline-flex items-center gap-2">
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Submitting Registration...
                      </>
                    ) : (
                      <>
                        Submit Registration
                        <CheckCircle2 className="h-5 w-5 text-gold" />
                      </>
                    )}
                  </span>
                </RippleButtonShader>
              </div>
            </div>
          </form>
        )}

        {/* STEP 3: CONFIRMATION SCREEN */}
        {step === 3 && submittedRecord && (
          <div className="mx-auto max-w-2xl animate-fade-up">
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
              <div
                onClick={() =>
                  confettiRef.current?.fire({
                    particleCount: 55,
                    spread: 90,
                    origin: { x: 0.5, y: 0.6 },
                  })
                }
                className="relative overflow-hidden bg-gradient-to-br from-[#06122B] via-[#0B2253] to-[#16367A] px-4 py-6 text-center text-white sm:px-8 sm:py-9"
              >
                <Meteors number={24} className="z-0" />
                {/* Soft center radial scrim keeps text crisp when meteors pass behind */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_at_center,rgba(6,18,43,0.68)_0%,rgba(6,18,43,0.22)_62%,transparent_100%)]"
                />
                <Confetti
                  ref={confettiRef}
                  colors={['#F59E0B', '#FDE68A', '#A78BFA', '#EC4899', '#10B981', '#38BDF8', '#FFFFFF']}
                  className="absolute inset-0 z-10 h-full w-full"
                />
                <div className="relative z-20">
                  <div className="animate-pop-bounce mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg ring-4 ring-emerald-400/30 sm:h-14 sm:w-14">
                    <Check className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={3} />
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FEF3C7] px-3 py-1 text-[11px] font-extrabold text-[#92400E] shadow-sm sm:px-3.5 sm:text-xs">
                    Registration Submitted • Under Verification
                  </span>
                  <h1 className="mt-2.5 text-xl font-extrabold leading-tight text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] sm:text-2xl">
                    You&apos;re Registered for Expo 2.0!
                  </h1>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-200 [text-shadow:0_1px_6px_rgba(0,0,0,0.4)] sm:text-sm">
                    Save your Team ID and UTR number below. Our team will verify your payment screenshot shortly.
                  </p>
                </div>
              </div>

              <div className="p-4 sm:p-7">
                {submittedRecord.teamId && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-border bg-gold-soft/70 px-4 py-3 sm:mb-4">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gold-dark sm:text-[11px]">
                        Your Unique Team ID
                      </p>
                      <p className="mt-0.5 font-mono text-lg font-extrabold tracking-wide text-navy sm:text-xl">
                        {submittedRecord.teamId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyText(submittedRecord.teamId);
                        setToast({
                          type: ok ? 'success' : 'info',
                          message: ok
                            ? `Copied Team ID: ${submittedRecord.teamId}`
                            : `Long-press to copy: ${submittedRecord.teamId}`,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-3 py-2 text-xs font-bold text-navy shadow-sm transition-colors hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy ID
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-2xl border border-slate-200 bg-canvas p-3.5 sm:gap-4 sm:p-5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                      Team Name
                    </p>
                    <p className="mt-0.5 truncate text-sm font-extrabold text-navy sm:text-base">
                      {submittedRecord.teamName}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                      UTR Number
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-extrabold tabular-nums text-navy sm:text-base">
                      {submittedRecord.transactionId}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                      Amount Paid
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800 sm:text-sm">
                      ₹{submittedRecord.amountPaid} ({submittedRecord.totalMembers}{' '}
                      {submittedRecord.totalMembers === 1 ? 'Member' : 'Members'})
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                      Submitted At (IST)
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800 sm:text-sm">
                      {formatIST(submittedRecord.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 sm:mt-5">
                  <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-xs">
                    Team Roster
                  </h2>
                  <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3.5 py-2.5 sm:px-4 sm:py-3">
                      <div>
                        <p className="text-sm font-bold text-navy">
                          {submittedRecord.teamLead?.name}{' '}
                          <span className="ml-1 rounded bg-gold-soft px-1.5 py-0.5 text-[10px] font-extrabold text-gold-dark">
                            Team Lead
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {submittedRecord.teamLead?.collegeName}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-600">
                        {submittedRecord.teamLead?.rollNo}
                      </span>
                    </li>

                    {submittedRecord.teammates?.map((member, idx) => (
                      <li
                        key={`${member.email}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3.5 py-2.5 sm:px-4 sm:py-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-800">{member.name}</p>
                          <p className="text-xs text-slate-500">{member.collegeName}</p>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">{member.year}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 space-y-2.5 sm:mt-6 sm:space-y-3">
                  <Link
                    to={isDevConfirmedPreview() ? '/join?preview=1' : '/join'}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#15803D] sm:py-3.5 sm:text-base"
                  >
                    <MessageCircle className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
                    Step 3: Join WhatsApp Group
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <Link
                      to="/"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-navy-hover sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      Event Home
                    </Link>
                    <button
                      type="button"
                      onClick={resetForNewTeam}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-navy transition-colors hover:bg-slate-50 sm:px-5 sm:py-3 sm:text-sm"
                    >
                      Another Team
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
