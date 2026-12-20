import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Building2,
  Briefcase,
  Check,
  Wallet,
  Globe,
  Search,
  ChevronDown,
} from 'lucide-react';
import {
  COUNTRY_PRICE_MODIFIERS,
  getAccountPriceUsd,
  type AccountTier,
  type BaseTierPriceOverride,
  type ShippingServiceItem,
  type SupportedCountry,
} from '../data/shippingCatalog';
import { useLanguage } from '../lib/i18n';
import { ProviderLogo } from './ProviderLogo';

interface PurchaseModalProps {
  service: ShippingServiceItem | null;
  country: SupportedCountry;
  initialAccountType: AccountTier;
  priceOverride?: BaseTierPriceOverride | null;
  walletBalance: number;
  isAuthenticated: boolean;
  defaultRecipientName: string;
  onClose: () => void;
  onOpenAuth: () => void;
  onOpenDeposit: () => void;
  onConfirmPurchase: (payload: {
    service: ShippingServiceItem;
    accountType: AccountTier;
    country: SupportedCountry;
    recipientName: string;
    destinationCity: string;
  }) => Promise<{ trackingCode: string }>;
}

type CommercialTier = 'Business' | 'Corporate';
type CountryRegionKey = 'north-america' | 'europe' | 'asia-pacific' | 'latin-america' | 'mea';
type RegionFilterValue = 'all' | CountryRegionKey;

const REGION_ORDER: CountryRegionKey[] = [
  'north-america',
  'europe',
  'asia-pacific',
  'latin-america',
  'mea',
];

const COUNTRY_META: Record<
  SupportedCountry,
  { iso: string; region: CountryRegionKey; aliases?: string[] }
> = {
  'United States': { iso: 'US', region: 'north-america', aliases: ['usa', 'america'] },
  Canada: { iso: 'CA', region: 'north-america' },
  Mexico: { iso: 'MX', region: 'latin-america', aliases: ['méxico'] },
  'United Kingdom': { iso: 'GB', region: 'europe', aliases: ['uk', 'britain', 'england'] },
  Germany: { iso: 'DE', region: 'europe', aliases: ['alemania', 'deutschland'] },
  France: { iso: 'FR', region: 'europe', aliases: ['francia'] },
  Spain: { iso: 'ES', region: 'europe', aliases: ['españa', 'espana'] },
  Italy: { iso: 'IT', region: 'europe', aliases: ['italia'] },
  Netherlands: { iso: 'NL', region: 'europe', aliases: ['holland', 'países bajos'] },
  Ireland: { iso: 'IE', region: 'europe', aliases: ['irlanda'] },
  Australia: { iso: 'AU', region: 'asia-pacific', aliases: ['oceania'] },
  Singapore: { iso: 'SG', region: 'asia-pacific', aliases: ['singapur'] },
  Japan: { iso: 'JP', region: 'asia-pacific', aliases: ['japón', 'japon'] },
  'United Arab Emirates': { iso: 'AE', region: 'mea', aliases: ['uae', 'dubai', 'emirates'] },
};

export function PurchaseModal({
  service,
  country,
  initialAccountType,
  priceOverride,
  walletBalance,
  isAuthenticated,
  defaultRecipientName,
  onClose,
  onOpenAuth,
  onOpenDeposit,
  onConfirmPurchase,
}: PurchaseModalProps) {
  const { t } = useLanguage();
  const pm = t.purchaseModal;

  const [accountType, setAccountType] = useState<AccountTier>(initialAccountType);
  const [selectedCountry, setSelectedCountry] = useState<SupportedCountry>(country);
  const [regionFilter, setRegionFilter] = useState<RegionFilterValue>('all');
  const [countryQuery, setCountryQuery] = useState('');
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const [recipientName, setRecipientName] = useState(defaultRecipientName || '');
  const [destinationCity, setDestinationCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activationRef, setActivationRef] = useState<string | null>(null);
  const [completedSnapshot, setCompletedSnapshot] = useState<{
    tier: AccountTier;
    price: number;
    country: SupportedCountry;
  } | null>(null);

  const pickerContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setAccountType(initialAccountType);
    setSelectedCountry(country);
    setRegionFilter('all');
    setCountryQuery('');
    setCountryPickerOpen(false);
    setHighlightedIndex(0);
    setRecipientName((prev) => prev || defaultRecipientName || '');
    setActivationRef(null);
    setCompletedSnapshot(null);
    setError('');
  }, [initialAccountType, country, service?.id, defaultRecipientName]);

  // Focus search input when combobox opens
  useEffect(() => {
    if (countryPickerOpen) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [countryPickerOpen]);

  // Close combobox on outside click
  useEffect(() => {
    if (!countryPickerOpen) return;
    function handlePointerDown(e: MouseEvent) {
      if (
        pickerContainerRef.current &&
        !pickerContainerRef.current.contains(e.target as Node)
      ) {
        setCountryPickerOpen(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [countryPickerOpen]);

  // Close dropdown first on Escape, otherwise close modal
  useEffect(() => {
    if (!service) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (countryPickerOpen) {
          e.stopPropagation();
          setCountryPickerOpen(false);
        } else if (!loading) {
          onClose();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [service, countryPickerOpen, loading, onClose]);

  const eligibleCountries = useMemo(
    () => (service ? service.countries : []),
    [service],
  );

  const availableRegions = useMemo(() => {
    const present = new Set<CountryRegionKey>();
    for (const c of eligibleCountries) {
      const meta = COUNTRY_META[c];
      if (meta) present.add(meta.region);
    }
    return REGION_ORDER.filter((r) => present.has(r));
  }, [eligibleCountries]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    return eligibleCountries.filter((c) => {
      const meta = COUNTRY_META[c];
      if (regionFilter !== 'all' && meta?.region !== regionFilter) {
        return false;
      }
      if (!q) return true;
      const isoMatch = meta?.iso.toLowerCase().includes(q);
      const nameMatch = c.toLowerCase().includes(q);
      const regionMatch = meta
        ? pm.regions[meta.region].toLowerCase().includes(q)
        : false;
      const aliasMatch = meta?.aliases?.some((a) => a.toLowerCase().includes(q));
      return Boolean(isoMatch || nameMatch || regionMatch || aliasMatch);
    });
  }, [eligibleCountries, regionFilter, countryQuery, pm.regions]);

  // Clamp highlighted index when filtered list shrinks
  useEffect(() => {
    if (highlightedIndex >= filteredCountries.length) {
      setHighlightedIndex(0);
    }
  }, [filteredCountries.length, highlightedIndex]);

  // Keep active keyboard-highlighted option scrolled into view
  useEffect(() => {
    if (!countryPickerOpen) return;
    const node = optionRefs.current[highlightedIndex];
    if (node) {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [countryPickerOpen, highlightedIndex]);

  if (!service) return null;

  const isCountryEligible = eligibleCountries.includes(selectedCountry);
  const selectedMeta = COUNTRY_META[selectedCountry];

  const businessPrice = getAccountPriceUsd(service, 'Business', selectedCountry, priceOverride);
  const corporatePrice = getAccountPriceUsd(service, 'Corporate', selectedCountry, priceOverride);
  const activePrice = getAccountPriceUsd(service, accountType, selectedCountry, priceOverride);
  const hasSufficientBalance = walletBalance >= activePrice;
  const remainingBalance = Number((walletBalance - activePrice).toFixed(2));
  const shortfallAmount = Number(Math.max(0, activePrice - walletBalance).toFixed(2));

  const buyCtaLabel =
    accountType === 'Corporate'
      ? pm.buyCorporateBtn
      : accountType === 'Business'
        ? pm.buyBusinessBtn
        : pm.buyPersonalBtn;

  const tierComparisonOptions: {
    tier: CommercialTier;
    price: number;
    icon: React.ReactNode;
    bestFor: string;
    limits: string;
    support: string;
    isEnterprise?: boolean;
  }[] = [
    {
      tier: 'Business',
      price: businessPrice,
      icon: <Briefcase className="w-4 h-4 shrink-0" />,
      bestFor: pm.businessFeatures.bestFor,
      limits: pm.businessFeatures.limits,
      support: pm.businessFeatures.support,
    },
    {
      tier: 'Corporate',
      price: corporatePrice,
      icon: <Building2 className="w-4 h-4 shrink-0" />,
      bestFor: pm.corporateFeatures.bestFor,
      limits: pm.corporateFeatures.limits,
      support: pm.corporateFeatures.support,
      isEnterprise: true,
    },
  ];

  function handleSelectCountry(nextCountry: SupportedCountry) {
    setSelectedCountry(nextCountry);
    setCountryPickerOpen(false);
    setError('');
  }

  function handleResetCountryFilters() {
    setRegionFilter('all');
    setCountryQuery('');
    setHighlightedIndex(0);
    searchInputRef.current?.focus();
  }

  function handlePickerKeyDown(e: React.KeyboardEvent) {
    if (!countryPickerOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const currentIdx = Math.max(0, filteredCountries.indexOf(selectedCountry));
        setHighlightedIndex(currentIdx);
        setCountryPickerOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredCountries.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % filteredCountries.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredCountries.length > 0) {
        setHighlightedIndex((prev) =>
          prev === 0 ? filteredCountries.length - 1 : prev - 1,
        );
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredCountries[highlightedIndex];
      if (target) {
        handleSelectCountry(target);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setCountryPickerOpen(false);
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!service || !hasSufficientBalance || !isCountryEligible) return;
    setError('');
    setLoading(true);
    try {
      const result = await onConfirmPurchase({
        service,
        accountType,
        country: selectedCountry,
        recipientName: recipientName.trim() || defaultRecipientName || 'Verified Account Holder',
        destinationCity: destinationCity.trim() || selectedCountry,
      });
      setCompletedSnapshot({ tier: accountType, price: activePrice, country: selectedCountry });
      setActivationRef(result.trackingCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : pm.purchaseErrorFallback);
    } finally {
      setLoading(false);
    }
  }

  const eligibleCountText =
    eligibleCountries.length === 1
      ? `1 ${pm.preferredCountryHelperSingle} ${service.providerName}`
      : `${eligibleCountries.length} ${pm.preferredCountryHelperPrefix} ${service.providerName}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchase-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label={pm.closeAria}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="mb-5 pr-10">
          <ProviderLogo providerId={service.providerId} />
          <h2
            id="purchase-modal-title"
            className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {pm.titleBuy} {service.providerName} {t.catalog.tierNames[accountType]}{' '}
            {pm.accountSuffix}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {pm.jurisdictionLabel}:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {selectedCountry}
            </span>{' '}
            · {service.activationWindow} · {pm.supportedInPrefix} {service.countries.length}{' '}
            {pm.countriesUnit}
          </p>
        </div>

        {activationRef ? (
          <div className="space-y-5">
            <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{pm.completedTitle}</span>
              </div>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
                <span className="font-mono font-semibold tabular-nums">
                  ${(completedSnapshot?.price ?? activePrice).toFixed(2)}
                </span>{' '}
                {pm.completedDescPrefix} {service.providerName}{' '}
                {t.catalog.tierNames[completedSnapshot?.tier ?? accountType]}{' '}
                {pm.completedDescMiddle ? `${pm.completedDescMiddle} ` : ''}
                ({completedSnapshot?.country ?? selectedCountry}) {pm.completedDescSuffix}
              </p>
              <div className="pt-2.5 border-t border-emerald-200 dark:border-emerald-800/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between sm:justify-start sm:gap-2">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {pm.purchasedTierLabel}:
                  </span>
                  <span className="font-semibold text-emerald-900 dark:text-emerald-100">
                    {t.catalog.tierNames[completedSnapshot?.tier ?? accountType]}
                  </span>
                </div>
                <div className="flex items-center justify-between sm:justify-end sm:gap-2">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {pm.activationRefLabel}:
                  </span>
                  <code className="font-mono font-semibold text-emerald-900 dark:text-emerald-100">
                    {activationRef}
                  </code>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
            >
              {pm.doneBtn}
            </button>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="space-y-5">
            {/* Interactive Business vs. Corporate Tier Comparison */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                    {pm.compareHeading}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {pm.compareSubtitle}
                  </p>
                </div>
                {initialAccountType === 'Personal' && (
                  <button
                    type="button"
                    onClick={() =>
                      setAccountType(accountType === 'Personal' ? 'Business' : 'Personal')
                    }
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    {accountType === 'Personal'
                      ? pm.switchToBusinessBtn
                      : pm.switchToPersonalBtn}
                  </button>
                )}
              </div>

              {accountType === 'Personal' && (
                <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>{pm.personalOptionNote}</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    ${activePrice.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tierComparisonOptions.map((opt) => {
                  const isSelected = accountType === opt.tier;
                  return (
                    <button
                      key={opt.tier}
                      type="button"
                      onClick={() => {
                        setAccountType(opt.tier);
                        setError('');
                      }}
                      aria-pressed={isSelected}
                      className={`group flex flex-col justify-between p-4 rounded-xl border text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600/40 ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/55 dark:bg-blue-950/35 ring-1 ring-blue-600/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div>
                        {/* Card Top Row */}
                        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`p-1.5 rounded-lg shrink-0 ${
                                isSelected
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {opt.icon}
                            </span>
                            <div className="min-w-0">
                              <div className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                                {t.catalog.tierNames[opt.tier]}
                              </div>
                              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                                {selectedCountry}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                              ${opt.price.toFixed(2)}
                            </div>
                            <div className="inline-flex items-center justify-end gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 min-h-[16px]">
                              {isSelected ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{pm.selectedBadge}</span>
                                </>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-500">
                                  {opt.isEnterprise ? pm.recommendedBadge : 'USD'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Feature Rows */}
                        <dl className="mt-3 space-y-2.5 text-xs">
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-slate-500 dark:text-slate-400 shrink-0">
                              {pm.bestForLabel}
                            </dt>
                            <dd className="text-right font-medium text-slate-800 dark:text-slate-200 leading-snug">
                              {opt.bestFor}
                            </dd>
                          </div>
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-slate-500 dark:text-slate-400 shrink-0">
                              {pm.limitsLabel}
                            </dt>
                            <dd className="text-right font-medium text-slate-800 dark:text-slate-200 leading-snug">
                              {opt.limits}
                            </dd>
                          </div>
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-slate-500 dark:text-slate-400 shrink-0">
                              {pm.supportLabel}
                            </dt>
                            <dd className="text-right font-medium text-slate-800 dark:text-slate-200 leading-snug">
                              {opt.support}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                            <dt className="text-slate-500 dark:text-slate-400 shrink-0">
                              {pm.pricingLabel}
                            </dt>
                            <dd className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">
                              ${opt.price.toFixed(2)} USD
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preferred Country Picker (Region Pills + Searchable Combobox) */}
            <div ref={pickerContainerRef} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                <label
                  htmlFor="checkout-preferred-country"
                  className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                >
                  {pm.preferredCountryLabel}
                </label>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {eligibleCountText}
                </span>
              </div>

              {/* Region Filter Pills (only render regions with eligible countries for this provider) */}
              {availableRegions.length > 1 && (
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={pm.preferredCountryAria}
                >
                  <button
                    type="button"
                    aria-pressed={regionFilter === 'all'}
                    onClick={() => {
                      setRegionFilter('all');
                      setHighlightedIndex(0);
                      setCountryPickerOpen(true);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      regionFilter === 'all'
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {pm.regionAll} ({eligibleCountries.length})
                  </button>
                  {availableRegions.map((regionKey) => {
                    const count = eligibleCountries.filter(
                      (c) => COUNTRY_META[c]?.region === regionKey,
                    ).length;
                    const active = regionFilter === regionKey;
                    return (
                      <button
                        key={regionKey}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setRegionFilter(regionKey);
                          setHighlightedIndex(0);
                          setCountryPickerOpen(true);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        {pm.regions[regionKey]} ({count})
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Combobox Trigger */}
              <div className="relative">
                <button
                  id="checkout-preferred-country"
                  type="button"
                  role="combobox"
                  aria-label={pm.preferredCountryAria}
                  aria-expanded={countryPickerOpen}
                  aria-haspopup="listbox"
                  aria-controls="checkout-country-listbox"
                  onClick={() => {
                    if (!countryPickerOpen) {
                      const idx = Math.max(0, filteredCountries.indexOf(selectedCountry));
                      setHighlightedIndex(idx);
                    }
                    setCountryPickerOpen((prev) => !prev);
                  }}
                  onKeyDown={handlePickerKeyDown}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm rounded-xl border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600/40 ${
                    isCountryEligible
                      ? 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-blue-400 dark:hover:border-blue-600'
                      : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Globe
                      className={`w-4 h-4 shrink-0 ${
                        isCountryEligible
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                    <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                      {selectedMeta?.iso || '—'}
                    </span>
                    <span className="font-semibold truncate">{selectedCountry}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400">
                      {COUNTRY_PRICE_MODIFIERS[selectedCountry]?.regionLabel}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        countryPickerOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                {/* Dropdown Search & Option List */}
                {countryPickerOpen && (
                  <div className="mt-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
                    <div className="p-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={countryQuery}
                          onChange={(e) => {
                            setCountryQuery(e.target.value);
                            setHighlightedIndex(0);
                          }}
                          onKeyDown={handlePickerKeyDown}
                          placeholder={pm.countrySearchPlaceholder}
                          aria-label={pm.countrySearchPlaceholder}
                          className="w-full pl-8 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                        />
                        {countryQuery && (
                          <button
                            type="button"
                            onClick={() => {
                              setCountryQuery('');
                              setHighlightedIndex(0);
                              searchInputRef.current?.focus();
                            }}
                            aria-label={pm.countrySearchClearAria}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      id="checkout-country-listbox"
                      role="listbox"
                      aria-label={pm.preferredCountryLabel}
                      className="max-h-56 overflow-y-auto p-1.5 space-y-0.5"
                    >
                      {filteredCountries.length === 0 ? (
                        <div className="py-6 px-3 text-center space-y-2">
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {pm.countryEmptyTitle}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {pm.countryEmptyDesc}
                          </p>
                          <button
                            type="button"
                            onClick={handleResetCountryFilters}
                            className="inline-flex items-center px-3 py-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-md transition-colors cursor-pointer"
                          >
                            {pm.resetFiltersBtn}
                          </button>
                        </div>
                      ) : (
                        filteredCountries.map((countryOption, idx) => {
                          const meta = COUNTRY_META[countryOption];
                          const isCurrent = selectedCountry === countryOption;
                          const isHighlighted = idx === highlightedIndex;
                          const optionPrice = getAccountPriceUsd(
                            service,
                            accountType,
                            countryOption,
                            priceOverride,
                          );
                          return (
                            <button
                              key={countryOption}
                              ref={(el) => {
                                optionRefs.current[idx] = el;
                              }}
                              type="button"
                              role="option"
                              aria-selected={isCurrent}
                              onMouseEnter={() => setHighlightedIndex(idx)}
                              onClick={() => handleSelectCountry(countryOption)}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-blue-50 dark:bg-blue-950/55 text-blue-700 dark:text-blue-200'
                                  : isHighlighted
                                    ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="font-mono text-[10px] font-bold w-7 text-center py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                                  {meta?.iso}
                                </span>
                                <span className="min-w-0">
                                  <span className="block font-semibold truncate">
                                    {countryOption}
                                  </span>
                                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                    {meta ? pm.regions[meta.region] : ''}
                                  </span>
                                </span>
                              </span>
                              <span className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                                  ${optionPrice.toFixed(2)}
                                </span>
                                {isCurrent && (
                                  <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                                )}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Inline warning when initial/active country is unsupported by this provider */}
              {!isCountryEligible && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>
                      <strong className="font-semibold">{pm.unavailableCountryTitle}:</strong>{' '}
                      {service.providerName} {pm.unavailableCountryPrefix} {selectedCountry}.
                    </span>
                  </div>
                  {eligibleCountries[0] && (
                    <button
                      type="button"
                      onClick={() => handleSelectCountry(eligibleCountries[0])}
                      className="px-3 py-1.5 text-[11px] font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {pm.unavailableCountrySwitchPrefix} {eligibleCountries[0]}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Order Confirmation Summary & Wallet Check */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs sm:text-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 pb-1.5 border-b border-slate-200/80 dark:border-slate-800">
                {pm.summaryHeading}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">{pm.providerLabel}</div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {service.providerName}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">{pm.countryLabel}</div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {selectedCountry}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">{pm.tierLabel}</div>
                  <div className="font-semibold text-blue-700 dark:text-blue-400">
                    {t.catalog.tierNames[accountType]}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  {pm.priceLabel} ({t.catalog.tierNames[accountType]})
                </span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  ${activePrice.toFixed(2)}
                </span>
              </div>

              {isAuthenticated && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">
                      {pm.walletBalanceLabel}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                      ${walletBalance.toFixed(2)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {hasSufficientBalance ? pm.remainingBalanceLabel : pm.shortfallLabel}
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        hasSufficientBalance
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {hasSufficientBalance
                        ? `$${remainingBalance.toFixed(2)}`
                        : `-$${shortfallAmount.toFixed(2)}`}
                    </span>
                  </div>
                </>
              )}
            </div>

            {!isAuthenticated ? (
              <div className="space-y-3">
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {pm.signInPrompt}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                >
                  {pm.signInToContinue}
                </button>
              </div>
            ) : !hasSufficientBalance ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                  <div className="flex items-start gap-2 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>{pm.shortfallTitle}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono tabular-nums">
                    <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-amber-200/70 dark:border-amber-800/60">
                      <div className="font-sans text-amber-700 dark:text-amber-300 truncate">
                        {pm.shortfallNeededLabel}
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        ${activePrice.toFixed(2)}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-amber-200/70 dark:border-amber-800/60">
                      <div className="font-sans text-amber-700 dark:text-amber-300 truncate">
                        {pm.shortfallCurrentLabel}
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        ${walletBalance.toFixed(2)}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-rose-200/80 dark:border-rose-800/60">
                      <div className="font-sans text-rose-700 dark:text-rose-300 truncate">
                        {pm.shortfallGapLabel}
                      </div>
                      <div className="font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                        ${shortfallAmount.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
                    {pm.shortfallNote}
                  </p>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  >
                    {pm.cancelBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDeposit();
                    }}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wallet className="w-4 h-4 shrink-0" />
                    <span>{pm.depositFundsBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {accountType === 'Personal'
                        ? pm.holderLabelPersonal
                        : pm.holderLabelCompany}
                    </label>
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder={
                        accountType === 'Personal'
                          ? pm.holderPlaceholderPersonal
                          : pm.holderPlaceholderCompany
                      }
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {pm.cityLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={destinationCity}
                      onChange={(e) => setDestinationCity(e.target.value)}
                      placeholder={`${pm.cityPlaceholderPrefix} ${selectedCountry}`}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
                    {error}
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {pm.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !isCountryEligible}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {loading
                        ? pm.provisioningBtn
                        : `${buyCtaLabel} · $${activePrice.toFixed(2)}`}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
