import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BellRing,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  Headphones,
  Lock,
  Mail,
  Menu,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Sun,
  TrendingDown,
  TrendingUp,
  Verified,
  Wallet,
  X,
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { saveRememberedAuthHint } from './lib/authMemory';
import { useLanguage } from './lib/i18n';
import { apiRequest, ensureCsrfToken } from './lib/apiClient';
import {
  ACCOUNT_TIERS,
  COUNTRY_PRICE_MODIFIERS,
  getAccountPriceUsd,
  SHIPPING_SERVICES,
  SUPPORTED_COUNTRIES,
  type AccountTier,
  type BaseTierPriceOverride,
  type CryptoCurrencyCode,
  type ShippingServiceItem,
  type SupportedCountry,
} from './data/shippingCatalog';
import {
  adminDeleteFirebaseUser,
  adminReviewFirebaseDeposit,
  adminReviewFirebaseRegistration,
  adminUpdateFirebaseOrder,
  adminUpdateFirebaseServicePrice,
  adminUpdateFirebaseTicketStatus,
  adminUpdateFirebaseUser,
  cancelFirebasePriceAlert,
  createFirebaseSupportTicket,
  createOrUpdateFirebasePriceAlert,
  deleteFirebasePriceAlert,
  ensureFirebaseUserProfile,
  fetchFirebaseUserPrivateInfo,
  logFirebaseResetEmailNotification,
  mapFirestoreAdminLog,
  mapFirestoreDeposit,
  mapFirestoreLoginLog,
  mapFirestoreNotification,
  mapFirestoreOrder,
  mapFirestorePriceAlert,
  mapFirestoreRegistrationPayment,
  mapFirestoreServicePriceOverride,
  mapFirestoreSupportTicket,
  mapFirestoreTransaction,
  mapFirestoreUserAccount,
  mapFirestoreWebsiteSettings,
  markFirebaseNotificationRead,
  purchaseFirebaseService,
  saveFirebaseWebsiteSettings,
  sendFirebaseSupportMessage,
  submitFirebaseDeposit,
  submitFirebaseRegistrationPayment,
  triggerFirebasePriceAlert,
  updateFirebaseProfile,
} from './services/firestoreMarketplace';
import {
  ADMIN_EMAIL,
  getActivationBlockedMessage,
  isExclusiveAdmin,
  isUserAccountApproved,
  REGISTRATION_FEE_USD,
  SUPPORT_EMAIL,
  type AdminLogEntry,
  type AuthMode,
  type CryptoPriceQuote,
  type DepositRecord,
  type EmailNotification,
  type LoginActivity,
  type PriceAlert,
  type RegistrationPayment,
  type SecurityContextInfo,
  type ServicePriceOverride,
  type ShippingOrder,
  type SupportMessage,
  type SupportTicket,
  type UserAccount,
  type WalletTransaction,
  type WebsiteSettings,
} from './types/marketplace';
import { ProviderLogo } from './components/ProviderLogo';
import { AuthModal } from './components/AuthModal';
import { DepositModal } from './components/DepositModal';
import {
  PaymentInstructionsModal,
  type InstructionAssetTab,
} from './components/PaymentInstructionsModal';
import { PurchaseModal } from './components/PurchaseModal';
import { ServiceDetailModal } from './components/ServiceDetailModal';
import { PriceAlertModal } from './components/PriceAlertModal';
import { FooterInfoModal, type FooterPageId } from './components/FooterInfoModal';
import { UserDashboard, type DashboardTab } from './components/UserDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { RegistrationVerificationView } from './components/RegistrationVerificationView';
import { LogisticsHomepage } from './components/LogisticsHomepage';

type ActiveView = 'marketplace' | 'dashboard' | 'admin';

const DEFAULT_SITE_SETTINGS: WebsiteSettings = {
  id: 'global',
  registrationFeeUsd: REGISTRATION_FEE_USD,
  minimumDepositUsd: 100,
  supportEmail: SUPPORT_EMAIL,
  marketplaceNotice:
    'Personal, Business & Corporate accounts across 14 countries starting from $100+ · Fund wallet via BTC, ETH & USDT.',
  requireRegistrationApproval: true,
  updatedBy: 'system',
  updatedAt: '',
};

const TESTIMONIALS = [
  {
    name: 'Michael T.',
    location: 'Texas, USA',
    quote:
      'Extremely professional platform. The ordering process was smooth and customer support was excellent.',
  },
  {
    name: 'James R.',
    location: 'London, UK',
    quote:
      'Very transparent pricing and a secure wallet system. Highly recommended.',
  },
  {
    name: 'Emily W.',
    location: 'Toronto, Canada',
    quote:
      'The dashboard is clean and easy to navigate. Great customer experience.',
  },
  {
    name: 'Carlos M.',
    location: 'Spain',
    quote: 'Fast processing and responsive support team. Five stars.',
  },
];

export default function App() {
  const { lang, setLang, t } = useLanguage();
  // Theme state (Light / Dark)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('bw_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('bw_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('bw_theme', 'light');
    }
  }, [darkMode]);

  // Navigation & Modals
  const [activeView, setActiveView] = useState<ActiveView>('marketplace');
  const [adminAccessError, setAdminAccessError] = useState<string>('');
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('dashboard');
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer on Escape, auto-close on lg resize, and lock background scroll while open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen]);

  const handleMobileAnchorClick = useCallback((sectionId: string) => {
    setMobileMenuOpen(false);
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 20);
    });
  }, []);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');
  const [authInitialMessage, setAuthInitialMessage] = useState<string>('');
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [paymentGuideOpen, setPaymentGuideOpen] = useState(false);
  const [paymentGuideAsset, setPaymentGuideAsset] = useState<InstructionAssetTab>('BTC');
  const [selectedService, setSelectedService] = useState<ShippingServiceItem | null>(null);
  const [detailService, setDetailService] = useState<ShippingServiceItem | null>(null);
  const [alertModalService, setAlertModalService] = useState<ShippingServiceItem | null>(null);
  const [alertModalInitialTier, setAlertModalInitialTier] = useState<AccountTier>('Personal');
  const [alertModalInitialCountry, setAlertModalInitialCountry] = useState<SupportedCountry>('United States');
  const [footerPage, setFooterPage] = useState<FooterPageId | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [faqSearchQuery, setFaqSearchQuery] = useState('');

  // Marketplace Filters & Live Crypto Prices
  const [preferredCountry, setPreferredCountry] = useState<SupportedCountry>('United States');
  const [selectedAccountType, setSelectedAccountType] = useState<AccountTier>('Business');
  const [cardSelectedTiers, setCardSelectedTiers] = useState<
    Record<string, 'Business' | 'Corporate'>
  >({});
  const [modalInitialTier, setModalInitialTier] = useState<AccountTier>('Business');
  const [quickBuyLoadingId, setQuickBuyLoadingId] = useState<string | null>(null);
  const [quickBuyResult, setQuickBuyResult] = useState<{
    providerName: string;
    accountType: AccountTier;
    country: SupportedCountry;
    price: number;
    trackingCode: string;
  } | null>(null);
  const [quickBuyError, setQuickBuyError] = useState<string>('');
  const [cryptoQuotes, setCryptoQuotes] = useState<CryptoPriceQuote[]>([
    { symbol: 'BTC', name: 'Bitcoin', priceUsd: 94850, change24h: 1.84 },
    { symbol: 'ETH', name: 'Ethereum', priceUsd: 3320, change24h: 1.22 },
    { symbol: 'USDT', name: 'Tether USD', priceUsd: 1.0, change24h: 0.01 },
  ]);
  const [cryptoUpdatedAt, setCryptoUpdatedAt] = useState<string>('');
  const [refreshingPrices, setRefreshingPrices] = useState(false);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'submitting' | 'subscribed' | 'error'>('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  // Auth & Security Context (JWT kept in memory + HttpOnly session cookie, never localStorage)
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('firebase');
  const [jwtToken, setJwtToken] = useState<string | null>(null);
  const jwtTokenRef = useRef<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [verificationPreviewCode, setVerificationPreviewCode] = useState<string>('');
  const [securityCtx, setSecurityCtx] = useState<SecurityContextInfo>({
    ipAddress: '127.0.0.1',
    userAgent: 'Browser',
    deviceLabel: 'Desktop Browser',
    tlsActive: true,
  });

  useEffect(() => {
    jwtTokenRef.current = jwtToken;
  }, [jwtToken]);

  const authModalOpenRef = useRef(authModalOpen);
  useEffect(() => {
    authModalOpenRef.current = authModalOpen;
  }, [authModalOpen]);

  const securityCtxRef = useRef(securityCtx);
  useEffect(() => {
    securityCtxRef.current = securityCtx;
  }, [securityCtx]);

  const preferredCountryRef = useRef(preferredCountry);
  useEffect(() => {
    preferredCountryRef.current = preferredCountry;
  }, [preferredCountry]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('bw_jwt_token');
    }
  }, []);

  // Account & Admin Data
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [registrationPayments, setRegistrationPayments] = useState<RegistrationPayment[]>([]);
  const [orders, setOrders] = useState<ShippingOrder[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [notifications, setNotifications] = useState<EmailNotification[]>([]);
  const [loginLogs, setLoginLogs] = useState<LoginActivity[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserAccount[]>([]);
  const [adminLogs, setAdminLogs] = useState<AdminLogEntry[]>([]);
  const [siteSettings, setSiteSettings] = useState<WebsiteSettings>(DEFAULT_SITE_SETTINGS);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [servicePricingMap, setServicePricingMap] = useState<Record<string, BaseTierPriceOverride>>({});
  const triggeredAlertIdsRef = useRef<Set<string>>(new Set());

  const applyServicePricingList = useCallback((list: ServicePriceOverride[]) => {
    const next: Record<string, BaseTierPriceOverride> = {};
    for (const item of list) {
      if (item && item.serviceId) {
        next[item.serviceId] = {
          personalPrice: Number(item.personalPrice),
          businessPrice: Number(item.businessPrice),
          corporatePrice: Number(item.corporatePrice),
        };
      }
    }
    setServicePricingMap(next);
  }, []);

  const loadCryptoPrices = useCallback(async () => {
    setRefreshingPrices(true);
    try {
      const res = await apiRequest<{
        updatedAt: string;
        quotes: CryptoPriceQuote[];
      }>('/api/crypto/prices');
      if (Array.isArray(res.quotes) && res.quotes.length > 0) {
        setCryptoQuotes(res.quotes);
        setCryptoUpdatedAt(res.updatedAt || new Date().toISOString());
      }
    } catch {
      // Keep fallback quotes quietly
    } finally {
      setRefreshingPrices(false);
    }
  }, []);

  // Fetch CSRF, IP security context, live crypto prices, and public pricing overrides on boot
  useEffect(() => {
    void ensureCsrfToken().catch(() => {});
    void loadCryptoPrices();
    apiRequest<{ servicePricing: ServicePriceOverride[] }>('/api/catalog/pricing')
      .then((res) => {
        if (Array.isArray(res.servicePricing) && res.servicePricing.length > 0) {
          applyServicePricingList(res.servicePricing);
        }
      })
      .catch(() => {});
    apiRequest<{ siteSettings: WebsiteSettings }>('/api/settings')
      .then((res) => {
        if (res.siteSettings) setSiteSettings(res.siteSettings);
      })
      .catch(() => {});
    apiRequest<SecurityContextInfo>('/api/security/context')
      .then((ctx) => setSecurityCtx(ctx))
      .catch(() => {});
  }, [loadCryptoPrices, applyServicePricingList]);

  // Hydrate Express JWT dashboard when cookie/memory session is active
  const refreshJwtDashboard = useCallback(
    async (token?: string | null) => {
      try {
        const res = await apiRequest<{
          user: UserAccount;
          deposits: DepositRecord[];
          registrationPayments: RegistrationPayment[];
          orders: ShippingOrder[];
          transactions: WalletTransaction[];
          notifications: EmailNotification[];
          loginLogs: LoginActivity[];
          supportTickets: SupportTicket[];
          supportMessages: SupportMessage[];
          priceAlerts: PriceAlert[];
          servicePricing: ServicePriceOverride[];
          allUsers: UserAccount[];
          adminLogs?: AdminLogEntry[];
          siteSettings?: WebsiteSettings;
        }>('/api/jwt/dashboard', { jwtToken: token || jwtTokenRef.current || undefined });
        setAuthMode('jwt');
        setCurrentUser(res.user);
        setDeposits(res.deposits || []);
        setRegistrationPayments(res.registrationPayments || []);
        setOrders(res.orders || []);
        setTransactions(res.transactions || []);
        setNotifications(res.notifications || []);
        setLoginLogs(res.loginLogs || []);
        setSupportTickets(res.supportTickets || []);
        setSupportMessages(res.supportMessages || []);
        setPriceAlerts(res.priceAlerts || []);
        applyServicePricingList(res.servicePricing || []);
        setAdminUsers(res.allUsers || []);
        setAdminLogs(res.adminLogs || []);
        if (res.siteSettings) {
          setSiteSettings(res.siteSettings);
        }
        if (SUPPORTED_COUNTRIES.includes(res.user.country as SupportedCountry)) {
          setPreferredCountry(res.user.country as SupportedCountry);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (
          msg === 'Your account is awaiting administrator approval.' ||
          msg === 'Your registration was not approved. Please contact support.' ||
          msg === 'Your account has been suspended. Contact support.'
        ) {
          setAdminAccessError(msg);
        }
        jwtTokenRef.current = null;
        setJwtToken(null);
        setCurrentUser(null);
        setRegistrationPayments([]);
        setAdminLogs([]);
        setActiveView('marketplace');
      } finally {
        setAuthReady(true);
      }
    },
    [applyServicePricingList],
  );

  const syncGoogleRecordWithServer = useCallback(
    async (
      fbUser: FirebaseUser,
      extra?: {
        fullName?: string;
        username?: string;
        country?: string;
        phoneNumber?: string;
      },
    ) => {
      try {
        const idToken = await fbUser.getIdToken();
        await apiRequest('/api/auth/google-sync', {
          method: 'POST',
          body: {
            idToken,
            fullName: extra?.fullName || fbUser.displayName || undefined,
            username: extra?.username || undefined,
            country: extra?.country || preferredCountryRef.current,
            phoneNumber: extra?.phoneNumber || fbUser.phoneNumber || undefined,
          },
        });
      } catch {
        // Non-fatal best-effort sync to Express store
      }
    },
    [],
  );

  // Listen to Firebase Auth state & restore HttpOnly session cookie if signed out of Firebase
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        if (authModalOpenRef.current) {
          setAuthReady(true);
          return;
        }
        try {
          const fbEmailLower = (fbUser.email || '').trim().toLowerCase();
          if (fbEmailLower === ADMIN_EMAIL && !fbUser.emailVerified) {
            await signOut(auth).catch(() => {});
            setCurrentUser(null);
            setAdminAccessError(
              `Please verify your administrator email (${ADMIN_EMAIL}) before accessing the Admin Portal, or sign in with Google.`,
            );
            setActiveView('marketplace');
            return;
          }
          const ctx = securityCtxRef.current;
          const isPasswordProvider = fbUser.providerData.some(
            (p) => p.providerId === 'password',
          );
          const profile = await ensureFirebaseUserProfile({
            uid: fbUser.uid,
            email: fbUser.email || '',
            fullName: fbUser.displayName || 'BlueWhale Member',
            username: (fbUser.email || 'member').split('@')[0],
            country: preferredCountryRef.current,
            phoneNumber: fbUser.phoneNumber || '+1-555-0100',
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
            deviceLabel: ctx.deviceLabel,
            authMethod: isPasswordProvider ? 'Email/Password' : 'Google OAuth',
          });
          void syncGoogleRecordWithServer(fbUser, {
            fullName: profile.fullName,
            username: profile.username,
            country: profile.country,
            phoneNumber: profile.phoneNumber,
          });
          saveRememberedAuthHint({
            email: profile.email || fbUser.email || '',
            fullName: profile.fullName,
            authProvider: 'google',
          });
          if (!isUserAccountApproved(profile)) {
            const blockedMsg = getActivationBlockedMessage(profile);
            await signOut(auth).catch(() => {});
            setCurrentUser(null);
            setAdminAccessError(blockedMsg);
            setActiveView('marketplace');
            return;
          }
          setAuthMode('firebase');
          setCurrentUser(profile);
          if (SUPPORTED_COUNTRIES.includes(profile.country as SupportedCountry)) {
            setPreferredCountry(profile.country as SupportedCountry);
          }
        } catch (err) {
          console.error('Failed to sync Firebase user profile:', err);
        } finally {
          setAuthReady(true);
        }
      } else if (jwtTokenRef.current) {
        void refreshJwtDashboard(jwtTokenRef.current);
      } else {
        try {
          const sessionRes = await apiRequest<{
            user: UserAccount | null;
            token?: string;
            blockedMessage?: string;
          }>('/api/auth/session');
          if (sessionRes.user && isUserAccountApproved(sessionRes.user)) {
            const restoredToken = sessionRes.token || 'cookie-session';
            jwtTokenRef.current = restoredToken;
            setJwtToken(restoredToken);
            setAuthMode('jwt');
            setCurrentUser(sessionRes.user);
            saveRememberedAuthHint({
              email: sessionRes.user.email,
              fullName: sessionRes.user.fullName,
              authProvider: 'password',
            });
            await refreshJwtDashboard(restoredToken);
            return;
          }
          if (sessionRes.blockedMessage) {
            setAdminAccessError(sessionRes.blockedMessage);
          }
        } catch {
          // No active Express cookie session
        }
        setCurrentUser(null);
        setDeposits([]);
        setRegistrationPayments([]);
        setOrders([]);
        setTransactions([]);
        setNotifications([]);
        setLoginLogs([]);
        setSupportTickets([]);
        setSupportMessages([]);
        setPriceAlerts([]);
        setAdminUsers([]);
        setAdminLogs([]);
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [refreshJwtDashboard, syncGoogleRecordWithServer]);

  // Attach real-time Firestore listeners when authenticated via Firebase
  useEffect(() => {
    if (!authReady || authMode !== 'firebase' || !currentUser?.uid) return;

    let active = true;
    const uid = currentUser.uid;
    const isAdmin = isExclusiveAdmin(currentUser);

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Record<string, unknown>;
          setCurrentUser((prev) => {
            if (!prev) return prev;
            const nextProfile = mapFirestoreUserAccount(d, {
              email: prev.email,
              phoneNumber: prev.phoneNumber,
            });
            if (!isUserAccountApproved(nextProfile)) {
              const blockedMsg = getActivationBlockedMessage(nextProfile);
              setAdminAccessError(blockedMsg);
              setActiveView('marketplace');
              void signOut(auth).catch(() => {});
              return null;
            }
            return nextProfile;
          });
        } else {
          setCurrentUser(null);
          setActiveView('marketplace');
          void signOut(auth).catch(() => {});
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const depQuery = isAdmin
      ? collection(db, 'deposits')
      : query(collection(db, 'deposits'), where('userId', '==', uid));
    const unsubDeposits = onSnapshot(
      depQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFirestoreDeposit(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setDeposits(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'deposits'),
    );

    const ordQuery = isAdmin
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('userId', '==', uid));
    const unsubOrders = onSnapshot(
      ordQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFirestoreOrder(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setOrders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
    );

    const txQuery = isAdmin
      ? collection(db, 'transactions')
      : query(collection(db, 'transactions'), where('userId', '==', uid));
    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFirestoreTransaction(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setTransactions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions'),
    );

    const notifQuery = query(collection(db, 'notifications'), where('userId', '==', uid));
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFirestoreNotification(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications'),
    );

    const logsQuery = isAdmin
      ? collection(db, 'loginLogs')
      : query(collection(db, 'loginLogs'), where('userId', '==', uid));
    const unsubLogs = onSnapshot(
      logsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFirestoreLoginLog(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setLoginLogs(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'loginLogs'),
    );

    const ticketQuery = isAdmin
      ? collection(db, 'supportTickets')
      : query(collection(db, 'supportTickets'), where('userId', '==', uid));
    const unsubTickets = onSnapshot(
      ticketQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFirestoreSupportTicket(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        setSupportTickets(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'supportTickets'),
    );

    const alertsQuery = isAdmin
      ? collection(db, 'priceAlerts')
      : query(collection(db, 'priceAlerts'), where('userId', '==', uid));
    const unsubAlerts = onSnapshot(
      alertsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFirestorePriceAlert(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        setPriceAlerts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'priceAlerts'),
    );

    const pricingQuery = query(collection(db, 'servicePricing'), where('isPublic', '==', true));
    const unsubPricing = onSnapshot(
      pricingQuery,
      (snap) => {
        const list = snap.docs.map((d) =>
          mapFirestoreServicePriceOverride(d.id, d.data() as Record<string, unknown>),
        );
        applyServicePricingList(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'servicePricing'),
    );

    const regPayQuery = isAdmin
      ? collection(db, 'registrationPayments')
      : query(collection(db, 'registrationPayments'), where('userId', '==', uid));
    const unsubRegPay = onSnapshot(
      regPayQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFirestoreRegistrationPayment(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setRegistrationPayments(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'registrationPayments'),
    );

    let unsubAdminUsers: (() => void) | undefined;
    let unsubAdminLogs: (() => void) | undefined;
    if (isAdmin) {
      unsubAdminUsers = onSnapshot(
        collection(db, 'users'),
        (snap) => {
          void Promise.all(
            snap.docs.map(async (d) => {
              const data = d.data() as Record<string, unknown>;
              const uidVal = String(data.uid || d.id);
              const priv = await fetchFirebaseUserPrivateInfo(uidVal);
              return mapFirestoreUserAccount(data, priv);
            }),
          ).then((list) => {
            if (active) setAdminUsers(list);
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
      );

      unsubAdminLogs = onSnapshot(
        collection(db, 'adminLogs'),
        (snap) => {
          const list = snap.docs
            .map((d) => mapFirestoreAdminLog(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setAdminLogs(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'adminLogs'),
      );
    }

    const unsubSiteSettings = onSnapshot(
      doc(db, 'siteSettings', 'global'),
      (snap) => {
        if (snap.exists()) {
          setSiteSettings(mapFirestoreWebsiteSettings(snap.id, snap.data() as Record<string, unknown>));
        }
      },
      () => {
        // Ignore if global settings document has not been created yet
      },
    );

    return () => {
      active = false;
      unsubUser();
      unsubDeposits();
      unsubOrders();
      unsubTx();
      unsubNotifs();
      unsubLogs();
      unsubTickets();
      unsubAlerts();
      unsubPricing();
      unsubRegPay();
      unsubSiteSettings();
      if (unsubAdminUsers) unsubAdminUsers();
      if (unsubAdminLogs) unsubAdminLogs();
    };
  }, [authReady, authMode, currentUser?.uid, currentUser?.role, currentUser?.email, applyServicePricingList]);

  // Listen to public Firestore servicePricing updates when using Firebase without an active session
  useEffect(() => {
    if (jwtToken || authMode !== 'firebase' || currentUser?.uid) return;
    const pricingQuery = query(collection(db, 'servicePricing'), where('isPublic', '==', true));
    const unsub = onSnapshot(
      pricingQuery,
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) =>
            mapFirestoreServicePriceOverride(d.id, d.data() as Record<string, unknown>),
          );
          applyServicePricingList(list);
        }
      },
      () => {
        // Public pricing falls back cleanly to catalog / API defaults if Firestore isn't populated
      },
    );
    return () => unsub();
  }, [jwtToken, authMode, currentUser?.uid, applyServicePricingList]);

  // Automatic Firebase-mode Price Drop Alert evaluator for the approved signed-in user
  useEffect(() => {
    if (authMode !== 'firebase' || !currentUser?.uid || !isUserAccountApproved(currentUser)) return;
    for (const alert of priceAlerts) {
      if (alert.userId !== currentUser.uid || alert.status !== 'Active') continue;
      if (triggeredAlertIdsRef.current.has(alert.id)) continue;
      const svc = SHIPPING_SERVICES.find((s) => s.id === alert.serviceId);
      if (!svc) continue;
      const livePrice = getAccountPriceUsd(
        svc,
        alert.accountType,
        alert.country,
        servicePricingMap[alert.serviceId] || null,
      );
      if (livePrice < alert.targetPrice) {
        triggeredAlertIdsRef.current.add(alert.id);
        void triggerFirebasePriceAlert({ alert, livePrice }).catch(() => {
          triggeredAlertIdsRef.current.delete(alert.id);
        });
      }
    }
  }, [authMode, currentUser?.uid, priceAlerts, servicePricingMap]);

  const memberLocked = Boolean(currentUser && !isUserAccountApproved(currentUser));
  const isApprovedMember = Boolean(currentUser && isUserAccountApproved(currentUser));

  const navigateToView = useCallback(
    (target: ActiveView) => {
      if (target === 'admin') {
        if (!currentUser) {
          setActiveView('marketplace');
          if (typeof window !== 'undefined' && window.location.pathname !== '/') {
            window.history.replaceState({}, '', '/');
          }
          setAuthInitialTab('login');
          setAuthInitialMessage('');
          setAuthModalOpen(true);
          return;
        }
        if (!isExclusiveAdmin(currentUser)) {
          setAdminAccessError(
            'Access Denied: Administrator privileges are required to view this page.',
          );
          setActiveView('marketplace');
          if (typeof window !== 'undefined' && window.location.pathname !== '/') {
            window.history.replaceState({}, '', '/');
          }
          return;
        }
        setAdminAccessError('');
        setActiveView('admin');
        if (typeof window !== 'undefined' && window.location.pathname !== '/admin') {
          window.history.pushState({}, '', '/admin');
        }
        return;
      }

      if (target === 'dashboard') {
        if (!currentUser) {
          setActiveView('marketplace');
          if (typeof window !== 'undefined' && window.location.pathname !== '/') {
            window.history.replaceState({}, '', '/');
          }
          setAuthInitialTab('login');
          setAuthInitialMessage('');
          setAuthModalOpen(true);
          return;
        }
        if (!isUserAccountApproved(currentUser)) {
          const blockedMsg = getActivationBlockedMessage(currentUser);
          setAdminAccessError(blockedMsg);
          setActiveView('marketplace');
          if (typeof window !== 'undefined' && window.location.pathname !== '/') {
            window.history.replaceState({}, '', '/');
          }
          return;
        }
        setAdminAccessError('');
        setActiveView('dashboard');
        if (typeof window !== 'undefined' && window.location.pathname !== '/dashboard') {
          window.history.pushState({}, '', '/dashboard');
        }
        return;
      }

      setAdminAccessError('');
      setActiveView(target);
      if (
        typeof window !== 'undefined' &&
        (window.location.pathname.startsWith('/admin') ||
          window.location.pathname.startsWith('/dashboard'))
      ) {
        window.history.pushState({}, '', '/');
      }
    },
    [currentUser],
  );

  // Enforce strict /dashboard and /admin URL routing access control even if manually entered
  useEffect(() => {
    if (!authReady || typeof window === 'undefined') return;

    const evaluateRoute = () => {
      const pathname = window.location.pathname;
      if (pathname.startsWith('/admin')) {
        if (!currentUser) {
          setActiveView('marketplace');
          window.history.replaceState({}, '', '/');
          setAuthInitialTab('login');
          setAuthInitialMessage('');
          setAuthModalOpen(true);
        } else if (isExclusiveAdmin(currentUser)) {
          setAdminAccessError('');
          setActiveView('admin');
        } else {
          setActiveView('marketplace');
          setAdminAccessError(
            'Access Denied: Administrator privileges are required to view this page.',
          );
          window.history.replaceState({}, '', '/');
        }
      } else if (pathname.startsWith('/dashboard') || pathname.startsWith('/user-dashboard')) {
        if (!currentUser) {
          setActiveView('marketplace');
          window.history.replaceState({}, '', '/');
          setAuthInitialTab('login');
          setAuthInitialMessage('');
          setAuthModalOpen(true);
        } else if (!isUserAccountApproved(currentUser)) {
          setActiveView('marketplace');
          setAdminAccessError(getActivationBlockedMessage(currentUser));
          window.history.replaceState({}, '', '/');
        } else {
          setAdminAccessError('');
          setActiveView('dashboard');
        }
      } else if (activeView === 'admin' && !isExclusiveAdmin(currentUser)) {
        setActiveView('marketplace');
      } else if (activeView === 'dashboard' && (!currentUser || !isUserAccountApproved(currentUser))) {
        setActiveView('marketplace');
      }
    };

    evaluateRoute();
    window.addEventListener('popstate', evaluateRoute);
    return () => window.removeEventListener('popstate', evaluateRoute);
  }, [authReady, currentUser, activeView]);

  // Keep JWT status/wallet balance/approvals synchronized when signed in under JWT mode
  useEffect(() => {
    if (!authReady || authMode !== 'jwt' || !jwtToken) return;
    const hasPendingDeposit = deposits.some((d) => d.status === 'Pending');
    if (activeView === 'marketplace' && !hasPendingDeposit && !memberLocked) return;

    const timer = window.setInterval(() => {
      void refreshJwtDashboard(jwtToken);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [authReady, authMode, jwtToken, activeView, deposits, memberLocked, refreshJwtDashboard]);

  const filteredServices = useMemo(() => {
    return SHIPPING_SERVICES.filter((svc) => svc.countries.includes(preferredCountry));
  }, [preferredCountry]);

  const filteredFaqs = useMemo(() => {
    const indexed = t.faq.items.map((item, idx) => ({ ...item, idx }));
    const queryText = faqSearchQuery.trim().toLowerCase();
    if (!queryText) return indexed;
    return indexed.filter(
      (item) =>
        item.question.toLowerCase().includes(queryText) ||
        item.answer.toLowerCase().includes(queryText),
    );
  }, [faqSearchQuery, t.faq.items]);

  async function handleSignOut() {
    if (authMode === 'firebase') {
      await signOut(auth);
    }
    if (authMode === 'jwt' || jwtTokenRef.current) {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
        jwtToken: jwtTokenRef.current || undefined,
      }).catch(() => {});
    }
    localStorage.removeItem('bw_jwt_token');
    jwtTokenRef.current = null;
    setJwtToken(null);
    setCurrentUser(null);
    setRegistrationPayments([]);
    setAdminLogs([]);
    setAdminAccessError('');
    setVerificationPreviewCode('');
    navigateToView('marketplace');
  }

  function handleOpenDepositFlow() {
    if (!currentUser) {
      setAuthInitialTab('login');
      setAuthInitialMessage('');
      setAuthModalOpen(true);
      return;
    }
    if (!isUserAccountApproved(currentUser)) {
      setAdminAccessError(getActivationBlockedMessage(currentUser));
      navigateToView('marketplace');
      return;
    }
    setDepositModalOpen(true);
  }

  function openDashboard(targetTab: DashboardTab = 'dashboard') {
    if (!currentUser) {
      setAuthInitialTab('login');
      setAuthInitialMessage('');
      setAuthModalOpen(true);
      return;
    }
    if (!isUserAccountApproved(currentUser)) {
      setAdminAccessError(getActivationBlockedMessage(currentUser));
      navigateToView('marketplace');
      return;
    }
    setDashboardTab(targetTab);
    navigateToView('dashboard');
  }

  async function handleSubmitRegistrationPayment(payload: {
    amount: number;
    currency: CryptoCurrencyCode;
    walletAddress: string;
    txId: string;
    receiptDataUrl: string;
    receiptFileName: string;
  }) {
    if (!currentUser) throw new Error('Authentication required');
    if (authMode === 'firebase') {
      await submitFirebaseRegistrationPayment({
        user: currentUser,
        ...payload,
      });
    } else if (jwtToken) {
      await apiRequest('/api/jwt/registration-payment', {
        method: 'POST',
        jwtToken,
        body: {
          amount: payload.amount,
          currency: payload.currency,
          txId: payload.txId,
          receiptDataUrl: payload.receiptDataUrl,
          receiptFileName: payload.receiptFileName,
        },
      });
      await refreshJwtDashboard(jwtToken);
    }
  }

  async function handleVerifyOptionalEmail(code: string) {
    if (authMode !== 'jwt' || !jwtToken) return;
    const res = await apiRequest<{ user: UserAccount }>('/api/auth/verify-email', {
      method: 'POST',
      jwtToken,
      body: { code },
    });
    setCurrentUser(res.user);
    await refreshJwtDashboard(jwtToken);
  }

  async function handleDepositSubmit(payload: {
    amount: number;
    currency: CryptoCurrencyCode;
    walletAddress: string;
    txHash: string;
    receiptUrl?: string;
    receiptDataUrl?: string;
    receiptFileName: string;
  }) {
    if (!currentUser) throw new Error('Authentication required');
    if (!isUserAccountApproved(currentUser)) {
      throw new Error('Your registration payment is currently awaiting administrator approval.');
    }
    if (authMode === 'firebase') {
      await submitFirebaseDeposit({
        user: currentUser,
        ...payload,
      });
    } else {
      await apiRequest('/api/jwt/deposits', {
        method: 'POST',
        jwtToken,
        body: {
          amount: payload.amount,
          currency: payload.currency,
          txHash: payload.txHash,
          ...(payload.receiptUrl ? { receiptUrl: payload.receiptUrl } : {}),
          ...(payload.receiptDataUrl ? { receiptDataUrl: payload.receiptDataUrl } : {}),
          receiptFileName: payload.receiptFileName,
        },
      });
      await refreshJwtDashboard(jwtToken || 'cookie-session');
    }
  }

  async function handleConfirmPurchase(payload: {
    service: ShippingServiceItem;
    accountType: AccountTier;
    country: SupportedCountry;
    recipientName: string;
    destinationCity: string;
  }): Promise<{ trackingCode: string }> {
    if (!currentUser) throw new Error('Please sign in first.');
    if (!isUserAccountApproved(currentUser)) {
      throw new Error('Your registration payment is currently awaiting administrator approval.');
    }
    if (authMode === 'firebase') {
      return purchaseFirebaseService({
        user: currentUser,
        ...payload,
      });
    }
    if (jwtToken) {
      const res = await apiRequest<{ order: ShippingOrder }>('/api/jwt/orders', {
        method: 'POST',
        jwtToken,
        body: {
          serviceId: payload.service.id,
          accountType: payload.accountType,
          country: payload.country,
          recipientName: payload.recipientName,
          destinationCity: payload.destinationCity,
        },
      });
      await refreshJwtDashboard(jwtToken);
      return { trackingCode: res.order.trackingCode };
    }
    throw new Error('Authentication session missing.');
  }

  function getCardTier(serviceId: string): 'Business' | 'Corporate' {
    return cardSelectedTiers[serviceId] ?? (selectedAccountType === 'Corporate' ? 'Corporate' : 'Business');
  }

  function openPurchaseForService(service: ShippingServiceItem, tier: AccountTier) {
    setModalInitialTier(tier);
    setSelectedService(service);
  }

  async function handleQuickBuy(service: ShippingServiceItem, tierOverride?: AccountTier) {
    if (!isApprovedMember) return;
    const resolvedTier = tierOverride ?? getCardTier(service.id);
    const activePrice = getAccountPriceUsd(
      service,
      resolvedTier,
      preferredCountry,
      servicePricingMap[service.id] || null,
    );
    if (!currentUser || currentUser.walletBalance < activePrice) {
      openPurchaseForService(service, resolvedTier);
      return;
    }

    setQuickBuyError('');
    setQuickBuyResult(null);
    setQuickBuyLoadingId(service.id);
    try {
      const result = await handleConfirmPurchase({
        service,
        accountType: resolvedTier,
        country: preferredCountry,
        recipientName: currentUser.fullName || currentUser.username || 'Verified Account Holder',
        destinationCity: preferredCountry,
      });
      setQuickBuyResult({
        providerName: service.providerName,
        accountType: resolvedTier,
        country: preferredCountry,
        price: activePrice,
        trackingCode: result.trackingCode,
      });
    } catch (error) {
      setQuickBuyError(
        error instanceof Error ? error.message : 'Quick Buy could not be completed.',
      );
    } finally {
      setQuickBuyLoadingId(null);
    }
  }

  function handleOpenPriceAlertModal(
    service: ShippingServiceItem,
    tier: AccountTier = selectedAccountType,
    country: SupportedCountry = preferredCountry,
  ) {
    if (!isApprovedMember) return;
    setAlertModalInitialTier(tier);
    setAlertModalInitialCountry(country);
    setAlertModalService(service);
  }

  async function handleSavePriceAlert(payload: {
    service: ShippingServiceItem;
    accountType: AccountTier;
    country: SupportedCountry;
    targetPrice: number;
    currentPrice: number;
    existingAlertId?: string;
  }) {
    if (!currentUser) throw new Error('Please sign in first.');
    if (authMode === 'firebase') {
      await createOrUpdateFirebasePriceAlert({
        user: currentUser,
        ...payload,
      });
      return;
    }
    if (jwtToken) {
      await apiRequest('/api/jwt/price-alerts', {
        method: 'POST',
        jwtToken,
        body: {
          serviceId: payload.service.id,
          accountType: payload.accountType,
          country: payload.country,
          targetPrice: payload.targetPrice,
          existingAlertId: payload.existingAlertId,
        },
      });
      await refreshJwtDashboard(jwtToken);
      return;
    }
    throw new Error('Authentication session missing.');
  }

  async function handleCancelPriceAlert(alertId: string) {
    if (authMode === 'firebase') {
      await cancelFirebasePriceAlert(alertId);
      return;
    }
    if (jwtToken) {
      await apiRequest(`/api/jwt/price-alerts/${alertId}/cancel`, {
        method: 'POST',
        jwtToken,
      });
      await refreshJwtDashboard(jwtToken);
    }
  }

  async function handleDeletePriceAlert(alertId: string) {
    if (authMode === 'firebase') {
      await deleteFirebasePriceAlert(alertId);
      return;
    }
    if (jwtToken) {
      await apiRequest(`/api/jwt/price-alerts/${alertId}`, {
        method: 'DELETE',
        jwtToken,
      });
      await refreshJwtDashboard(jwtToken);
    }
  }

  async function handleMarkNotificationRead(notifId: string) {
    if (authMode === 'firebase') {
      await markFirebaseNotificationRead(notifId);
      return;
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
    );
    if (jwtToken) {
      await apiRequest(`/api/jwt/notifications/${notifId}/read`, {
        method: 'POST',
        jwtToken,
      }).catch(() => {});
    }
  }

  function handleBuyFromAlert(alert: PriceAlert) {
    const svc = SHIPPING_SERVICES.find((s) => s.id === alert.serviceId);
    if (!svc) return;
    setSelectedAccountType(alert.accountType);
    if (SUPPORTED_COUNTRIES.includes(alert.country)) {
      setPreferredCountry(alert.country);
    }
    setActiveView('marketplace');
    openPurchaseForService(svc, alert.accountType);
  }

  const unreadPriceAlertNotifs = useMemo(
    () => notifications.filter((n) => n.category === 'price_alert' && !n.read),
    [notifications],
  );

  async function handleNewsletterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNewsletterStatus('submitting');
    setNewsletterMessage('');
    try {
      const res = await apiRequest<{ subscribed: boolean; email: string }>('/api/newsletter/subscribe', {
        method: 'POST',
        body: { email: newsletterEmail },
      });
      setNewsletterStatus('subscribed');
      setNewsletterMessage(`Subscribed ${res.email} to verified account inventory & pricing updates.`);
      setNewsletterEmail('');
    } catch (error) {
      setNewsletterStatus('error');
      setNewsletterMessage(error instanceof Error ? error.message : 'Unable to subscribe.');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Navigation Bar — Single-row 3-Zone Contract */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-3 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              if (!currentUser) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
              }
              navigateToView('marketplace');
            }}
            className="font-display text-[15px] sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer leading-none"
          >
            BlueWhale Markethub
          </button>

          {/* Zone 2: Inline single-line nav links (lg+ only; hidden below lg to avoid crowding) */}
          {!currentUser ? (
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              <a
                href="#logistics-services"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {t.logistics.nav.services}
              </a>
              <a
                href="#logistics-how-it-works"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {t.logistics.nav.howItWorks}
              </a>
              <a
                href="#logistics-coverage"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {t.logistics.nav.coverage}
              </a>
              <a
                href="#logistics-faq"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {t.logistics.nav.faq}
              </a>
            </nav>
          ) : isApprovedMember ? (
            <nav
              aria-label="Member navigation"
              className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              <button
                type="button"
                onClick={() => navigateToView('marketplace')}
                className={`hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'marketplace' ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''
                }`}
              >
                {t.nav.marketplace}
              </button>
              <a
                href="#providers"
                onClick={() => navigateToView('marketplace')}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.providers}
              </a>
              <a
                href="#how-it-works"
                onClick={() => navigateToView('marketplace')}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.howItWorks}
              </a>
              <button
                type="button"
                onClick={handleOpenDepositFlow}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.wallet}
              </button>
              <button
                type="button"
                onClick={() => openDashboard('dashboard')}
                className={`hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'dashboard' ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''
                }`}
              >
                {t.nav.dashboard}
              </button>
              {isExclusiveAdmin(currentUser) && (
                <button
                  type="button"
                  onClick={() => navigateToView('admin')}
                  className={`hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeView === 'admin' ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''
                  }`}
                >
                  {t.nav.admin}
                </button>
              )}
            </nav>
          ) : (
            <div className="hidden lg:flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.approvalRequired}</span>
            </div>
          )}

          {/* Zone 3: Compact EN|ES + Hamburger below lg; full controls at lg+ */}
          <div className="flex items-center gap-2 lg:gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shrink-0"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 text-[11px] font-semibold leading-none rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  lang === 'en'
                    ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-2 py-1 text-[11px] font-semibold leading-none rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  lang === 'es'
                    ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                ES
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="hidden lg:inline-flex items-center justify-center p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {currentUser ? (
              <div className="hidden lg:flex items-center gap-2 shrink-0">
                {!memberLocked && (
                  <button
                    type="button"
                    onClick={() => openDashboard('wallet')}
                    className="px-3.5 py-2 text-xs font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    ${currentUser.walletBalance.toFixed(2)}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.nav.signOut}
                </button>
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialMessage('');
                    setAuthInitialTab('login');
                    setAuthModalOpen(true);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.logistics.nav.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialMessage('');
                    setAuthInitialTab('register');
                    setAuthModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.logistics.nav.getStarted}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label="Toggle navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Over Mobile / Tablet Drawer (Outside header so backdrop-blur never traps position:fixed) */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 lg:hidden flex justify-end"
        >
          {/* Backdrop click-to-close */}
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-xs"
          />

          {/* Scrollable Slide-Over Panel */}
          <div className="relative w-full max-w-[320px] h-full bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
            {/* Drawer Header */}
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
              <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                BlueWhale Markethub
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Links & Preferences */}
            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
              <nav className="space-y-1">
                {!currentUser ? (
                  <>
                    <a
                      href="#logistics-services"
                      onClick={(e) => {
                        e.preventDefault();
                        handleMobileAnchorClick('logistics-services');
                      }}
                      className="flex items-center justify-between w-full px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                    >
                      <span>{t.logistics.nav.services}</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </a>
                    <a
                      href="#logistics-how-it-works"
                      onClick={(e) => {
                        e.preventDefault();
                        handleMobileAnchorClick('logistics-how-it-works');
                      }}
                      className="flex items-center justify-between w-full px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                    >
                      <span>{t.logistics.nav.howItWorks}</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </a>
                    <a
                      href="#logistics-coverage"
                      onClick={(e) => {
                        e.preventDefault();
                        handleMobileAnchorClick('logistics-coverage');
                      }}
                      className="flex items-center justify-between w-full px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                    >
                      <span>{t.logistics.nav.coverage}</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </a>
                    <a
                      href="#logistics-faq"
                      onClick={(e) => {
                        e.preventDefault();
                        handleMobileAnchorClick('logistics-faq');
                      }}
                      className="flex items-center justify-between w-full px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                    >
                      <span>{t.logistics.nav.faq}</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </a>
                  </>
                ) : isApprovedMember ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        navigateToView('marketplace');
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center justify-between w-full px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                    >
                      <span>{t.nav.marketplace}</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleOpenDepositFlow();
                      }}
                      className="flex items-center justify-between w-full px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                    >
                      <span>{t.nav.walletDeposit}</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openDashboard('dashboard');
                      }}
                      className="flex items-center justify-between w-full px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                    >
                      <span>{t.nav.userDashboard}</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </button>
                    {isExclusiveAdmin(currentUser) && (
                      <button
                        type="button"
                        onClick={() => {
                          navigateToView('admin');
                          setMobileMenuOpen(false);
                        }}
                        className="flex items-center justify-between w-full px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                      >
                        <span>{t.nav.adminDashboard}</span>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </button>
                    )}
                  </>
                ) : (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs font-medium text-amber-800 dark:text-amber-300 leading-relaxed">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{t.nav.gateActive}</span>
                  </div>
                )}
              </nav>

              {/* Drawer Language & Theme Controls */}
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'es' ? 'Idioma' : 'Language'}
                  </span>
                  <div
                    role="group"
                    aria-label="Language switch"
                    className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
                  >
                    <button
                      type="button"
                      onClick={() => setLang('en')}
                      className={`px-3 py-1.5 text-xs font-semibold leading-none rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        lang === 'en'
                          ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang('es')}
                      className={`px-3 py-1.5 text-xs font-semibold leading-none rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        lang === 'es'
                          ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      ES
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDarkMode((prev) => !prev)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <span>
                    {darkMode
                      ? lang === 'es'
                        ? 'Cambiar a modo claro'
                        : 'Switch to light mode'
                      : lang === 'es'
                        ? 'Cambiar a modo oscuro'
                        : 'Switch to dark mode'}
                  </span>
                  {darkMode ? (
                    <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : (
                    <Moon className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
              </div>
            </div>

            {/* Sticky Bottom Auth / Account Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 space-y-2.5 shrink-0">
              {currentUser ? (
                <>
                  {isApprovedMember && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openDashboard('wallet');
                      }}
                      className="w-full py-2.5 px-4 text-sm font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-xl flex items-center justify-between cursor-pointer"
                    >
                      <span>{t.nav.wallet}</span>
                      <span>${currentUser.walletBalance.toFixed(2)}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void handleSignOut();
                    }}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.nav.signOut} ({currentUser.username})
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthInitialMessage('');
                      setAuthInitialTab('register');
                      setAuthModalOpen(true);
                    }}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.logistics.nav.getStarted}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthInitialMessage('');
                      setAuthInitialTab('login');
                      setAuthModalOpen(true);
                    }}
                    className="w-full py-3 px-4 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.logistics.nav.signIn}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Unauthorized Admin Route Access Alert */}
      {adminAccessError && (
        <div className="bg-rose-700 text-white border-b border-rose-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{adminAccessError}</span>
            </div>
            <button
              type="button"
              onClick={() => setAdminAccessError('')}
              aria-label="Dismiss access alert"
              className="p-1 text-rose-100 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Non-sticky Announcement Bar */}
      {isApprovedMember && announcementVisible && activeView === 'marketplace' && (
        <div className="bg-slate-900 dark:bg-blue-950 text-slate-100 border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-blue-300 shrink-0">{t.banner.verifiedAccounts}</span>
              <span className="truncate text-slate-200">
                {siteSettings.marketplaceNotice || DEFAULT_SITE_SETTINGS.marketplaceNotice}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAnnouncementVisible(false)}
              aria-label="Dismiss announcement"
              className="p-1 text-slate-400 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Price Drop Alert Banner */}
      {isApprovedMember && unreadPriceAlertNotifs.length > 0 && (
        <div className="bg-emerald-600 dark:bg-emerald-900 text-white border-b border-emerald-700 dark:border-emerald-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <BellRing className="w-4 h-4 shrink-0 text-emerald-100" />
              <span className="font-semibold shrink-0">{t.banner.priceDropAlert}</span>
              <span className="truncate text-emerald-50">
                {unreadPriceAlertNotifs[0].body}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openDashboard('alerts')}
                className="px-2.5 py-1 text-xs font-semibold bg-white text-emerald-800 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
              >
                {t.banner.viewAlerts} ({unreadPriceAlertNotifs.length})
              </button>
              <button
                type="button"
                onClick={() => void handleMarkNotificationRead(unreadPriceAlertNotifs[0].id)}
                aria-label="Mark price alert notification read"
                className="p-1 text-emerald-100 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Router */}
      <main className="flex-1">
        {memberLocked && currentUser ? (
          <RegistrationVerificationView
            user={currentUser}
            authMode={authMode}
            latestPayment={
              registrationPayments.find((p) => p.id === currentUser.registrationPaymentId) ||
              registrationPayments.find((p) => p.userId === currentUser.uid) ||
              null
            }
            notifications={notifications}
            verificationPreviewCode={verificationPreviewCode}
            onSubmitPayment={handleSubmitRegistrationPayment}
            onVerifyOptionalEmail={
              authMode === 'jwt' ? handleVerifyOptionalEmail : undefined
            }
            onRefreshStatus={async () => {
              if (authMode === 'jwt') {
                await refreshJwtDashboard(jwtToken);
              }
            }}
            onOpenPaymentGuide={(asset) => {
              setPaymentGuideAsset(asset);
              setPaymentGuideOpen(true);
            }}
            onLogout={handleSignOut}
          />
        ) : !currentUser ? (
          <LogisticsHomepage
            onOpenSignIn={() => {
              setAuthInitialMessage('');
              setAuthInitialTab('login');
              setAuthModalOpen(true);
            }}
            onOpenSignUp={() => {
              setAuthInitialMessage('');
              setAuthInitialTab('register');
              setAuthModalOpen(true);
            }}
          />
        ) : activeView === 'dashboard' && isApprovedMember ? (
          <UserDashboard
            user={currentUser}
            authMode={authMode}
            jwtToken={jwtToken}
            initialTab={dashboardTab}
            deposits={deposits}
            orders={orders}
            transactions={transactions}
            notifications={notifications}
            loginLogs={loginLogs}
            supportTickets={supportTickets}
            supportMessages={supportMessages}
            priceAlerts={priceAlerts}
            priceOverrides={servicePricingMap}
            onOpenDeposit={() => setDepositModalOpen(true)}
            onBrowseServices={() => setActiveView('marketplace')}
            onRefreshDashboard={
              authMode === 'jwt' && jwtToken
                ? () => refreshJwtDashboard(jwtToken)
                : undefined
            }
            onOpenPaymentGuide={() => {
              setPaymentGuideAsset('BTC');
              setPaymentGuideOpen(true);
            }}
            onEditPriceAlert={(alert) => {
              const svc = SHIPPING_SERVICES.find((s) => s.id === alert.serviceId);
              if (svc) {
                handleOpenPriceAlertModal(svc, alert.accountType, alert.country);
              }
            }}
            onCancelPriceAlert={handleCancelPriceAlert}
            onDeletePriceAlert={handleDeletePriceAlert}
            onBuyFromAlert={handleBuyFromAlert}
            onUpdateProfile={async (updates) => {
              if (authMode === 'firebase') {
                await updateFirebaseProfile(currentUser.uid, updates);
              } else if (jwtToken) {
                await apiRequest('/api/jwt/profile', {
                  method: 'POST',
                  jwtToken,
                  body: {
                    fullName: updates.fullName,
                    username: updates.username,
                    country: updates.country,
                    phoneNumber: updates.phoneNumber,
                  },
                });
                await refreshJwtDashboard(jwtToken);
              }
            }}
            onEnable2faJwt={async (secret, code) => {
              if (!jwtToken) return;
              await apiRequest('/api/jwt/2fa/enable', {
                method: 'POST',
                jwtToken,
                body: { secret, code },
              });
              await refreshJwtDashboard(jwtToken);
            }}
            onDisable2faJwt={async () => {
              if (!jwtToken) return;
              await apiRequest('/api/jwt/2fa/disable', {
                method: 'POST',
                jwtToken,
              });
              await refreshJwtDashboard(jwtToken);
            }}
            onMarkNotificationRead={handleMarkNotificationRead}
            onTriggerPasswordResetEmail={async () => {
              if (authMode === 'firebase') {
                await logFirebaseResetEmailNotification(currentUser);
              }
            }}
            onCreateTicket={async (payload) => {
              if (authMode === 'firebase') {
                return createFirebaseSupportTicket({
                  user: currentUser,
                  ...payload,
                });
              }
              if (jwtToken) {
                const res = await apiRequest<{ ticket: SupportTicket }>('/api/jwt/support/tickets', {
                  method: 'POST',
                  jwtToken,
                  body: payload,
                });
                await refreshJwtDashboard(jwtToken);
                return res.ticket.id;
              }
              throw new Error('Authentication required');
            }}
            onSendTicketMessage={async (ticket, body) => {
              if (authMode === 'firebase') {
                await sendFirebaseSupportMessage({
                  ticket,
                  sender: currentUser,
                  body,
                });
              } else if (jwtToken) {
                await apiRequest(`/api/jwt/support/tickets/${ticket.id}/messages`, {
                  method: 'POST',
                  jwtToken,
                  body: { body },
                });
                await refreshJwtDashboard(jwtToken);
              }
            }}
          />
        ) : activeView === 'admin' && isExclusiveAdmin(currentUser) && currentUser ? (
          <AdminDashboard
            authMode={authMode}
            users={adminUsers}
            registrationPayments={registrationPayments}
            deposits={deposits}
            orders={orders}
            transactions={transactions}
            supportTickets={supportTickets}
            supportMessages={supportMessages}
            loginLogs={loginLogs}
            adminLogs={adminLogs}
            siteSettings={siteSettings}
            priceOverrides={servicePricingMap}
            priceAlerts={priceAlerts}
            onReviewRegistration={async (payload) => {
              if (authMode === 'firebase') {
                await adminReviewFirebaseRegistration({
                  userId: payload.user.uid,
                  userEmail: payload.user.email,
                  fullName: payload.user.fullName,
                  username: payload.user.username,
                  previousStatus: String(payload.user.status),
                  paymentId: payload.paymentId,
                  decision: payload.decision,
                  rejectionReason: payload.rejectionReason,
                  adminNotes: payload.adminNotes,
                  adminUser: { uid: currentUser.uid, email: currentUser.email },
                });
              } else {
                await apiRequest(`/api/jwt/admin/registrations/${payload.user.uid}/review`, {
                  method: 'POST',
                  jwtToken,
                  body: {
                    decision: payload.decision,
                    rejectionReason: payload.rejectionReason,
                    adminNotes: payload.adminNotes,
                  },
                });
                await refreshJwtDashboard(jwtToken || 'cookie-session');
              }
            }}
            onReviewDeposit={async (deposit, decision, note, rejectionReason) => {
              if (authMode === 'firebase') {
                await adminReviewFirebaseDeposit({
                  deposit,
                  decision,
                  adminNote: note,
                  rejectionReason,
                  adminUser: { uid: currentUser.uid, email: currentUser.email },
                });
              } else {
                await apiRequest(`/api/jwt/admin/deposits/${deposit.id}/review`, {
                  method: 'POST',
                  jwtToken,
                  body: { decision, adminNote: note, rejectionReason },
                });
                await refreshJwtDashboard(jwtToken || 'cookie-session');
              }
            }}
            onUpdateOrderStatus={async (order, action) => {
              if (authMode === 'firebase') {
                await adminUpdateFirebaseOrder({
                  order,
                  action,
                  adminUser: { uid: currentUser.uid, email: currentUser.email },
                });
              } else if (jwtToken) {
                await apiRequest(`/api/jwt/admin/orders/${order.id}/status`, {
                  method: 'POST',
                  jwtToken,
                  body: { status: action },
                });
                await refreshJwtDashboard(jwtToken);
              }
            }}
            onUpdateUser={async (uid, updates) => {
              if (authMode === 'firebase') {
                await adminUpdateFirebaseUser(uid, updates, {
                  targetUser: adminUsers.find((u) => u.uid === uid),
                  adminUser: { uid: currentUser.uid, email: currentUser.email },
                });
              } else {
                await apiRequest(`/api/jwt/admin/users/${uid}/update`, {
                  method: 'POST',
                  jwtToken,
                  body: updates,
                });
                await refreshJwtDashboard(jwtToken || 'cookie-session');
              }
            }}
            onDeleteUser={async (targetUser) => {
              if (authMode === 'firebase') {
                await adminDeleteFirebaseUser(targetUser.uid, {
                  targetUser,
                  adminUser: { uid: currentUser.uid, email: currentUser.email },
                });
              } else if (jwtToken) {
                await apiRequest(`/api/jwt/admin/users/${targetUser.uid}`, {
                  method: 'DELETE',
                  jwtToken,
                });
                await refreshJwtDashboard(jwtToken);
              }
            }}
            onReplyTicket={async (ticket, body) => {
              if (authMode === 'firebase') {
                await sendFirebaseSupportMessage({
                  ticket,
                  sender: currentUser,
                  body,
                });
              } else if (jwtToken) {
                await apiRequest(`/api/jwt/support/tickets/${ticket.id}/messages`, {
                  method: 'POST',
                  jwtToken,
                  body: { body },
                });
                await refreshJwtDashboard(jwtToken);
              }
            }}
            onUpdateTicketStatus={async (ticketId, status) => {
              if (authMode === 'firebase') {
                await adminUpdateFirebaseTicketStatus(ticketId, status, {
                  uid: currentUser.uid,
                  email: currentUser.email,
                });
              } else if (jwtToken) {
                await apiRequest(`/api/jwt/admin/support/tickets/${ticketId}/status`, {
                  method: 'POST',
                  jwtToken,
                  body: { status },
                });
                await refreshJwtDashboard(jwtToken);
              }
            }}
            onUpdateServicePrice={async (payload) => {
              if (authMode === 'firebase') {
                return adminUpdateFirebaseServicePrice({
                  adminUid: currentUser.uid,
                  adminEmail: currentUser.email,
                  ...payload,
                });
              }
              if (jwtToken) {
                const res = await apiRequest<{
                  servicePricing: ServicePriceOverride[];
                  triggeredCount: number;
                }>('/api/jwt/admin/pricing', {
                  method: 'POST',
                  jwtToken,
                  body: payload,
                });
                applyServicePricingList(res.servicePricing || []);
                await refreshJwtDashboard(jwtToken);
                return { triggeredCount: res.triggeredCount || 0 };
              }
              throw new Error('Authentication session missing.');
            }}
            onSaveSiteSettings={async (settings) => {
              if (authMode === 'firebase') {
                await saveFirebaseWebsiteSettings({
                  adminUser: { uid: currentUser.uid, email: currentUser.email },
                  ...settings,
                });
              } else if (jwtToken) {
                const res = await apiRequest<{ siteSettings: WebsiteSettings }>('/api/jwt/admin/settings', {
                  method: 'POST',
                  jwtToken,
                  body: settings,
                });
                if (res.siteSettings) setSiteSettings(res.siteSettings);
                await refreshJwtDashboard(jwtToken);
              }
            }}
          />
        ) : (
          /* Marketplace Homepage */
          <div>
            {/* SECTION 1 — HERO */}
            <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
                <div className="max-w-3xl flex flex-col justify-center space-y-6">
                  <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    {t.hero.eyebrow}
                  </div>
                  <h1
                    className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
                    style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
                  >
                    {t.hero.title}
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                    {t.hero.subtitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (currentUser) {
                          const el = document.getElementById('providers');
                          el?.scrollIntoView({ behavior: 'smooth' });
                        } else {
                          setAuthInitialTab('register');
                          setAuthModalOpen(true);
                        }
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{t.hero.getStarted}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenDepositFlow}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-900 dark:text-white bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Wallet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>{t.hero.depositFunds}</span>
                    </button>
                  </div>
                </div>

                {/* SECTION 2 — TRUST INDICATORS & COUNTERS */}
                <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 space-y-8">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{t.hero.trustSecure}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <Verified className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{t.hero.trustVerified}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <Headphones className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{t.hero.trustSupport}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{t.hero.trustGlobal}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{t.hero.trustEncrypted}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-slate-100 dark:border-slate-800/80">
                    <div>
                      <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                        18,000+
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {t.hero.statUsers}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                        70+
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {t.hero.statCountries}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                        12,000+
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {t.hero.statOrders}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                        99.9%
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {t.hero.statUptime}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 3 & 4 — ACCOUNT TIER, COUNTRY SELECTION & VERIFIED ACCOUNT PROVIDERS */}
            <section id="providers" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {t.catalog.title}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                    {t.catalog.subtitle}
                  </p>
                </div>

                {/* Account Tier & Preferred Country Controls */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-4 shrink-0">
                  <div>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                      {t.catalog.accountType}
                    </div>
                    <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                      {ACCOUNT_TIERS.map((tier) => {
                        const active = selectedAccountType === tier;
                        return (
                          <button
                            key={tier}
                            type="button"
                            onClick={() => {
                              setSelectedAccountType(tier);
                              setCardSelectedTiers({});
                            }}
                            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {t.catalog.tierNames[tier]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="w-full sm:w-64">
                    <label
                      htmlFor="preferred-country-select"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      {t.catalog.preferredCountry}
                    </label>
                    <div className="relative">
                      <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        id="preferred-country-select"
                        value={preferredCountry}
                        onChange={(e) => setPreferredCountry(e.target.value as SupportedCountry)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {SUPPORTED_COUNTRIES.map((countryName) => (
                          <option key={countryName} value={countryName}>
                            {countryName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Country Segmented Selector (14 Countries) */}
              <div className="flex items-center gap-1.5 flex-wrap p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                {SUPPORTED_COUNTRIES.map((countryName) => {
                  const active = preferredCountry === countryName;
                  return (
                    <button
                      key={countryName}
                      type="button"
                      onClick={() => setPreferredCountry(countryName)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      {countryName}
                    </button>
                  );
                })}
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>
                  {t.catalog.showingPrefix}{' '}
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {filteredServices.length}
                  </span>{' '}
                  {t.catalog.verifiedWord} <span className="font-semibold text-slate-900 dark:text-white">{t.catalog.tierNames[selectedAccountType]}</span> {t.catalog.accountsFor}{' '}
                  <span className="font-semibold text-slate-900 dark:text-white">{preferredCountry}</span>
                  {currentUser && (
                    <>
                      {' · '}{t.catalog.walletLabel}:{' '}
                      <span className="font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                        ${currentUser.walletBalance.toFixed(2)}
                      </span>
                    </>
                  )}
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {COUNTRY_PRICE_MODIFIERS[preferredCountry].regionLabel}
                </span>
              </div>

              {quickBuyResult && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">
                        Quick Buy Complete — {quickBuyResult.providerName} {quickBuyResult.accountType} Account ({quickBuyResult.country})
                      </div>
                      <div className="mt-0.5 text-emerald-800 dark:text-emerald-300">
                        <span className="font-mono tabular-nums font-semibold">${quickBuyResult.price.toFixed(2)}</span> deducted · Activation Ref:{' '}
                        <code className="font-mono font-semibold">{quickBuyResult.trackingCode}</code> · Instant · Ready to Use
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openDashboard('orders')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.catalog.viewInOrders}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickBuyResult(null)}
                      aria-label="Dismiss purchase confirmation"
                      className="p-1.5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {quickBuyError && (
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{quickBuyError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickBuyError('')}
                    aria-label="Dismiss error"
                    className="p-1 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Provider Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                {filteredServices.map((service) => {
                  const override = servicePricingMap[service.id] || null;
                  const cardTier = getCardTier(service.id);
                  const businessPrice = getAccountPriceUsd(
                    service,
                    'Business',
                    preferredCountry,
                    override,
                  );
                  const corporatePrice = getAccountPriceUsd(
                    service,
                    'Corporate',
                    preferredCountry,
                    override,
                  );
                  const activePrice = getAccountPriceUsd(
                    service,
                    cardTier,
                    preferredCountry,
                    override,
                  );
                  const defaultPrice = getAccountPriceUsd(
                    service,
                    cardTier,
                    preferredCountry,
                    null,
                  );
                  const hasPriceDrop = activePrice < defaultPrice;
                  const hasSufficientBalance = Boolean(
                    currentUser && currentUser.walletBalance >= activePrice,
                  );
                  const shortfallAmount = currentUser
                    ? Number(Math.max(0, activePrice - currentUser.walletBalance).toFixed(2))
                    : 0;
                  const buySelectedLabel =
                    cardTier === 'Corporate' ? t.catalog.buyCorporate : t.catalog.buyBusiness;
                  const isQuickBuying = quickBuyLoadingId === service.id;
                  const userServiceAlert = currentUser
                    ? priceAlerts.find(
                        (a) =>
                          a.userId === currentUser.uid &&
                          a.serviceId === service.id &&
                          a.accountType === cardTier &&
                          a.country === preferredCountry &&
                          a.status !== 'Cancelled',
                      )
                    : undefined;
                  return (
                    <article
                      key={service.id}
                      className="flex flex-col justify-between p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <ProviderLogo providerId={service.providerId} />
                          <div className="text-right shrink-0">
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {t.catalog.tierNames[cardTier]} · {preferredCountry}
                            </div>
                            <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                              ${activePrice.toFixed(2)}
                            </div>
                            {hasPriceDrop && (
                              <div className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                                <span className="line-through text-slate-400 mr-1">
                                  ${defaultPrice.toFixed(2)}
                                </span>
                                {t.catalog.priceDrop}
                              </div>
                            )}
                          </div>
                        </div>

                        <div>
                          <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                            {service.providerName} · {service.category}
                          </div>
                          <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                            {service.serviceName}
                          </h3>
                          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {service.summary}
                          </p>
                        </div>

                        {/* Interactive Business vs. Corporate Tier Selector */}
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            <span>{t.catalog.chooseTierLabel}</span>
                            <span className="truncate max-w-[55%]">{preferredCountry}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {(['Business', 'Corporate'] as const).map((tier) => {
                              const tierPrice = tier === 'Business' ? businessPrice : corporatePrice;
                              const isSelectedTier = cardTier === tier;
                              return (
                                <button
                                  key={tier}
                                  type="button"
                                  aria-pressed={isSelectedTier}
                                  onClick={() =>
                                    setCardSelectedTiers((prev) => ({
                                      ...prev,
                                      [service.id]: tier,
                                    }))
                                  }
                                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                                    isSelectedTier
                                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/45 ring-1 ring-blue-600/20'
                                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                                  }`}
                                >
                                  <div
                                    className={`text-[11px] font-semibold truncate ${
                                      isSelectedTier
                                        ? 'text-blue-700 dark:text-blue-300'
                                        : 'text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {t.catalog.tierNames[tier]}
                                  </div>
                                  <div className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                                    ${tierPrice.toFixed(2)}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                            <span>{t.catalog.activation}</span>
                            <span className="font-medium text-slate-900 dark:text-white">
                              {service.activationWindow}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                            <span>{t.catalog.verification}</span>
                            <span className="font-medium text-slate-900 dark:text-white">
                              {service.verificationLevel}
                            </span>
                          </div>
                          <div className="pt-1 text-slate-500 dark:text-slate-400 leading-relaxed">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {t.catalog.availableCountries} ({service.countries.length}):{' '}
                            </span>
                            {service.countries.join(', ')}
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 space-y-2.5">
                        {/* Inline wallet shortfall warning when insufficient */}
                        {currentUser && !hasSufficientBalance && (
                          <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
                            <span className="font-mono tabular-nums">
                              {t.catalog.neededPrefix} ${activePrice.toFixed(2)}
                            </span>
                            <span className="font-mono font-bold tabular-nums text-rose-600 dark:text-rose-400">
                              {t.catalog.shortfallPrefix} ${shortfallAmount.toFixed(2)}
                            </span>
                          </div>
                        )}

                        {/* Primary CTA: Buy Selected Tier (opens confirmation summary) OR Deposit Funds */}
                        {currentUser && !hasSufficientBalance ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setDepositModalOpen(true)}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Wallet className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.catalog.depositFunds}</span>
                            </button>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => openPurchaseForService(service, cardTier)}
                                className="inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {t.catalog.reviewCheckout}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailService(service)}
                                className="inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {t.catalog.learnMore}
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleOpenPriceAlertModal(service, cardTier, preferredCountry)
                              }
                              className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                                userServiceAlert?.status === 'Triggered'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                  : userServiceAlert?.status === 'Active'
                                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-400 dark:hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400'
                              }`}
                            >
                              {userServiceAlert?.status === 'Triggered' ? (
                                <>
                                  <BellRing className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {t.catalog.targetHit} (${(userServiceAlert.triggeredPrice || userServiceAlert.targetPrice).toFixed(0)})
                                  </span>
                                </>
                              ) : userServiceAlert?.status === 'Active' ? (
                                <>
                                  <BellRing className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.catalog.alertUnder} ${userServiceAlert.targetPrice.toFixed(0)}</span>
                                </>
                              ) : (
                                <>
                                  <Bell className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.catalog.alertMe}</span>
                                </>
                              )}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isQuickBuying}
                              onClick={() => openPurchaseForService(service, cardTier)}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <span>
                                {isQuickBuying ? t.catalog.buying : buySelectedLabel}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            </button>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setDetailService(service)}
                                className="inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {t.catalog.learnMore}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenPriceAlertModal(service, cardTier, preferredCountry)
                                }
                                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                                  userServiceAlert?.status === 'Triggered'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                    : userServiceAlert?.status === 'Active'
                                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-400 dark:hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400'
                                }`}
                              >
                                {userServiceAlert?.status === 'Triggered' ? (
                                  <>
                                    <BellRing className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">
                                      ${(userServiceAlert.triggeredPrice || userServiceAlert.targetPrice).toFixed(0)}
                                    </span>
                                  </>
                                ) : userServiceAlert?.status === 'Active' ? (
                                  <>
                                    <BellRing className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">${userServiceAlert.targetPrice.toFixed(0)}</span>
                                  </>
                                ) : (
                                  <>
                                    <Bell className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">{t.catalog.alertMe}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* SECTION 5 — HOW IT WORKS + WALLET FUNDING */}
            <section
              id="how-it-works"
              className="bg-white dark:bg-slate-900 border-t border-b border-slate-200 dark:border-slate-800"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
                <div className="max-w-2xl">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                    {t.howItWorks.title}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                    {t.howItWorks.subtitle}
                  </p>
                </div>

                {/* 5-Step Process Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {t.howItWorks.steps.map((item) => (
                    <div
                      key={item.step}
                      className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                        {t.howItWorks.stepLabel} {item.step}
                      </div>
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <div className="h-[260px] sm:h-[340px] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
                    <img
                      src="/src/assets/images/corporate_account_desk_1795166735020.jpg"
                      alt="Corporate verification desk and multi-region account provisioning"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 6 — CUSTOMER TESTIMONIALS */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {t.testimonials.title}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                  {t.testimonials.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {TESTIMONIALS.map((review) => (
                  <article
                    key={review.name}
                    className="flex flex-col justify-between p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-1 text-amber-500" aria-label="5 out of 5 stars">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        &ldquo;{review.quote}&rdquo;
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {review.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {review.location}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* SECTION 7 — FAQ & LIVE CRYPTOCURRENCY PRICE WIDGET */}
            <section className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                  {/* FAQ Column */}
                  <div className="lg:col-span-7 space-y-6">
                    <div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                        {t.faq.title}
                      </h2>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                        {t.faq.subtitle}
                      </p>
                    </div>

                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={faqSearchQuery}
                        onChange={(e) => setFaqSearchQuery(e.target.value)}
                        placeholder={t.faq.searchPlaceholder}
                        aria-label={t.faq.searchAria}
                        className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      {faqSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setFaqSearchQuery('')}
                          aria-label={t.faq.clearSearch}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-950">
                      {filteredFaqs.length === 0 ? (
                        <div className="px-5 py-8 text-center space-y-2">
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {t.faq.noResultsPrefix} &ldquo;{faqSearchQuery.trim()}&rdquo;.
                          </p>
                          <button
                            type="button"
                            onClick={() => setFaqSearchQuery('')}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {t.faq.clearSearch}
                          </button>
                        </div>
                      ) : (
                        filteredFaqs.map((item) => {
                          const isOpen = openFaqIndex === item.idx;
                          return (
                            <div key={item.idx}>
                              <button
                                type="button"
                                onClick={() => setOpenFaqIndex(isOpen ? null : item.idx)}
                                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                              >
                                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                  {item.question}
                                </span>
                                <ChevronDown
                                  className={`w-4 h-4 text-slate-500 transition-transform shrink-0 ${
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

                  {/* Live Cryptocurrency Price Widget */}
                  <div className="lg:col-span-5">
                    <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-5">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                            {t.cryptoWidget.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t.cryptoWidget.subtitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void loadCryptoPrices()}
                          disabled={refreshingPrices}
                          aria-label="Refresh crypto prices"
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <RefreshCw className={`w-4 h-4 ${refreshingPrices ? 'animate-spin' : ''}`} />
                        </button>
                      </div>

                      <div className="space-y-3">
                        {cryptoQuotes.map((q) => {
                          const positive = q.change24h >= 0;
                          return (
                            <div
                              key={q.symbol}
                              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
                            >
                              <div>
                                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                                  {q.name}
                                </div>
                                <div className="text-xs font-mono text-slate-500">{q.symbol} / USD</div>
                              </div>
                              <div className="text-right">
                                <div className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                                  ${q.priceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                                <div
                                  className={`inline-flex items-center gap-1 text-xs font-mono tabular-nums ${
                                    positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {positive ? (
                                    <TrendingUp className="w-3 h-3" />
                                  ) : (
                                    <TrendingDown className="w-3 h-3" />
                                  )}
                                  <span>
                                    {positive ? '+' : ''}
                                    {q.change24h.toFixed(2)}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {cryptoUpdatedAt
                              ? `${t.cryptoWidget.updatedPrefix} ${new Date(cryptoUpdatedAt).toLocaleTimeString()}`
                              : t.cryptoWidget.liveFeed}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={handleOpenDepositFlow}
                          className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {t.cryptoWidget.depositFrom}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Corporate Footer with Newsletter & 8 Page Links */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Brand Message */}
            <div className="lg:col-span-5 space-y-3">
              <div className="font-display text-lg font-bold text-white">BlueWhale Markethub</div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md">
                {t.footer.description}
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
                <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{t.footer.trustLine}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300 pt-1">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{t.footer.supportEmailLabel}</span>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-semibold text-blue-400 hover:underline"
                >
                  {SUPPORT_EMAIL}
                </a>
              </div>
            </div>

            {/* Footer Page Links */}
            <div className="lg:col-span-3 grid grid-cols-2 gap-2.5 text-xs">
              {(
                [
                  { id: 'about', label: t.footer.links.about },
                  { id: 'contact', label: t.footer.links.contact },
                  { id: 'privacy', label: t.footer.links.privacy },
                  { id: 'terms', label: t.footer.links.terms },
                  { id: 'refund', label: t.footer.links.refund },
                  { id: 'aml', label: t.footer.links.aml },
                  { id: 'faq', label: t.footer.links.faq },
                  { id: 'support', label: t.footer.links.support },
                ] as const
              ).map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setFooterPage(link.id)}
                  className="text-left text-slate-400 hover:text-white transition-colors cursor-pointer py-1"
                >
                  {link.label}
                </button>
              ))}
            </div>

            {/* Newsletter Subscription */}
            <div className="lg:col-span-4 space-y-3">
              <div className="text-xs font-semibold text-white">{t.footer.newsletterTitle}</div>
              <p className="text-xs text-slate-400">
                {t.footer.newsletterSubtitle}
              </p>
              <form onSubmit={handleNewsletterSubmit} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="business@company.com"
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-900 border border-slate-800 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={newsletterStatus === 'submitting'}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {newsletterStatus === 'submitting' ? t.footer.saving : t.footer.subscribe}
                </button>
              </form>
              {newsletterMessage && (
                <div
                  className={`text-xs ${
                    newsletterStatus === 'error' ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {newsletterMessage}
                </div>
              )}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} BlueWhale Markethub. {t.footer.rightsReserved}</span>
            <span>
              {t.footer.supportLabel}{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-slate-300 hover:text-white underline">
                {SUPPORT_EMAIL}
              </a>{' '}
              · USDT TRC20 · BTC · SOL · ETH · USDT ERC20
            </span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        initialTab={authInitialTab}
        initialMessage={authInitialMessage}
        onClose={() => {
          setAuthInitialMessage('');
          setAuthModalOpen(false);
        }}
        onJwtSuccess={({ token, user, verificationPreviewCode: vCode }) => {
          jwtTokenRef.current = token;
          setJwtToken(token);
          setAuthMode('jwt');
          setCurrentUser(user);
          saveRememberedAuthHint({
            email: user.email,
            fullName: user.fullName,
            authProvider: 'password',
          });
          if (vCode) setVerificationPreviewCode(vCode);
          void refreshJwtDashboard(token);
          if (isExclusiveAdmin(user)) {
            navigateToView('admin');
          } else if (isUserAccountApproved(user)) {
            setDashboardTab('dashboard');
            navigateToView('dashboard');
          } else {
            navigateToView('marketplace');
          }
        }}
        onGoogleSuccess={async (extra) => {
          const fbUser = auth.currentUser;
          if (!fbUser) {
            throw new Error('Google sign-in did not return an active session. Please try again.');
          }
          const ctx = securityCtxRef.current;
          const profile = await ensureFirebaseUserProfile({
            uid: fbUser.uid,
            email: fbUser.email || '',
            fullName: extra.fullName,
            username: extra.username,
            country: extra.country,
            phoneNumber: extra.phoneNumber,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
            deviceLabel: ctx.deviceLabel,
            authMethod: 'Google OAuth',
          });
          void syncGoogleRecordWithServer(fbUser, extra);
          saveRememberedAuthHint({
            email: profile.email || fbUser.email || '',
            fullName: profile.fullName || extra.fullName,
            authProvider: 'google',
          });
          if (!isUserAccountApproved(profile)) {
            return profile;
          }
          setAuthMode('firebase');
          setCurrentUser(profile);
          setAuthReady(true);
          if (SUPPORTED_COUNTRIES.includes(profile.country as SupportedCountry)) {
            setPreferredCountry(profile.country as SupportedCountry);
          }
          if (isExclusiveAdmin(profile)) {
            navigateToView('admin');
          } else {
            setDashboardTab('dashboard');
            navigateToView('dashboard');
          }
          return profile;
        }}
        onFirebaseEmailSuccess={async (extra) => {
          const fbUser = auth.currentUser;
          if (!fbUser) {
            throw new Error('Sign-in did not return an active session. Please try again.');
          }
          const ctx = securityCtxRef.current;
          const profile = await ensureFirebaseUserProfile({
            uid: fbUser.uid,
            email: fbUser.email || '',
            fullName: extra.fullName,
            username: extra.username,
            country: extra.country,
            phoneNumber: extra.phoneNumber,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
            deviceLabel: ctx.deviceLabel,
            authMethod: 'Email/Password',
          });
          void syncGoogleRecordWithServer(fbUser, extra);
          saveRememberedAuthHint({
            email: profile.email || fbUser.email || '',
            fullName: profile.fullName || extra.fullName,
            authProvider: 'password',
          });
          if (!isUserAccountApproved(profile)) {
            return profile;
          }
          setAuthMode('firebase');
          setCurrentUser(profile);
          setAuthReady(true);
          if (SUPPORTED_COUNTRIES.includes(profile.country as SupportedCountry)) {
            setPreferredCountry(profile.country as SupportedCountry);
          }
          if (isExclusiveAdmin(profile)) {
            navigateToView('admin');
          } else {
            setDashboardTab('dashboard');
            navigateToView('dashboard');
          }
          return profile;
        }}
      />

      <DepositModal
        isOpen={depositModalOpen && isApprovedMember}
        jwtToken={jwtToken}
        clientUid={currentUser?.uid}
        onClose={() => setDepositModalOpen(false)}
        onOpenInstructions={(asset) => {
          setPaymentGuideAsset(asset);
          setPaymentGuideOpen(true);
        }}
        onSubmitDeposit={handleDepositSubmit}
      />

      <PaymentInstructionsModal
        isOpen={paymentGuideOpen}
        onClose={() => setPaymentGuideOpen(false)}
        initialAsset={paymentGuideAsset}
        onProceedToDeposit={
          depositModalOpen || !isApprovedMember ? undefined : handleOpenDepositFlow
        }
      />

      <ServiceDetailModal
        service={isApprovedMember ? detailService : null}
        selectedCountry={preferredCountry}
        selectedAccountType={detailService ? getCardTier(detailService.id) : selectedAccountType}
        priceOverride={detailService ? servicePricingMap[detailService.id] || null : null}
        hasActiveAlert={Boolean(
          currentUser &&
            detailService &&
            priceAlerts.some(
              (a) =>
                a.userId === currentUser.uid &&
                a.serviceId === detailService.id &&
                a.country === preferredCountry &&
                a.status === 'Active',
            ),
        )}
        onClose={() => setDetailService(null)}
        onOrderService={(svc, tier) => {
          if (tier === 'Business' || tier === 'Corporate') {
            setCardSelectedTiers((prev) => ({ ...prev, [svc.id]: tier }));
          }
          openPurchaseForService(svc, tier);
        }}
        onOpenPriceAlert={(svc, tier) => handleOpenPriceAlertModal(svc, tier, preferredCountry)}
      />

      <PriceAlertModal
        service={isApprovedMember ? alertModalService : null}
        initialCountry={alertModalInitialCountry}
        initialAccountType={alertModalInitialTier}
        priceOverrides={servicePricingMap}
        existingAlerts={
          currentUser ? priceAlerts.filter((a) => a.userId === currentUser.uid) : []
        }
        isAuthenticated={Boolean(currentUser)}
        onClose={() => setAlertModalService(null)}
        onOpenAuth={() => {
          setAuthInitialTab('login');
          setAuthModalOpen(true);
        }}
        onSaveAlert={handleSavePriceAlert}
        onDeleteAlert={handleDeletePriceAlert}
      />

      <PurchaseModal
        service={isApprovedMember ? selectedService : null}
        country={preferredCountry}
        initialAccountType={modalInitialTier}
        priceOverride={selectedService ? servicePricingMap[selectedService.id] || null : null}
        walletBalance={currentUser?.walletBalance || 0}
        isAuthenticated={Boolean(currentUser)}
        defaultRecipientName={currentUser?.fullName || ''}
        onClose={() => setSelectedService(null)}
        onOpenAuth={() => {
          setAuthInitialTab('login');
          setAuthModalOpen(true);
        }}
        onOpenDeposit={() => setDepositModalOpen(true)}
        onConfirmPurchase={handleConfirmPurchase}
      />

      <FooterInfoModal
        page={footerPage}
        onClose={() => setFooterPage(null)}
        onOpenSupportCenter={() => {
          setFooterPage(null);
          openDashboard('support');
        }}
      />
    </div>
  );
}
