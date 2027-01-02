import { useEffect, useState } from 'react';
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
import { useLenis } from '../hooks/useLenis';
import { AuroraText } from '../components/ui/aurora-text';
import { RetroGrid } from '../components/ui/retro-grid';
import { CountdownTimer } from '../components/CountdownTimer';
import { GalleryMarquee } from '../components/GalleryMarquee';
import { Footer } from '../components/Footer';
import { TypingAnimation } from '../components/ui/typing-animation';
import {
  ScrollVelocityContainer,
  ScrollVelocityRow,
} from '../components/ui/scroll-based-velocity';
import { RippleButtonShader, NAVY_BUTTON_SHADER } from '../components/ui/ripple-button-shader';
import { Meteors } from '../components/ui/meteors';
import { useScrollReveal } from '../hooks/useReveal';
import { NumberTicker } from '../components/ui/number-ticker';
import { Highlighter } from '../components/ui/highlighter';
import { ShineBorder } from '../components/ui/shine-border';
import { Marquee } from '../components/ui/marquee';
import { DiaTextReveal } from '../components/ui/dia-text-reveal';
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
    sizeClass: 'h-[54px] sm:h-[72px] md:h-[88px]',
  },
  {
    src: '/logos/rec-crest.png',
    alt: 'Raghu Engineering College Crest',
    label: 'REC Crest',
    sizeClass: 'h-[54px] sm:h-[72px] md:h-[84px]',
  },
  {
    src: '/logos/scope-iot.png',
    alt: 'RAGHU SCOPE IoT',
    label: 'RAGHU SCOPE IoT',
    sizeClass: 'h-[54px] sm:h-[72px] md:h-[88px]',
  },
  {
    src: '/logos/raghu-35-years.png',
    alt: '35 Years of Excellence - Raghu Educational Institutions (1991-2026)',
    label: '35 Years of Excellence',
    sizeClass: 'h-[54px] sm:h-[72px] md:h-[84px]',
  },
];

const FEATURES = [
  {
    icon: Trophy,
    title: 'Cash Prizes from ₹20,000 Pool',
    description:
      'Top-performing teams across hardware and software tracks compete for exciting cash awards, trophies, and winner citations.',
    accent: 'bg-gold-soft text-gold-dark',
    shine: true,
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

function ImpactStats({ tickerDelay = 0 }) {
  const [ref, inView] = useScrollReveal({ threshold: 0.2 });
  const [introReady, setIntroReady] = useState(tickerDelay <= 0);

  useEffect(() => {
    if (introReady) return undefined;
    const timer = setTimeout(() => setIntroReady(true), tickerDelay * 1000);
    return () => clearTimeout(timer);
  }, [introReady, tickerDelay]);

  const stats = [
    {
      value: 75,
      prefix: '',
      suffix: '',
      label: 'Teams Participated',
      sublabel: 'In Mega Project Expo 1.0',
      icon: Users,
    },
    {
      value: 250,
      prefix: '',
      suffix: '+',
      label: 'Student Innovators',
      sublabel: 'Across engineering disciplines',
      icon: Sparkles,
    },
    {
      value: 20000,
      prefix: '₹',
      suffix: '',
      label: 'Total Prize Pool',
      sublabel: 'Cash awards & winner trophies',
      icon: Trophy,
    },
  ];

  return (
    <section
      ref={ref}
      className={`reveal relative z-10 mx-auto -mt-10 max-w-5xl px-3 sm:px-6 ${
        inView ? 'is-visible' : ''
      }`}
    >
      <div className="rounded-3xl border border-slate-200 bg-white px-2.5 py-5 shadow-card sm:p-8">
        <div className="mb-4 flex items-center justify-center gap-2 text-center sm:mb-6">
          <span className="h-px w-8 bg-slate-200" />
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Project Expo 1.0 Impact
          </span>
          <span className="h-px w-8 bg-slate-200" />
        </div>
        <div className="grid grid-cols-3 divide-x divide-slate-100">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="flex min-w-0 flex-col items-center px-2 py-1 text-center sm:px-5 sm:py-0"
              >
                <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-soft text-navy sm:mb-2.5 sm:h-10 sm:w-10 sm:rounded-xl">
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <p className="whitespace-nowrap text-[19px] font-extrabold leading-tight tracking-tight text-navy min-[400px]:text-2xl sm:text-4xl">
                  <NumberTicker
                    value={stat.value}
                    prefix={stat.prefix}
                    suffix={stat.suffix}
                    active={inView && introReady}
                    delay={idx * 0.12}
                  />
                </p>
                <p className="mt-1 text-[11px] font-bold leading-snug text-slate-800 sm:text-sm">
                  {stat.label}
                </p>
                <p className="mt-1 text-[10px] leading-snug text-slate-500 sm:text-xs">
                  {stat.sublabel}
                </p>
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
      className={`reveal group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-[#0B2253]/30 hover:shadow-card-hover sm:p-6 ${
        inView ? 'is-visible' : ''
      }`}
    >
      <ShineBorder
        active={inView}
        shineColor={['#A07CFE', '#FE8FB5', '#FFBE7B']}
        delay={index * -1.2}
      />
      <div className="relative z-10 flex items-center gap-3.5">
        <div
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${feature.accent}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="text-base font-bold leading-snug text-navy">{feature.title}</h3>
      </div>
      <p className="relative z-10 mt-3 text-sm leading-relaxed text-slate-600">
        {feature.description}
      </p>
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
      className={`reveal group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-canvas p-5 transition-[transform,box-shadow,border-color,background-color] duration-300 hover:-translate-y-1 hover:border-[#0B2253]/30 hover:bg-white hover:shadow-card-hover sm:p-6 ${
        inView ? 'is-visible' : ''
      }`}
    >
      <ShineBorder
        active={inView}
        shineColor="black"
        innerClassName="bg-canvas group-hover:bg-white"
        delay={index * -1.3}
      />
      <div className="relative z-10 flex items-center gap-3.5">
        <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-navy shadow-sm ring-1 ring-slate-200 transition-transform duration-300 group-hover:scale-105">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="text-base font-bold leading-snug text-navy">{item.title}</h3>
      </div>
      <p className="relative z-10 mt-3 text-sm leading-relaxed text-slate-600">
        {item.description}
      </p>
    </div>
  );
}

const REGISTER_GOLD_BUTTON_SHADER = `
vec3 spectrum(float x) {
  return exp(-pow((x - vec3(.76, .5, .24)) * 3.6, vec3(2)));
}

vec3 surface(vec2 p) {
  float y = p.y / size.y;
  float rim = edge(p);
  float lens = ring(p, 8., -8.) - ring(p, 8., 8.);

  // Smooth warm gold glass (#F59E0B) — no hard center crease or white rim blowout.
  float bent = y + lens * .12;
  vec3 c = mix(vec3(.980, .800, .240), vec3(.890, .570, .040), smoothstep(0., 1., bent));
  vec3 warmRim = mix(vec3(1., .92, .62), spectrum(clamp(p.x / size.x + lens * .05, 0., 1.)), .35);
  c += warmRim * exp(-rim * 1.4) * smoothstep(.55, 1., y) * .22;
  c += warmRim * exp(-rim / 10.) * smoothstep(.5, 1., y) * .08;
  c += vec3(1., .95, .75) * exp(-abs(rim - 1.2) * 2.0) * (1. - smoothstep(0., .45, y)) * .16;

  // Crisp chromatic ripple wave visible across gold without washing out navy text.
  vec3 light_wave = vec3(ring(p, 6., 5.), ring(p, 6.), ring(p, 6., -5.));
  light_wave += .75 * ring(p, 2.) + vec3(.32, .22, .58) * wake(p, 22.);
  return c + light_wave * mix(.72, .35, label(p));
}
`;

// Plays hero entrance animations once per page load (skips on in-app Back/Home navigation).
let heroIntroPlayed = false;

// Isolated scroll-aware navbar CTA so scrolling past 140px never re-renders the full LandingPage.
function NavRegisterLink({ variant = 'desktop' }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 140);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (variant === 'mobile') {
    return (
      <Link
        to="/register"
        aria-hidden={!visible}
        tabIndex={visible ? 0 : -1}
        className={`inline-flex items-center gap-1 rounded-xl bg-navy px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all duration-300 hover:bg-navy-hover ${
          visible
            ? 'translate-x-0 scale-100 opacity-100'
            : 'pointer-events-none translate-x-2 scale-95 opacity-0'
        }`}
      >
        Register
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    );
  }

  return (
    <Link
      to="/register"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`btn-shimmer btn-cta-glow inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-navy-hover ${
        visible
          ? 'translate-y-0 scale-100 opacity-100'
          : 'pointer-events-none -translate-y-1 scale-95 opacity-0'
      }`}
    >
      <span className="relative z-10 inline-flex items-center gap-1.5">
        Register Now
        <ArrowRight className="h-4 w-4" />
      </span>
    </Link>
  );
}

export function LandingPage() {
  useLenis();
  const [playHeroIntro] = useState(() => !heroIntroPlayed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (heroIntroPlayed) return undefined;
    const timer = setTimeout(() => {
      heroIntroPlayed = true;
    }, 200);
    return () => clearTimeout(timer);
  }, []);
  const [tracksRef, tracksInView] = useScrollReveal({ threshold: 0.15 });
  const [reqCtaRef, reqCtaInView] = useScrollReveal({ threshold: 0.15 });

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Floating Rounded Pill Navbar */}
      <header className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="pointer-events-auto relative mx-auto max-w-6xl">
          <div className="flex h-14 items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3.5 shadow-card sm:h-16 sm:px-5">
            <a href="#top" className="flex min-w-0 items-center gap-2.5">
              <img
                src="/logos/rec-crest.png"
                alt="Raghu Engineering College"
                className="h-8 w-8 shrink-0 object-contain sm:h-9 sm:w-9"
              />
              <span className="inline-flex items-center gap-1 text-sm font-extrabold tracking-tight text-navy sm:hidden">
                EXPO
                <AuroraText className="text-[1.15em] font-extrabold leading-none">
                  2.0
                </AuroraText>
              </span>
              <span className="hidden sm:inline-flex">
                <ExpoTitle size="compact" className="text-sm lg:text-base" />
              </span>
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
              <NavRegisterLink variant="desktop" />
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 md:hidden">
              <NavRegisterLink variant="mobile" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-navy transition-colors hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Floating Mobile Dropdown anchored right below the menu button */}
          {mobileMenuOpen && (
            <div className="animate-scale-in absolute right-0 top-full z-50 mt-2 w-52 origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-xl md:hidden">
              <div className="flex flex-col gap-0.5">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-navy"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white pb-16 pt-4 sm:pb-24 sm:pt-10">
          <RetroGrid opacity={0.78} lightLineColor="rgba(11, 34, 83, 0.27)" speed={0.42} topOffset={0.24} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 left-1/2 h-[380px] w-[820px] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,rgba(254,243,199,0.68)_0%,rgba(232,238,249,0.38)_45%,transparent_72%)]"
          />

          <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
            {/* Official Logo Strip (matching event poster) */}
            <div className="mb-4 flex justify-center sm:mb-7">
              <div className="inline-flex flex-nowrap items-center justify-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-card sm:gap-0 sm:px-6 sm:py-4 md:px-7">
                {LOGOS.map((logo, idx) => (
                  <div
                    key={logo.label}
                    className={`flex items-center justify-center ${
                      idx > 0
                        ? 'sm:border-l sm:border-[#7C3AED]/30 sm:pl-5 md:pl-6'
                        : ''
                    } ${idx < LOGOS.length - 1 ? 'sm:pr-5 md:pr-6' : ''}`}
                  >
                    <img
                      src={logo.src}
                      alt={logo.alt}
                      decoding="async"
                      fetchPriority="high"
                      className={`${logo.sizeClass} w-auto object-contain transition-transform duration-200 hover:scale-105`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center">
              <TypingAnimation
                as="p"
                duration={38}
                delay={120}
                hideCursorOnComplete
                skipAnimation={!playHeroIntro}
                className="text-balance text-[11px] font-extrabold uppercase leading-snug tracking-[0.12em] text-navy/80 [word-spacing:0.18em] sm:text-sm sm:tracking-[0.16em] sm:[word-spacing:0.22em]"
              >
                Raghu Engineering College Presents
              </TypingAnimation>
            </div>

            <div className="mt-3">
              <ExpoTitle size="hero" delay={1480} duration={700} skipAnimation={!playHeroIntro} />
            </div>

            <p className="mt-3 text-sm font-semibold tracking-[0.14em] text-slate-600 sm:text-base">
              <span
                className={playHeroIntro ? 'animate-blur-in-up' : 'inline-block'}
                style={playHeroIntro ? { animationDelay: '2050ms', animationDuration: '520ms' } : undefined}
              >
                Innovate
              </span>
              <span
                aria-hidden="true"
                className={playHeroIntro ? 'animate-blur-in mx-1.5 inline-block' : 'mx-1.5 inline-block'}
                style={playHeroIntro ? { animationDelay: '2280ms', animationDuration: '360ms' } : undefined}
              >
                •
              </span>
              <span
                className={playHeroIntro ? 'animate-blur-in-up' : 'inline-block'}
                style={playHeroIntro ? { animationDelay: '2380ms', animationDuration: '520ms' } : undefined}
              >
                Build
              </span>
              <span
                aria-hidden="true"
                className={playHeroIntro ? 'animate-blur-in mx-1.5 inline-block' : 'mx-1.5 inline-block'}
                style={playHeroIntro ? { animationDelay: '2610ms', animationDuration: '360ms' } : undefined}
              >
                •
              </span>
              <span
                className={playHeroIntro ? 'animate-blur-in-up' : 'inline-block'}
                style={playHeroIntro ? { animationDelay: '2710ms', animationDuration: '520ms' } : undefined}
              >
                Inspire
              </span>
            </p>

            {/* Date Pill (matching poster style) */}
            <div
              className={`${playHeroIntro ? 'animate-hero-fade-in ' : ''}mt-4 flex justify-center sm:mt-6`}
              style={playHeroIntro ? { animationDelay: '3260ms' } : undefined}
            >
              <span className="inline-flex items-center gap-3 rounded-full border-2 border-navy bg-white px-5 py-2 text-sm font-extrabold tracking-wide text-navy shadow-sm sm:text-base">
                <CalendarDays className="h-5 w-5 text-[#6D28D9]" />
                <span className="h-4 w-px bg-navy/30" />
                <span className="uppercase">{EVENT_DATE_DISPLAY}</span>
              </span>
            </div>

            {/* Highlighted Early Bird Offer Banner (inspired by event poster) */}
            <div
              className={`${playHeroIntro ? 'animate-hero-fade-in ' : ''}mx-auto mt-5 max-w-lg sm:mt-7`}
              style={playHeroIntro ? { animationDelay: '3400ms' } : undefined}
            >
              <div className="relative inline-flex flex-col items-center">
                {/* Purple Ribbon Top Badge with single-row ScrollVelocity marquee */}
                <div className="relative z-10 -mb-2.5 w-[238px] -rotate-1 overflow-hidden rounded-lg bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#6D28D9] py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-white shadow-md sm:w-[276px] sm:text-sm">
                  <ScrollVelocityContainer>
                    <ScrollVelocityRow
                      baseVelocity={2.2}
                      direction={1}
                      repeats={3}
                      itemClassName="gap-1.5 pr-4"
                    >
                      <Sparkles aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-gold-soft" />
                      <span>Early Bird Offer</span>
                    </ScrollVelocityRow>
                  </ScrollVelocityContainer>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#5B21B6] to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#6D28D9] to-transparent"
                  />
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
            <div
              className={playHeroIntro ? 'animate-hero-fade-in' : undefined}
              style={playHeroIntro ? { animationDelay: '3540ms' } : undefined}
            >
              <CountdownTimer />
            </div>

            {/* Primary CTA */}
            <div
              className={`${playHeroIntro ? 'animate-hero-fade-in ' : ''}mt-6 flex flex-col items-center justify-center gap-3 sm:mt-8 sm:flex-row`}
              style={playHeroIntro ? { animationDelay: '3680ms' } : undefined}
            >
              <RippleButtonShader
                as={Link}
                to="/register"
                navigateDelay={420}
                shader={NAVY_BUTTON_SHADER}
                borderRadius={16}
                className="group inline-flex w-full items-center justify-center rounded-2xl border-0 bg-navy px-8 py-4 text-base font-bold tracking-tight text-white shadow-[0_1px_1px_#0005,0_14px_26px_-12px_#7a4dff99,-26px_12px_24px_-18px_#19d3ff80,26px_12px_24px_-18px_#ff4d8d80] transition-[transform,filter] duration-200 ease-out [text-shadow:0_1px_3px_#000a] hover:[filter:brightness(1.08)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 active:opacity-100 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-[.97] sm:w-auto"
              >
                <span className="inline-flex items-center gap-2.5">
                  Register Your Team
                  <ArrowRight
                    aria-hidden="true"
                    className="h-5 w-5 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                  />
                </span>
              </RippleButtonShader>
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
        <div
          className={`${playHeroIntro ? 'animate-hero-fade-in ' : ''}relative z-10`}
          style={playHeroIntro ? { animationDelay: '3820ms', animationDuration: '600ms' } : undefined}
        >
          <ImpactStats tickerDelay={playHeroIntro ? 3.85 : 0.05} />
        </div>

        {/* Features & Interactive Innovation Tracks */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-navy-soft px-3.5 py-1 text-xs font-bold uppercase tracking-[0.15em] text-navy">
              Why Participate
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Event{' '}
              <Highlighter action="highlight" color="#FDE68A" delay={120}>
                Highlights
              </Highlighter>{' '}
              &amp;{' '}
              <Highlighter action="underline" color="#F59E0B" delay={480}>
                Features
              </Highlighter>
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

          {/* Innovation Tracks (dual-row opposite-direction Marquee) */}
          <div
            ref={tracksRef}
            className={`reveal mt-10 overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-card transition-all duration-300 hover:border-[#0B2253]/25 sm:mt-14 sm:p-8 ${
              tracksInView ? 'is-visible' : ''
            }`}
          >
            <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-dark">
                  Explore Domains
                </span>
                <h3 className="mt-1">
                  <DiaTextReveal
                    className="text-2xl font-extrabold tracking-tight"
                    text="Innovation Tracks"
                    colors={['#A97CF8', '#F38CB8', '#FDCC92']}
                  />
                </h3>
              </div>
              <p className="text-xs font-medium text-slate-500">
                Hover or tap any track to pause
              </p>
            </div>

            <div className="relative mt-6 flex w-full flex-col gap-3 overflow-hidden">
              <Marquee pauseOnHover repeat={2} duration={44} className="[--gap:1rem]">
                {TRACKS.map((track, idx) => {
                  const Icon = track.icon;
                  return (
                    <figure
                      key={`top-${track.id}`}
                      className="flex w-[264px] shrink-0 flex-col rounded-2xl border border-slate-200 bg-canvas p-4 transition-colors duration-200 hover:border-navy/25 hover:bg-slate-50 sm:w-[300px]"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            idx % 2 === 0
                              ? 'bg-gold-soft text-gold-dark'
                              : 'bg-navy-soft text-navy'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <figcaption className="text-sm font-bold leading-snug text-navy sm:text-base">
                          {track.label}
                        </figcaption>
                      </div>
                      <blockquote className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {track.summary}
                      </blockquote>
                    </figure>
                  );
                })}
              </Marquee>

              <Marquee reverse pauseOnHover repeat={2} duration={54} className="[--gap:1rem]">
                {[...TRACKS.slice(3), ...TRACKS.slice(0, 3)].map((track, idx) => {
                  const Icon = track.icon;
                  return (
                    <figure
                      key={`bot-${track.id}`}
                      className="flex w-[264px] shrink-0 flex-col rounded-2xl border border-slate-200 bg-canvas p-4 transition-colors duration-200 hover:border-navy/25 hover:bg-slate-50 sm:w-[300px]"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            idx % 2 === 0
                              ? 'bg-navy-soft text-navy'
                              : 'bg-gold-soft text-gold-dark'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <figcaption className="text-sm font-bold leading-snug text-navy sm:text-base">
                          {track.label}
                        </figcaption>
                      </div>
                      <blockquote className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {track.summary}
                      </blockquote>
                    </figure>
                  );
                })}
              </Marquee>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-white to-transparent sm:w-20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent sm:w-20"
              />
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
                Participation{' '}
                <Highlighter action="highlight" color="#87CEFA" delay={140}>
                  Requirements
                </Highlighter>{' '}
                &amp;{' '}
                <Highlighter action="underline" color="#EF4444" delay={520}>
                  Guidelines
                </Highlighter>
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
                className={`reveal relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#06122B] via-[#0B2253] to-[#16367A] p-6 text-white shadow-navy transition-all duration-300 hover:-translate-y-1 ${
                  reqCtaInView ? 'is-visible' : ''
                }`}
              >
                <Meteors number={16} className="z-0" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_at_top_left,rgba(6,18,43,0.62)_0%,rgba(6,18,43,0.22)_60%,transparent_100%)]"
                />
                <div className="relative z-10">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-gold ring-1 ring-white/15">
                    <Sparkles className="h-3.5 w-3.5" />
                    Early Bird Open
                  </span>
                  <h3 className="mt-4 text-xl font-extrabold text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.4)]">
                    Ready to Showcase?
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200 [text-shadow:0_1px_5px_rgba(0,0,0,0.35)]">
                    Complete your team registration in three quick steps with instant UPI payment
                    verification.
                  </p>
                </div>
                <div className="relative z-10">
                  <RippleButtonShader
                    as={Link}
                    to="/register"
                    navigateDelay={420}
                    shader={REGISTER_GOLD_BUTTON_SHADER}
                    borderRadius={12}
                    className="group mt-6 inline-flex w-full items-center justify-center rounded-xl border-0 bg-gold px-5 py-3 text-sm font-extrabold text-navy shadow-[0_8px_20px_-8px_rgba(245,158,11,0.55),0_1px_2px_rgba(0,0,0,0.2)] transition-[transform,filter] duration-200 ease-out hover:[filter:brightness(1.06)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold active:opacity-100 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-[.97]"
                  >
                    <span className="inline-flex items-center gap-2">
                      Register Your Team
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                      />
                    </span>
                  </RippleButtonShader>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Project Expo 1.0 Photo Gallery */}
        <section id="gallery" className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-14 lg:pb-20 lg:pt-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-navy-soft px-3.5 py-1 text-xs font-bold uppercase tracking-[0.15em] text-navy">
              Throwback Moments
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Project Expo 1.0 Gallery
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Highlights from last year&apos;s edition featuring 75 teams and 250+ student innovators.
            </p>
          </div>

          <div className="mt-3 sm:mt-5">
            <GalleryMarquee />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
