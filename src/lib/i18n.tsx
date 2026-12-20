import React, { createContext, useContext, useEffect, useState } from 'react';

export type LanguageCode = 'en' | 'es';

const STORAGE_KEY = 'bw_lang';

interface TranslationBundle {
  nav: {
    marketplace: string;
    providers: string;
    howItWorks: string;
    wallet: string;
    dashboard: string;
    userDashboard: string;
    admin: string;
    adminDashboard: string;
    signOut: string;
    getStarted: string;
    approvalRequired: string;
    gateActive: string;
    walletDeposit: string;
  };
  banner: {
    verifiedAccounts: string;
    priceDropAlert: string;
    viewAlerts: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    getStarted: string;
    depositFunds: string;
    trustSecure: string;
    trustVerified: string;
    trustSupport: string;
    trustGlobal: string;
    trustEncrypted: string;
    statUsers: string;
    statCountries: string;
    statOrders: string;
    statUptime: string;
  };
  catalog: {
    title: string;
    subtitle: string;
    accountType: string;
    preferredCountry: string;
    showingPrefix: string;
    verifiedWord: string;
    accountsFor: string;
    walletLabel: string;
    priceDrop: string;
    tierNames: Record<'Personal' | 'Business' | 'Corporate', string>;
    tierAccountSuffix: string;
    activation: string;
    verification: string;
    availableCountries: string;
    learnMore: string;
    quickBuy: string;
    buying: string;
    buyAccount: string;
    alertMe: string;
    targetHit: string;
    alertUnder: string;
    viewInOrders: string;
    buyBusiness: string;
    buyCorporate: string;
    shortfallPrefix: string;
    neededPrefix: string;
    depositFunds: string;
    chooseTierLabel: string;
    reviewCheckout: string;
    compareHint: string;
  };
  howItWorks: {
    title: string;
    subtitle: string;
    stepLabel: string;
    steps: { step: string; title: string; description: string }[];
  };
  testimonials: {
    title: string;
    subtitle: string;
  };
  faq: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchAria: string;
    clearSearch: string;
    noResultsPrefix: string;
    items: { question: string; answer: string }[];
  };
  cryptoWidget: {
    title: string;
    subtitle: string;
    updatedPrefix: string;
    liveFeed: string;
    depositFrom: string;
  };
  footer: {
    description: string;
    trustLine: string;
    supportEmailLabel: string;
    newsletterTitle: string;
    newsletterSubtitle: string;
    subscribe: string;
    saving: string;
    rightsReserved: string;
    supportLabel: string;
    links: {
      about: string;
      contact: string;
      privacy: string;
      terms: string;
      refund: string;
      aml: string;
      faq: string;
      support: string;
    };
  };
  payment: {
    depositTitle: string;
    depositSubtitle: string;
    selectNetwork: string;
    stepGuideLink: string;
    depositAmountLabel: string;
    minDepositError: string;
    sendSummaryPrefix: string;
    viaWord: string;
    destinationAddress: string;
    scanQrLabel: string;
    copy: string;
    copied: string;
    confirmationsLabel: string;
    creditedAfterAdmin: string;
    txHashLabel: string;
    receiptUploadLabel: string;
    submitDeposit: string;
    submittingDeposit: string;
    guideTitle: string;
    guideSubtitle: string;
    openDepositForm: string;
    close: string;
    walletAddressesHeading: string;
    walletAddressesSubheading: string;
  };
  auth: {
    signInTab: string;
    createAccountTab: string;
    signInTitle: string;
    registerTitle: string;
    forgotTitle: string;
    verifyTitle: string;
    regPayTitlePrefix: string;
    regPendingTitle: string;
    subtitle: string;
    continueWithGoogle: string;
    connectingGoogle: string;
    orEmail: string;
    emailLabel: string;
    passwordLabel: string;
    forgotPasswordLink: string;
    rememberMe: string;
    signInBtn: string;
    authenticating: string;
    createAccountBtn: string;
    creatingAccount: string;
    backToSignIn: string;
    needHelp: string;
    forgotSubtitle: string;
    forgotEmailPlaceholder: string;
    sendResetBtn: string;
    sendingResetBtn: string;
    resetConfirmationTitle: string;
    resetGenericConfirmation: string;
    resetCodeLabel: string;
    resetCodePlaceholder: string;
    newPasswordLabel: string;
    newPasswordPlaceholder: string;
    confirmNewPasswordLabel: string;
    confirmNewPasswordPlaceholder: string;
    passwordStrengthHint: string;
    passwordMinLengthError: string;
    passwordMismatchError: string;
    updatePasswordBtn: string;
    updatingPasswordBtn: string;
    passwordResetSuccess: string;
    resetRequestError: string;
    resetConfirmError: string;
    resendCodeBtn: string;
    rememberedAccountLabel: string;
    savedAccountsLabel: string;
    quickSignIn: string;
    switchAccount: string;
    removeSavedAria: string;
    savedCredentialsHint: string;
  };
  dashboardTabs: {
    dashboard: string;
    wallet: string;
    orders: string;
    track: string;
    alerts: string;
    transactions: string;
    notifications: string;
    support: string;
    security: string;
    profile: string;
  };
  activity: {
    title: string;
    subtitle: string;
    filterAll: string;
    filterLogins: string;
    filterPurchases: string;
    filterSupport: string;
    loginPrefix: string;
    purchasePrefix: string;
    supportPrefix: string;
    emptyAll: string;
    emptyFiltered: string;
    eventsLabel: string;
  };
  registrationFlow: {
    stepAccount: string;
    stepPayment: string;
    stepReview: string;
    signupFeeNoticeTitle: string;
    signupFeeNoticeBody: string;
    bannerTitle: string;
    bannerBodyPrefix: string;
    bannerBodySuffix: string;
    selectCrypto: string;
    officialAddressPrefix: string;
    officialAddressSuffix: string;
    amountUsd: string;
    txIdLabel: string;
    txIdPlaceholder: string;
    screenshotLabel: string;
    screenshotFormats: string;
    screenshotUpload: string;
    screenshotProcessing: string;
    screenshotAttached: string;
    submitPaymentBtn: string;
    submittingPaymentBtn: string;
    payLater: string;
    cancel: string;
    continueToPaymentBtn: string;
    updatePaymentProof: string;
    pendingTitle: string;
    pendingBodyPrimary: string;
    pendingBodySecondary: string;
    pendingSuccessBanner: string;
    statusAccountLabel: string;
    statusPaymentLabel: string;
    statusAccessLabel: string;
    accessUnlocked: string;
    accessLocked: string;
    emailLabel: string;
    accountGatePrefix: string;
    statusSuspendedTitle: string;
    statusSuspendedBody: string;
    statusRejectedTitle: string;
    statusRejectedBody: string;
    statusVerifiedPendingTitle: string;
    statusUnpaidBody: string;
    refreshStatus: string;
    logOut: string;
    stepByStepTitle: string;
    stepByStepDescPrefix: string;
    stepByStepDescSuffix: string;
    guideLink: string;
    instructionCopyQr: string;
    instructionTransferPrefix: string;
    instructionTransferSuffix: string;
    instructionSubmitProof: string;
    submittedCardTitle: string;
    submittedCardDesc: string;
    submittedCryptoAmount: string;
    submittedTxId: string;
    submittedScreenshot: string;
    errMinFeePrefix: string;
    errInvalidTxId: string;
    errScreenshotRequired: string;
    errSessionExpired: string;
    errSubmitFailed: string;
    errProcessFile: string;
    underReviewTitle: string;
    underReviewBodyPrimary: string;
    underReviewBodySecondary: string;
    submittedTxIdShort: string;
  };
  logistics: {
    nav: {
      services: string;
      howItWorks: string;
      coverage: string;
      faq: string;
      signIn: string;
      getStarted: string;
    };
    hero: {
      eyebrow: string;
      title: string;
      subtitle: string;
      signInBtn: string;
      getStartedBtn: string;
      caption: string;
      stats: { value: string; label: string }[];
    };
    services: {
      eyebrow: string;
      title: string;
      subtitle: string;
      items: { title: string; description: string; transit: string }[];
    };
    howItWorks: {
      eyebrow: string;
      title: string;
      subtitle: string;
      stepLabel: string;
      steps: { step: string; title: string; description: string }[];
    };
    coverage: {
      eyebrow: string;
      title: string;
      subtitle: string;
      corridors: { id: string; region: string; hubs: string; transitWindow: string; note: string }[];
      trackerTitle: string;
      trackerSubtitle: string;
      trackerRefLabel: string;
      milestones: { label: string; detail: string; done: boolean }[];
    };
    faq: {
      eyebrow: string;
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      searchAria: string;
      clearSearch: string;
      noResultsPrefix: string;
      items: { question: string; answer: string }[];
    };
    contact: {
      eyebrow: string;
      title: string;
      subtitle: string;
      emailLabel: string;
      hoursLabel: string;
      hoursValue: string;
      primaryCta: string;
      secondaryCta: string;
    };
    trustBar: {
      items: { title: string; detail: string }[];
    };
    feeBreakdown: {
      eyebrow: string;
      title: string;
      amount: string;
      amountNote: string;
      subtitle: string;
      items: { title: string; detail: string }[];
      acceptedNote: string;
      ctaBtn: string;
    };
    estimator: {
      eyebrow: string;
      title: string;
      subtitle: string;
      originLabel: string;
      destinationLabel: string;
      modeLabel: string;
      swapAria: string;
      modes: {
        ocean: { label: string; sub: string };
        air: { label: string; sub: string };
        ground: { label: string; sub: string };
      };
      regions: { id: string; label: string }[];
      resultEyebrow: string;
      transitLabel: string;
      routingLabel: string;
      rateTierLabel: string;
      disclaimer: string;
      domesticNote: string;
      oceanDomesticNote: string;
      ctaBtn: string;
    };
    testimonials: {
      eyebrow: string;
      title: string;
      subtitle: string;
      items: { quote: string; name: string; role: string; company: string; metric: string }[];
    };
  };
  purchaseModal: {
    closeAria: string;
    titleBuy: string;
    accountSuffix: string;
    jurisdictionLabel: string;
    compareHeading: string;
    compareSubtitle: string;
    selectedBadge: string;
    recommendedBadge: string;
    bestForLabel: string;
    limitsLabel: string;
    supportLabel: string;
    pricingLabel: string;
    businessFeatures: {
      bestFor: string;
      limits: string;
      support: string;
    };
    corporateFeatures: {
      bestFor: string;
      limits: string;
      support: string;
    };
    summaryHeading: string;
    providerLabel: string;
    countryLabel: string;
    tierLabel: string;
    priceLabel: string;
    walletBalanceLabel: string;
    remainingBalanceLabel: string;
    shortfallLabel: string;
    shortfallTitle: string;
    shortfallNeededLabel: string;
    shortfallCurrentLabel: string;
    shortfallGapLabel: string;
    shortfallNote: string;
    depositFundsBtn: string;
    signInPrompt: string;
    signInToContinue: string;
    holderLabelPersonal: string;
    holderLabelCompany: string;
    holderPlaceholderPersonal: string;
    holderPlaceholderCompany: string;
    cityLabel: string;
    cityPlaceholderPrefix: string;
    cancelBtn: string;
    provisioningBtn: string;
    buyBusinessBtn: string;
    buyCorporateBtn: string;
    buyPersonalBtn: string;
    completedTitle: string;
    completedDescPrefix: string;
    completedDescMiddle: string;
    completedDescSuffix: string;
    activationRefLabel: string;
    purchasedTierLabel: string;
    doneBtn: string;
    purchaseErrorFallback: string;
    personalOptionNote: string;
    switchToBusinessBtn: string;
    switchToPersonalBtn: string;
    supportedInPrefix: string;
    countriesUnit: string;
    preferredCountryLabel: string;
    preferredCountryAria: string;
    preferredCountryHelperPrefix: string;
    preferredCountryHelperSingle: string;
    countrySearchPlaceholder: string;
    countrySearchClearAria: string;
    countryEmptyTitle: string;
    countryEmptyDesc: string;
    resetFiltersBtn: string;
    unavailableCountryTitle: string;
    unavailableCountryPrefix: string;
    unavailableCountrySwitchPrefix: string;
    regionAll: string;
    regions: {
      'north-america': string;
      europe: string;
      'asia-pacific': string;
      'latin-america': string;
      mea: string;
    };
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    nav: {
      marketplace: 'Marketplace',
      providers: 'Providers',
      howItWorks: 'How It Works',
      wallet: 'Wallet',
      dashboard: 'Dashboard',
      userDashboard: 'User Dashboard',
      admin: 'Admin',
      adminDashboard: 'Admin Dashboard',
      signOut: 'Sign Out',
      getStarted: 'Get Started',
      approvalRequired: 'Account Approval Required ($10 Registration Verification)',
      gateActive: 'Verification Gate Active — Awaiting Administrator Approval',
      walletDeposit: 'Wallet & Crypto Deposit',
    },
    banner: {
      verifiedAccounts: 'Verified Accounts:',
      priceDropAlert: 'Price Drop Alert:',
      viewAlerts: 'View Alerts',
    },
    hero: {
      eyebrow: 'BlueWhale Markethub · Verified Account Marketplace',
      title: 'Verified Accounts for Personal, Business & Corporate Use',
      subtitle:
        'Purchase pre-verified UPS, FedEx, USPS, Royal Mail, ShipStation, EasyPost, EasyShip, and Stamps.com accounts starting from $100 upward, scaled by account tier and country.',
      getStarted: 'Get Started',
      depositFunds: 'Deposit Funds',
      trustSecure: 'Secure Platform',
      trustVerified: 'Verified Business',
      trustSupport: '24/7 Support',
      trustGlobal: 'Global Coverage',
      trustEncrypted: 'Encrypted Transactions',
      statUsers: 'Registered Users',
      statCountries: 'Supported Countries',
      statOrders: 'Orders Completed',
      statUptime: 'Uptime',
    },
    catalog: {
      title: 'Verified Account Providers',
      subtitle:
        'Select your account tier (Personal, Business, or Corporate) and country below. Prices start from $100 upward depending on tier and jurisdiction.',
      accountType: 'Account Type',
      preferredCountry: 'Preferred Country',
      showingPrefix: 'Showing',
      verifiedWord: 'verified',
      accountsFor: 'accounts available for',
      walletLabel: 'Wallet',
      priceDrop: 'Price Drop',
      tierNames: {
        Personal: 'Personal',
        Business: 'Business',
        Corporate: 'Corporate',
      },
      tierAccountSuffix: 'Account',
      activation: 'Activation',
      verification: 'Verification',
      availableCountries: 'Available Countries',
      learnMore: 'Learn More',
      quickBuy: 'Quick Buy',
      buying: 'Buying...',
      buyAccount: 'Buy Account',
      alertMe: 'Alert Me',
      targetHit: 'Target Hit!',
      alertUnder: 'Alert <',
      viewInOrders: 'View in Orders',
      buyBusiness: 'Buy Business Account',
      buyCorporate: 'Buy Corporate Account',
      shortfallPrefix: 'Short by',
      neededPrefix: 'Needed',
      depositFunds: 'Deposit Funds',
      chooseTierLabel: 'Select Tier',
      reviewCheckout: 'Compare & Buy',
      compareHint: 'Switch tier to compare pricing & limits',
    },
    howItWorks: {
      title: 'How BlueWhale Markethub Works',
      subtitle:
        'Five structured steps from registration to verified crypto funding and Personal, Business, or Corporate account delivery.',
      stepLabel: 'Step',
      steps: [
        {
          step: '01',
          title: 'Register Account',
          description:
            'Create your BlueWhale profile with country preferences, phone verification, and anti-spam protection.',
        },
        {
          step: '02',
          title: 'Verify Email',
          description:
            'Confirm your email verification code and enable optional TOTP two-factor authentication.',
        },
        {
          step: '03',
          title: 'Fund Wallet',
          description:
            'Deposit $100 or more via Bitcoin, Ethereum, USDT ERC20, or USDT TRC20 using QR code and transaction hash verification.',
        },
        {
          step: '04',
          title: 'Choose Country & Tier',
          description:
            'Select your preferred country and Personal, Business, or Corporate account tier starting from $100 upward.',
        },
        {
          step: '05',
          title: 'Receive Verified Account',
          description:
            'Your wallet deducts transparently, an invoice is generated, and your verified account credentials activate.',
        },
      ],
    },
    testimonials: {
      title: 'Trusted by Account Buyers Worldwide',
      subtitle:
        'Verified feedback from individuals, businesses, and corporate teams purchasing verified accounts on BlueWhale Markethub.',
    },
    faq: {
      title: 'Frequently Asked Questions',
      subtitle:
        'Clear answers on Personal, Business, and Corporate tiers, $100+ country pricing, crypto deposits, and activation speed.',
      searchPlaceholder: 'Search FAQs (e.g. pricing, Bitcoin, deposit, approval)...',
      searchAria: 'Search frequently asked questions',
      clearSearch: 'Clear search',
      noResultsPrefix: 'No FAQs matched',
      items: [
        {
          question: 'What account types are available and how are they priced?',
          answer:
            'All accounts start at $100 USD upward and are priced according to tier (Personal, Business, or Corporate) and your selected country.',
        },
        {
          question: 'What payment methods are accepted?',
          answer: 'Bitcoin, Ethereum, USDT ERC20 and USDT TRC20.',
        },
        {
          question: 'Minimum deposit?',
          answer: '$100.',
        },
        {
          question: 'How quickly are deposits and account orders processed?',
          answer:
            'Deposits are credited after transaction verification, and all verified accounts are instant and ready to use immediately upon purchase.',
        },
      ],
    },
    cryptoWidget: {
      title: 'Live Cryptocurrency Rates',
      subtitle: 'Reference USD market quotes for wallet deposits',
      updatedPrefix: 'Updated',
      liveFeed: 'Live market feed',
      depositFrom: 'Deposit from $100 →',
    },
    footer: {
      description:
        'BlueWhale Markethub coordinates global freight, multi-modal shipping, customs clearance, and supply chain logistics across 14 international trade markets and 8 carrier networks.',
      trustLine: 'Encrypted Verification · Compliance Screened · 24/7 Operations Desk',
      supportEmailLabel: 'Support Email:',
      newsletterTitle: 'Logistics Updates',
      newsletterSubtitle:
        'Receive trade lane advisories, port transit updates, and international freight schedule notices.',
      subscribe: 'Subscribe',
      saving: 'Saving...',
      rightsReserved: 'All rights reserved.',
      supportLabel: 'Support:',
      links: {
        about: 'About Us',
        contact: 'Contact Us',
        privacy: 'Privacy Policy',
        terms: 'Terms Of Service',
        refund: 'Refund Policy',
        aml: 'AML Policy',
        faq: 'FAQ',
        support: 'Support',
      },
    },
    payment: {
      depositTitle: 'Fund Wallet via Cryptocurrency',
      depositSubtitle: 'Minimum deposit is $100.00 USD. Credited manually after admin verification.',
      selectNetwork: '1. Select Cryptocurrency Network',
      stepGuideLink: 'New to crypto? Step-by-step payment guide',
      depositAmountLabel: '2. Deposit Amount (USD Equivalent)',
      minDepositError: 'Minimum deposit is $100.00 USD.',
      sendSummaryPrefix: 'Send',
      viaWord: 'via',
      destinationAddress: 'Destination Wallet Address',
      scanQrLabel: 'Scan QR Code',
      copy: 'Copy',
      copied: 'Copied',
      confirmationsLabel: 'Required confirmations:',
      creditedAfterAdmin: 'Credited to wallet after manual admin confirmation',
      txHashLabel: '3. Submit Blockchain Transaction Hash (TxID)',
      receiptUploadLabel: '4. Upload Payment Receipt Screenshot (Required)',
      submitDeposit: 'Submit Deposit for Review',
      submittingDeposit: 'Submitting Deposit...',
      guideTitle: 'How to Buy & Send Cryptocurrency',
      guideSubtitle:
        'Step-by-step walkthrough for first-time buyers funding a BlueWhale Markethub wallet ($100.00 minimum deposit).',
      openDepositForm: 'Open Deposit Form',
      close: 'Close',
      walletAddressesHeading: 'Official Deposit Wallets & QR Codes',
      walletAddressesSubheading: 'Scan any QR code or copy the wallet address for your chosen network.',
    },
    auth: {
      signInTab: 'Sign In',
      createAccountTab: 'Create Account',
      signInTitle: 'Sign in to BlueWhale Markethub',
      registerTitle: 'Create your business account',
      forgotTitle: 'Reset your password',
      verifyTitle: 'Verify your email address',
      regPayTitlePrefix: 'Registration Fee:',
      regPendingTitle: 'Registration Payment Submitted',
      subtitle: 'Access verified Personal, Business, and Corporate accounts with crypto wallet funding.',
      continueWithGoogle: 'Continue with Google',
      connectingGoogle: 'Connecting to Google...',
      orEmail: 'Or use email credentials',
      emailLabel: 'Email Address',
      passwordLabel: 'Password',
      forgotPasswordLink: 'Forgot password?',
      rememberMe: 'Remember me (stay signed in)',
      signInBtn: 'Sign In',
      authenticating: 'Authenticating...',
      createAccountBtn: 'Create Account',
      creatingAccount: 'Creating Account...',
      backToSignIn: 'Back to Sign In',
      needHelp: 'Need help signing in or verifying? Email',
      forgotSubtitle: 'Enter the email address on your account to receive password reset instructions.',
      forgotEmailPlaceholder: 'you@company.com',
      sendResetBtn: 'Send Reset Code',
      sendingResetBtn: 'Sending...',
      resetConfirmationTitle: 'Check your email',
      resetGenericConfirmation:
        'If an account exists for that email, reset instructions have been sent.',
      resetCodeLabel: '6-Digit Reset Code',
      resetCodePlaceholder: 'Enter 6-digit code',
      newPasswordLabel: 'New Password',
      newPasswordPlaceholder: 'Minimum 8 characters',
      confirmNewPasswordLabel: 'Confirm New Password',
      confirmNewPasswordPlaceholder: 'Re-enter your new password',
      passwordStrengthHint: 'Use at least 8 characters. Password casing is preserved exactly.',
      passwordMinLengthError: 'New password must be at least 8 characters long.',
      passwordMismatchError: 'New password and confirmation do not match.',
      updatePasswordBtn: 'Update Password',
      updatingPasswordBtn: 'Updating Password...',
      passwordResetSuccess:
        'Password updated. Sign in with your new password — your account approval status remains unchanged.',
      resetRequestError: 'Unable to process your reset request right now.',
      resetConfirmError: 'Password reset failed. Verify the code and try again.',
      resendCodeBtn: 'Send another code',
      rememberedAccountLabel: 'Remembered Account',
      savedAccountsLabel: 'Saved on this device',
      quickSignIn: 'Quick Sign In',
      switchAccount: 'Switch',
      removeSavedAria: 'Remove saved account hint',
      savedCredentialsHint:
        'Your account stays saved securely on the server, and your browser password manager can autofill your password on your next visit.',
    },
    dashboardTabs: {
      dashboard: 'Overview',
      wallet: 'Wallet',
      orders: 'Orders',
      track: 'Track Order',
      alerts: 'Price Alerts',
      transactions: 'Transactions',
      notifications: 'Notifications',
      support: 'Support',
      security: 'Security',
      profile: 'Profile',
    },
    activity: {
      title: 'Recent Activity',
      subtitle: 'Chronological feed of sign-ins, account purchases, and support ticket updates',
      filterAll: 'All',
      filterLogins: 'Logins',
      filterPurchases: 'Purchases',
      filterSupport: 'Support',
      loginPrefix: 'Account sign-in',
      purchasePrefix: 'Purchased',
      supportPrefix: 'Support ticket update:',
      emptyAll: 'No login events, purchases, or support ticket updates recorded yet.',
      emptyFiltered: 'No matching activity events for this filter.',
      eventsLabel: 'events',
    },
    registrationFlow: {
      stepAccount: 'Account',
      stepPayment: 'Fee Payment',
      stepReview: 'Under Review',
      signupFeeNoticeTitle: 'Registration Fee:',
      signupFeeNoticeBody:
        'Right after creating your account, you will proceed to the crypto registration fee payment step. Dashboard access activates once your payment is verified and approved.',
      bannerTitle: 'Account Created · Complete Registration Fee Payment',
      bannerBodyPrefix: 'Send',
      bannerBodySuffix:
        'using one of the official crypto wallets below, then submit your TXID and payment screenshot. Your account will move immediately to review once submitted.',
      selectCrypto: '1. Select Cryptocurrency Payment Method',
      officialAddressPrefix: 'Official',
      officialAddressSuffix: 'Address',
      amountUsd: '2. Amount (USD)',
      txIdLabel: '3. Transaction Hash / TXID',
      txIdPlaceholder: 'Paste blockchain TXID / hash',
      screenshotLabel: '4. Payment Proof Screenshot (Required)',
      screenshotFormats: 'PNG, JPG, WEBP, GIF or PDF',
      screenshotUpload: 'Click to upload your payment receipt screenshot',
      screenshotProcessing: 'Optimizing screenshot...',
      screenshotAttached: 'Screenshot attached',
      submitPaymentBtn: 'I Have Paid / Submit Payment',
      submittingPaymentBtn: 'Submitting Payment...',
      payLater: 'Pay Later',
      cancel: 'Cancel',
      continueToPaymentBtn: 'Proceed to Registration Fee Payment',
      updatePaymentProof: 'Update Payment Proof',
      pendingTitle: 'Registration Payment Under Review',
      pendingBodyPrimary:
        'Your payment is under review. Dashboard access will be activated after payment verification.',
      pendingBodySecondary: 'Your account is awaiting administrator approval.',
      pendingSuccessBanner:
        'Registration payment submitted. Your account is now under review and awaiting verification.',
      statusAccountLabel: 'Account Status',
      statusPaymentLabel: 'Payment Status',
      statusAccessLabel: 'Dashboard Access',
      accessUnlocked: 'Unlocked',
      accessLocked: 'Locked Until Verified & Approved',
      emailLabel: 'Email',
      accountGatePrefix: 'Account Verification Gate',
      statusSuspendedTitle: 'Account Suspended',
      statusSuspendedBody: 'Your account has been suspended. Contact support.',
      statusRejectedTitle: 'Registration Not Approved',
      statusRejectedBody: 'Your registration was not approved. Please contact support.',
      statusVerifiedPendingTitle: 'Payment Verified — Awaiting Account Approval',
      statusUnpaidBody: 'Registration fee payment is required before account activation.',
      refreshStatus: 'Refresh Status',
      logOut: 'Log Out',
      stepByStepTitle: 'Registration Fee Payment',
      stepByStepDescPrefix: 'Send the mandatory',
      stepByStepDescSuffix:
        'registration fee to an official BlueWhale Markethub wallet below, then submit your TXID and payment screenshot.',
      guideLink: 'How to Buy & Send Crypto',
      instructionCopyQr: 'Copy the wallet address or scan the QR code from your crypto wallet or exchange.',
      instructionTransferPrefix: 'Transfer at least',
      instructionTransferSuffix: 'using the selected network.',
      instructionSubmitProof: 'Paste your blockchain Transaction ID (TXID) and upload a clear payment screenshot below.',
      submittedCardTitle: 'Registration Payment Under Review',
      submittedCardDesc:
        'Your payment is under review. Dashboard access will be activated automatically once your payment is verified and your account is approved.',
      submittedCryptoAmount: 'Cryptocurrency & Amount',
      submittedTxId: 'Submitted Transaction ID (TXID)',
      submittedScreenshot: 'Uploaded Payment Screenshot',
      errMinFeePrefix: 'Minimum registration fee payment is',
      errInvalidTxId: 'Please enter a valid Transaction ID (TXID).',
      errScreenshotRequired: 'Please upload a payment screenshot before submitting.',
      errSessionExpired: 'Registration payment session expired. Please sign in again to submit payment.',
      errSubmitFailed: 'Unable to submit registration payment.',
      errProcessFile: 'Unable to process payment screenshot.',
      underReviewTitle: 'Account Under Review',
      underReviewBodyPrimary:
        'Your registration fee payment is currently being verified by an administrator.',
      underReviewBodySecondary:
        'You will be able to sign in and access the platform immediately once your account is approved.',
      submittedTxIdShort: 'TXID',
    },
    logistics: {
      nav: {
        services: 'Services',
        howItWorks: 'How It Works',
        coverage: 'Coverage',
        faq: 'FAQ',
        signIn: 'Sign In',
        getStarted: 'Get Started',
      },
      hero: {
        eyebrow: 'BlueWhale Markethub · Global Freight & Supply Chain Logistics',
        title: 'Reliable global shipping & freight infrastructure built to move faster',
        subtitle:
          'Coordinate ocean freight, air cargo, customs clearance, and last-mile delivery across 14 key international trade markets from one verified logistics portal.',
        signInBtn: 'Sign In',
        getStartedBtn: 'Get Started / Sign Up',
        caption: 'Multi-modal port, air cargo, and customs coordination across major trade lanes.',
        stats: [
          { value: '14+', label: 'Trade Countries' },
          { value: '8', label: 'Global Carrier Networks' },
          { value: '99.4%', label: 'On-Time Rate' },
          { value: '24/7', label: 'Operations Desk' },
        ],
      },
      services: {
        eyebrow: 'Freight & Shipping Services',
        title: 'End-to-end logistics tailored to commercial cargo',
        subtitle:
          'From containerized sea shipments to urgent air express parcels, every lane is monitored with clear milestones and customs readiness.',
        items: [
          {
            title: 'Ocean Freight (FCL & LCL)',
            description:
              'Full-container and consolidated sea freight linking major Asian, European, and North American ports with scheduled sailings.',
            transit: '14–32 days port-to-port',
          },
          {
            title: 'Air Cargo Express',
            description:
              'Priority airport-to-airport and door-to-door airlift for high-value, urgent, and time-critical commercial shipments.',
            transit: '2–5 days globally',
          },
          {
            title: 'Ground & Last-Mile Delivery',
            description:
              'Regional trucking, parcel consolidation, and final-mile carrier handoff across major metropolitan distribution corridors.',
            transit: '1–4 days regional',
          },
          {
            title: 'Customs Clearance & Brokerage',
            description:
              'Pre-arrival documentation review, tariff classification, and duty coordination to keep cross-border cargo moving smoothly.',
            transit: 'Same-day filing',
          },
          {
            title: 'Warehousing & Fulfillment',
            description:
              'Bonded storage, palletization, cross-docking, and inventory staging near primary gateway ports and hubs.',
            transit: 'Flexible staging',
          },
          {
            title: 'Cold Chain & Specialized Cargo',
            description:
              'Temperature-monitored containers and careful handling protocols for sensitive industrial, retail, and perishable freight.',
            transit: 'Monitored 24/7',
          },
        ],
      },
      howItWorks: {
        eyebrow: 'How It Works',
        title: 'Onboarding built for verified global shippers',
        subtitle:
          'Access to our member logistics portal and shipping carrier tools is protected by a straightforward verification workflow.',
        stepLabel: 'Step',
        steps: [
          {
            step: '01',
            title: 'Create Your Account',
            description:
              'Sign up with your business email, contact details, and primary operating country in under two minutes.',
          },
          {
            step: '02',
            title: 'Complete Registration Fee',
            description:
              'Submit the one-time $10 USD registration verification payment using USDT TRC20, BTC, Solana (SOL), ETH, or USDT ERC20 with your TXID.',
          },
          {
            step: '03',
            title: 'Administrator Verification',
            description:
              'Our operations team reviews your submission manually. While pending, your account remains safely in Under Review status.',
          },
          {
            step: '04',
            title: 'Access Portal & Ship',
            description:
              'Once approved, sign in anytime to access the full member dashboard, carrier catalog, shipment tracking, and 24/7 support.',
          },
        ],
      },
      coverage: {
        eyebrow: 'Global Tracking & Coverage',
        title: 'Visibility across major international trade corridors',
        subtitle:
          'Select a regional trade lane to inspect primary hubs and typical transit windows, alongside milestone-level shipment tracking.',
        corridors: [
          {
            id: 'na',
            region: 'North America',
            hubs: 'United States · Canada · Mexico',
            transitWindow: '2–7 business days domestic & cross-border',
            note: 'Express air, LTL/FTL ground, and border customs pre-clearance.',
          },
          {
            id: 'eu',
            region: 'Europe & UK',
            hubs: 'United Kingdom · Germany · France · Netherlands · Spain · Italy',
            transitWindow: '3–10 days intra-Europe & transatlantic',
            note: 'Rotterdam, Felixstowe, and Frankfurt intermodal gateway connections.',
          },
          {
            id: 'apac',
            region: 'Asia-Pacific',
            hubs: 'Australia · Japan · Singapore · China',
            transitWindow: '5–18 days air/ocean hybrid',
            note: 'High-frequency port consolidation and direct air express lanes.',
          },
          {
            id: 'mena',
            region: 'Middle East',
            hubs: 'United Arab Emirates',
            transitWindow: '3–8 days via Dubai gateway',
            note: 'Strategic sea-air transshipment hub linking East and West markets.',
          },
        ],
        trackerTitle: 'Milestone Tracking Preview',
        trackerSubtitle: 'Approved members track every shipment stage in real time inside the dashboard.',
        trackerRefLabel: 'Sample Route · Shanghai → Los Angeles',
        milestones: [
          { label: 'Booking Confirmed', detail: 'Cargo manifest verified & carrier assigned', done: true },
          { label: 'Origin Customs Cleared', detail: 'Export documentation approved', done: true },
          { label: 'In Transit', detail: 'Vessel / air freight en route to gateway hub', done: true },
          { label: 'Out for Final Delivery', detail: 'Local carrier scheduled for drop-off', done: false },
        ],
      },
      faq: {
        eyebrow: 'Frequently Asked Questions',
        title: 'Common questions about onboarding & logistics',
        subtitle: 'Quick answers about account verification, transit coverage, and member access.',
        searchPlaceholder: 'Search questions (e.g. approval, tracking, freight, support)...',
        searchAria: 'Search logistics frequently asked questions',
        clearSearch: 'Clear search',
        noResultsPrefix: 'No questions matched',
        items: [
          {
            question: 'Why do I need account approval before accessing the portal?',
            answer:
              'BlueWhale Markethub verifies every member account manually to protect our shipping network, carrier integrations, and commercial partners from fraudulent activity.',
          },
          {
            question: 'What happens after I submit my registration payment?',
            answer:
              'Your account status changes to Under Review immediately. If you try to sign in before approval, you will see your Account Under Review notice until our administrator verifies and approves your profile.',
          },
          {
            question: 'Which regions and countries do you cover?',
            answer:
              'We coordinate freight and shipping workflows across 14 countries spanning North America, Europe, the UK, Asia-Pacific, and the Middle East.',
          },
          {
            question: 'How can I track my active shipments?',
            answer:
              'Once your account is approved, sign in to open your User Dashboard and select the Track Order tab for a step-by-step shipment timeline.',
          },
          {
            question: 'How do I contact the logistics support desk?',
            answer:
              'Reach our operations team anytime at Bluewhalemarkethub@gmail.com for onboarding questions, payment verification help, or freight inquiries.',
          },
        ],
      },
      contact: {
        eyebrow: 'Operations & Onboarding Desk',
        title: 'Ready to streamline your global shipping?',
        subtitle:
          'Create your BlueWhale Markethub account to complete your one-time $10 USD verification, or reach out to our logistics desk for route support.',
        emailLabel: 'Direct Support Email',
        hoursLabel: 'Operations Coverage',
        hoursValue: '24/7 Global Monitoring',
        primaryCta: 'Get Started / Sign Up',
        secondaryCta: 'Sign In to Portal',
      },
      trustBar: {
        items: [
          { title: 'Encrypted Verification', detail: 'TLS-secured onboarding & payment proof handling' },
          { title: '24/7 Dispatch Desk', detail: 'Direct coordination across global time zones' },
          { title: 'Multi-Carrier Network', detail: '8 global air, ocean, and parcel carrier partners' },
          { title: 'Manual Account Protection', detail: 'Every new shipper reviewed before portal access' },
        ],
      },
      feeBreakdown: {
        eyebrow: 'Transparent Onboarding Fee',
        title: 'What the one-time $10 USD verification fee covers',
        amount: '$10 USD',
        amountNote: 'One-time fee · No recurring onboarding charge',
        subtitle:
          'We verify every commercial account manually before unlocking portal access so our freight corridors, carrier partners, and shippers stay protected.',
        items: [
          {
            title: 'Manual Compliance Screening',
            detail: 'Human review of your business profile and payment proof prior to activation.',
          },
          {
            title: 'Dedicated Portal Activation',
            detail: 'Full access to shipment booking, invoice history, and milestone tracking tools.',
          },
          {
            title: 'Carrier Network Access',
            detail: 'Unlocked access across 8 global carrier networks spanning 14 trade countries.',
          },
          {
            title: '24/7 Operations Support',
            detail: 'Direct ticket and email assistance from our dispatch team after approval.',
          },
        ],
        acceptedNote: 'Accepted payment networks: USDT TRC20 · BTC · Solana (SOL) · ETH · USDT ERC20',
        ctaBtn: 'Start Verification ($10 USD)',
      },
      estimator: {
        eyebrow: 'Quick Transit & Rate Estimator',
        title: 'Preview lane transit windows before you sign up',
        subtitle:
          'Select an origin region, destination region, and freight mode to view typical transit timing and indicative rate bands.',
        originLabel: 'Origin Region',
        destinationLabel: 'Destination Region',
        modeLabel: 'Freight Mode',
        swapAria: 'Swap origin and destination regions',
        modes: {
          ocean: { label: 'Ocean Freight', sub: 'FCL / LCL container lanes' },
          air: { label: 'Air Cargo', sub: 'Express priority uplift' },
          ground: { label: 'Ground Freight', sub: 'Regional trucking & rail' },
        },
        regions: [
          { id: 'na', label: 'North America' },
          { id: 'eu', label: 'Europe & UK' },
          { id: 'apac', label: 'Asia-Pacific' },
          { id: 'mena', label: 'Middle East' },
        ],
        resultEyebrow: 'Indicative Lane Estimate',
        transitLabel: 'Estimated Transit Window',
        routingLabel: 'Primary Routing Path',
        rateTierLabel: 'Indicative Cost Band',
        disclaimer: 'Indicative planning window only. Final carrier quotes unlock inside the approved portal.',
        domesticNote: 'Intra-regional lane · Direct hub-to-hub dispatch',
        oceanDomesticNote: 'Coastal feeder / short-sea vessel coordination',
        ctaBtn: 'Create Account to Book',
      },
      testimonials: {
        eyebrow: 'Shipper Perspectives',
        title: 'Trusted by commercial logistics & import teams',
        subtitle:
          'How operations leaders cut customs delays and keep multi-region freight moving on schedule.',
        items: [
          {
            quote:
              'Before consolidating our Asia-to-US lanes here, customs paperwork sat in email threads for days. Milestone tracking and manual verification gave our team one reliable workflow across six ports.',
            name: 'Daniel Morales',
            role: 'Import Manager',
            company: 'Pacific Crest Industrial',
            metric: '38% fewer customs holds over 6 months',
          },
          {
            quote:
              'Moving urgent replenishment stock from Europe used to mean juggling three separate brokers. Having air express and last-mile coverage coordinated under one desk shortened our restock cycle dramatically.',
            name: 'Hannah Lindholm',
            role: 'E-commerce Director',
            company: 'Nordic Home Goods',
            metric: '4-day average EU–UK restock turnaround',
          },
          {
            quote:
              'The onboarding check was straightforward and transparent. Knowing every partner in the portal is screened manually—and that support answers around the clock—made switching our quarterly freight simple.',
            name: 'David Okafor',
            role: 'Supply Chain Lead',
            company: 'Meridian Trade Partners',
            metric: '99.2% on-time delivery across 14 markets',
          },
        ],
      },
    },
    purchaseModal: {
      closeAria: 'Close purchase modal',
      titleBuy: 'Buy',
      accountSuffix: 'Account',
      jurisdictionLabel: 'Jurisdiction',
      compareHeading: 'Compare Account Tiers',
      compareSubtitle: 'Select Business or Corporate to update pricing, limits, and checkout balance check.',
      selectedBadge: 'Selected',
      recommendedBadge: 'Enterprise',
      bestForLabel: 'Best For',
      limitsLabel: 'Limits / Throughput',
      supportLabel: 'Support & Onboarding',
      pricingLabel: 'Pricing',
      businessFeatures: {
        bestFor: 'SMBs & solo operators',
        limits: 'Standard tier limits',
        support: 'Standard queue',
      },
      corporateFeatures: {
        bestFor: 'Multi-team & high-volume enterprises',
        limits: 'Elevated & priority limits',
        support: 'Priority review & dedicated handling',
      },
      summaryHeading: 'Order Confirmation Summary',
      providerLabel: 'Provider',
      countryLabel: 'Country',
      tierLabel: 'Selected Tier',
      priceLabel: 'Tier Price',
      walletBalanceLabel: 'Available Wallet Balance',
      remainingBalanceLabel: 'Remaining After Purchase',
      shortfallLabel: 'Shortfall',
      shortfallTitle: 'Insufficient Wallet Balance',
      shortfallNeededLabel: 'Needed',
      shortfallCurrentLabel: 'Current Balance',
      shortfallGapLabel: 'Shortfall',
      shortfallNote: 'Top up via USDT TRC20, BTC, Solana (SOL), ETH, or USDT ERC20 to complete this purchase.',
      depositFundsBtn: 'Deposit Funds',
      signInPrompt: 'Sign in with an approved account to purchase this verified tier from your wallet balance.',
      signInToContinue: 'Sign In to Continue',
      holderLabelPersonal: 'Account Holder Name',
      holderLabelCompany: 'Registered Company / Holder',
      holderPlaceholderPersonal: 'Full legal name',
      holderPlaceholderCompany: 'Company or entity name',
      cityLabel: 'Registration City / Region',
      cityPlaceholderPrefix: 'City in',
      cancelBtn: 'Cancel',
      provisioningBtn: 'Provisioning...',
      buyBusinessBtn: 'Buy Business Account',
      buyCorporateBtn: 'Buy Corporate Account',
      buyPersonalBtn: 'Buy Personal Account',
      completedTitle: 'Account Purchase Completed',
      completedDescPrefix: 'was deducted from your wallet for your',
      completedDescMiddle: 'Account',
      completedDescSuffix: 'and recorded in your dashboard order history.',
      activationRefLabel: 'Activation Reference',
      purchasedTierLabel: 'Purchased Tier',
      doneBtn: 'Done',
      purchaseErrorFallback: 'Account purchase could not be completed.',
      personalOptionNote: 'Currently viewing Personal tier.',
      switchToBusinessBtn: 'Compare Business vs. Corporate',
      switchToPersonalBtn: 'Keep Personal tier',
      supportedInPrefix: 'Available in',
      countriesUnit: 'countries',
      preferredCountryLabel: 'Preferred Country',
      preferredCountryAria: 'Select preferred jurisdiction country',
      preferredCountryHelperPrefix: 'eligible jurisdictions for',
      preferredCountryHelperSingle: 'eligible jurisdiction for',
      countrySearchPlaceholder: 'Search country or ISO code...',
      countrySearchClearAria: 'Clear country search',
      countryEmptyTitle: 'No matching countries',
      countryEmptyDesc: 'Try a different country name, ISO code, or region filter.',
      resetFiltersBtn: 'Reset filters',
      unavailableCountryTitle: 'Provider unavailable in this jurisdiction',
      unavailableCountryPrefix: 'is not supported in',
      unavailableCountrySwitchPrefix: 'Switch to',
      regionAll: 'All',
      regions: {
        'north-america': 'North America',
        europe: 'Europe',
        'asia-pacific': 'Asia-Pacific',
        'latin-america': 'Latin America',
        mea: 'MEA',
      },
    },
  },
  es: {
    nav: {
      marketplace: 'Mercado',
      providers: 'Proveedores',
      howItWorks: 'Cómo Funciona',
      wallet: 'Billetera',
      dashboard: 'Panel',
      userDashboard: 'Panel de Usuario',
      admin: 'Admin',
      adminDashboard: 'Panel de Admin',
      signOut: 'Cerrar Sesión',
      getStarted: 'Comenzar',
      approvalRequired: 'Aprobación de Cuenta Requerida (Verificación de Registro $10)',
      gateActive: 'Verificación Activa — Esperando Aprobación del Administrador',
      walletDeposit: 'Billetera y Depósito Cripto',
    },
    banner: {
      verifiedAccounts: 'Cuentas Verificadas:',
      priceDropAlert: 'Alerta de Bajada de Precio:',
      viewAlerts: 'Ver Alertas',
    },
    hero: {
      eyebrow: 'BlueWhale Markethub · Mercado de Cuentas Verificadas',
      title: 'Cuentas Verificadas para Uso Personal, Empresarial y Corporativo',
      subtitle:
        'Adquiere cuentas pre-verificadas de UPS, FedEx, USPS, Royal Mail, ShipStation, EasyPost, EasyShip y Stamps.com desde $100 USD en adelante, según nivel de cuenta y país.',
      getStarted: 'Comenzar',
      depositFunds: 'Depositar Fondos',
      trustSecure: 'Plataforma Segura',
      trustVerified: 'Negocio Verificado',
      trustSupport: 'Soporte 24/7',
      trustGlobal: 'Cobertura Global',
      trustEncrypted: 'Transacciones Cifradas',
      statUsers: 'Usuarios Registrados',
      statCountries: 'Países Compatibles',
      statOrders: 'Pedidos Completados',
      statUptime: 'Disponibilidad',
    },
    catalog: {
      title: 'Proveedores de Cuentas Verificadas',
      subtitle:
        'Selecciona tu nivel de cuenta (Personal, Empresarial o Corporativo) y tu país abajo. Los precios comienzan desde $100 USD según nivel y jurisdicción.',
      accountType: 'Tipo de Cuenta',
      preferredCountry: 'País Preferido',
      showingPrefix: 'Mostrando',
      verifiedWord: 'cuentas verificadas',
      accountsFor: 'disponibles para',
      walletLabel: 'Billetera',
      priceDrop: 'Precio Rebajado',
      tierNames: {
        Personal: 'Personal',
        Business: 'Empresarial',
        Corporate: 'Corporativo',
      },
      tierAccountSuffix: 'Cuenta',
      activation: 'Activación',
      verification: 'Verificación',
      availableCountries: 'Países Disponibles',
      learnMore: 'Más Info',
      quickBuy: 'Compra Rápida',
      buying: 'Comprando...',
      buyAccount: 'Comprar Cuenta',
      alertMe: 'Avisarme',
      targetHit: '¡Meta Alcanzada!',
      alertUnder: 'Alerta <',
      viewInOrders: 'Ver en Pedidos',
      buyBusiness: 'Comprar Cuenta Empresarial',
      buyCorporate: 'Comprar Cuenta Corporativa',
      shortfallPrefix: 'Faltan',
      neededPrefix: 'Requerido',
      depositFunds: 'Depositar Fondos',
      chooseTierLabel: 'Elegir Nivel',
      reviewCheckout: 'Comparar y Comprar',
      compareHint: 'Cambia de nivel para comparar precio y límites',
    },
    howItWorks: {
      title: 'Cómo Funciona BlueWhale Markethub',
      subtitle:
        'Cinco pasos estructurados desde el registro hasta la recarga cripto verificada y entrega de cuenta Personal, Empresarial o Corporativa.',
      stepLabel: 'Paso',
      steps: [
        {
          step: '01',
          title: 'Registrar Cuenta',
          description:
            'Crea tu perfil en BlueWhale con preferencias de país, verificación telefónica y protección antispam.',
        },
        {
          step: '02',
          title: 'Verificar Correo',
          description:
            'Confirma tu código de verificación por correo y activa opcionalmente la autenticación de dos factores (2FA).',
        },
        {
          step: '03',
          title: 'Recargar Billetera',
          description:
            'Deposita $100 o más mediante Bitcoin, Ethereum, USDT ERC20 o USDT TRC20 usando código QR y verificación por TxID.',
        },
        {
          step: '04',
          title: 'Elegir País y Nivel',
          description:
            'Selecciona tu país preferido y el nivel Personal, Empresarial o Corporativo desde $100 USD en adelante.',
        },
        {
          step: '05',
          title: 'Recibir Cuenta Verificada',
          description:
            'Tu billetera se descuenta con transparencia, se genera una factura y se activan tus credenciales verificadas.',
        },
      ],
    },
    testimonials: {
      title: 'Confiado por Compradores en Todo el Mundo',
      subtitle:
        'Opiniones verificadas de personas, empresas y equipos corporativos que adquieren cuentas verificadas en BlueWhale Markethub.',
    },
    faq: {
      title: 'Preguntas Frecuentes',
      subtitle:
        'Respuestas claras sobre niveles Personal, Empresarial y Corporativo, precios por país desde $100+, depósitos cripto y activación.',
      searchPlaceholder: 'Buscar preguntas (ej. precios, Bitcoin, depósito, aprobación)...',
      searchAria: 'Buscar preguntas frecuentes',
      clearSearch: 'Limpiar búsqueda',
      noResultsPrefix: 'No se encontraron preguntas para',
      items: [
        {
          question: '¿Qué tipos de cuentas están disponibles y cómo se fijan los precios?',
          answer:
            'Todas las cuentas comienzan desde $100 USD en adelante y su precio depende del nivel (Personal, Empresarial o Corporativo) y del país seleccionado.',
        },
        {
          question: '¿Qué métodos de pago se aceptan?',
          answer: 'Bitcoin, Ethereum, USDT ERC20 y USDT TRC20.',
        },
        {
          question: '¿Cuál es el depósito mínimo?',
          answer: '$100 USD.',
        },
        {
          question: '¿Qué tan rápido se procesan los depósitos y pedidos de cuentas?',
          answer:
            'Los depósitos se acreditan tras la verificación de la transacción y todas las cuentas verificadas están listas para usar inmediatamente tras la compra.',
        },
      ],
    },
    cryptoWidget: {
      title: 'Cotizaciones Cripto en Vivo',
      subtitle: 'Precios de referencia en USD para depósitos a billetera',
      updatedPrefix: 'Actualizado',
      liveFeed: 'Mercado en vivo',
      depositFrom: 'Depositar desde $100 →',
    },
    footer: {
      description:
        'BlueWhale Markethub coordina carga global, envíos multimodales, despacho aduanal y logística de cadena de suministro en 14 mercados internacionales y 8 redes de transportistas.',
      trustLine: 'Verificación Cifrada · Revisión de Cumplimiento · Mesa de Operaciones 24/7',
      supportEmailLabel: 'Correo de Soporte:',
      newsletterTitle: 'Actualizaciones Logísticas',
      newsletterSubtitle:
        'Recibe avisos de rutas comerciales, actualizaciones de tránsito portuario y calendarios de carga internacional.',
      subscribe: 'Suscribirse',
      saving: 'Guardando...',
      rightsReserved: 'Todos los derechos reservados.',
      supportLabel: 'Soporte:',
      links: {
        about: 'Nosotros',
        contact: 'Contáctanos',
        privacy: 'Política de Privacidad',
        terms: 'Términos de Servicio',
        refund: 'Política de Reembolso',
        aml: 'Política AML',
        faq: 'Preguntas',
        support: 'Soporte',
      },
    },
    payment: {
      depositTitle: 'Recargar Billetera con Criptomonedas',
      depositSubtitle:
        'El depósito mínimo es de $100.00 USD. Se acredita manualmente tras verificación del administrador.',
      selectNetwork: '1. Selecciona la Red de Criptomoneda',
      stepGuideLink: '¿Nuevo en cripto? Guía de pago paso a paso',
      depositAmountLabel: '2. Monto del Depósito (Equivalente en USD)',
      minDepositError: 'El depósito mínimo es de $100.00 USD.',
      sendSummaryPrefix: 'Envía',
      viaWord: 'por',
      destinationAddress: 'Dirección de Billetera de Destino',
      scanQrLabel: 'Escanear Código QR',
      copy: 'Copiar',
      copied: 'Copiado',
      confirmationsLabel: 'Confirmaciones requeridas:',
      creditedAfterAdmin: 'Acreditado en billetera tras confirmación manual del administrador',
      txHashLabel: '3. Enviar Hash de Transacción Blockchain (TxID)',
      receiptUploadLabel: '4. Subir Captura o PDF del Comprobante (Obligatorio)',
      submitDeposit: 'Enviar Depósito para Revisión',
      submittingDeposit: 'Enviando Depósito...',
      guideTitle: 'Cómo Comprar y Enviar Criptomonedas',
      guideSubtitle:
        'Guía paso a paso para recargar tu billetera en BlueWhale Markethub (depósito mínimo $100.00 USD).',
      openDepositForm: 'Abrir Formulario de Depósito',
      close: 'Cerrar',
      walletAddressesHeading: 'Billeteras Oficiales y Códigos QR',
      walletAddressesSubheading:
        'Escanea cualquier código QR o copia la dirección de billetera de la red elegida.',
    },
    auth: {
      signInTab: 'Iniciar Sesión',
      createAccountTab: 'Crear Cuenta',
      signInTitle: 'Inicia sesión en BlueWhale Markethub',
      registerTitle: 'Crea tu cuenta comercial',
      forgotTitle: 'Restablecer contraseña',
      verifyTitle: 'Verifica tu correo electrónico',
      regPayTitlePrefix: 'Tarifa de Registro:',
      regPendingTitle: 'Pago de Registro Enviado',
      subtitle:
        'Accede a cuentas verificadas Personales, Empresariales y Corporativas con recarga cripto.',
      continueWithGoogle: 'Continuar con Google',
      connectingGoogle: 'Conectando con Google...',
      orEmail: 'O usa correo y contraseña',
      emailLabel: 'Correo Electrónico',
      passwordLabel: 'Contraseña',
      forgotPasswordLink: '¿Olvidaste tu contraseña?',
      rememberMe: 'Recuérdame (mantener sesión)',
      signInBtn: 'Iniciar Sesión',
      authenticating: 'Autenticando...',
      createAccountBtn: 'Crear Cuenta',
      creatingAccount: 'Creando Cuenta...',
      backToSignIn: 'Volver a Iniciar Sesión',
      needHelp: '¿Necesitas ayuda para iniciar sesión o verificar? Escribe a',
      forgotSubtitle:
        'Ingresa el correo electrónico de tu cuenta para recibir instrucciones de restablecimiento.',
      forgotEmailPlaceholder: 'tu@empresa.com',
      sendResetBtn: 'Enviar Código',
      sendingResetBtn: 'Enviando...',
      resetConfirmationTitle: 'Revisa tu correo',
      resetGenericConfirmation:
        'Si existe una cuenta asociada a ese correo, se han enviado las instrucciones de restablecimiento.',
      resetCodeLabel: 'Código de Restablecimiento (6 dígitos)',
      resetCodePlaceholder: 'Ingresa el código de 6 dígitos',
      newPasswordLabel: 'Nueva Contraseña',
      newPasswordPlaceholder: 'Mínimo 8 caracteres',
      confirmNewPasswordLabel: 'Confirmar Nueva Contraseña',
      confirmNewPasswordPlaceholder: 'Vuelve a escribir tu nueva contraseña',
      passwordStrengthHint:
        'Usa al menos 8 caracteres. Se respetan exactamente mayúsculas y minúsculas.',
      passwordMinLengthError: 'La nueva contraseña debe tener al menos 8 caracteres.',
      passwordMismatchError: 'La nueva contraseña y la confirmación no coinciden.',
      updatePasswordBtn: 'Actualizar Contraseña',
      updatingPasswordBtn: 'Actualizando Contraseña...',
      passwordResetSuccess:
        'Contraseña actualizada. Inicia sesión con tu nueva contraseña; tu estado de aprobación no ha cambiado.',
      resetRequestError: 'No se pudo procesar tu solicitud en este momento.',
      resetConfirmError: 'No se pudo restablecer la contraseña. Verifica el código e inténtalo de nuevo.',
      resendCodeBtn: 'Enviar otro código',
      rememberedAccountLabel: 'Cuenta Recordada',
      savedAccountsLabel: 'Guardadas en este dispositivo',
      quickSignIn: 'Acceso Rápido',
      switchAccount: 'Cambiar',
      removeSavedAria: 'Eliminar cuenta guardada',
      savedCredentialsHint:
        'Tu cuenta queda guardada de forma segura en el servidor y el gestor de contraseñas de tu navegador puede autocompletar tu clave en tu próxima visita.',
    },
    dashboardTabs: {
      dashboard: 'Resumen',
      wallet: 'Billetera',
      orders: 'Pedidos',
      track: 'Rastrear Pedido',
      alerts: 'Alertas de Precio',
      transactions: 'Transacciones',
      notifications: 'Notificaciones',
      support: 'Soporte',
      security: 'Seguridad',
      profile: 'Perfil',
    },
    activity: {
      title: 'Actividad Reciente',
      subtitle: 'Registro cronológico de inicios de sesión, compras y actualizaciones de soporte',
      filterAll: 'Todo',
      filterLogins: 'Sesiones',
      filterPurchases: 'Compras',
      filterSupport: 'Soporte',
      loginPrefix: 'Inicio de sesión',
      purchasePrefix: 'Compra:',
      supportPrefix: 'Actualización de ticket:',
      emptyAll: 'Aún no hay inicios de sesión, compras o actualizaciones de soporte registrados.',
      emptyFiltered: 'No hay eventos de actividad para este filtro.',
      eventsLabel: 'eventos',
    },
    registrationFlow: {
      stepAccount: 'Cuenta',
      stepPayment: 'Pago de Tarifa',
      stepReview: 'En Revisión',
      signupFeeNoticeTitle: 'Tarifa de Registro:',
      signupFeeNoticeBody:
        'Inmediatamente después de crear tu cuenta, pasarás al paso de pago cripto de la tarifa de registro. El acceso al panel se activa tras la verificación y aprobación.',
      bannerTitle: 'Cuenta Creada · Completa el Pago de Registro',
      bannerBodyPrefix: 'Envía',
      bannerBodySuffix:
        'a una de las billeteras cripto oficiales abajo y luego envía tu TXID y captura de comprobante. Tu cuenta pasará inmediatamente a revisión.',
      selectCrypto: '1. Selecciona el Método de Pago Cripto',
      officialAddressPrefix: 'Dirección Oficial',
      officialAddressSuffix: '',
      amountUsd: '2. Monto (USD)',
      txIdLabel: '3. Hash de Transacción / TXID',
      txIdPlaceholder: 'Pega el TXID / hash de blockchain',
      screenshotLabel: '4. Comprobante de Pago (Obligatorio)',
      screenshotFormats: 'PNG, JPG, WEBP, GIF o PDF',
      screenshotUpload: 'Haz clic para subir tu captura del comprobante',
      screenshotProcessing: 'Optimizando imagen...',
      screenshotAttached: 'Comprobante adjunto',
      submitPaymentBtn: 'Ya Pagué / Enviar Pago',
      submittingPaymentBtn: 'Enviando Pago...',
      payLater: 'Pagar Después',
      cancel: 'Cancelar',
      continueToPaymentBtn: 'Continuar al Pago de Registro',
      updatePaymentProof: 'Actualizar Comprobante',
      pendingTitle: 'Pago de Registro en Revisión',
      pendingBodyPrimary:
        'Tu pago está en revisión. El acceso al panel se activará después de verificar el pago.',
      pendingBodySecondary: 'Tu cuenta está esperando la aprobación del administrador.',
      pendingSuccessBanner:
        'Pago de registro enviado. Tu cuenta está en revisión esperando verificación.',
      statusAccountLabel: 'Estado de Cuenta',
      statusPaymentLabel: 'Estado de Pago',
      statusAccessLabel: 'Acceso al Panel',
      accessUnlocked: 'Desbloqueado',
      accessLocked: 'Bloqueado hasta Verificación y Aprobación',
      emailLabel: 'Correo',
      accountGatePrefix: 'Verificación de Cuenta',
      statusSuspendedTitle: 'Cuenta Suspendida',
      statusSuspendedBody: 'Tu cuenta ha sido suspendida. Contacta a soporte.',
      statusRejectedTitle: 'Registro No Aprobado',
      statusRejectedBody: 'Tu registro no fue aprobado. Por favor contacta a soporte.',
      statusVerifiedPendingTitle: 'Pago Verificado — Esperando Aprobación de Cuenta',
      statusUnpaidBody: 'Se requiere el pago de la tarifa de registro antes de activar la cuenta.',
      refreshStatus: 'Actualizar Estado',
      logOut: 'Cerrar Sesión',
      stepByStepTitle: 'Pago de Tarifa de Registro',
      stepByStepDescPrefix: 'Envía la tarifa obligatoria de',
      stepByStepDescSuffix:
        'a una billetera oficial de BlueWhale Markethub abajo y luego sube tu TXID y comprobante de pago.',
      guideLink: 'Cómo Comprar y Enviar Cripto',
      instructionCopyQr: 'Copia la dirección de la billetera o escanea el código QR desde tu wallet o exchange.',
      instructionTransferPrefix: 'Transfiere al menos',
      instructionTransferSuffix: 'usando la red seleccionada.',
      instructionSubmitProof: 'Pega tu ID de transacción (TXID) y sube una captura clara del comprobante abajo.',
      submittedCardTitle: 'Pago de Registro en Revisión',
      submittedCardDesc:
        'Tu pago está en revisión. El acceso al panel se activará automáticamente una vez verificado el pago y aprobada tu cuenta.',
      submittedCryptoAmount: 'Criptomoneda y Monto',
      submittedTxId: 'ID de Transacción Enviado (TXID)',
      submittedScreenshot: 'Comprobante de Pago Subido',
      errMinFeePrefix: 'El pago mínimo de la tarifa de registro es',
      errInvalidTxId: 'Por favor ingresa un ID de transacción (TXID) válido.',
      errScreenshotRequired: 'Por favor sube una captura del comprobante antes de enviar.',
      errSessionExpired: 'La sesión de pago expiró. Inicia sesión nuevamente para enviar tu pago.',
      errSubmitFailed: 'No se pudo enviar el pago de registro.',
      errProcessFile: 'No se pudo procesar la imagen del comprobante.',
      underReviewTitle: 'Cuenta en Revisión',
      underReviewBodyPrimary:
        'Tu pago de tarifa de registro está siendo verificado por un administrador.',
      underReviewBodySecondary:
        'Podrás iniciar sesión y acceder a la plataforma inmediatamente una vez aprobada tu cuenta.',
      submittedTxIdShort: 'TXID',
    },
    logistics: {
      nav: {
        services: 'Servicios',
        howItWorks: 'Cómo Funciona',
        coverage: 'Cobertura',
        faq: 'Preguntas',
        signIn: 'Iniciar Sesión',
        getStarted: 'Comenzar',
      },
      hero: {
        eyebrow: 'BlueWhale Markethub · Carga Global y Cadena de Suministro',
        title: 'Infraestructura confiable de envíos y logística global para crecer más rápido',
        subtitle:
          'Coordina carga marítima, aérea, despacho aduanal y entrega de última milla en 14 mercados internacionales desde un solo portal logístico verificado.',
        signInBtn: 'Iniciar Sesión',
        getStartedBtn: 'Comenzar / Registrarse',
        caption: 'Coordinación multimodal marítima, aérea y aduanal en las principales rutas comerciales.',
        stats: [
          { value: '14+', label: 'Países Comerciales' },
          { value: '8', label: 'Redes de Transportistas' },
          { value: '99.4%', label: 'Entrega a Tiempo' },
          { value: '24/7', label: 'Mesa de Operaciones' },
        ],
      },
      services: {
        eyebrow: 'Servicios de Carga y Envío',
        title: 'Logística integral diseñada para carga comercial',
        subtitle:
          'Desde contenedores marítimos hasta envíos aéreos urgentes, cada ruta cuenta con hitos claros y preparación aduanal.',
        items: [
          {
            title: 'Carga Marítima (FCL y LCL)',
            description:
              'Contenedores completos y consolidados conectando puertos clave de Asia, Europa y Norteamérica con salidas programadas.',
            transit: '14–32 días puerto a puerto',
          },
          {
            title: 'Carga Aérea Exprés',
            description:
              'Transporte aéreo prioritario aeropuerto a aeropuerto o puerta a puerta para envíos urgentes y de alto valor.',
            transit: '2–5 días a nivel global',
          },
          {
            title: 'Transporte Terrestre y Última Milla',
            description:
              'Distribución regional, consolidación de paquetes y entrega final en los principales corredores metropolitanos.',
            transit: '1–4 días regional',
          },
          {
            title: 'Aduanas y Despacho',
            description:
              'Revisión previa de documentos, clasificación arancelaria y gestión de impuestos para cruces fronterizos sin retrasos.',
            transit: 'Gestión el mismo día',
          },
          {
            title: 'Almacenamiento y Fulfillment',
            description:
              'Almacenaje fiscal, paletización, cross-docking y preparación de inventario cerca de los puertos principales.',
            transit: 'Almacenaje flexible',
          },
          {
            title: 'Cadena de Frío y Carga Especial',
            description:
              'Contenedores con control de temperatura y protocolos de manejo para carga industrial, comercial o perecedera.',
            transit: 'Monitoreo 24/7',
          },
        ],
      },
      howItWorks: {
        eyebrow: 'Cómo Funciona',
        title: 'Alta segura para clientes logísticos verificados',
        subtitle:
          'El acceso a nuestro portal y herramientas de envío está protegido mediante un proceso claro de verificación.',
        stepLabel: 'Paso',
        steps: [
          {
            step: '01',
            title: 'Crea tu Cuenta',
            description:
              'Regístrate con tu correo comercial, datos de contacto y país principal de operación en menos de dos minutos.',
          },
          {
            step: '02',
            title: 'Completa la Tarifa de Registro',
            description:
              'Envía el pago único de verificación de $10 USD mediante USDT TRC20, BTC, Solana (SOL), ETH o USDT ERC20 junto con tu TXID.',
          },
          {
            step: '03',
            title: 'Verificación del Administrador',
            description:
              'Nuestro equipo revisa tu comprobante manualmente. Mientras tanto, tu cuenta permanece en estado En Revisión.',
          },
          {
            step: '04',
            title: 'Accede al Portal y Opera',
            description:
              'Una vez aprobada, inicia sesión para acceder al panel completo, catálogo de transportistas, rastreo y soporte 24/7.',
          },
        ],
      },
      coverage: {
        eyebrow: 'Rastreo Global y Cobertura',
        title: 'Visibilidad en los principales corredores comerciales',
        subtitle:
          'Selecciona una región para ver sus centros logísticos y tiempos estimados, junto con una vista previa del rastreo por hitos.',
        corridors: [
          {
            id: 'na',
            region: 'Norteamérica',
            hubs: 'Estados Unidos · Canadá · México',
            transitWindow: '2–7 días hábiles nacional y transfronterizo',
            note: 'Aéreo exprés, terrestre consolidado y pre-despacho fronterizo.',
          },
          {
            id: 'eu',
            region: 'Europa y Reino Unido',
            hubs: 'Reino Unido · Alemania · Francia · Países Bajos · España · Italia',
            transitWindow: '3–10 días intraeuropeo y transatlántico',
            note: 'Conexiones intermodales vía Róterdam, Felixstowe y Fráncfort.',
          },
          {
            id: 'apac',
            region: 'Asia-Pacífico',
            hubs: 'Australia · Japón · Singapur · China',
            transitWindow: '5–18 días aéreo/marítimo',
            note: 'Consolidación portuaria frecuente y rutas aéreas directas.',
          },
          {
            id: 'mena',
            region: 'Medio Oriente',
            hubs: 'Emiratos Árabes Unidos',
            transitWindow: '3–8 días vía Dubái',
            note: 'Centro estratégico marítimo-aéreo que une mercados de Oriente y Occidente.',
          },
        ],
        trackerTitle: 'Vista Previa de Rastreo',
        trackerSubtitle: 'Los miembros aprobados rastrean cada etapa de envío en tiempo real dentro del panel.',
        trackerRefLabel: 'Ruta de Ejemplo · Shanghái → Los Ángeles',
        milestones: [
          { label: 'Reserva Confirmada', detail: 'Manifiesto verificado y transportista asignado', done: true },
          { label: 'Aduana de Origen Liberada', detail: 'Documentación de exportación aprobada', done: true },
          { label: 'En Tránsito', detail: 'Buque / carga aérea en camino al hub destino', done: true },
          { label: 'En Reparto Final', detail: 'Transportista local programado para entrega', done: false },
        ],
      },
      faq: {
        eyebrow: 'Preguntas Frecuentes',
        title: 'Dudas comunes sobre verificación y logística',
        subtitle: 'Respuestas rápidas sobre activación de cuenta, cobertura de rutas y acceso al portal.',
        searchPlaceholder: 'Buscar preguntas (ej. aprobación, rastreo, carga, soporte)...',
        searchAria: 'Buscar preguntas frecuentes de logística',
        clearSearch: 'Limpiar búsqueda',
        noResultsPrefix: 'No se encontraron preguntas para',
        items: [
          {
            question: '¿Por qué necesito aprobación antes de acceder al portal?',
            answer:
              'BlueWhale Markethub verifica manualmente cada cuenta para proteger nuestra red logística, transportistas y socios comerciales.',
          },
          {
            question: '¿Qué ocurre después de enviar mi pago de registro?',
            answer:
              'Tu cuenta pasa inmediatamente a estado En Revisión. Si intentas iniciar sesión antes de la aprobación, verás el aviso Cuenta en Revisión hasta que un administrador valide y apruebe tu perfil.',
          },
          {
            question: '¿Qué regiones y países cubren?',
            answer:
              'Coordinamos envíos y logística en 14 países de Norteamérica, Europa, Reino Unido, Asia-Pacífico y Medio Oriente.',
          },
          {
            question: '¿Cómo puedo rastrear mis envíos activos?',
            answer:
              'Una vez aprobada tu cuenta, inicia sesión en tu Panel de Usuario y abre la pestaña Rastrear Pedido para ver la línea de tiempo paso a paso.',
          },
          {
            question: '¿Cómo contacto al equipo de soporte logístico?',
            answer:
              'Escríbenos en cualquier momento a Bluewhalemarkethub@gmail.com para dudas de registro, verificación de pagos o envíos.',
          },
        ],
      },
      contact: {
        eyebrow: 'Mesa de Operaciones y Soporte',
        title: '¿Listo para optimizar tu logística global?',
        subtitle:
          'Crea tu cuenta en BlueWhale Markethub para completar tu verificación única de $10 USD o contacta a nuestra mesa logística para soporte.',
        emailLabel: 'Correo de Soporte Directo',
        hoursLabel: 'Cobertura Operativa',
        hoursValue: 'Monitoreo Global 24/7',
        primaryCta: 'Comenzar / Registrarse',
        secondaryCta: 'Iniciar Sesión',
      },
      trustBar: {
        items: [
          { title: 'Verificación Cifrada', detail: 'Alta y comprobantes protegidos con cifrado TLS' },
          { title: 'Mesa de Despacho 24/7', detail: 'Coordinación directa en todos los husos horarios' },
          { title: 'Red Multitransportista', detail: '8 socios globales aéreos, marítimos y de paquetería' },
          { title: 'Protección Manual de Cuenta', detail: 'Cada cliente se revisa antes de acceder al portal' },
        ],
      },
      feeBreakdown: {
        eyebrow: 'Tarifa de Alta Transparente',
        title: 'Qué incluye la tarifa única de verificación de $10 USD',
        amount: '$10 USD',
        amountNote: 'Pago único · Sin cargos recurrentes de incorporación',
        subtitle:
          'Verificamos manualmente cada cuenta comercial antes de activar el portal para proteger nuestras rutas, transportistas y clientes.',
        items: [
          {
            title: 'Revisión Manual de Cumplimiento',
            detail: 'Validación humana de tu perfil comercial y comprobante de pago antes de activar.',
          },
          {
            title: 'Activación de Portal Dedicado',
            detail: 'Acceso completo a reservas, historial de facturas y rastreo por hitos.',
          },
          {
            title: 'Acceso a Red de Transportistas',
            detail: 'Conexión a 8 redes globales de transporte en 14 países comerciales.',
          },
          {
            title: 'Soporte Operativo 24/7',
            detail: 'Atención directa por tickets y correo con nuestro equipo tras la aprobación.',
          },
        ],
        acceptedNote: 'Redes de pago aceptadas: USDT TRC20 · BTC · Solana (SOL) · ETH · USDT ERC20',
        ctaBtn: 'Iniciar Verificación ($10 USD)',
      },
      estimator: {
        eyebrow: 'Estimador Rápido de Tránsito y Tarifa',
        title: 'Consulta ventanas estimadas antes de registrarte',
        subtitle:
          'Elige región de origen, destino y modalidad de carga para ver el tiempo típico de tránsito y el rango indicativo.',
        originLabel: 'Región de Origen',
        destinationLabel: 'Región de Destino',
        modeLabel: 'Modalidad de Carga',
        swapAria: 'Intercambiar regiones de origen y destino',
        modes: {
          ocean: { label: 'Carga Marítima', sub: 'Contenedores FCL / LCL' },
          air: { label: 'Carga Aérea', sub: 'Envío aéreo prioritario' },
          ground: { label: 'Carga Terrestre', sub: 'Camión y tren regional' },
        },
        regions: [
          { id: 'na', label: 'Norteamérica' },
          { id: 'eu', label: 'Europa y Reino Unido' },
          { id: 'apac', label: 'Asia-Pacífico' },
          { id: 'mena', label: 'Medio Oriente' },
        ],
        resultEyebrow: 'Estimación Indicativa de Ruta',
        transitLabel: 'Ventana Estimada de Tránsito',
        routingLabel: 'Ruta Principal Estimada',
        rateTierLabel: 'Banda de Costo Indicativa',
        disclaimer: 'Ventana de planificación indicativa. Las tarifas finales se habilitan dentro del portal aprobado.',
        domesticNote: 'Ruta intrarregional · Despacho directo hub a hub',
        oceanDomesticNote: 'Coordinación marítima costera / cabotaje',
        ctaBtn: 'Crear Cuenta para Reservar',
      },
      testimonials: {
        eyebrow: 'Testimonios de Clientes',
        title: 'Respaldado por equipos comerciales de importación y logística',
        subtitle:
          'Cómo los líderes operativos reducen demoras aduanales y mantienen sus envíos a tiempo.',
        items: [
          {
            quote:
              'Antes de consolidar nuestras rutas Asia–EE. UU. aquí, los documentos aduanales se perdían en correos por días. El rastreo por hitos y la verificación manual nos dieron un flujo confiable.',
            name: 'Daniel Morales',
            role: 'Gerente de Importaciones',
            company: 'Pacific Crest Industrial',
            metric: '38% menos retenciones aduanales en 6 meses',
          },
          {
            quote:
              'Mover inventario urgente desde Europa implicaba coordinar tres agentes distintos. Tener carga aérea y última milla en una sola mesa acortó nuestro ciclo de reposición.',
            name: 'Hannah Lindholm',
            role: 'Directora de E-commerce',
            company: 'Nordic Home Goods',
            metric: 'Reposición promedio de 4 días en UE–RU',
          },
          {
            quote:
              'La verificación inicial fue clara y directa. Saber que cada cuenta se revisa manualmente y que el soporte responde 24/7 hizo muy sencillo migrar nuestra operación trimestral.',
            name: 'David Okafor',
            role: 'Líder de Cadena de Suministro',
            company: 'Meridian Trade Partners',
            metric: '99.2% de entregas a tiempo en 14 mercados',
          },
        ],
      },
    },
    purchaseModal: {
      closeAria: 'Cerrar ventana de compra',
      titleBuy: 'Comprar',
      accountSuffix: 'Cuenta',
      jurisdictionLabel: 'Jurisdicción',
      compareHeading: 'Comparar Niveles de Cuenta',
      compareSubtitle: 'Elige Empresarial o Corporativo para actualizar precio, límites y verificación de saldo.',
      selectedBadge: 'Seleccionado',
      recommendedBadge: 'Empresas',
      bestForLabel: 'Ideal Para',
      limitsLabel: 'Límites / Capacidad',
      supportLabel: 'Soporte y Activación',
      pricingLabel: 'Precio',
      businessFeatures: {
        bestFor: 'Pymes y operadores independientes',
        limits: 'Límites estándar del nivel',
        support: 'Cola estándar de revisión',
      },
      corporateFeatures: {
        bestFor: 'Equipos múltiples y alto volumen',
        limits: 'Límites elevados y prioritarios',
        support: 'Revisión prioritaria y gestión dedicada',
      },
      summaryHeading: 'Resumen de Confirmación',
      providerLabel: 'Proveedor',
      countryLabel: 'País',
      tierLabel: 'Nivel Seleccionado',
      priceLabel: 'Precio del Nivel',
      walletBalanceLabel: 'Saldo Disponible en Billetera',
      remainingBalanceLabel: 'Saldo Restante Tras Compra',
      shortfallLabel: 'Diferencia',
      shortfallTitle: 'Saldo Insuficiente en Billetera',
      shortfallNeededLabel: 'Requerido',
      shortfallCurrentLabel: 'Saldo Actual',
      shortfallGapLabel: 'Faltante',
      shortfallNote: 'Recarga mediante USDT TRC20, BTC, Solana (SOL), ETH o USDT ERC20 para completar esta compra.',
      depositFundsBtn: 'Depositar Fondos',
      signInPrompt: 'Inicia sesión con una cuenta aprobada para comprar este nivel verificado desde tu saldo.',
      signInToContinue: 'Iniciar Sesión para Continuar',
      holderLabelPersonal: 'Nombre del Titular',
      holderLabelCompany: 'Empresa / Titular Registrado',
      holderPlaceholderPersonal: 'Nombre legal completo',
      holderPlaceholderCompany: 'Nombre de la empresa o entidad',
      cityLabel: 'Ciudad / Región de Registro',
      cityPlaceholderPrefix: 'Ciudad en',
      cancelBtn: 'Cancelar',
      provisioningBtn: 'Procesando...',
      buyBusinessBtn: 'Comprar Cuenta Empresarial',
      buyCorporateBtn: 'Comprar Cuenta Corporativa',
      buyPersonalBtn: 'Comprar Cuenta Personal',
      completedTitle: 'Compra de Cuenta Completada',
      completedDescPrefix: 'se descontó de tu billetera por tu cuenta',
      completedDescMiddle: '',
      completedDescSuffix: 'y quedó registrada en tu historial de pedidos.',
      activationRefLabel: 'Referencia de Activación',
      purchasedTierLabel: 'Nivel Comprado',
      doneBtn: 'Listo',
      purchaseErrorFallback: 'No se pudo completar la compra de la cuenta.',
      personalOptionNote: 'Viendo el nivel Personal.',
      switchToBusinessBtn: 'Comparar Empresarial vs. Corporativo',
      switchToPersonalBtn: 'Mantener nivel Personal',
      supportedInPrefix: 'Disponible en',
      countriesUnit: 'países',
      preferredCountryLabel: 'País Preferido',
      preferredCountryAria: 'Seleccionar país o jurisdicción preferida',
      preferredCountryHelperPrefix: 'jurisdicciones elegibles para',
      preferredCountryHelperSingle: 'jurisdicción elegible para',
      countrySearchPlaceholder: 'Buscar país o código ISO...',
      countrySearchClearAria: 'Limpiar búsqueda de país',
      countryEmptyTitle: 'Sin países coincidentes',
      countryEmptyDesc: 'Prueba con otro nombre de país, código ISO o filtro de región.',
      resetFiltersBtn: 'Restablecer filtros',
      unavailableCountryTitle: 'Proveedor no disponible en esta jurisdicción',
      unavailableCountryPrefix: 'no está disponible en',
      unavailableCountrySwitchPrefix: 'Cambiar a',
      regionAll: 'Todos',
      regions: {
        'north-america': 'Norteamérica',
        europe: 'Europa',
        'asia-pacific': 'Asia-Pacífico',
        'latin-america': 'Latinoamérica',
        mea: 'MEA',
      },
    },
  },
};

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (next: LanguageCode) => void;
  toggleLang: () => void;
  t: TranslationBundle;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: TRANSLATIONS.en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
    const browserLang = (window.navigator.language || '').toLowerCase();
    return browserLang.startsWith('es') ? 'es' : 'en';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [lang]);

  const setLang = (next: LanguageCode) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'en' ? 'es' : 'en'));

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t: TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
