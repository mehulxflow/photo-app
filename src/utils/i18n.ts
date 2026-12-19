import type { AppLanguage } from '../types/gallery';

export const COPY: Record<
  AppLanguage,
  {
    brandName: string;
    brandTagline: string;
    feat1Title: string;
    feat1Sub: string;
    feat2Title: string;
    feat2Sub: string;
    feat3Title: string;
    feat3Sub: string;
    getStarted: string;
    signInWithGoogle: string;
    signingIn: string;
    checkingSession: string;
    hello: string;
    memoriesSub: string;
    photos: string;
    videos: string;
    used: string;
    all: string;
    favorites: string;
    galleryTab: string;
    albumsTab: string;
    backupTab: string;
    accountTab: string;
    home: string;
    allPhotos: string;
    allVideos: string;
    accounts: string;
    storage: string;
    backupAndSync: string;
    downloads: string;
    trash: string;
    settings: string;
    helpAndFeedback: string;
    googleAccounts: string;
    connectedAccounts: string;
    accountsLinked: string;
    addAccount: string;
    usedOf: string;
    reconnect: string;
    unlink: string;
    syncNow: string;
    uploadToCloud: string;
    selectedItems: string;
    uploadTo: string;
    folderOptional: string;
    uploadSettings: string;
    originalQuality: string;
    dataSaverQuality: string;
    uploadNow: string;
    uploading: string;
    uploadDone: string;
    choosePhotosVideos: string;
    backupIsOn: string;
    backupIsPaused: string;
    backupHeroDesc: string;
    autoBackup: string;
    backupOver: string;
    wifiOnly: string;
    wifiAndMobile: string;
    whatToBackup: string;
    photosAndVideos: string;
    photosOnly: string;
    videosOnly: string;
    selectAccounts: string;
    chooseFolders: string;
    storageTitle: string;
    others: string;
    totalAccountsPool: string;
    share: string;
    download: string;
    deleteItem: string;
    info: string;
    openInDrive: string;
    searchPlaceholder: string;
    noMediaTitle: string;
    noMediaDesc: string;
    noFilterMatches: string;
    clearFilters: string;
    sessionExpiredBanner: string;
    theme: string;
    language: string;
    lightMode: string;
    darkMode: string;
    gridDensity: string;
    compact: string;
    comfortable: string;
    highResPreviews: string;
    signOutAll: string;
    close: string;
    cancel: string;
    confirm: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    reauthUpload: string;
    loadingVideo: string;
    videoLoadError: string;
    fromAccount: string;
    folder: string;
    dimensions: string;
    fileSize: string;
    capturedOn: string;
    durationLabel: string;
    byAccount: string;
    byFolder: string;
    itemsUnit: string;
    copiedLink: string;
    helpTitle: string;
    helpBody1: string;
    helpBody2: string;
    helpBody3: string;
    permissionNote: string;
    clearLocalPrefs: string;
    seeAll: string;
    byTime: string;
    today: string;
    lastWeek: string;
    lastMonth: string;
    installApp: string;
    installAsApp: string;
    installModalTitle: string;
    installModalSubtitle: string;
    installStepAndroid1: string;
    installStepAndroid2: string;
    installStepIos1: string;
    installStepIos2: string;
    openStandaloneHint: string;
    openInBrowser: string;
    offlineMode: string;
    connectAccount: string;
    autoSwitchFull: string;
    freeSpace: string;
    stopUpload: string;
    retryFailed: string;
    uploadedOf: string;
    failedItems: string;
    addMoreFiles: string;
    clearQueue: string;
    storageFullSwitch: string;
    allAccountsFull: string;
    unlimitedUploadHint: string;
    syncingCount: string;
  }
> = {
  en: {
    brandName: 'MyCloud',
    brandTagline: 'Your Personal Cloud Gallery',
    feat1Title: 'Backup Photos & Videos',
    feat1Sub: 'Keep your memories safe',
    feat2Title: 'Connect Multiple Google Accounts',
    feat2Sub: 'Use your Drive storage',
    feat3Title: 'Access Anywhere',
    feat3Sub: 'View, upload and download anytime',
    getStarted: 'Get Started',
    signInWithGoogle: 'Sign in with Google',
    signingIn: 'Connecting Google…',
    checkingSession: 'Checking session…',
    hello: 'Hello',
    memoriesSub: 'All your memories in one place',
    photos: 'Photos',
    videos: 'Videos',
    used: 'Used',
    all: 'All',
    favorites: 'Favorites',
    galleryTab: 'Gallery',
    albumsTab: 'Albums',
    backupTab: 'Backup',
    accountTab: 'Account',
    home: 'Home',
    allPhotos: 'All Photos',
    allVideos: 'All Videos',
    accounts: 'Accounts',
    storage: 'Storage',
    backupAndSync: 'Backup & Sync',
    downloads: 'Downloads',
    trash: 'Trash',
    settings: 'Settings',
    helpAndFeedback: 'Help & Feedback',
    googleAccounts: 'Google Accounts',
    connectedAccounts: 'Connected Accounts',
    accountsLinked: 'Accounts Linked',
    addAccount: 'Add Account',
    usedOf: 'used of',
    reconnect: 'Reconnect',
    unlink: 'Unlink',
    syncNow: 'Sync',
    uploadToCloud: 'Upload to Cloud',
    selectedItems: 'Selected',
    uploadTo: 'Upload to',
    folderOptional: 'Folder (Optional)',
    uploadSettings: 'Upload Settings',
    originalQuality: 'Original Quality (Recommended)',
    dataSaverQuality: 'Data Saver (Faster Upload)',
    uploadNow: 'Upload Now',
    uploading: 'Uploading…',
    uploadDone: 'Uploaded',
    choosePhotosVideos: 'Select Photos & Videos',
    backupIsOn: 'Backup is ON',
    backupIsPaused: 'Backup is Paused',
    backupHeroDesc: 'Your photos & videos will be backed up to Google Drive',
    autoBackup: 'Auto Backup',
    backupOver: 'Backup Over',
    wifiOnly: 'Wi-Fi Only',
    wifiAndMobile: 'Wi-Fi & Mobile Data',
    whatToBackup: 'What to Backup',
    photosAndVideos: 'Photos & Videos',
    photosOnly: 'Photos Only',
    videosOnly: 'Videos Only',
    selectAccounts: 'Select Accounts',
    chooseFolders: 'Choose Folders',
    storageTitle: 'Storage',
    others: 'Others',
    totalAccountsPool: 'Total',
    share: 'Share',
    download: 'Download',
    deleteItem: 'Delete',
    info: 'Info',
    openInDrive: 'Open in Drive',
    searchPlaceholder: 'Search photos, videos, folders, Gmail…',
    noMediaTitle: 'No photos or videos yet',
    noMediaDesc: 'Upload photos or videos to Google Drive, or link another Gmail account.',
    noFilterMatches: 'No items match this filter',
    clearFilters: 'Clear filter',
    sessionExpiredBanner: 'Session expired for one or more Gmail IDs. Tap Reconnect to sync.',
    theme: 'Theme',
    language: 'Language',
    lightMode: 'Light',
    darkMode: 'Dark',
    gridDensity: 'Grid Density',
    compact: '3-Col Grid',
    comfortable: '2-Col Large',
    highResPreviews: 'High-Res Thumbnails',
    signOutAll: 'Sign out all accounts',
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Delete',
    deleteConfirmTitle: 'Move item to Trash?',
    deleteConfirmBody: 'This will move the selected media out of your gallery.',
    reauthUpload: 'Grant Upload Permission',
    loadingVideo: 'Loading video…',
    videoLoadError: 'Preview unavailable in browser. Use Open in Drive or Download.',
    fromAccount: 'Gmail Account',
    folder: 'Drive Folder',
    dimensions: 'Dimensions',
    fileSize: 'File Size',
    capturedOn: 'Date',
    durationLabel: 'Duration',
    byAccount: 'Gmail Accounts',
    byFolder: 'Drive Folders',
    itemsUnit: 'items',
    copiedLink: 'Drive link copied to clipboard',
    helpTitle: 'Help & Multi-Gmail Guide',
    helpBody1: '1. Tap Accounts -> Add Account to link 4–5 Gmail IDs one by one.',
    helpBody2: '2. View combined Drive photos, videos, and 15 GB storage quotas per Gmail in Storage.',
    helpBody3: '3. Tap the center + button anytime to upload photos or videos directly to any linked Gmail Drive.',
    permissionNote: 'Google Drive photos, videos, storage & uploads · Tokens stay in memory only',
    clearLocalPrefs: 'Clear Local Favorites & Cache',
    seeAll: 'See all',
    byTime: 'By Time',
    today: 'Today',
    lastWeek: 'Last Week',
    lastMonth: 'Last Month',
    installApp: 'Install App',
    installAsApp: 'Install as Phone App',
    installModalTitle: 'Install MyCloud on Your Phone',
    installModalSubtitle: 'Add MyCloud to your home screen for full-screen native app experience.',
    installStepAndroid1: 'Open browser menu (⋮) in Chrome or Edge.',
    installStepAndroid2: 'Tap "Install app" or "Add to Home screen".',
    installStepIos1: 'Tap the Share button in Safari toolbar.',
    installStepIos2: 'Scroll down and tap "Add to Home Screen".',
    openStandaloneHint: 'Preview mode runs inside a frame. Open directly in Chrome/Safari to install.',
    openInBrowser: 'Open in Browser',
    offlineMode: 'Offline Mode — Cached view active',
    connectAccount: 'Connect',
    autoSwitchFull: 'Auto-switch Gmail when Drive is full',
    freeSpace: 'free',
    stopUpload: 'Stop',
    retryFailed: 'Retry Failed',
    uploadedOf: 'uploaded',
    failedItems: 'failed',
    addMoreFiles: 'Add more',
    clearQueue: 'Clear',
    storageFullSwitch: 'Drive full — switched to next connected Gmail',
    allAccountsFull: 'All connected Gmail Drives are full. Link another Gmail account to continue.',
    unlimitedUploadHint: 'Unlimited photos & videos · Auto-resumable for large files',
    syncingCount: 'Syncing',
  },
  hi: {
    brandName: 'MyCloud',
    brandTagline: 'आपकी पर्सनल क्लाउड गैलरी',
    feat1Title: 'फ़ोटो और वीडियो बैकअप',
    feat1Sub: 'अपनी यादें सुरक्षित रखें',
    feat2Title: 'कई Gmail अकाउंट जोड़ें',
    feat2Sub: 'हर Drive की स्टोरेज एक साथ इस्तेमाल करें',
    feat3Title: 'कहीं से भी एक्सेस करें',
    feat3Sub: 'कभी भी देखें, अपलोड और डाउनलोड करें',
    getStarted: 'शुरू करें',
    signInWithGoogle: 'Sign in with Google',
    signingIn: 'Gmail जुड़ रहा है…',
    checkingSession: 'सेशन चेक हो रहा है…',
    hello: 'नमस्ते',
    memoriesSub: 'आपकी सभी यादें एक ही जगह',
    photos: 'Photos',
    videos: 'Videos',
    used: 'Used',
    all: 'All',
    favorites: 'Favorites',
    galleryTab: 'Gallery',
    albumsTab: 'Albums',
    backupTab: 'Backup',
    accountTab: 'Account',
    home: 'Home',
    allPhotos: 'All Photos',
    allVideos: 'All Videos',
    accounts: 'Accounts',
    storage: 'Storage',
    backupAndSync: 'Backup & Sync',
    downloads: 'Downloads',
    trash: 'Trash',
    settings: 'Settings',
    helpAndFeedback: 'Help & Feedback',
    googleAccounts: 'Google Accounts',
    connectedAccounts: 'लिंक्ड अकाउंट्स',
    accountsLinked: 'अकाउंट जुड़े हैं',
    addAccount: 'Add Account',
    usedOf: 'इस्तेमाल /',
    reconnect: 'Reconnect',
    unlink: 'हटाएँ',
    syncNow: 'सिंक करें',
    uploadToCloud: 'Upload to Cloud',
    selectedItems: 'चुनी गई फ़ाइलें',
    uploadTo: 'किस Gmail में अपलोड करें',
    folderOptional: 'फ़ोल्डर (वैकल्पिक)',
    uploadSettings: 'अपलोड सेटिंग्स',
    originalQuality: 'Original Quality (सुझावित)',
    dataSaverQuality: 'Data Saver (तेज़ अपलोड)',
    uploadNow: 'Upload Now',
    uploading: 'अपलोड हो रहा है…',
    uploadDone: 'अपलोड पूरा',
    choosePhotosVideos: 'फ़ोटो और वीडियो चुनें',
    backupIsOn: 'Backup चालू है',
    backupIsPaused: 'Backup रुका हुआ है',
    backupHeroDesc: 'आपके फ़ोटो और वीडियो Google Drive में सुरक्षित बैकअप होंगे',
    autoBackup: 'Auto Backup',
    backupOver: 'Backup Over',
    wifiOnly: 'सिर्फ़ Wi-Fi',
    wifiAndMobile: 'Wi-Fi और मोबाइल डेटा',
    whatToBackup: 'क्या बैकअप करें',
    photosAndVideos: 'फ़ोटो और वीडियो',
    photosOnly: 'सिर्फ़ फ़ोटो',
    videosOnly: 'सिर्फ़ वीडियो',
    selectAccounts: 'अकाउंट चुनें',
    chooseFolders: 'फ़ोल्डर चुनें',
    storageTitle: 'Storage',
    others: 'अन्य',
    totalAccountsPool: 'कुल',
    share: 'Share',
    download: 'Download',
    deleteItem: 'Delete',
    info: 'Info',
    openInDrive: 'Drive में खोलें',
    searchPlaceholder: 'फ़ोटो, वीडियो, फ़ोल्डर या Gmail खोजें…',
    noMediaTitle: 'अभी कोई फ़ोटो या वीडियो नहीं है',
    noMediaDesc: 'Google Drive में फ़ोटो/वीडियो अपलोड करें या कोई और Gmail ID जोड़ें।',
    noFilterMatches: 'इस फ़िल्टर में कोई फ़ाइल नहीं है',
    clearFilters: 'फ़िल्टर हटाएँ',
    sessionExpiredBanner: 'कुछ Gmail IDs का सेशन पूरा हो गया है। सिंक करने के लिए Reconnect दबाएँ।',
    theme: 'Theme',
    language: 'भाषा (Hindi)',
    lightMode: 'Light',
    darkMode: 'Dark',
    gridDensity: 'ग्रिड साइज़',
    compact: '3-कॉलम ग्रिड',
    comfortable: '2-कॉलम बड़ा',
    highResPreviews: 'HD प्रीव्यू थंबनेल',
    signOutAll: 'सभी अकाउंट से साइन-आउट करें',
    close: 'बंद करें',
    cancel: 'रद्द करें',
    confirm: 'हटाएँ',
    deleteConfirmTitle: 'क्या Trash में भेजें?',
    deleteConfirmBody: 'यह फ़ाइल आपकी गैलरी से Trash में चली जाएगी।',
    reauthUpload: 'अपलोड अनुमति दें',
    loadingVideo: 'वीडियो लोड हो रहा है…',
    videoLoadError: 'ब्राउज़र में प्रीव्यू नहीं चल सका। Drive में खोलें या डाउनलोड करें।',
    fromAccount: 'Gmail ID',
    folder: 'Drive फ़ोल्डर',
    dimensions: 'साइज़ (px)',
    fileSize: 'फ़ाइल साइज़',
    capturedOn: 'तारीख',
    durationLabel: 'अवधि',
    byAccount: 'Gmail अकाउंट्स',
    byFolder: 'Drive फ़ोल्डर',
    itemsUnit: 'फ़ाइलें',
    copiedLink: 'Drive लिंक कॉपी हो गया',
    helpTitle: 'सहायता और मल्टी-Gmail गाइड',
    helpBody1: '1. अपने 4–5 Gmail ID जोड़ने के लिए Accounts -> Add Account दबाएँ।',
    helpBody2: '2. Storage स्क्रीन में सभी लिंक्ड Gmail की 15 GB स्टोरेज और Photos/Videos का हिसाब देखें।',
    helpBody3: '3. बीच वाला + बटन दबाकर किसी भी लिंक्ड Gmail की Drive में फ़ोटो या वीडियो अपलोड करें।',
    permissionNote: 'Google Drive फ़ोटो, वीडियो, स्टोरेज और अपलोड · टोकन सिर्फ़ मेमोरी में सुरक्षित',
    clearLocalPrefs: 'लोकल पसंदीदा और कैश साफ़ करें',
    seeAll: 'सभी देखें',
    byTime: 'समय के अनुसार',
    today: 'आज',
    lastWeek: 'पिछला सप्ताह',
    lastMonth: 'पिछला महीना',
    installApp: 'ऐप इंस्टॉल करें',
    installAsApp: 'फ़ोन में ऐप इंस्टॉल करें',
    installModalTitle: 'फ़ोन में MyCloud ऐप इंस्टॉल करें',
    installModalSubtitle: 'फ़ुल-स्क्रीन नेटिव ऐप अनुभव के लिए MyCloud को अपनी होम स्क्रीन पर जोड़ें।',
    installStepAndroid1: 'Chrome या Edge ब्राउज़र में ऊपर दाईं ओर मेन्यू (⋮) दबाएँ।',
    installStepAndroid2: '"Install app" या "Add to Home screen" चुनें।',
    installStepIos1: 'Safari में नीचे Share बटन दबाएँ।',
    installStepIos2: 'नीचे स्क्रॉल करके "Add to Home Screen" चुनें।',
    openStandaloneHint: 'प्रीव्यू मोड के अंदर इंस्टॉल नहीं होता। इंस्टॉल करने के लिए सीधे ब्राउज़र में खोलें।',
    openInBrowser: 'ब्राउज़र में खोलें',
    offlineMode: 'ऑफ़लाइन मोड — सेव किया हुआ डेटा दिख रहा है',
    connectAccount: 'Connect',
    autoSwitchFull: 'Drive भरने पर अगले Gmail में अपने आप अपलोड करें',
    freeSpace: 'खाली',
    stopUpload: 'रोकें',
    retryFailed: 'फेल फ़ाइलें फिर भेजें',
    uploadedOf: 'अपलोड हुए',
    failedItems: 'फेल',
    addMoreFiles: 'और जोड़ें',
    clearQueue: 'साफ़ करें',
    storageFullSwitch: 'Drive भर गया — अगले जुड़े Gmail में भेजा जा रहा है',
    allAccountsFull: 'सभी जुड़े Gmail की 15 GB स्टोरेज भर गई है। आगे अपलोड करने के लिए नया Gmail जोड़ें।',
    unlimitedUploadHint: 'अनलिमिटेड फ़ोटो और वीडियो · बड़ी फ़ाइलों के लिए Resumable Upload',
    syncingCount: 'सिंक हो रहा है',
  },
};
