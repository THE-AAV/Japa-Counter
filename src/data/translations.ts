import { DeityOption, Language, Mantra } from '../types/mala';

export const DEITY_OPTIONS: DeityOption[] = [
  {
    id: 'shiva',
    name: { en: 'Shiva', hi: 'शिव' },
    title: { en: 'Adiyogi Mahadeva', hi: 'आदियोगी महादेव' },
    accentColor: '#ff9b57',
  },
  {
    id: 'krishna',
    name: { en: 'Krishna', hi: 'कृष्ण' },
    title: { en: 'Murlidhar Govinda', hi: 'मुरलीधर गोविन्द' },
    accentColor: '#f4be64',
  },
  {
    id: 'rama',
    name: { en: 'Rama', hi: 'राम' },
    title: { en: 'Maryada Purushottam', hi: 'मर्यादा पुरुषोत्तम' },
    accentColor: '#ff9b57',
  },
  {
    id: 'durga',
    name: { en: 'Durga', hi: 'दुर्गा' },
    title: { en: 'Adi Parashakti', hi: 'आदि पराशक्ति' },
    accentColor: '#e87a35',
  },
  {
    id: 'ganesha',
    name: { en: 'Ganesha', hi: 'गणेश' },
    title: { en: 'Vighnaharta', hi: 'विघ्नहर्ता' },
    accentColor: '#f4be64',
  },
  {
    id: 'hanuman',
    name: { en: 'Hanuman', hi: 'हनुमान' },
    title: { en: 'Sankat Mochan', hi: 'संकट मोचन' },
    accentColor: '#e87a35',
  },
];

export const PRESET_MANTRAS: Mantra[] = [
  {
    id: 'om-namah-shivaya',
    name: { en: 'Om Namah Shivaya', hi: 'ॐ नमः शिवाय' },
    devanagari: 'ॐ नमः शिवाय',
    deity: { en: 'Lord Shiva', hi: 'भगवान शिव' },
    meaning: {
      en: 'I bow with reverence to the auspicious inner Self.',
      hi: 'मैं कल्याणकारी परम शिव को नमन करता हूँ।',
    },
  },
  {
    id: 'hare-krishna',
    name: { en: 'Hare Krishna Mahamantra', hi: 'हरे कृष्ण महामंत्र' },
    devanagari: 'हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे',
    deity: { en: 'Sri Krishna', hi: 'श्री कृष्ण' },
    meaning: {
      en: 'O Supreme All-Attractive Lord, engage me in Your loving devotion.',
      hi: 'हे सर्वव्यापी श्रीकृष्ण और श्रीराधा, मुझे अपनी प्रेममयी भक्ति में संलग्न करें।',
    },
  },
  {
    id: 'om-namo-narayanaya',
    name: { en: 'Om Namo Narayanaya', hi: 'ॐ नमो नारायणाय' },
    devanagari: 'ॐ नमो नारायणाय',
    deity: { en: 'Lord Narayana', hi: 'भगवान नारायण' },
    meaning: {
      en: 'Salutations to Lord Narayana, the eternal refuge of all beings.',
      hi: 'समस्त प्राणियों के आश्रय भगवान श्री नारायण को मेरा प्रणाम।',
    },
  },
  {
    id: 'gayatri-mantra',
    name: { en: 'Gayatri Mantra', hi: 'गायत्री मंत्र' },
    devanagari: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं',
    deity: { en: 'Savitr / Gayatri', hi: 'माँ गायत्री / सूर्य' },
    meaning: {
      en: 'May the radiant divine light illuminate and purify our intellect.',
      hi: 'सविता देव का परम तेज हमारी बुद्धि को सन्मार्ग की ओर प्रेरित करे।',
    },
  },
  {
    id: 'om-gam-ganapataye',
    name: { en: 'Om Gam Ganapataye Namaha', hi: 'ॐ गं गणपतये नमः' },
    devanagari: 'ॐ गं गणपतये नमः',
    deity: { en: 'Lord Ganesha', hi: 'भगवान गणेश' },
    meaning: {
      en: 'Salutations to Lord Ganesha, remover of all obstacles.',
      hi: 'समस्त विघ्नों के हरने वाले श्री गणेश को मेरा वंदन।',
    },
  },
];

export const TRANSLATIONS: Record<
  Language,
  {
    appName: string;
    subtitleSacred: string;
    english: string;
    hindi: string;
    // Auth & Onboarding
    welcomeTitle: string;
    welcomeSubtitle: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailPhoneLabel: string;
    emailPhonePlaceholder: string;
    continueWithGoogle: string;
    orDivider: string;
    genderLabel: string;
    genderMale: string;
    genderFemale: string;
    genderOther: string;
    chooseDeityLabel: string;
    beginSadhana: string;
    validationRequired: string;
    emailLabel: string;
    emailPlaceholder: string;
    sendMagicLinkOtp: string;
    sendingLink: string;
    otpSentBanner: string;
    otpCodeLabel: string;
    otpCodePlaceholder: string;
    verifyOtpButton: string;
    verifyingOtp: string;
    useDifferentEmail: string;
    onboardingTitle: string;
    onboardingSubtitle: string;
    preferredLangLabel: string;
    savingProfile: string;
    invalidEmailError: string;
    invalidOtpError: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    signInButton: string;
    createAccountButton: string;
    signingIn: string;
    creatingAccount: string;
    switchToSignUp: string;
    switchToSignIn: string;
    invalidPasswordError: string;
    deleteAccount: string;
    deleteAccountConfirm: string;
    deleteAccountThanks: string;
    deleteAccountFinalConfirm: string;
    deletingAccount: string;
    confirmDeleteButton: string;
    chooseMantraFirst: string;
    chooseModeSecond: string;
    startJapa: string;
    back: string;
    continue: string;
    // Counter & Top Header
    days: string;
    punya: string;
    mode108: string;
    modeNirantar: string;
    legend108: string;
    legendNirantar: string;
    currentBead: string;
    unlimitedCount: string;
    malasCompleted: string;
    tapToChant: string;
    autosaveNote: string;
    saveResetSession: string;
    confirmSaveReset: string;
    cancel: string;
    malaCompletedToast: string;
    nirantarSavedToast: string;
    sessionResetToast: string;
    // Quotes
    devotionalWisdom: string;
    listenQuote: string;
    stopListening: string;
    speakingNow: string;
    quoteAudioFallback: string;
    showQuote: string;
    // Navigation
    navCounter: string;
    navPassbook: string;
    navProfile: string;
    // Profile
    sadhakaProfileTitle: string;
    sadhakaIdLabel: string;
    copied: string;
    tapToCopy: string;
    dailyStreakTitle: string;
    dayNames: string[];
    todaysChants: string;
    totalMalas: string;
    lifetimeChants: string;
    todayMalaCount: string;
    todayNirantarCount: string;
    heatmapTitle: string;
    heatmapSubtitle: string;
    less: string;
    more: string;
    appearanceLanguage: string;
    themeLabel: string;
    themeDark: string;
    themeLight: string;
    languageLabel: string;
    changeDeityTitle: string;
    signOut: string;
    genderDisplay: Record<'male' | 'female' | 'other', string>;
    // Passbook
    passbookTitle: string;
    passbookSubtitle: string;
    punyaBalance: string;
    rewardsComingSoon: string;
    noSessionsYet: string;
    today: string;
    yesterday: string;
    mode108Badge: string;
    modeNirantarBadge: string;
    chantsUnit: string;
    malaUnit: string;
    malasUnit: string;
    ptsUnit: string;
    punyaPassbookTab: string;
    naamJapaPassbookTab: string;
    passbookViews: string;
    punyaRule: string;
    punyaTransactions: string;
    noPunyaTransactions: string;
    creditTransaction: string;
    debitTransaction: string;
    previousMonth: string;
    nextMonth: string;
    selectedDayCount: string;
    noChantsOnDay: string;
    morningEveningReminders: string;
    morningReminder: string;
    eveningReminder: string;
    reminderTime: string;
    webReminderNote: string;
    exportPassbook: string;
    restorePassbook: string;
    restorePassbookHelp: string;
    restorePassbookSuccess: string;
    restorePassbookError: string;
    // Mantra Modal
    mantraSheetTitle: string;
    mantraSheetSubtitle: string;
    addCustomMantra: string;
    mantraNamePlaceholder: string;
    devanagariPlaceholder: string;
    saveMantra: string;
    preferencesTitle: string;
    beadSoundLabel: string;
    beadSoundDesc: string;
    vibrationLabel: string;
    vibrationDesc: string;
    ambientDroneLabel: string;
    ambientDroneDesc: string;
    quoteAutoLabel: string;
    quoteAutoDesc: string;
    showQuotesLabel: string;
  }
> = {
  en: {
    appName: 'Japa Mala',
    subtitleSacred: 'Sacred Digital Mala & Sadhana Tracker',
    english: 'English',
    hindi: 'हिन्दी',
    welcomeTitle: 'Enter Your Sacred Sadhana',
    welcomeSubtitle: 'Sign in to track your 108-bead Japa Mala, daily streak, and Punya Passbook.',
    fullNameLabel: 'Sadhaka Name',
    fullNamePlaceholder: 'Enter your name',
    emailPhoneLabel: 'Email or Mobile Number',
    emailPhonePlaceholder: 'you@example.com or +91 98765...',
    continueWithGoogle: 'Continue with Google',
    orDivider: 'or sign in with email / phone',
    genderLabel: 'Gender (Required)',
    genderMale: 'Male',
    genderFemale: 'Female',
    genderOther: 'Other',
    chooseDeityLabel: 'Choose Your Sacred Deity Avatar',
    beginSadhana: 'Begin Sadhana & Generate ID',
    validationRequired: 'Please select a gender to continue.',
    emailLabel: 'Email Address',
    emailPlaceholder: 'you@example.com',
    sendMagicLinkOtp: 'Send Magic Link / OTP',
    sendingLink: 'Sending...',
    otpSentBanner: 'We sent a magic link and 6-digit OTP to your email. Click the link or enter the code below.',
    otpCodeLabel: '6-Digit OTP Code',
    otpCodePlaceholder: '123456',
    verifyOtpButton: 'Verify & Sign In',
    verifyingOtp: 'Verifying...',
    useDifferentEmail: 'Use a different email',
    onboardingTitle: 'Complete Your Sadhaka Profile',
    onboardingSubtitle: 'Choose your gender, sacred deity avatar, and preferred language to begin.',
    preferredLangLabel: 'Preferred Language',
    savingProfile: 'Saving Profile...',
    invalidEmailError: 'Please enter a valid email address.',
    invalidOtpError: 'Please enter the 6-digit OTP code from your email.',
    passwordLabel: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    signInButton: 'Sign In',
    createAccountButton: 'Create Account',
    signingIn: 'Signing In...',
    creatingAccount: 'Creating Account...',
    switchToSignUp: 'New Sadhaka? Create an account',
    switchToSignIn: 'Already have an account? Sign in',
    invalidPasswordError: 'Password must be at least 6 characters.',
    deleteAccount: 'Delete Account',
    deleteAccountConfirm: 'Thank you for every moment of your sadhana. Naam Japa is a precious practice. Download your passbook first if you want to keep a copy; your profile and Japa history will be permanently deleted.',
    deleteAccountThanks: 'Your Naam Japa is part of a meaningful spiritual journey. We are grateful you practiced with us.',
    deleteAccountFinalConfirm: 'This permanently deletes your profile and Japa history and cannot be undone. Make sure you have downloaded any passbook report you want to keep.',
    deletingAccount: 'Deleting account...',
    confirmDeleteButton: 'Delete Account',
    chooseMantraFirst: 'First, choose the mantra or divine name for this session.',
    chooseModeSecond: 'Now choose how you would like to count this session.',
    startJapa: 'Begin Japa',
    back: 'Back',
    continue: 'Continue',
    days: 'Days',
    punya: 'Punya',
    mode108: '108 Mala Mode',
    modeNirantar: 'Nirantar Mode',
    legend108: '108 Chants = 1 Complete Mala',
    legendNirantar: 'Unlimited Japa • No Bead Limit',
    currentBead: 'Current Bead',
    unlimitedCount: 'Continuous Japa',
    malasCompleted: 'Malas Completed',
    tapToChant: 'Tap the bead circle to chant',
    autosaveNote: 'Your chants are saved automatically. End your session to reset the counter.',
    saveResetSession: 'End Session & Reset',
    confirmSaveReset: 'Confirm End & Reset',
    cancel: 'Cancel',
    malaCompletedToast: '108 chants completed! Your Punya credit has been updated.',
    nirantarSavedToast: 'Nirantar session saved! {pts} chants recorded.',
    sessionResetToast: 'Counter reset. Your chants are saved in your Naam Japa Passbook.',
    devotionalWisdom: 'Devotional Wisdom',
    listenQuote: 'Listen to Quote',
    stopListening: 'Stop Voice',
    speakingNow: 'Reading aloud...',
    quoteAudioFallback: 'Could not play audio. Check your media volume and device text-to-speech settings.',
    showQuote: 'Show Quote',
    navCounter: 'Counter',
    navPassbook: 'Passbook',
    navProfile: 'Sadhana Profile',
    sadhakaProfileTitle: 'Sadhaka Profile',
    sadhakaIdLabel: 'Unique Sadhaka ID',
    copied: 'Copied',
    tapToCopy: 'Tap to copy',
    dailyStreakTitle: 'Daily Sadhana Streak',
    dayNames: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    todaysChants: "Today's Chants",
    totalMalas: 'Total Malas',
    lifetimeChants: 'Lifetime Chants',
    todayMalaCount: "Today's Mala chants",
    todayNirantarCount: "Today's Nirantar chants",
    heatmapTitle: '30-Day Sadhana Heatmap',
    heatmapSubtitle: 'Daily chanting intensity over the past 30 days',
    less: 'Less',
    more: 'More',
    appearanceLanguage: 'Appearance & Language',
    themeLabel: 'Theme',
    themeDark: 'Sacred Night',
    themeLight: 'Morning Parchment',
    languageLabel: 'Language',
    changeDeityTitle: 'Sacred Deity Avatar',
    signOut: 'Sign Out',
    genderDisplay: { male: 'Male', female: 'Female', other: 'Other' },
    passbookTitle: 'Passbook',
    passbookSubtitle: 'Your spiritual practice, preserved day by day.',
    punyaBalance: 'Total Punya Balance',
    rewardsComingSoon: 'Rewards Coming Soon',
    noSessionsYet: 'Complete a 108 Mala or save a Nirantar session to record your first Passbook entry.',
    today: 'Today',
    yesterday: 'Yesterday',
    mode108Badge: '108 Mala Mode',
    modeNirantarBadge: 'Nirantar Mode',
    chantsUnit: 'Chants',
    malaUnit: 'Mala',
    malasUnit: 'Malas',
    ptsUnit: 'Punya',
    punyaPassbookTab: 'Punya Passbook',
    naamJapaPassbookTab: 'Naam Japa Passbook',
    passbookViews: 'Passbook views',
    punyaRule: '1 Punya point for every 108 chants in either mode.',
    punyaTransactions: 'Punya transactions',
    noPunyaTransactions: 'Punya credits will appear here after every 108 chants.',
    creditTransaction: 'Credit',
    debitTransaction: 'Debit',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    selectedDayCount: 'Total chants',
    noChantsOnDay: 'No Japa recorded on this day.',
    morningEveningReminders: 'Morning & Evening Reminders',
    morningReminder: 'Morning Reminder',
    eveningReminder: 'Evening Reminder',
    reminderTime: 'Reminder time',
    webReminderNote: 'Web reminders work while this app remains open. Android reminders are scheduled on your device.',
    exportPassbook: 'Download Naam Japa Passbook',
    restorePassbook: 'Import Passbook Report',
    restorePassbookHelp: 'Upload a JSON passbook report you previously downloaded.',
    restorePassbookSuccess: 'Naam Japa history restored.',
    restorePassbookError: 'Could not restore this report.',
    mantraSheetTitle: 'Mantras & Preferences',
    mantraSheetSubtitle: 'Choose a sacred mantra or adjust sound & vibration',
    addCustomMantra: 'Add Custom Mantra',
    mantraNamePlaceholder: 'Mantra name (e.g., Om Shanti)',
    devanagariPlaceholder: 'Devanagari script (optional)',
    saveMantra: 'Save Mantra',
    preferencesTitle: 'Practice Preferences',
    beadSoundLabel: 'Rudraksha Bead Sound',
    beadSoundDesc: 'Subtle wood tap on every forward chant',
    vibrationLabel: 'Haptic Vibration',
    vibrationDesc: 'Gentle tactile pulse (20ms) per bead',
    ambientDroneLabel: '432 Hz Ambient Drone',
    ambientDroneDesc: 'Continuous meditative tanpura resonance',
    quoteAutoLabel: 'Auto-Rotate Quotes',
    quoteAutoDesc: 'Cycle devotional wisdom every 15 seconds',
    showQuotesLabel: 'Show Bhakti Quote Card',
  },
  hi: {
    appName: 'जप माला',
    subtitleSacred: 'पावन डिजिटल जप माला एवं साधना गणक',
    english: 'English',
    hindi: 'हिन्दी',
    welcomeTitle: 'पावन साधना में प्रवेश करें',
    welcomeSubtitle: 'अपनी 108 मनका जप माला, दैनिक श्रृंखला और पुण्य पासबुक सहेजने के लिए लॉगिन करें।',
    fullNameLabel: 'साधक का नाम',
    fullNamePlaceholder: 'अपना नाम लिखें',
    emailPhoneLabel: 'ईमेल या मोबाइल नंबर',
    emailPhonePlaceholder: 'you@example.com या +91 98765...',
    continueWithGoogle: 'Google से जारी रखें',
    orDivider: 'या ईमेल / फ़ोन से लॉगिन करें',
    genderLabel: 'लिंग (अनिवार्य)',
    genderMale: 'पुरुष',
    genderFemale: 'महिला',
    genderOther: 'अन्य',
    chooseDeityLabel: 'अपने इष्ट देव का चयन करें',
    beginSadhana: 'साधना आरंभ करें और आईडी बनाएँ',
    validationRequired: 'कृपया आगे बढ़ने के लिए लिंग चुनें।',
    emailLabel: 'ईमेल पता',
    emailPlaceholder: 'you@example.com',
    sendMagicLinkOtp: 'मैजिक लिंक / OTP भेजें',
    sendingLink: 'भेजा जा रहा है...',
    otpSentBanner: 'हमने आपके ईमेल पर मैजिक लिंक और 6-अंकों का OTP भेजा है। लिंक पर क्लिक करें या नीचे कोड दर्ज करें।',
    otpCodeLabel: '6-अंकों का OTP कोड',
    otpCodePlaceholder: '123456',
    verifyOtpButton: 'सत्यापित करें और लॉगिन करें',
    verifyingOtp: 'सत्यापन हो रहा है...',
    useDifferentEmail: 'दूसरा ईमेल उपयोग करें',
    onboardingTitle: 'अपनी साधक प्रोफ़ाइल पूर्ण करें',
    onboardingSubtitle: 'आरंभ करने के लिए अपना लिंग, इष्ट देव अवतार और पसंदीदा भाषा चुनें।',
    preferredLangLabel: 'पसंदीदा भाषा',
    savingProfile: 'प्रोफ़ाइल सहेजी जा रही है...',
    invalidEmailError: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
    invalidOtpError: 'कृपया अपने ईमेल से 6-अंकों का OTP कोड दर्ज करें।',
    passwordLabel: 'पासवर्ड',
    passwordPlaceholder: 'कम से कम 6 अक्षर',
    signInButton: 'लॉगिन करें',
    createAccountButton: 'नया खाता बनाएँ',
    signingIn: 'लॉगिन हो रहा है...',
    creatingAccount: 'खाता बन रहा है...',
    switchToSignUp: 'नए साधक हैं? नया खाता बनाएँ',
    switchToSignIn: 'पहले से खाता है? लॉगिन करें',
    invalidPasswordError: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
    deleteAccount: 'खाता हटाएँ',
    deleteAccountConfirm: 'आपकी प्रत्येक साधना के लिए धन्यवाद। नाम जप एक अनमोल साधना है। यदि पासबुक की प्रति रखनी हो, तो पहले उसे डाउनलोड करें; आपकी प्रोफ़ाइल और जप इतिहास स्थायी रूप से हट जाएगा।',
    deleteAccountThanks: 'आपका नाम जप एक सार्थक आध्यात्मिक यात्रा है। हमारे साथ साधना करने के लिए आभार।',
    deleteAccountFinalConfirm: 'इससे आपकी प्रोफ़ाइल और जप इतिहास स्थायी रूप से हट जाएगा और इसे वापस नहीं किया जा सकता। पहले वह पासबुक रिपोर्ट डाउनलोड करें जिसे आप रखना चाहते हैं।',
    deletingAccount: 'खाता हटाया जा रहा है...',
    confirmDeleteButton: 'खाता हटाएँ',
    chooseMantraFirst: 'पहले इस सत्र के लिए मंत्र या भगवान के नाम का चयन करें।',
    chooseModeSecond: 'अब इस सत्र के लिए जप गणना का तरीका चुनें।',
    startJapa: 'जप आरंभ करें',
    back: 'वापस',
    continue: 'जारी रखें',
    days: 'दिन',
    punya: 'पुण्य',
    mode108: '108 माला मोड',
    modeNirantar: 'निरंतर मोड',
    legend108: '108 जप = 1 पूर्ण माला',
    legendNirantar: 'असीमित जप • कोई सीमा नहीं',
    currentBead: 'वर्तमान मनका',
    unlimitedCount: 'निरंतर जप',
    malasCompleted: 'पूर्ण मालाएँ',
    tapToChant: 'जप करने के लिए चक्र पर स्पर्श करें',
    autosaveNote: 'आपका जप अपने आप सहेजा जाता है। गिनती रीसेट करने के लिए सत्र समाप्त करें।',
    saveResetSession: 'सत्र समाप्त करें और रीसेट करें',
    confirmSaveReset: 'समाप्ति और रीसेट की पुष्टि करें',
    cancel: 'रद्द करें',
    malaCompletedToast: '108 जप पूर्ण! आपके पुण्य अंक अपडेट हो गए।',
    nirantarSavedToast: 'निरंतर सत्र सहेजा गया! {pts} जप दर्ज हुए।',
    sessionResetToast: 'गिनती रीसेट हुई। आपका जप नाम जप पासबुक में सहेजा गया है।',
    devotionalWisdom: 'भक्ति अमृत',
    listenQuote: 'वाचन सुनें',
    stopListening: 'रोकें',
    speakingNow: 'वाचन हो रहा है...',
    quoteAudioFallback: 'ऑडियो नहीं चल सका। मीडिया वॉल्यूम और डिवाइस की टेक्स्ट-टू-स्पीच सेटिंग जाँचें।',
    showQuote: 'वाक्य दिखाएँ',
    navCounter: 'गणक',
    navPassbook: 'पुण्य पासबुक',
    navProfile: 'साधना प्रोफ़ाइल',
    sadhakaProfileTitle: 'साधक प्रोफ़ाइल',
    sadhakaIdLabel: 'विशिष्ट साधक आईडी',
    copied: 'कॉपी हो गया',
    tapToCopy: 'कॉपी करने के लिए टैप करें',
    dailyStreakTitle: 'दैनिक साधना श्रृंखला',
    dayNames: ['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र'],
    todaysChants: 'आज के जप',
    totalMalas: 'कुल मालाएँ',
    lifetimeChants: 'कुल आजीवन जप',
    todayMalaCount: 'आज के माला जप',
    todayNirantarCount: 'आज के निरंतर जप',
    heatmapTitle: '30-दिवसीय साधना हीटमैप',
    heatmapSubtitle: 'पिछले 30 दिनों की दैनिक जप तीव्रता',
    less: 'कम',
    more: 'अधिक',
    appearanceLanguage: 'रूप और भाषा',
    themeLabel: 'थीम',
    themeDark: 'पावन रात्रि',
    themeLight: 'प्रातः पत्र',
    languageLabel: 'भाषा',
    changeDeityTitle: 'इष्ट देव अवतार',
    signOut: 'साइन आउट करें',
    genderDisplay: { male: 'पुरुष', female: 'महिला', other: 'अन्य' },
    passbookTitle: 'पासबुक',
    passbookSubtitle: 'आपकी आध्यात्मिक साधना, हर दिन सुरक्षित।',
    punyaBalance: 'कुल पुण्य शेष',
    rewardsComingSoon: 'पुरस्कार शीघ्र आ रहे हैं',
    noSessionsYet: 'अपनी पहली प्रविष्टि देखने के लिए 108 माला पूर्ण करें या निरंतर सत्र सहेजें।',
    today: 'आज',
    yesterday: 'कल',
    mode108Badge: '108 माला मोड',
    modeNirantarBadge: 'निरंतर मोड',
    chantsUnit: 'जप',
    malaUnit: 'माला',
    malasUnit: 'मालाएँ',
    ptsUnit: 'पुण्य',
    punyaPassbookTab: 'पुण्य पासबुक',
    naamJapaPassbookTab: 'नाम जप पासबुक',
    passbookViews: 'पासबुक के दृश्य',
    punyaRule: 'दोनों मोड में हर 108 जप पर 1 पुण्य अंक।',
    punyaTransactions: 'पुण्य लेन-देन',
    noPunyaTransactions: 'हर 108 जप के बाद पुण्य क्रेडिट यहाँ दिखेंगे।',
    creditTransaction: 'जमा',
    debitTransaction: 'निकासी',
    previousMonth: 'पिछला महीना',
    nextMonth: 'अगला महीना',
    selectedDayCount: 'कुल जप',
    noChantsOnDay: 'इस दिन कोई जप दर्ज नहीं है।',
    morningEveningReminders: 'प्रातः और सायंकालीन स्मरण',
    morningReminder: 'प्रातः स्मरण',
    eveningReminder: 'सायंकालीन स्मरण',
    reminderTime: 'स्मरण का समय',
    webReminderNote: 'वेब स्मरण तभी काम करते हैं जब ऐप खुला हो। Android पर स्मरण डिवाइस में निर्धारित होते हैं।',
    exportPassbook: 'नाम जप पासबुक डाउनलोड करें',
    restorePassbook: 'पासबुक रिपोर्ट आयात करें',
    restorePassbookHelp: 'पहले डाउनलोड की गई JSON पासबुक रिपोर्ट अपलोड करें।',
    restorePassbookSuccess: 'नाम जप इतिहास पुनः प्राप्त हुआ।',
    restorePassbookError: 'यह रिपोर्ट पुनः प्राप्त नहीं हो सकी।',
    mantraSheetTitle: 'मंत्र और प्राथमिकताएँ',
    mantraSheetSubtitle: 'पावन मंत्र चुनें या ध्वनि व कंपन सेटिंग बदलें',
    addCustomMantra: 'नया मंत्र जोड़ें',
    mantraNamePlaceholder: 'मंत्र का नाम (जैसे: ॐ शांति)',
    devanagariPlaceholder: 'देवनागरी लिपि (वैकल्पिक)',
    saveMantra: 'मंत्र सहेजें',
    preferencesTitle: 'साधना प्राथमिकताएँ',
    beadSoundLabel: 'रुद्राक्ष मनका ध्वनि',
    beadSoundDesc: 'प्रत्येक जप पर हल्की काष्ठ ध्वनि',
    vibrationLabel: 'स्पर्श कंपन (Haptics)',
    vibrationDesc: 'प्रत्येक मनके पर हल्का कंपन (20ms)',
    ambientDroneLabel: '432 Hz तानपुरा नाद',
    ambientDroneDesc: 'जप के साथ शांत 432 Hz आध्यात्मिक ध्वनि',
    quoteAutoLabel: 'स्वतः बदलते भक्ति वाक्य',
    quoteAutoDesc: 'हर 15 सेकंड में नया अमृत वचन',
    showQuotesLabel: 'भक्ति अमृत कार्ड दिखाएँ',
  },
};

export function getSandhyaLabel(lang: Language): string {
  const h = new Date().getHours();
  if (lang === 'hi') {
    if (h >= 4 && h < 6) return 'ब्रह्म मुहूर्त';
    if (h >= 6 && h < 12) return 'प्रातः संध्या';
    if (h >= 12 && h < 16) return 'मध्याह्न काल';
    if (h >= 16 && h < 20) return 'सायं संध्या';
    return 'निशीथ काल';
  }
  if (h >= 4 && h < 6) return 'Brahma Muhurta';
  if (h >= 6 && h < 12) return 'Morning Sandhya';
  if (h >= 12 && h < 16) return 'Madhyahna';
  if (h >= 16 && h < 20) return 'Evening Sandhya';
  return 'Sacred Night';
}
