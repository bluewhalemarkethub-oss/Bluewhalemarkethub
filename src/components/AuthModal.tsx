import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  inMemoryPersistence,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  X,
  ShieldCheck,
  Mail,
  Lock,
  Globe,
  Phone,
  User,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Upload,
  FileText,
  Trash2,
} from 'lucide-react';
import {
  auth,
  formatFirebaseAuthError,
  getFirebaseAuthErrorCode,
  googleProvider,
} from '../lib/firebase';
import {
  getRememberedAccounts,
  getRememberedAuthHint,
  removeRememberedAccount,
  saveRememberedAuthHint,
  type RememberedAuthHint,
} from '../lib/authMemory';
import { ApiRequestError, apiRequest, isApiUnavailableError } from '../lib/apiClient';
import { useLanguage } from '../lib/i18n';
import { CRYPTO_WALLETS, SUPPORTED_COUNTRIES, type CryptoCurrencyCode } from '../data/shippingCatalog';
import { submitFirebaseRegistrationPayment } from '../services/firestoreMarketplace';
import { QrCodeCanvas } from './QrCodeCanvas';
import { processRegistrationScreenshotFile } from './RegistrationVerificationView';
import {
  ADMIN_EMAIL,
  getActivationBlockedMessage,
  getPaymentStatus,
  getSimpleAccountStatus,
  hasDashboardAccess,
  REGISTRATION_FEE_USD,
  SUPPORT_EMAIL,
  type EmailNotification,
  type UserAccount,
} from '../types/marketplace';

type AuthTab =
  | 'login'
  | 'register'
  | 'forgot'
  | 'verify-email'
  | 'registration-payment'
  | 'registration-pending';

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: 'login' | 'register';
  initialMessage?: string;
  onClose: () => void;
  onJwtSuccess: (payload: {
    token: string;
    user: UserAccount;
    emailDispatch?: EmailNotification;
    verificationPreviewCode?: string;
  }) => void;
  onGoogleSuccess: (extraProfile: {
    fullName: string;
    username: string;
    country: string;
    phoneNumber: string;
  }) => Promise<UserAccount | void>;
  onFirebaseEmailSuccess?: (extraProfile: {
    fullName: string;
    username: string;
    country: string;
    phoneNumber: string;
  }) => Promise<UserAccount | void>;
}

export function AuthModal({
  isOpen,
  initialTab = 'login',
  initialMessage = '',
  onClose,
  onJwtSuccess,
  onGoogleSuccess,
  onFirebaseEmailSuccess,
}: AuthModalProps) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoBanner, setInfoBanner] = useState('');
  const [registrationSuccessEmail, setRegistrationSuccessEmail] = useState('');
  const [rememberedAccount, setRememberedAccount] = useState<RememberedAuthHint | null>(null);
  const [rememberedAccounts, setRememberedAccounts] = useState<RememberedAuthHint[]>([]);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [needs2FA, setNeeds2FA] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const loginPasswordInputRef = useRef<HTMLInputElement | null>(null);

  // Registration fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [country, setCountry] = useState<string>('United States');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [humanChecked, setHumanChecked] = useState(false);
  const [spamAnswer, setSpamAnswer] = useState('');

  const spamChallenge = useMemo(() => ({ a: 4, b: 3, sum: 7 }), []);

  // Registration $10 USD Payment Proof state
  const [regPaymentMode, setRegPaymentMode] = useState<'jwt' | 'firebase'>('jwt');
  const [regPaymentToken, setRegPaymentToken] = useState<string | null>(null);
  const [regPaymentUser, setRegPaymentUser] = useState<UserAccount | null>(null);
  const [regFeeUsd, setRegFeeUsd] = useState<number>(REGISTRATION_FEE_USD);
  const [regCrypto, setRegCrypto] = useState<CryptoCurrencyCode>('USDT_TRC20');
  const [regPayAmount, setRegPayAmount] = useState<string>(String(REGISTRATION_FEE_USD));
  const [regTxId, setRegTxId] = useState('');
  const [regReceiptUrl, setRegReceiptUrl] = useState('');
  const [regReceiptName, setRegReceiptName] = useState('');
  const [regProcessingFile, setRegProcessingFile] = useState(false);
  const [regCopiedAddr, setRegCopiedAddr] = useState(false);
  const [regSubmittedPaymentStatus, setRegSubmittedPaymentStatus] = useState<string>('pending_verification');
  const [loginUnderReviewSummary, setLoginUnderReviewSummary] = useState<{
    email: string;
    fullName?: string;
    username?: string;
    registrationCrypto?: string;
    registrationFeeAmount?: number;
    registrationTxId?: string;
    registrationSubmittedAt?: string;
  } | null>(null);
  const [loginPaymentPromptToken, setLoginPaymentPromptToken] = useState<string | null>(null);
  const regFileInputRef = useRef<HTMLInputElement | null>(null);

  // Email verification state
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<UserAccount | null>(null);
  const [verificationCodeInput, setVerificationCodeInput] = useState('');
  const [previewVerificationCode, setPreviewVerificationCode] = useState('');

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');

  useEffect(() => {
    if (isOpen) {
      const savedList = getRememberedAccounts();
      const savedHint = savedList[0] || getRememberedAuthHint();
      setRememberedAccounts(savedList);
      setRememberedAccount(savedHint);
      if (savedHint?.email) {
        setLoginEmail((prev) => prev || savedHint.email);
      }
      setTab(initialTab);
      setError(initialMessage || '');
      setInfoBanner('');
      setNeeds2FA(false);
      setResetSent(false);
      setResetCode('');
      setNewResetPassword('');
      setConfirmResetPassword('');
      setForgotEmail('');
      setLoginPaymentPromptToken(null);
      setLoginUnderReviewSummary(null);
      setRegPaymentToken(null);
      setRegPaymentUser(null);
      setRegTxId('');
      setRegReceiptUrl('');
      setRegReceiptName('');
      setRegFeeUsd(REGISTRATION_FEE_USD);
      setRegPayAmount(String(REGISTRATION_FEE_USD));
    }
  }, [isOpen, initialTab, initialMessage]);

  if (!isOpen) return null;

  const activeRegWallet = CRYPTO_WALLETS.find((w) => w.code === regCrypto) || CRYPTO_WALLETS[0];

  function handleCloseModal() {
    if (regPaymentMode === 'firebase' && tab === 'registration-payment') {
      void signOut(auth).catch(() => {});
    }
    onClose();
  }

  async function applyFirebaseAuthPersistence(remember: boolean) {
    const preferred = remember ? browserLocalPersistence : browserSessionPersistence;
    try {
      await setPersistence(auth, preferred);
    } catch {
      try {
        await setPersistence(auth, browserSessionPersistence);
      } catch {
        try {
          await setPersistence(auth, inMemoryPersistence);
        } catch {
          // Proceed with Firebase default persistence
        }
      }
    }
  }

  async function handleFirebaseProfileGate(profile: UserAccount | void): Promise<boolean> {
    if (profile && !hasDashboardAccess(profile)) {
      const acctStatus = getSimpleAccountStatus(profile);
      const payStatus = getPaymentStatus(profile);
      if (
        (payStatus === 'unpaid' || payStatus === 'rejected') &&
        acctStatus !== 'rejected' &&
        acctStatus !== 'suspended'
      ) {
        setRegistrationSuccessEmail(profile.email);
        setRegPaymentMode('firebase');
        setRegPaymentUser(profile);
        setRegPaymentToken(null);
        setRegFeeUsd(REGISTRATION_FEE_USD);
        setRegPayAmount(String(REGISTRATION_FEE_USD));
        setTab('registration-payment');
        return false;
      }
      await signOut(auth).catch(() => {});
      if (
        acctStatus === 'pending' &&
        (payStatus === 'pending_verification' || payStatus === 'verified')
      ) {
        setRegistrationSuccessEmail(profile.email);
        setRegPaymentUser(profile);
        setRegSubmittedPaymentStatus(payStatus);
        setLoginUnderReviewSummary({
          email: profile.email,
          fullName: profile.fullName,
          username: profile.username,
          registrationCrypto: profile.registrationCrypto,
          registrationFeeAmount: profile.registrationFeeAmount,
          registrationTxId: profile.registrationTxId,
          registrationSubmittedAt: profile.registrationSubmittedAt,
        });
        setTab('registration-pending');
        return false;
      }
      setError(getActivationBlockedMessage(profile));
      return false;
    }
    return true;
  }

  function formatGoogleAuthError(err: unknown): string {
    return formatFirebaseAuthError(err, 'google');
  }

  async function handleGoogleAuth() {
    if (loading) return;
    setError('');
    setInfoBanner('');
    setLoading(true);
    try {
      await applyFirebaseAuthPersistence(rememberMe);
      const result = await signInWithPopup(auth, googleProvider);
      const displayName = (result.user.displayName || '').trim() || 'BlueWhale Member';
      const rawFallback = (result.user.email || 'member')
        .split('@')[0]
        .replace(/[^a-zA-Z0-9_.-]/g, '');
      const fallbackUser =
        rawFallback.length >= 2 ? rawFallback : `bw_${result.user.uid.slice(0, 8)}`;
      const typedName = `${firstName} ${lastName}`.trim();
      const chosenName = typedName || displayName;
      const chosenEmail = (result.user.email || '').trim().toLowerCase();
      if (chosenEmail) {
        setLoginEmail(chosenEmail);
        saveRememberedAuthHint({
          email: chosenEmail,
          fullName: chosenName,
          authProvider: 'google',
        });
        setRememberedAccounts(getRememberedAccounts());
        setRememberedAccount(getRememberedAuthHint());
      }
      const profile = await onGoogleSuccess({
        fullName: chosenName,
        username: username.trim().length >= 2 ? username.trim() : fallbackUser,
        country,
        phoneNumber: phoneNumber.trim() || result.user.phoneNumber || '+1-555-0100',
      });
      const canClose = await handleFirebaseProfileGate(profile);
      if (canClose) {
        onClose();
      }
    } catch (err) {
      setError(formatGoogleAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoBanner('');
    const savedEmail = regEmail.trim().toLowerCase();
    const chosenFullName = `${firstName} ${lastName}`.trim() || 'BlueWhale Member';
    const rawFallbackUser = savedEmail
      .split('@')[0]
      .replace(/[^a-zA-Z0-9_.-]/g, '');
    const chosenUsername =
      username.trim().length >= 2
        ? username.trim()
        : rawFallbackUser.length >= 2
          ? rawFallbackUser
          : 'bw_member';
    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (!humanChecked || Number(spamAnswer) !== spamChallenge.sum) {
      setError('Please complete the anti-spam security check correctly.');
      return;
    }

    setLoading(true);
    try {
      await applyFirebaseAuthPersistence(rememberMe);
      const cred = await createUserWithEmailAndPassword(auth, savedEmail, regPassword);
      await updateProfile(cred.user, { displayName: chosenFullName }).catch(() => {});
      await sendEmailVerification(cred.user).catch(() => {});

      saveRememberedAuthHint({
        email: savedEmail,
        fullName: chosenFullName,
        authProvider: 'password',
      });
      setRememberedAccounts(getRememberedAccounts());
      setRememberedAccount(getRememberedAuthHint());
      setRegistrationSuccessEmail(savedEmail);
      setLoginEmail(savedEmail);
      setRegPassword('');
      setConfirmPassword('');
      setHumanChecked(false);
      setSpamAnswer('');

      const syncFn = onFirebaseEmailSuccess || onGoogleSuccess;
      const profile = await syncFn({
        fullName: chosenFullName,
        username: chosenUsername,
        country,
        phoneNumber: phoneNumber.trim() || '+1-555-0100',
      });

      const canClose = await handleFirebaseProfileGate(profile);
      if (canClose) {
        onClose();
      }
      return;
    } catch (fbErr) {
      const fbCode = getFirebaseAuthErrorCode(fbErr);
      if (fbCode !== 'auth/operation-not-allowed') {
        setError(formatFirebaseAuthError(fbErr, 'register'));
        setLoading(false);
        return;
      }

      // If Firebase Email/Password is disabled in Firebase Console, try Express backend when available
      try {
        const res = await apiRequest<{
          registered?: boolean;
          requiresApproval?: boolean;
          requiresPayment?: boolean;
          registrationFeeUsd?: number;
          registrationPaymentToken?: string;
          account_status?: string;
          payment_status?: string;
          message?: string;
          token?: string;
          user: UserAccount;
          verificationPreviewCode?: string;
          emailDispatch?: EmailNotification;
        }>('/api/auth/register', {
          method: 'POST',
          body: {
            firstName,
            lastName,
            username,
            email: savedEmail,
            phoneNumber,
            country,
            password: regPassword,
            confirmPassword,
            antiSpamVerified: true,
            rememberMe,
          },
        });
        if (res.requiresApproval || !res.token) {
          const fee = Number(res.registrationFeeUsd || REGISTRATION_FEE_USD);
          setRegistrationSuccessEmail(savedEmail);
          setLoginEmail(savedEmail);
          saveRememberedAuthHint({
            email: savedEmail,
            fullName: chosenFullName,
            authProvider: 'password',
          });
          setRememberedAccounts(getRememberedAccounts());
          setRememberedAccount(getRememberedAuthHint());
          setRegPassword('');
          setConfirmPassword('');
          setHumanChecked(false);
          setSpamAnswer('');
          setRegPaymentMode('jwt');
          setRegPaymentUser(res.user);
          setRegPaymentToken(res.registrationPaymentToken || null);
          setRegFeeUsd(fee);
          setRegPayAmount(String(fee));
          if (res.registrationPaymentToken) {
            setTab('registration-payment');
          } else {
            setError(t.registrationFlow.errSessionExpired);
          }
          return;
        }
        onJwtSuccess({
          token: res.token,
          user: res.user,
          emailDispatch: res.emailDispatch,
          verificationPreviewCode: res.verificationPreviewCode,
        });
        onClose();
      } catch (serverErr) {
        if (isApiUnavailableError(serverErr)) {
          setError(formatFirebaseAuthError(fbErr, 'register'));
        } else {
          setError(serverErr instanceof Error ? serverErr.message : 'Registration failed.');
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRegScreenshotSelected(file: File | null | undefined) {
    if (!file) return;
    setError('');
    setRegProcessingFile(true);
    try {
      const processed = await processRegistrationScreenshotFile(file);
      setRegReceiptUrl(processed.dataUrl);
      setRegReceiptName(processed.fileName);
    } catch (err) {
      setRegReceiptUrl('');
      setRegReceiptName('');
      setError(err instanceof Error ? err.message : t.registrationFlow.errProcessFile);
    } finally {
      setRegProcessingFile(false);
      if (regFileInputRef.current) regFileInputRef.current.value = '';
    }
  }

  async function handleSubmitRegistrationPayment(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const numericAmt = Number(regPayAmount);
    if (Number.isNaN(numericAmt) || numericAmt < regFeeUsd) {
      setError(`${t.registrationFlow.errMinFeePrefix} $${regFeeUsd.toFixed(2)} USD.`);
      return;
    }
    if (regTxId.trim().length < 8) {
      setError(t.registrationFlow.errInvalidTxId);
      return;
    }
    if (!regReceiptUrl || !regReceiptName) {
      setError(t.registrationFlow.errScreenshotRequired);
      return;
    }

    setLoading(true);
    try {
      if (regPaymentMode === 'firebase' && regPaymentUser) {
        await submitFirebaseRegistrationPayment({
          user: regPaymentUser,
          amount: numericAmt,
          currency: activeRegWallet.code,
          walletAddress: activeRegWallet.address,
          txId: regTxId.trim(),
          receiptDataUrl: regReceiptUrl,
          receiptFileName: regReceiptName,
        });
        await signOut(auth).catch(() => {});
        setRegSubmittedPaymentStatus('pending_verification');
        setTab('registration-pending');
      } else if (regPaymentToken) {
        const res = await apiRequest<{ user: UserAccount; message?: string }>(
          '/api/jwt/registration-payment',
          {
            method: 'POST',
            jwtToken: regPaymentToken,
            body: {
              amount: numericAmt,
              currency: activeRegWallet.code,
              txId: regTxId.trim(),
              receiptDataUrl: regReceiptUrl,
              receiptFileName: regReceiptName,
            },
          },
        );
        setRegPaymentUser(res.user);
        setRegPaymentToken(null);
        setRegSubmittedPaymentStatus(res.user.payment_status || 'pending_verification');
        setTab('registration-pending');
      } else {
        throw new Error(t.registrationFlow.errSessionExpired);
      }
      setRegTxId('');
      setRegReceiptUrl('');
      setRegReceiptName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t.registrationFlow.errSubmitFailed);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingToken) return;
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: UserAccount }>('/api/auth/verify-email', {
        method: 'POST',
        jwtToken: pendingToken,
        body: { code: verificationCodeInput },
      });
      onJwtSuccess({ token: pendingToken, user: res.user });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoBanner('');
    setLoginPaymentPromptToken(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setError('Email and password are required.');
      return;
    }

    setLoading(true);
    let firebaseAuthError: unknown = null;

    if (!needs2FA) {
      try {
        await applyFirebaseAuthPersistence(rememberMe);
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, loginPassword);

        if (cleanEmail === ADMIN_EMAIL && !cred.user.emailVerified) {
          await sendEmailVerification(cred.user).catch(() => {});
          await signOut(auth).catch(() => {});
          setError(
            `Administrator email verification is required by server security rules. Check ${ADMIN_EMAIL} for the verification link we just sent, or click "Continue with Google" using ${ADMIN_EMAIL}.`,
          );
          setLoading(false);
          return;
        }

        const displayName = (cred.user.displayName || '').trim() || 'BlueWhale Member';
        const rawFallback = cleanEmail.split('@')[0].replace(/[^a-zA-Z0-9_.-]/g, '');
        const fallbackUser =
          rawFallback.length >= 2 ? rawFallback : `bw_${cred.user.uid.slice(0, 8)}`;

        saveRememberedAuthHint({
          email: cleanEmail,
          fullName: displayName,
          authProvider: 'password',
        });
        setRememberedAccounts(getRememberedAccounts());
        setRememberedAccount(getRememberedAuthHint());

        const syncFn = onFirebaseEmailSuccess || onGoogleSuccess;
        const profile = await syncFn({
          fullName: displayName,
          username: fallbackUser,
          country,
          phoneNumber: cred.user.phoneNumber || '+1-555-0100',
        });
        const canClose = await handleFirebaseProfileGate(profile);
        if (canClose) {
          setLoginPassword('');
          onClose();
        }
        setLoading(false);
        return;
      } catch (fbErr) {
        firebaseAuthError = fbErr;
        const fbCode = getFirebaseAuthErrorCode(fbErr);
        const canTryLegacyServer =
          fbCode === 'auth/user-not-found' ||
          fbCode === 'auth/invalid-credential' ||
          fbCode === 'auth/wrong-password' ||
          fbCode === 'auth/operation-not-allowed';
        if (!canTryLegacyServer) {
          setError(formatFirebaseAuthError(fbErr, 'login'));
          setLoading(false);
          return;
        }
      }
    }

    // Fallback to Express backend for legacy server-stored accounts (when a backend server is deployed)
    try {
      const res = await apiRequest<{
        token?: string;
        user?: UserAccount;
        requires2FA?: boolean;
        message?: string;
      }>('/api/auth/login', {
        method: 'POST',
        body: {
          email: cleanEmail,
          password: loginPassword,
          twoFactorCode: needs2FA ? twoFactorCode : undefined,
          rememberMe,
        },
      });
      if (res.requires2FA) {
        setNeeds2FA(true);
        setInfoBanner(res.message || 'Two-factor authentication code required.');
        setLoading(false);
        return;
      }
      if (res.token && res.user) {
        saveRememberedAuthHint({
          email: res.user.email || cleanEmail,
          fullName: res.user.fullName,
          authProvider: 'password',
        });
        setRememberedAccounts(getRememberedAccounts());
        setRememberedAccount(getRememberedAuthHint());
        onJwtSuccess({ token: res.token, user: res.user });
        onClose();
      }
    } catch (err) {
      if (isApiUnavailableError(err)) {
        setError(
          firebaseAuthError
            ? formatFirebaseAuthError(firebaseAuthError, 'login')
            : 'Invalid email or password. Please check your credentials and try again.',
        );
        return;
      }
      if (err instanceof ApiRequestError && err.status === 403) {
        const vState = String(err.payload.verification_state || '');
        const payStatus = String(err.payload.payment_status || '');
        if (
          err.payload.underReview ||
          vState === 'under_review' ||
          payStatus === 'pending_verification'
        ) {
          const summary =
            err.payload.reviewSummary && typeof err.payload.reviewSummary === 'object'
              ? (err.payload.reviewSummary as {
                  email?: string;
                  fullName?: string;
                  username?: string;
                  registrationCrypto?: string;
                  registrationFeeAmount?: number;
                  registrationTxId?: string;
                  registrationSubmittedAt?: string;
                })
              : null;
          const reviewEmail = (summary?.email || cleanEmail).trim().toLowerCase();
          if (reviewEmail) {
            saveRememberedAuthHint({
              email: reviewEmail,
              fullName: summary?.fullName,
              authProvider: 'password',
            });
            setRememberedAccounts(getRememberedAccounts());
            setRememberedAccount(getRememberedAuthHint());
          }
          setError('');
          setInfoBanner('');
          setLoginPassword('');
          setRegistrationSuccessEmail(reviewEmail);
          setRegSubmittedPaymentStatus(payStatus || 'pending_verification');
          setLoginUnderReviewSummary({
            email: reviewEmail,
            fullName: summary?.fullName,
            username: summary?.username,
            registrationCrypto: summary?.registrationCrypto,
            registrationFeeAmount: summary?.registrationFeeAmount,
            registrationTxId: summary?.registrationTxId,
            registrationSubmittedAt: summary?.registrationSubmittedAt,
          });
          setTab('registration-pending');
          return;
        }
        setError(err instanceof Error ? err.message : 'Sign-in failed.');
        if (err.payload.canSubmitPayment) {
          if (cleanEmail) {
            saveRememberedAuthHint({
              email: cleanEmail,
              authProvider: 'password',
            });
            setRememberedAccounts(getRememberedAccounts());
            setRememberedAccount(getRememberedAuthHint());
          }
          const payTok = err.payload.registrationPaymentToken;
          if (typeof payTok === 'string' && payTok.length > 0) {
            setLoginPaymentPromptToken(payTok);
            setRegFeeUsd(Number(err.payload.registrationFeeUsd || REGISTRATION_FEE_USD));
          }
        }
        return;
      }
      if (getFirebaseAuthErrorCode(firebaseAuthError) === 'auth/operation-not-allowed') {
        setError(
          err instanceof Error
            ? err.message
            : formatFirebaseAuthError(firebaseAuthError, 'login'),
        );
      } else {
        setError(err instanceof Error ? err.message : 'Sign-in failed.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoBanner('');
    const normalizedEmail = forgotEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      setError(t.auth.resetRequestError);
      return;
    }
    setLoading(true);
    let backendAvailable = false;
    try {
      await apiRequest<{
        dispatched: boolean;
        message?: string;
      }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: normalizedEmail },
      });
      backendAvailable = true;
    } catch (serverErr) {
      if (!isApiUnavailableError(serverErr)) {
        // Best effort only; continue to Firebase password reset below
      }
    }

    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
      setForgotEmail(normalizedEmail);
      setResetSent(backendAvailable);
      setInfoBanner(
        backendAvailable
          ? t.auth.resetGenericConfirmation
          : `${t.auth.resetGenericConfirmation} Check your inbox for the Firebase password reset link.`,
      );
    } catch (fbErr) {
      const fbCode = getFirebaseAuthErrorCode(fbErr);
      if (fbCode === 'auth/user-not-found' || backendAvailable) {
        // Preserve non-enumerating confirmation response
        setForgotEmail(normalizedEmail);
        setResetSent(backendAvailable);
        setInfoBanner(t.auth.resetGenericConfirmation);
      } else {
        setError(formatFirebaseAuthError(fbErr, 'reset'));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResetConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (newResetPassword.length < 8) {
      setError(t.auth.passwordMinLengthError);
      return;
    }
    if (newResetPassword !== confirmResetPassword) {
      setError(t.auth.passwordMismatchError);
      return;
    }
    const normalizedEmail = forgotEmail.trim().toLowerCase();
    setLoading(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: {
          email: normalizedEmail,
          code: resetCode.trim(),
          newPassword: newResetPassword,
          confirmPassword: confirmResetPassword,
        },
      });
      setResetSent(false);
      setResetCode('');
      setNewResetPassword('');
      setConfirmResetPassword('');
      setTab('login');
      setLoginEmail(normalizedEmail);
      setLoginPassword('');
      setInfoBanner(t.auth.passwordResetSuccess);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.resetConfirmError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={handleCloseModal}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6 pr-8">
          <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {tab === 'login' && t.auth.signInTitle}
            {tab === 'register' && t.auth.registerTitle}
            {tab === 'forgot' && t.auth.forgotTitle}
            {tab === 'verify-email' && t.auth.verifyTitle}
            {tab === 'registration-payment' && `${t.auth.regPayTitlePrefix} $${regFeeUsd} USD`}
            {tab === 'registration-pending' &&
              (loginUnderReviewSummary
                ? t.registrationFlow.underReviewTitle
                : t.auth.regPendingTitle)}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {tab === 'forgot' ? t.auth.forgotSubtitle : t.auth.subtitle}
          </p>
        </div>

        {(tab === 'login' || tab === 'register') && (
          <>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError('');
                  setInfoBanner('');
                }}
                className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  tab === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.auth.signInTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setError('');
                  setInfoBanner('');
                }}
                className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  tab === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.auth.createAccountTab}
              </button>
            </div>

            {tab === 'login' && (rememberedAccount || rememberedAccounts.length > 0) && (
              <div className="mb-4 space-y-2">
                {rememberedAccount && (
                  <div className="p-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/80 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginEmail(rememberedAccount.email);
                        setError('');
                        if (rememberedAccount.authProvider === 'password') {
                          window.setTimeout(() => {
                            loginPasswordInputRef.current?.focus();
                          }, 0);
                        }
                      }}
                      className="min-w-0 text-left flex-1 cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                        {t.auth.rememberedAccountLabel} ({rememberedAccount.authProvider === 'google' ? 'Google' : 'Email'})
                      </div>
                      <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                        {rememberedAccount.fullName ? `${rememberedAccount.fullName} · ` : ''}
                        {rememberedAccount.email}
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      {rememberedAccount.authProvider === 'google' && (
                        <button
                          type="button"
                          onClick={handleGoogleAuth}
                          disabled={loading}
                          className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                        >
                          {t.auth.quickSignIn}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRememberedAccount(null);
                          setLoginEmail('');
                          setLoginPassword('');
                        }}
                        className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 underline cursor-pointer"
                      >
                        {t.auth.switchAccount}
                      </button>
                      <button
                        type="button"
                        aria-label={`${t.auth.removeSavedAria}: ${rememberedAccount.email}`}
                        onClick={() => {
                          const updated = removeRememberedAccount(rememberedAccount.email);
                          setRememberedAccounts(updated);
                          const nextActive = updated[0] || null;
                          setRememberedAccount(nextActive);
                          if (!nextActive) {
                            setLoginEmail('');
                          } else {
                            setLoginEmail(nextActive.email);
                          }
                        }}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {rememberedAccounts.length > (rememberedAccount ? 1 : 0) && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {t.auth.savedAccountsLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {rememberedAccounts
                        .filter((acc) => !rememberedAccount || acc.email !== rememberedAccount.email)
                        .map((acc) => (
                          <div
                            key={acc.email}
                            className="inline-flex items-center max-w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setRememberedAccount(acc);
                                setLoginEmail(acc.email);
                                setError('');
                                if (acc.authProvider === 'password') {
                                  window.setTimeout(() => {
                                    loginPasswordInputRef.current?.focus();
                                  }, 0);
                                }
                              }}
                              className="px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 truncate max-w-[200px] cursor-pointer"
                              title={acc.email}
                            >
                              {acc.email}
                            </button>
                            <button
                              type="button"
                              aria-label={`${t.auth.removeSavedAria}: ${acc.email}`}
                              onClick={() => {
                                const updated = removeRememberedAccount(acc.email);
                                setRememberedAccounts(updated);
                                if (rememberedAccount?.email === acc.email) {
                                  setRememberedAccount(updated[0] || null);
                                }
                              }}
                              className="px-1.5 py-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-700/70 border-l border-slate-200 dark:border-slate-700 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{loading ? t.auth.connectingGoogle : t.auth.continueWithGoogle}</span>
            </button>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white dark:bg-slate-900 px-3 text-slate-500">
                  {t.auth.orEmail}
                </span>
              </div>
            </div>
          </>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 space-y-2.5">
            <div>{error}</div>
            {loginPaymentPromptToken && tab === 'login' && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setRegistrationSuccessEmail(loginEmail.trim());
                  setRegPaymentMode('jwt');
                  setRegPaymentToken(loginPaymentPromptToken);
                  setRegPayAmount(String(regFeeUsd));
                  setLoginPaymentPromptToken(null);
                  setTab('registration-payment');
                }}
                className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
              >
                {t.registrationFlow.continueToPaymentBtn} (${regFeeUsd} USD)
              </button>
            )}
          </div>
        )}

        {infoBanner && (
          <div className="mb-4 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-sm text-blue-800 dark:text-blue-200">
            {infoBanner}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} autoComplete="on" className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t.auth.emailLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="operations@company.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.auth.passwordLabel}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail('');
                    setResetSent(false);
                    setResetCode('');
                    setNewResetPassword('');
                    setConfirmResetPassword('');
                    setTab('forgot');
                    setError('');
                    setInfoBanner('');
                  }}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {t.auth.forgotPasswordLink}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={loginPasswordInputRef}
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>{t.auth.rememberMe}</span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.auth.savedCredentialsHint}
              </p>
            </div>

            {needs2FA && (
              <div>
                <label
                  htmlFor="login-2fa"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Two-Factor Authentication Code
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-blue-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-2fa"
                    name="one-time-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value)}
                    placeholder="123456"
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono tracking-widest bg-white dark:bg-slate-950 border border-blue-500 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
            >
              <span>{loading ? t.auth.authenticating : needs2FA ? 'Verify & Sign In' : t.auth.signInBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} autoComplete="on" className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-first-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  First Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-first-name"
                    name="given-name"
                    type="text"
                    autoComplete="given-name"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Michael"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="reg-last-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Last Name
                </label>
                <input
                  id="reg-last-name"
                  name="family-name"
                  type="text"
                  autoComplete="family-name"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Thompson"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-username"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Username
                </label>
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="mthompson"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-phone"
                    name="tel"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+1 512 555 0194"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="reg-country"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Country
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    id="reg-country"
                    name="country"
                    autoComplete="country-name"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {SUPPORTED_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Confirm Password
                </label>
                <input
                  id="reg-confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {/* Anti-Spam Protection */}
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanChecked}
                  onChange={(e) => setHumanChecked(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Anti-Spam Protection: I am not a robot</span>
              </label>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 font-mono">
                  Verify {spamChallenge.a} + {spamChallenge.b} =
                </span>
                <input
                  type="number"
                  required
                  value={spamAnswer}
                  onChange={(e) => setSpamAnswer(e.target.value)}
                  placeholder="?"
                  className="w-14 px-2 py-1 text-xs font-mono text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 space-y-1">
              <div className="font-semibold">
                {t.registrationFlow.signupFeeNoticeTitle} ${REGISTRATION_FEE_USD} USD
              </div>
              <div>{t.registrationFlow.signupFeeNoticeBody}</div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
            >
              <span>{loading ? t.auth.creatingAccount : t.auth.createAccountBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {tab === 'registration-payment' && (
          <form onSubmit={handleSubmitRegistrationPayment} className="space-y-4">
            {/* 3-Step Registration Progress */}
            <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">1. {t.registrationFlow.stepAccount}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-500 text-blue-700 dark:text-blue-300 font-semibold">
                <span className="w-4 h-4 rounded-full bg-blue-600 text-white inline-flex items-center justify-center text-[10px] shrink-0">
                  2
                </span>
                <span className="truncate">{t.registrationFlow.stepPayment}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-400">
                <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 inline-flex items-center justify-center text-[10px] shrink-0">
                  3
                </span>
                <span className="truncate">{t.registrationFlow.stepReview}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{t.registrationFlow.bannerTitle}</span>
                <span className="font-mono font-bold text-amber-950 dark:text-amber-100 shrink-0">
                  ${regFeeUsd}.00 USD
                </span>
              </div>
              <div>
                {t.registrationFlow.bannerBodyPrefix} <strong>${regFeeUsd}.00 USD</strong>{' '}
                {t.registrationFlow.bannerBodySuffix}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t.registrationFlow.selectCrypto}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {CRYPTO_WALLETS.map((w) => {
                  const active = w.code === regCrypto;
                  return (
                    <button
                      key={w.code}
                      type="button"
                      onClick={() => {
                        setRegCrypto(w.code);
                        setRegCopiedAddr(false);
                        setError('');
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[11px] font-semibold truncate">{w.name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {w.symbol}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-3.5">
              <div className="flex-1 min-w-0 w-full space-y-2">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.registrationFlow.officialAddressPrefix} {activeRegWallet.networkLabel}{' '}
                  {t.registrationFlow.officialAddressSuffix}
                </div>
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 px-2.5 py-2 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 break-all">
                    {activeRegWallet.address}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(activeRegWallet.address).then(() => {
                        setRegCopiedAddr(true);
                        setTimeout(() => setRegCopiedAddr(false), 1800);
                      });
                    }}
                    className="px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1 shrink-0"
                  >
                    {regCopiedAddr ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{regCopiedAddr ? t.payment.copied : t.payment.copy}</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.payment.sendSummaryPrefix}{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    ${Number(regPayAmount) >= regFeeUsd ? Number(regPayAmount).toFixed(2) : regFeeUsd.toFixed(2)} USD
                  </strong>{' '}
                  {t.payment.viaWord}{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {activeRegWallet.networkLabel}
                  </strong>
                </div>
              </div>
              <QrCodeCanvas
                value={activeRegWallet.address}
                size={112}
                label={activeRegWallet.symbol}
                caption={t.payment.scanQrLabel}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.registrationFlow.amountUsd}
                </label>
                <input
                  type="number"
                  min={regFeeUsd}
                  step="0.01"
                  required
                  value={regPayAmount}
                  onChange={(e) => setRegPayAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.registrationFlow.txIdLabel}
                </label>
                <input
                  type="text"
                  required
                  minLength={8}
                  value={regTxId}
                  onChange={(e) => setRegTxId(e.target.value)}
                  placeholder={t.registrationFlow.txIdPlaceholder}
                  className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.registrationFlow.screenshotLabel}
                </label>
                <span className="text-[11px] text-slate-500">
                  {t.registrationFlow.screenshotFormats}
                </span>
              </div>
              <input
                ref={regFileInputRef}
                id="modal-reg-screenshot"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                onChange={(e) => void handleRegScreenshotSelected(e.target.files?.[0])}
                className="sr-only"
              />
              {!regReceiptUrl ? (
                <label
                  htmlFor="modal-reg-screenshot"
                  className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-blue-500 cursor-pointer text-xs text-slate-700 dark:text-slate-200"
                >
                  <Upload className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    {regProcessingFile
                      ? t.registrationFlow.screenshotProcessing
                      : t.registrationFlow.screenshotUpload}
                  </span>
                </label>
              ) : (
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {regReceiptUrl.startsWith('data:application/pdf') ? (
                      <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                    ) : (
                      <img src={regReceiptUrl} alt="Receipt" className="w-9 h-9 rounded object-cover shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate text-slate-800 dark:text-slate-200">
                        {regReceiptName}
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        {t.registrationFlow.screenshotAttached}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRegReceiptUrl('');
                      setRegReceiptName('');
                    }}
                    className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={loading || regProcessingFile}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors"
              >
                <span>
                  {loading
                    ? t.registrationFlow.submittingPaymentBtn
                    : t.registrationFlow.submitPaymentBtn}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                {t.registrationFlow.payLater}
              </button>
            </div>
          </form>
        )}

        {tab === 'registration-pending' && (
          <div className="space-y-5">
            {/* 3-Step Registration Progress */}
            <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">1. {t.registrationFlow.stepAccount}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">2. {t.registrationFlow.stepPayment}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-200 font-semibold">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">3. {t.registrationFlow.stepReview}</span>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-3">
              <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-200 font-display text-base font-bold">
                <Clock className="w-5 h-5 shrink-0" />
                <span>
                  {loginUnderReviewSummary
                    ? t.registrationFlow.underReviewTitle
                    : t.registrationFlow.pendingTitle}
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {loginUnderReviewSummary
                  ? t.registrationFlow.underReviewBodyPrimary
                  : t.registrationFlow.pendingBodyPrimary}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {loginUnderReviewSummary
                  ? t.registrationFlow.underReviewBodySecondary
                  : t.registrationFlow.pendingBodySecondary}
              </p>
              {registrationSuccessEmail && (
                <div className="pt-2.5 border-t border-amber-200/80 dark:border-amber-800/80 space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-medium">{t.registrationFlow.emailLabel}:</span>
                    <strong>{registrationSuccessEmail}</strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      {t.registrationFlow.statusAccountLabel}:{' '}
                      <strong>
                        {loginUnderReviewSummary ? 'under_review' : regPaymentUser?.account_status || 'pending'}
                      </strong>
                    </span>
                    <span>
                      {t.registrationFlow.statusPaymentLabel}:{' '}
                      <strong>{regSubmittedPaymentStatus}</strong>
                    </span>
                  </div>
                  {loginUnderReviewSummary?.registrationTxId && (
                    <div className="font-mono text-[11px] break-all text-slate-700 dark:text-slate-300">
                      {t.registrationFlow.submittedTxIdShort}: {loginUnderReviewSummary.registrationTxId}
                      {loginUnderReviewSummary.registrationFeeAmount
                        ? ` · $${Number(loginUnderReviewSummary.registrationFeeAmount).toFixed(2)} USD`
                        : ''}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoBanner('');
                  setLoginUnderReviewSummary(null);
                  setTab('login');
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                <span>{t.auth.backToSignIn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                {t.payment.close}
              </button>
            </div>
          </div>
        )}

        {tab === 'verify-email' && pendingUser && (
          <form onSubmit={handleVerifyEmail} className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 text-sm">
              <div className="font-medium text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>Welcome to BlueWhale Markethub</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                Verification code sent to <strong>{pendingUser.email}</strong>.
                {previewVerificationCode && (
                  <span className="block mt-1.5 font-mono text-blue-700 dark:text-blue-300">
                    Verification Code: <strong>{previewVerificationCode}</strong>
                  </span>
                )}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={verificationCodeInput}
                onChange={(e) => setVerificationCodeInput(e.target.value)}
                placeholder="Enter 6-digit code"
                className="w-full px-3 py-2.5 text-sm font-mono tracking-widest bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                {loading ? 'Verifying...' : 'Verify Email'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingToken && pendingUser) {
                    onJwtSuccess({ token: pendingToken, user: pendingUser });
                    onClose();
                  }
                }}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                Verify Later
              </button>
            </div>
          </form>
        )}

        {tab === 'forgot' && !resetSent && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t.auth.emailLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder={t.auth.forgotEmailPlaceholder}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                {loading ? t.auth.sendingResetBtn : t.auth.sendResetBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoBanner('');
                  setTab('login');
                }}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.auth.backToSignIn}
              </button>
            </div>
          </form>
        )}

        {tab === 'forgot' && resetSent && (
          <form onSubmit={handleResetConfirm} className="space-y-4">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
              <div className="font-semibold text-slate-900 dark:text-white mb-0.5">
                {t.auth.resetConfirmationTitle}
              </div>
              <p className="leading-relaxed">{t.auth.resetGenericConfirmation}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t.auth.resetCodeLabel}
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                autoComplete="one-time-code"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder={t.auth.resetCodePlaceholder}
                className="w-full px-3 py-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t.auth.newPasswordLabel}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newResetPassword}
                onChange={(e) => setNewResetPassword(e.target.value)}
                placeholder={t.auth.newPasswordPlaceholder}
                className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t.auth.confirmNewPasswordLabel}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmResetPassword}
                onChange={(e) => setConfirmResetPassword(e.target.value)}
                placeholder={t.auth.confirmNewPasswordPlaceholder}
                className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t.auth.passwordStrengthHint}
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? t.auth.updatingPasswordBtn : t.auth.updatePasswordBtn}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setResetSent(false);
                  setResetCode('');
                  setNewResetPassword('');
                  setConfirmResetPassword('');
                  setError('');
                  setInfoBanner('');
                }}
                className="font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {t.auth.resendCodeBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetSent(false);
                  setResetCode('');
                  setNewResetPassword('');
                  setConfirmResetPassword('');
                  setError('');
                  setInfoBanner('');
                  setTab('login');
                }}
                className="font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:underline cursor-pointer"
              >
                {t.auth.backToSignIn}
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
          {t.auth.needHelp}{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
        </div>
      </div>
    </div>
  );
}
