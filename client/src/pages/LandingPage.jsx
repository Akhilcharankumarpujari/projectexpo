import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bot,
  CalendarDays,
  Cpu,
  Globe,
  Handshake,
  IdCard,
  IndianRupee,
  Laptop,
  Lightbulb,
  Menu,
  MonitorPlay,
  Shield,
  Sparkles,
  Tag,
  Trophy,
  UserCheck,
  Users,
  Wrench,
  X,
  BrainCircuit,
} from 'lucide-react';
import { ExpoTitle } from '../components/BrandMark';
import { CountdownTimer } from '../components/CountdownTimer';
import { GalleryMarquee } from '../components/GalleryMarquee';
import { Footer } from '../components/Footer';
import { useScrollReveal, useCountUp } from '../hooks/useReveal';
import {
  EVENT_DATE_DISPLAY,
  ORIGINAL_FEE,
  REGISTRATION_FEE,
} from '../config/env';

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Requirements', href: '#requirements' },
  { label: 'Gallery', href: '#gallery' },
];

const LOGOS = [
  {
    src: '/logos/silver-jubilee.png',
    alt: '25 Years Silver Jubilee - Raghu Engineering College',
    label: '25 Years Silver Jubilee',
    sizeClass: 'h-12 sm:h-20',
  },
  {
    src: '/logos/rec-crest.png',
    alt: 'Raghu Engineering College Crest',
    label: 'REC Crest',
    sizeClass: 'h-12 sm:h-[76px]',
  },
  {
    src: '/logos/scope-iot.png',
    alt: 'RAGHU SCOPE IoT',
    label: 'RAGHU SCOPE IoT',
    sizeClass: 'h-12 sm:h-20',
  },
];

const FEATURES = [
  {
    icon: Trophy,
    title: 'Cash Prizes from ₹20,000 Pool',
    description:
      'Top-performing teams across hardware and software tracks compete for exciting cash awards, trophies, and winner citations.',
    accent: 'bg-gold-soft text-gold-dark',
  },
  {
    icon: UserCheck,
    title: 'Industry & Faculty Jury',
    description:
      'Present directly to experienced engineers, startup mentors, and senior faculty who score innovation, feasibility, and execution.',
    accent: 'bg-navy-soft text-navy',
  },
  {
    icon: Wrench,
    title: 'Hardware & Software Stalls',
    description:
      'Dedicated exhibition tables equipped with power supply and display space so your team can set up cleanly and run live demos.',
    accent: 'bg-sky-50 text-sky-700',
  },
  {
    icon: Award,
    title: 'Certificates for All Participants',
    description:
      'Every participating student receives an official Mega Project Expo 2.0 participation certificate recognized for academic portfolios.',
    accent: 'bg-emerald-50 text-emerald-700',
  },
  {
    icon: Handshake,
    title: 'Networking & Mentorship',
    description:
      'Connect with fellow builders from multiple colleges, faculty guides, and industry guests for project feedback and collaboration.',
    accent: 'bg-indigo-50 text-indigo-700',
  },
  {
    icon: MonitorPlay,
    title: 'Live Working Demos',
    description:
      'No slide-only pitches—showcase tangible engineering through real-time hardware prototypes, live apps, and interactive models.',
    accent: 'bg-amber-50 text-amber-700',
  },
];

const TRACKS = [
  {
    id: 'iot',
    label: 'IoT & Embedded Systems',
    icon: Cpu,
    summary:
      'Connected sensors, ESP32/STM32/Arduino systems, smart agriculture, industrial telemetry, and home or campus automation.',
  },
  {
    id: 'ai',
    label: 'AI/ML & Data Science',
    icon: BrainCircuit,
    summary:
      'Computer vision, NLP assistants, predictive analytics, edge AI inference, healthcare diagnostics, and intelligent automation.',
  },
  {
    id: 'web',
    label: 'Web & Mobile Apps',
    icon: Laptop,
    summary:
      'Full-stack SaaS tools, campus platforms, cross-platform mobile apps, accessibility tools, and real-time collaborative systems.',
  },
  {
    id: 'robotics',
    label: 'Robotics & Drones',
    icon: Bot,
    summary:
      'Autonomous rovers, robotic arms, UAV/quadcopter systems, assistive mechatronics, and line-following or rescue bots.',
  },
  {
    id: 'cyber',
    label: 'Cybersecurity & Cloud',
    icon: Shield,
    summary:
      'Threat detection, zero-trust architectures, DevSecOps automation, privacy-preserving systems, and resilient cloud-native deployments.',
  },
  {
    id: 'open',
    label: 'Open Innovation',
    icon: Lightbulb,
    summary:
      'Clean energy, sustainability, assistive biotech, agri-tech, or any interdisciplinary engineering breakthrough outside standard tracks.',
  },
];

const REQUIREMENTS = [
  {
    icon: Users,
    title: 'Team Size: 1–4 Members',
    description:
      'Participate solo or form a team of up to 4 students. Cross-year and cross-department teams are warmly encouraged.',
  },
  {
    icon: MonitorPlay,
    title: 'Working Prototype Required',
    description:
      'Teams must demonstrate a functional hardware prototype, live software product, or working hybrid system during jury evaluation.',
  },
  {
    icon: IdCard,
    title: 'Valid College ID Mandate',
    description:
      'Every team member must carry a valid physical College ID card for check-in, stall allocation, and certificate verification.',
  },
  {
    icon: Globe,
    title: 'Inter-College Eligibility',
    description:
      'Open to undergraduate and postgraduate engineering & technology students from Raghu Engineering College and all other colleges.',
  },
  {
    icon: IndianRupee,
    title: `Registration Fee: ₹${REGISTRATION_FEE} / Team`,
    description: `Early Bird flat fee of ₹${REGISTRATION_FEE} per team (regular ₹${ORIGINAL_FEE}). Covers stall allocation, jury review, and certificates for all members.`,
  },
];

function ImpactStats() {
  const [ref, inView] = useScrollReveal({ threshold: 0.2 });
  const teams = useCountUp(75, inView, 1100);
  const students = useCountUp(250, inView, 1300);
  const prizePool = useCountUp(20000, inView, 1400);

  const stats = [
    {
      value: `${teams}`,
      label: 'Teams Participated',
      sublabel: 'In Mega Project Expo 1.0',
      icon: Users,
    },
    {
      value: `${students}+`,
      label: 'Student Innovators',
      sublabel: 'Across engineering disciplines',
      icon: Sparkles,
    },
    {
      value: `₹${prizePool.toLocaleString('en-IN')}`,
      label: 'Total Prize Pool',
      sublabel: 'Cash awards & winner trophies',
      icon: Trophy,
    },
  ];

  return (
    <section
      ref={ref}
      className={`reveal relative z-10 mx-auto -mt-10 max-w-5xl px-4 sm:px-6 ${
        inView ? 'is-visible' : ''
      }`}
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="mb-5 flex items-center justify-center gap-2 text-center">
          <span className="h-px w-8 bg-slate-200" />
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Project Expo 1.0 Impact
          </span>
          <span className="h-px w-8 bg-slate-200" />
        </div>
        <div className="grid grid-cols-1 gap-0 divide-y divide-slate-100 sm:grid-cols-3 sm:gap-6 sm:divide-x sm:divide-y-0">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="flex flex-col items-center py-4 text-center first:pt-0 last:pb-0 sm:px-4 sm:py-0"
              >
                <div className="mb-2.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-soft text-navy">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="tabular-nums text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-800">{stat.label}</p>
                <p className="mt-0.5 text-xs text-slate-500">{stat.sublabel}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FeatureCard({ feature, index }) {
  const [ref, inView] = useScrollReveal({ threshold: 0.12 });
  const Icon = feature.icon;

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${(index % 3) * 80}ms` }}
      className={`reveal group rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-[#0B2253]/30 hover:shadow-card-hover ${
        inView ? 'is-visible' : ''
      }`}
    >
      <div
        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${feature.accent}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-base font-bold text-navy">{feature.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.description}</p>
    </div>
  );
}

function RequirementCard({ item, index }) {
  const [ref, inView] = useScrollReveal({ threshold: 0.12 });
  const Icon = item.icon;

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${(index % 3) * 75}ms` }}
      className={`reveal flex flex-col rounded-2xl border border-slate-200 bg-canvas p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#0B2253]/30 hover:bg-white hover:shadow-card-hover ${
        inView ? 'is-visible' : ''
      }`}
    >
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-navy shadow-sm ring-1 ring-slate-200 transition-transform duration-300 group-hover:scale-105">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-base font-bold text-navy">{item.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
    </div>
  );
}

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTrackId, setActiveTrackId] = useState('iot');
  const [tracksRef, tracksInView] = useScrollReveal({ threshold: 0.15 });
  const [reqCtaRef, reqCtaInView] = useScrollReveal({ threshold: 0.15 });
  const activeTrack = TRACKS.find((t) => t.id === activeTrackId) || TRACKS[0];
  const ActiveTrackIcon = activeTrack.icon;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-[72px] sm:px-6">
          <a href="#top" className="flex items-center gap-2.5">
            <img
              src="/logos/rec-crest.png"
              alt="REC"
              className="hidden h-10 w-10 object-contain sm:block"
            />
            <ExpoTitle size="compact" className="text-sm sm:text-base" />
          </a>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-semibold text-slate-600 transition-colors hover:text-navy"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/register"
              className="btn-shimmer btn-cta-glow inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-navy-hover"
            >
              <span className="relative z-10 inline-flex items-center gap-1.5">
                Register Now
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:hidden">
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-navy"
                >
                  {link.label}
                </a>
              ))}
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3 text-sm font-bold text-white hover:bg-navy-hover"
              >
                Register Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="hero-grid-bg relative overflow-hidden border-b border-slate-200/80 pb-16 pt-4 sm:pb-24 sm:pt-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-b from-gold-soft/70 via-navy-soft/50 to-transparent blur-3xl"
          />

          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
            {/* Official Logo Strip (matching event poster) */}
            <div className="mx-auto mb-4 inline-flex flex-nowrap items-center justify-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-card sm:mb-7 sm:gap-0 sm:px-7 sm:py-4">
              {LOGOS.map((logo, idx) => (
                <div
                  key={logo.label}
                  className={`flex items-center justify-center ${
                    idx > 0
                      ? 'sm:border-l sm:border-[#7C3AED]/30 sm:pl-6'
                      : ''
                  } ${idx < LOGOS.length - 1 ? 'sm:pr-6' : ''}`}
                >
                  <img
                    src={logo.src}
                    alt={logo.alt}
                    className={`${logo.sizeClass} w-auto object-contain transition-transform duration-200 hover:scale-105`}
                  />
                </div>
              ))}
            </div>

            <p className="text-balance text-[11px] font-extrabold uppercase leading-snug tracking-[0.12em] text-navy/80 [word-spacing:0.18em] sm:text-sm sm:tracking-[0.16em] sm:[word-spacing:0.22em]">
              Raghu Engineering College Presents
            </p>

            <div className="mt-3">
              <ExpoTitle size="hero" />
            </div>

            <p className="mt-3 text-sm font-semibold tracking-[0.14em] text-slate-600 sm:text-base">
              Innovate • Build • Inspire
            </p>

            {/* Date Pill (matching poster style) */}
            <div className="mt-4 flex justify-center sm:mt-6">
              <span className="inline-flex items-center gap-3 rounded-full border-2 border-navy bg-white px-5 py-2 text-sm font-extrabold tracking-wide text-navy shadow-sm sm:text-base">
                <CalendarDays className="h-5 w-5 text-[#6D28D9]" />
                <span className="h-4 w-px bg-navy/30" />
                <span className="uppercase">{EVENT_DATE_DISPLAY}</span>
              </span>
            </div>

            {/* Highlighted Early Bird Offer Banner (inspired by event poster) */}
            <div className="mx-auto mt-5 max-w-lg sm:mt-7">
              <div className="relative inline-flex flex-col items-center">
                {/* Purple Ribbon Top Badge */}
                <div className="relative z-10 -mb-2.5 inline-flex -rotate-1 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#6D28D9] px-5 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-white shadow-md sm:text-sm">
                  <Sparkles className="h-3.5 w-3.5 text-gold-soft" />
                  Early Bird Offer
                  <Sparkles className="h-3.5 w-3.5 text-gold-soft" />
                </div>

                {/* Golden Ticket + Struck Normal Price (always side-by-side on mobile) */}
                <div className="flex flex-nowrap items-stretch justify-center gap-2 sm:gap-4">
                  <div className="relative flex shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-xl border-2 border-[#D97706] bg-gradient-to-br from-[#FDE68A] via-[#FBBF24] to-[#F59E0B] px-4 py-2.5 shadow-lg ring-4 ring-gold-soft/80 min-[400px]:px-6 sm:gap-2 sm:px-7 sm:py-3">
                    <span
                      aria-hidden="true"
                      className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-r-2 border-[#D97706] bg-canvas sm:-left-2.5 sm:h-5 sm:w-5"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-l-2 border-[#D97706] bg-canvas sm:-right-2.5 sm:h-5 sm:w-5"
                    />
                    <span className="tabular-nums text-[26px] font-extrabold leading-none tracking-tight text-[#4C1D95] drop-shadow-sm min-[400px]:text-3xl sm:text-4xl">
                      ₹{REGISTRATION_FEE}
                    </span>
                    <span className="whitespace-nowrap rounded-md bg-white/80 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-navy min-[400px]:px-2 min-[400px]:text-[10px]">
                      Per Team
                    </span>
                  </div>

                  {ORIGINAL_FEE > REGISTRATION_FEE && (
                    <div className="flex shrink-0 flex-col items-center justify-center rounded-xl border border-[#7C3AED]/35 bg-white px-2.5 py-2 text-center shadow-sm min-[400px]:px-3.5 sm:items-start sm:px-4 sm:text-left">
                      <span className="whitespace-nowrap text-[9px] font-extrabold uppercase tracking-[0.08em] text-slate-500 min-[400px]:text-[10px] min-[400px]:tracking-[0.12em]">
                        Normal Price
                      </span>
                      <span className="tabular-nums text-base font-extrabold leading-tight text-slate-400 line-through decoration-red-500 decoration-2 min-[400px]:text-lg">
                        ₹{ORIGINAL_FEE}
                      </span>
                    </div>
                  )}
                </div>

                {ORIGINAL_FEE > REGISTRATION_FEE && (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gold-soft px-3 py-1 text-[11px] font-extrabold text-gold-dark ring-1 ring-gold-border/80 sm:px-3.5 sm:text-xs">
                    <Tag className="h-3.5 w-3.5" />
                    Save ₹{ORIGINAL_FEE - REGISTRATION_FEE} per team • Limited Early Bird Slots!
                  </p>
                )}
              </div>
            </div>

            {/* Live IST Countdown Timer */}
            <CountdownTimer />

            {/* Primary CTA */}
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:mt-8 sm:flex-row">
              <Link
                to="/register"
                className="btn-shimmer btn-cta-glow group inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-navy px-8 py-4 text-base font-bold text-white shadow-navy transition-all duration-200 hover:-translate-y-0.5 hover:bg-navy-hover sm:w-auto"
              >
                <span className="relative z-10 inline-flex items-center gap-2.5">
                  Register Your Team
                  <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </Link>
              <a
                href="#requirements"
                className="inline-flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-navy shadow-sm transition-colors hover:border-navy/30 hover:bg-slate-50 sm:w-auto"
              >
                View Guidelines
              </a>
            </div>
          </div>
        </section>

        {/* Impact Stats */}
        <ImpactStats />

        {/* Features & Interactive Innovation Tracks */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-navy-soft px-3.5 py-1 text-xs font-bold uppercase tracking-[0.15em] text-navy">
              Why Participate
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Event Highlights &amp; Features
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Built for engineering makers who want real feedback, live visibility, and a memorable
              expo experience.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <FeatureCard key={feature.title} feature={feature} index={index} />
            ))}
          </div>

          {/* Interactive Innovation Tracks */}
          <div
            ref={tracksRef}
            className={`reveal mt-10 rounded-3xl border border-slate-200 bg-white p-5 shadow-card transition-all duration-300 hover:border-[#0B2253]/25 sm:mt-14 sm:p-8 ${
              tracksInView ? 'is-visible' : ''
            }`}
          >
            <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-dark">
                  Explore Domains
                </span>
                <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
                  Innovation Tracks
                </h3>
              </div>
              <p className="text-xs font-medium text-slate-500">
                Select a track to view project focus areas
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {TRACKS.map((track) => {
                const Icon = track.icon;
                const isActive = track.id === activeTrackId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setActiveTrackId(track.id)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all ${
                      isActive
                        ? 'border-navy bg-navy text-white shadow-sm'
                        : 'border-slate-200 bg-canvas text-slate-700 hover:border-navy/30 hover:bg-white hover:text-navy'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? 'text-gold' : 'text-navy/70'}`} />
                    {track.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-canvas p-5 sm:flex-row sm:items-center">
              <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-dark">
                <ActiveTrackIcon className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-base font-bold text-navy">{activeTrack.label}</h4>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{activeTrack.summary}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Requirements & Guidelines */}
        <section
          id="requirements"
          className="border-y border-slate-200/80 bg-white py-14 sm:py-20 lg:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full bg-gold-soft px-3.5 py-1 text-xs font-bold uppercase tracking-[0.15em] text-gold-dark">
                Before You Register
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                Participation Requirements &amp; Guidelines
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Review these quick essentials so your team arrives expo-ready on {EVENT_DATE_DISPLAY}.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
              {REQUIREMENTS.map((item, index) => (
                <RequirementCard key={item.title} item={item} index={index} />
              ))}

              {/* Ready CTA Card */}
              <div
                ref={reqCtaRef}
                style={{ transitionDelay: '150ms' }}
                className={`reveal flex flex-col justify-between rounded-2xl bg-navy p-6 text-white shadow-navy transition-all duration-300 hover:-translate-y-1 ${
                  reqCtaInView ? 'is-visible' : ''
                }`}
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-gold">
                    <Sparkles className="h-3.5 w-3.5" />
                    Early Bird Open
                  </span>
                  <h3 className="mt-4 text-xl font-extrabold">Ready to Showcase?</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Complete your team registration in two quick steps with instant UPI payment
                    verification.
                  </p>
                </div>
                <Link
                  to="/register"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-extrabold text-navy transition-colors hover:bg-gold-hover hover:text-white"
                >
                  Register Your Team
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Project Expo 1.0 Photo Gallery */}
        <section id="gallery" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-navy-soft px-3.5 py-1 text-xs font-bold uppercase tracking-[0.15em] text-navy">
              Throwback Moments
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Project Expo 1.0 Photo Gallery
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Highlights from last year&apos;s edition featuring 75 teams and 250+ student innovators.
            </p>
          </div>

          <div className="mt-8 sm:mt-10">
            <GalleryMarquee />
          </div>
        </section>

        {/* Bottom CTA Strip */}
        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
          <div className="overflow-hidden rounded-3xl border border-navy/10 bg-navy px-6 py-10 text-center text-white shadow-navy sm:px-12 sm:py-12">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-gold">
              {EVENT_DATE_DISPLAY} • Raghu Engineering College
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-4 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-white shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold-soft" />
              Limited Early Bird Offer
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
              Lock Your Slot for{' '}
              <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
                <span className="text-gold">₹{REGISTRATION_FEE}</span>
                {ORIGINAL_FEE > REGISTRATION_FEE && (
                  <span className="text-lg font-bold text-slate-400 line-through decoration-red-400 sm:text-2xl">
                    ₹{ORIGINAL_FEE}
                  </span>
                )}
              </span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              Bring your working prototype, meet industry mentors, and compete for the ₹20,000 prize
              pool at Mega Project Expo 2.0.
            </p>
            <Link
              to="/register"
              className="mt-7 inline-flex items-center gap-2 rounded-2xl bg-gold px-8 py-4 text-base font-extrabold text-navy shadow-sm transition-all hover:-translate-y-0.5 hover:bg-gold-hover hover:text-white"
            >
              Register Your Team
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
