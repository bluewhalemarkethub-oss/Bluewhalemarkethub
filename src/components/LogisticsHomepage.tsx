import React, { useMemo, useState } from 'react';
import {
  Anchor,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe2,
  Headphones,
  Lock,
  Mail,
  MapPin,
  Network,
  Package,
  Plane,
  Quote,
  Search,
  ShieldCheck,
  Snowflake,
  Truck,
  UserCheck,
  Warehouse,
  X,
} from 'lucide-react';
import logisticsHeroImg from '../assets/images/logistics_hero_port_1797676012414.jpg';
import { useLanguage } from '../lib/i18n';
import { SUPPORT_EMAIL } from '../types/marketplace';

interface LogisticsHomepageProps {
  onOpenSignIn: () => void;
  onOpenSignUp: () => void;
}

type FreightMode = 'ocean' | 'air' | 'ground';

interface LaneEstimate {
  transit: { en: string; es: string };
  routing: { en: string; es: string };
  rateBand: { en: string; es: string };
  noteKey?: 'domestic' | 'oceanDomestic' | 'intermodal';
}

const LANE_MATRIX: Record<string, Record<FreightMode, LaneEstimate>> = {
  'apac-na': {
    ocean: {
      transit: { en: '14–22 days', es: '14–22 días' },
      routing: { en: 'Shanghai / Singapore → Los Angeles / Savannah', es: 'Shanghái / Singapur → Los Ángeles / Savannah' },
      rateBand: { en: 'Economy ($ · FCL / LCL)', es: 'Económico ($ · FCL / LCL)' },
    },
    air: {
      transit: { en: '3–5 days', es: '3–5 días' },
      routing: { en: 'HKG / SIN / NRT → LAX / ORD / JFK', es: 'HKG / SIN / NRT → LAX / ORD / JFK' },
      rateBand: { en: 'Priority ($$$ · Express)', es: 'Prioritario ($$$ · Exprés)' },
    },
    ground: {
      transit: { en: '7–11 days', es: '7–11 días' },
      routing: { en: 'Air-to-Rail / LTL Intermodal via West Coast Gateway', es: 'Aéreo + Tren / LTL Intermodal vía Costa Oeste' },
      rateBand: { en: 'Hybrid ($$ · Sea/Air + Ground)', es: 'Híbrido ($$ · Aéreo + Terrestre)' },
      noteKey: 'intermodal',
    },
  },
  'apac-eu': {
    ocean: {
      transit: { en: '24–34 days', es: '24–34 días' },
      routing: { en: 'Shanghai / Singapore → Rotterdam / Felixstowe', es: 'Shanghái / Singapur → Róterdam / Felixstowe' },
      rateBand: { en: 'Economy ($ · FCL / LCL)', es: 'Económico ($ · FCL / LCL)' },
    },
    air: {
      transit: { en: '3–6 days', es: '3–6 días' },
      routing: { en: 'PVG / SIN / NRT → FRA / AMS / LHR', es: 'PVG / SIN / NRT → FRA / AMS / LHR' },
      rateBand: { en: 'Priority ($$$ · Express)', es: 'Prioritario ($$$ · Exprés)' },
    },
    ground: {
      transit: { en: '12–18 days', es: '12–18 días' },
      routing: { en: 'Cross-Eurasia Rail + Regional EU Trucking', es: 'Tren Euroasiático + Camión Regional UE' },
      rateBand: { en: 'Standard ($$ · Rail + Ground)', es: 'Estándar ($$ · Tren + Terrestre)' },
      noteKey: 'intermodal',
    },
  },
  'apac-mena': {
    ocean: {
      transit: { en: '10–16 days', es: '10–16 días' },
      routing: { en: 'Singapore / Shanghai → Jebel Ali (Dubai)', es: 'Singapur / Shanghái → Jebel Ali (Dubái)' },
      rateBand: { en: 'Economy ($ · Direct Port)', es: 'Económico ($ · Puerto Directo)' },
    },
    air: {
      transit: { en: '2–4 days', es: '2–4 días' },
      routing: { en: 'SIN / HKG / NRT → DXB / DWC', es: 'SIN / HKG / NRT → DXB / DWC' },
      rateBand: { en: 'Priority ($$$ · Express)', es: 'Prioritario ($$$ · Exprés)' },
    },
    ground: {
      transit: { en: '6–9 days', es: '6–9 días' },
      routing: { en: 'Sea-Air Feeder + GCC Last-Mile Trucking', es: 'Alimentador Mar-Aéreo + Camión GCC' },
      rateBand: { en: 'Hybrid ($$ · Multimodal)', es: 'Híbrido ($$ · Multimodal)' },
      noteKey: 'intermodal',
    },
  },
  'eu-na': {
    ocean: {
      transit: { en: '10–18 days', es: '10–18 días' },
      routing: { en: 'Rotterdam / Antwerp → New York / Houston', es: 'Róterdam / Amberes → Nueva York / Houston' },
      rateBand: { en: 'Economy ($ · Transatlantic)', es: 'Económico ($ · Transatlántico)' },
    },
    air: {
      transit: { en: '2–4 days', es: '2–4 días' },
      routing: { en: 'FRA / LHR / CDG → JFK / ORD / ATL', es: 'FRA / LHR / CDG → JFK / ORD / ATL' },
      rateBand: { en: 'Priority ($$$ · Express)', es: 'Prioritario ($$$ · Exprés)' },
    },
    ground: {
      transit: { en: '6–9 days', es: '6–9 días' },
      routing: { en: 'Transatlantic Air Hub + Domestic FTL / LTL', es: 'Hub Aéreo Transatlántico + FTL / LTL Local' },
      rateBand: { en: 'Hybrid ($$ · Air + Ground)', es: 'Híbrido ($$ · Aéreo + Terrestre)' },
      noteKey: 'intermodal',
    },
  },
  'eu-mena': {
    ocean: {
      transit: { en: '12–19 days', es: '12–19 días' },
      routing: { en: 'Rotterdam / Genoa → Jebel Ali (Dubai)', es: 'Róterdam / Génova → Jebel Ali (Dubái)' },
      rateBand: { en: 'Economy ($ · FCL / LCL)', es: 'Económico ($ · FCL / LCL)' },
    },
    air: {
      transit: { en: '2–4 days', es: '2–4 días' },
      routing: { en: 'FRA / AMS / MXP → DXB / DWC', es: 'FRA / AMS / MXP → DXB / DWC' },
      rateBand: { en: 'Priority ($$$ · Express)', es: 'Prioritario ($$$ · Exprés)' },
    },
    ground: {
      transit: { en: '7–11 days', es: '7–11 días' },
      routing: { en: 'Bonded Corridor Trucking + Air Bridge', es: 'Corredor Terrestre Fiscal + Puente Aéreo' },
      rateBand: { en: 'Standard ($$ · Intermodal)', es: 'Estándar ($$ · Intermodal)' },
      noteKey: 'intermodal',
    },
  },
  'mena-na': {
    ocean: {
      transit: { en: '20–28 days', es: '20–28 días' },
      routing: { en: 'Jebel Ali (Dubai) → New York / Savannah', es: 'Jebel Ali (Dubái) → Nueva York / Savannah' },
      rateBand: { en: 'Economy ($ · FCL / LCL)', es: 'Económico ($ · FCL / LCL)' },
    },
    air: {
      transit: { en: '3–5 days', es: '3–5 días' },
      routing: { en: 'DXB / DWC → JFK / ORD / IAH', es: 'DXB / DWC → JFK / ORD / IAH' },
      rateBand: { en: 'Priority ($$$ · Express)', es: 'Prioritario ($$$ · Exprés)' },
    },
    ground: {
      transit: { en: '7–10 days', es: '7–10 días' },
      routing: { en: 'Gateway Airlift + North America Ground Distribution', es: 'Aéreo al Gateway + Distribución Terrestre' },
      rateBand: { en: 'Hybrid ($$ · Air + Ground)', es: 'Híbrido ($$ · Aéreo + Terrestre)' },
      noteKey: 'intermodal',
    },
  },
};

function getLaneEstimate(origin: string, destination: string, mode: FreightMode): LaneEstimate {
  if (origin === destination) {
    if (mode === 'air') {
      return {
        transit: { en: '1–2 days', es: '1–2 días' },
        routing: { en: 'Direct Regional Air Hub Express', es: 'Puente Aéreo Regional Directo' },
        rateBand: { en: 'Express ($$ · Regional)', es: 'Exprés ($$ · Regional)' },
        noteKey: 'domestic',
      };
    }
    if (mode === 'ocean') {
      return {
        transit: { en: '4–8 days', es: '4–8 días' },
        routing: { en: 'Coastal Feeder / Short-Sea Loop', es: 'Cabotaje / Línea Marítima Corta' },
        rateBand: { en: 'Economy ($ · Short-Sea)', es: 'Económico ($ · Cabotaje)' },
        noteKey: 'oceanDomestic',
      };
    }
    return {
      transit: { en: '1–4 days', es: '1–4 días' },
      routing: { en: 'Direct FTL / LTL Ground Network', es: 'Red Terrestre Directa FTL / LTL' },
      rateBand: { en: 'Standard ($ · Regional)', es: 'Estándar ($ · Regional)' },
      noteKey: 'domestic',
    };
  }
  const pairKey = [origin, destination].sort().join('-');
  return LANE_MATRIX[pairKey]?.[mode] || LANE_MATRIX['apac-na'][mode];
}

const SERVICE_ICONS = [Anchor, Plane, Truck, ShieldCheck, Warehouse, Snowflake];
const TRUST_ICONS = [Lock, Headphones, Network, UserCheck];

export function LogisticsHomepage({ onOpenSignIn, onOpenSignUp }: LogisticsHomepageProps) {
  const { t, lang } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeCorridorId, setActiveCorridorId] = useState(
    t.logistics.coverage.corridors[0]?.id || 'na',
  );
  const [originRegion, setOriginRegion] = useState('apac');
  const [destinationRegion, setDestinationRegion] = useState('na');
  const [freightMode, setFreightMode] = useState<FreightMode>('ocean');
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const activeCorridor =
    t.logistics.coverage.corridors.find((c) => c.id === activeCorridorId) ||
    t.logistics.coverage.corridors[0];

  const estimate = useMemo(
    () => getLaneEstimate(originRegion, destinationRegion, freightMode),
    [originRegion, destinationRegion, freightMode],
  );

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    return t.logistics.faq.items
      .map((item, idx) => ({ ...item, idx }))
      .filter((item) => {
        if (!q) return true;
        return (
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q)
        );
      });
  }, [faqSearch, t.logistics.faq.items]);

  const handleSwapRegions = () => {
    setOriginRegion(destinationRegion);
    setDestinationRegion(originRegion);
  };

  return (
    <div className="bg-[#F4F7FB] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* SECTION 1 — EXECUTIVE MARITIME HERO (#0B1120 to #111C35) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B1120] via-[#0E162B] to-[#111C35] text-white">
        {/* Subtle Architectural Grid & Route-Line Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.28) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
          viewBox="0 0 1440 680"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <path
            d="M -60 470 Q 320 260, 740 340 T 1520 190"
            stroke="url(#bwRouteGradA)"
            strokeWidth="1.25"
            strokeDasharray="6 6"
          />
          <path
            d="M -40 560 Q 440 420, 880 460 T 1500 320"
            stroke="url(#bwRouteGradB)"
            strokeWidth="1"
          />
          <circle cx="330" cy="348" r="3" fill="#60A5FA" />
          <circle cx="740" cy="340" r="3.5" fill="#93C5FD" />
          <circle cx="1140" cy="248" r="3" fill="#60A5FA" />
          <defs>
            <linearGradient id="bwRouteGradA" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3B82F6" stopOpacity="0" />
              <stop offset="0.35" stopColor="#60A5FA" stopOpacity="0.9" />
              <stop offset="0.7" stopColor="#38BDF8" stopOpacity="0.6" />
              <stop offset="1" stopColor="#3B82F6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="bwRouteGradB" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#64748B" stopOpacity="0" />
              <stop offset="0.5" stopColor="#38BDF8" stopOpacity="0.45" />
              <stop offset="1" stopColor="#64748B" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12 lg:pt-20 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="text-xs font-semibold tracking-wide text-blue-300">
                {t.logistics.hero.eyebrow}
              </div>
              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.07]"
                style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.55rem)', textWrap: 'balance' }}
              >
                {t.logistics.hero.title}
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                {t.logistics.hero.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenSignUp}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120]"
                >
                  <span>{t.logistics.hero.getStartedBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-100 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <span>{t.logistics.hero.signInBtn}</span>
                </button>
              </div>
              <p className="text-xs text-slate-400">
                {t.logistics.feeBreakdown.amount} {lang === 'es' ? 'verificación única · USDT · BTC · SOL · ETH' : 'one-time verification · USDT · BTC · SOL · ETH'}
              </p>
            </div>

            <div className="lg:col-span-6">
              <figure className="space-y-2.5">
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-slate-800 via-[#13203d] to-[#0B1120] shadow-2xl shadow-black/40">
                  {!heroImgFailed ? (
                    <img
                      src={logisticsHeroImg}
                      alt="Global maritime container port and air cargo logistics operations"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center text-slate-300">
                      <Anchor className="w-10 h-10 text-blue-400" />
                      <div className="font-display text-sm font-semibold text-white">
                        BlueWhale Markethub
                      </div>
                      <p className="text-xs text-slate-400 max-w-xs">
                        {t.logistics.hero.caption}
                      </p>
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1120]/55 via-transparent to-transparent"
                  />
                </div>
                <figcaption className="text-xs text-slate-400">
                  {t.logistics.hero.caption}
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Elevated Glassmorphism Operational Stats Bar */}
          <div className="mt-12 lg:mt-14 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/12 p-6 sm:p-7">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/10">
              {t.logistics.hero.stats.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`space-y-1 ${idx > 0 ? 'lg:pl-8' : ''} ${idx < 3 ? 'lg:pr-6' : ''}`}
                >
                  <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-white tracking-tight">
                    {stat.value}
                  </div>
                  <div className="text-xs sm:text-sm text-slate-300">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — TRUST & COMPLIANCE BAR (#FFFFFF) */}
      <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.logistics.trustBar.items.map((item, idx) => {
              const Icon = TRUST_ICONS[idx % TRUST_ICONS.length];
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3 — FREIGHT & SHIPPING SERVICES (#F4F7FB) */}
      <section
        id="logistics-services"
        className="scroll-mt-20 bg-[#F4F7FB] dark:bg-slate-950"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
              {t.logistics.services.eyebrow}
            </div>
            <h2
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              {t.logistics.services.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.logistics.services.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {t.logistics.services.items.map((svc, idx) => {
              const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
              const indexLabel = String(idx + 1).padStart(2, '0');
              return (
                <article
                  key={svc.title}
                  className="group p-6 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:-translate-y-0.5 hover:shadow-md hover:shadow-slate-200/60 dark:hover:shadow-black/30 transition-all duration-200 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                        {indexLabel}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {svc.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>{svc.transit}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4 — HOW IT WORKS + $10 USD FEE BREAKDOWN (#FFFFFF) */}
      <section
        id="logistics-how-it-works"
        className="scroll-mt-20 bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
              {t.logistics.howItWorks.eyebrow}
            </div>
            <h2
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              {t.logistics.howItWorks.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.logistics.howItWorks.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.logistics.howItWorks.steps.map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-2xl bg-[#F4F7FB] dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors duration-200 space-y-3"
              >
                <div className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                  {t.logistics.howItWorks.stepLabel} {item.step}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          {/* Transparent One-Time $10 USD Verification Fee Callout */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#F4F7FB] dark:bg-slate-950 grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 p-7 sm:p-8 bg-gradient-to-br from-[#0B1120] to-[#111C35] text-white flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="text-xs font-semibold tracking-wide text-blue-300">
                  {t.logistics.feeBreakdown.eyebrow}
                </div>
                <div className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-white">
                  {t.logistics.feeBreakdown.amount}
                </div>
                <div className="text-xs text-slate-300">
                  {t.logistics.feeBreakdown.amountNote}
                </div>
                <p className="text-sm text-slate-300 leading-relaxed pt-1">
                  {t.logistics.feeBreakdown.subtitle}
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-white/10">
                <div className="text-xs text-slate-300">
                  {t.logistics.feeBreakdown.acceptedNote}
                </div>
                <button
                  type="button"
                  onClick={onOpenSignUp}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
                >
                  <span>{t.logistics.feeBreakdown.ctaBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 p-7 sm:p-8 space-y-5">
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {t.logistics.feeBreakdown.title}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                {t.logistics.feeBreakdown.items.map((entry) => (
                  <div key={entry.title} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {entry.title}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {entry.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 — GLOBAL COVERAGE, TRACKING & TRANSIT ESTIMATOR (#F4F7FB) */}
      <section
        id="logistics-coverage"
        className="scroll-mt-20 bg-[#F4F7FB] dark:bg-slate-950"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Corridor Selector */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                  {t.logistics.coverage.eyebrow}
                </div>
                <h2
                  className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
                  style={{ textWrap: 'balance' }}
                >
                  {t.logistics.coverage.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.logistics.coverage.subtitle}
                </p>
              </div>

              <div
                role="tablist"
                aria-label={t.logistics.coverage.eyebrow}
                className="flex flex-wrap gap-2"
              >
                {t.logistics.coverage.corridors.map((corridor) => {
                  const isActive = corridor.id === activeCorridor.id;
                  return (
                    <button
                      key={corridor.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveCorridorId(corridor.id)}
                      className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                      }`}
                    >
                      {corridor.region}
                    </button>
                  );
                })}
              </div>

              {activeCorridor && (
                <div className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Globe2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {activeCorridor.region}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{activeCorridor.hubs}</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeCorridor.note}
                  </p>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{activeCorridor.transitWindow}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Milestone Tracking Preview */}
            <div className="lg:col-span-5">
              <div className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-slate-900 dark:text-white font-display text-lg font-bold">
                    <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span>{t.logistics.coverage.trackerTitle}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.logistics.coverage.trackerSubtitle}
                  </p>
                </div>

                <div className="px-3.5 py-2.5 rounded-xl bg-[#F4F7FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono font-medium text-slate-700 dark:text-slate-300">
                  {t.logistics.coverage.trackerRefLabel}
                </div>

                <ol className="space-y-4">
                  {t.logistics.coverage.milestones.map((ms, idx) => {
                    const isLast = idx === t.logistics.coverage.milestones.length - 1;
                    return (
                      <li key={ms.label} className="relative flex items-start gap-3">
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className={`absolute left-[11px] top-6 bottom-[-18px] w-px ${
                              ms.done
                                ? 'bg-emerald-400 dark:bg-emerald-700'
                                : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          />
                        )}
                        <div className="mt-0.5 shrink-0">
                          {ms.done ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900 rounded-full" />
                          ) : (
                            <span className="w-6 h-6 rounded-full border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-block" />
                          )}
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {ms.label}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {ms.detail}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>

          {/* Interactive Quick Transit & Rate Estimator */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm shadow-slate-200/50 dark:shadow-none">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 space-y-5">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                    {t.logistics.estimator.eyebrow}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    {t.logistics.estimator.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {t.logistics.estimator.subtitle}
                  </p>
                </div>

                {/* Origin & Destination Row */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t.logistics.estimator.originLabel}
                    </span>
                    <select
                      value={originRegion}
                      onChange={(e) => setOriginRegion(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {t.logistics.estimator.regions.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={handleSwapRegions}
                    aria-label={t.logistics.estimator.swapAria}
                    className="h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F4F7FB] dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t.logistics.estimator.destinationLabel}
                    </span>
                    <select
                      value={destinationRegion}
                      onChange={(e) => setDestinationRegion(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {t.logistics.estimator.regions.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Freight Mode Selector */}
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.logistics.estimator.modeLabel}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'ocean', Icon: Anchor, meta: t.logistics.estimator.modes.ocean },
                        { id: 'air', Icon: Plane, meta: t.logistics.estimator.modes.air },
                        { id: 'ground', Icon: Truck, meta: t.logistics.estimator.modes.ground },
                      ] as const
                    ).map(({ id, Icon, meta }) => {
                      const isActive = freightMode === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setFreightMode(id)}
                          className={`p-3 rounded-xl border text-left transition-colors duration-200 cursor-pointer flex items-start gap-2.5 ${
                            isActive
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-[#F4F7FB] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-400'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isActive ? 'text-white' : 'text-blue-600 dark:text-blue-400'
                            }`}
                          />
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold whitespace-nowrap">
                              {meta.label}
                            </span>
                            <span
                              className={`block text-[11px] leading-snug ${
                                isActive ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {meta.sub}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Calculated Output Panel */}
              <div className="lg:col-span-5 rounded-xl bg-gradient-to-br from-[#0B1120] to-[#111C35] text-white p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="text-xs font-semibold tracking-wide text-blue-300">
                    {t.logistics.estimator.resultEyebrow}
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400">
                      {t.logistics.estimator.transitLabel}
                    </div>
                    <div className="font-display text-3xl font-extrabold tabular-nums text-white">
                      {estimate.transit[lang]}
                    </div>
                  </div>
                  <div className="space-y-3 pt-3 border-t border-white/10 text-xs">
                    <div className="space-y-0.5">
                      <div className="text-slate-400">{t.logistics.estimator.routingLabel}</div>
                      <div className="font-mono text-slate-100">{estimate.routing[lang]}</div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-slate-400">{t.logistics.estimator.rateTierLabel}</div>
                      <div className="font-semibold text-blue-300">{estimate.rateBand[lang]}</div>
                    </div>
                    {estimate.noteKey === 'domestic' && (
                      <div className="text-slate-300">{t.logistics.estimator.domesticNote}</div>
                    )}
                    {estimate.noteKey === 'oceanDomestic' && (
                      <div className="text-slate-300">{t.logistics.estimator.oceanDomesticNote}</div>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={onOpenSignUp}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.logistics.estimator.ctaBtn}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {t.logistics.estimator.disclaimer}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 — SHIPPER TESTIMONIALS (#FFFFFF) */}
      <section className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
              {t.logistics.testimonials.eyebrow}
            </div>
            <h2
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              {t.logistics.testimonials.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.logistics.testimonials.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.logistics.testimonials.items.map((item) => (
              <figure
                key={item.name}
                className="p-6 sm:p-7 rounded-2xl bg-[#F4F7FB] dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <Quote className="w-6 h-6 text-blue-600/70 dark:text-blue-400/70" aria-hidden="true" />
                  <blockquote className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>
                <figcaption className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {item.metric}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.role} <span aria-hidden="true">·</span> {item.company}
                    </div>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7 — SEARCHABLE FAQ + OPERATIONS DESK (#F4F7FB) */}
      <section
        id="logistics-faq"
        className="scroll-mt-20 bg-[#F4F7FB] dark:bg-slate-950"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Searchable FAQ */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                  {t.logistics.faq.eyebrow}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {t.logistics.faq.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t.logistics.faq.subtitle}
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  placeholder={t.logistics.faq.searchPlaceholder}
                  aria-label={t.logistics.faq.searchAria}
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {faqSearch && (
                  <button
                    type="button"
                    onClick={() => setFaqSearch('')}
                    aria-label={t.logistics.faq.clearSearch}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
                {filteredFaqs.length === 0 ? (
                  <div className="px-5 py-8 text-center space-y-2">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {t.logistics.faq.noResultsPrefix} &ldquo;{faqSearch.trim()}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFaqSearch('')}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {t.logistics.faq.clearSearch}
                    </button>
                  </div>
                ) : (
                  filteredFaqs.map((item) => {
                    const isOpen = openFaqIdx === item.idx;
                    return (
                      <div key={item.idx}>
                        <button
                          type="button"
                          onClick={() => setOpenFaqIdx(isOpen ? null : item.idx)}
                          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                        >
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {item.question}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-500 transition-transform duration-200 shrink-0 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Executive Contact / Operations Desk Card */}
            <div className="lg:col-span-5">
              <div className="p-7 sm:p-8 rounded-2xl bg-gradient-to-br from-[#0B1120] to-[#111C35] text-white border border-slate-800 space-y-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold tracking-wide text-blue-300">
                    {t.logistics.contact.eyebrow}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                    {t.logistics.contact.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {t.logistics.contact.subtitle}
                  </p>
                </div>

                <div className="space-y-3.5 pt-4 border-t border-white/10 text-sm">
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-slate-400">
                        {t.logistics.contact.emailLabel}
                      </div>
                      <a
                        href={`mailto:${SUPPORT_EMAIL}`}
                        className="font-semibold text-blue-300 hover:text-blue-200 hover:underline break-all"
                      >
                        {SUPPORT_EMAIL}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-slate-400">
                        {t.logistics.contact.hoursLabel}
                      </div>
                      <div className="font-semibold text-white">
                        {t.logistics.contact.hoursValue}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onOpenSignUp}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.logistics.contact.primaryCta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSignIn}
                    className="px-5 py-2.5 text-sm font-semibold text-slate-100 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
                  >
                    {t.logistics.contact.secondaryCta}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
