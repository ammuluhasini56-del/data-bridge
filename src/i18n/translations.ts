import type { LanguageCode } from '../types';

export interface Translations {
  brand: string;
  tagline: string;
  nav: {
    home: string;
    donate: string;
    request: string;
    history: string;
    rewards: string;
    profile: string;
    notifications: string;
    feedback: string;
    admin: string;
    signIn: string;
    signOut: string;
    getStarted: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    transparencyNote: string;
  };
  howItWorks: {
    whatTitle: string;
    whatBody: string;
    stepsTitle: string;
    steps: { title: string; desc: string }[];
    benefitsTitle: string;
    benefits: string[];
    donorPathTitle: string;
    donorPathBody: string;
    seekerPathTitle: string;
    seekerPathBody: string;
    operatorTitle: string;
    operatorSubtitle: string;
  };
  auth: {
    welcome: string;
    subtitle: string;
    googleButton: string;
    loginTab: string;
    registerTab: string;
    email: string;
    password: string;
    fullName: string;
    mobileNumber: string;
    state: string;
    district: string;
    cityOrVillage: string;
    language: string;
    operator: string;
    submitLogin: string;
    submitRegister: string;
    resetPassword: string;
    providerNote: string;
    securityNote: string;
  };
  verification: {
    requiredTitle: string;
    requiredBody: string;
    pendingTitle: string;
    pendingBody: string;
    goToProfile: string;
  };
  donor: {
    title: string;
    subtitle: string;
    submitBtn: string;
    statsOffered: string;
    statsDonated: string;
    statsSuccessful: string;
    statsPending: string;
    statsPoints: string;
    myDonations: string;
    compatibleRequests: string;
    noDonations: string;
  };
  seeker: {
    title: string;
    subtitle: string;
    submitBtn: string;
    myRequests: string;
    compatibleDonations: string;
    noRequests: string;
  };
  history: {
    title: string;
    subtitle: string;
    tabDonated: string;
    tabReceived: string;
    searchPlaceholder: string;
    noRecords: string;
  };
  rewards: {
    title: string;
    subtitle: string;
    balance: string;
    totalEarned: string;
    totalRedeemed: string;
    pending: string;
    formulaTitle: string;
    redemptionTitle: string;
    redemptionSubtitle: string;
    submitRedemption: string;
    pointHistory: string;
    redemptionHistory: string;
  };
  profile: {
    title: string;
    subtitle: string;
    saveBtn: string;
    accountMode: string;
    donorMode: string;
    seekerMode: string;
    bothMode: string;
    verificationStatus: string;
    submitVerification: string;
  };
  feedback: {
    title: string;
    subtitle: string;
    submitBtn: string;
    historyTitle: string;
  };
  common: {
    loading: string;
    cancel: string;
    accept: string;
    reject: string;
    save: string;
    close: string;
    status: string;
    operator: string;
    amount: string;
    date: string;
    actions: string;
    demoOnly: string;
    liveUnavailable: string;
    verified: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    brand: 'DataBridge',
    tagline: 'Share Data. Earn Points. Stay Connected.',
    nav: {
      home: 'How It Works',
      donate: 'Donate Data',
      request: 'Request Data',
      history: 'Transactions',
      rewards: 'My Rewards',
      profile: 'Profile',
      notifications: 'Notifications',
      feedback: 'Feedback',
      admin: 'Admin',
      signIn: 'Sign In',
      signOut: 'Sign Out',
      getStarted: 'Get Started',
    },
    hero: {
      eyebrow: 'Community mobile data sharing across India',
      title: 'Share unused eligible mobile data. Help someone stay online.',
      subtitle:
        'DataBridge connects verified donors with students, job seekers, and families who need essential connectivity. Transparent operator rules, dual consent, and verified reward points.',
      ctaPrimary: 'Get Started',
      ctaSecondary: 'Check Operator Support',
      transparencyNote:
        'We never ask for SIM passwords, telecom app logins, or OTPs. Transfers occur only via authorized operator-supported methods.',
    },
    howItWorks: {
      whatTitle: 'What is DataBridge?',
      whatBody:
        'DataBridge is a community-powered platform that connects people who need mobile internet with verified members who have eligible transferable mobile data to share.',
      stepsTitle: 'How DataBridge works',
      steps: [
        { title: 'Register and verify', desc: 'Create your account and verify your email and profile details.' },
        { title: 'Choose your role', desc: 'Use one account to donate data, request data, or switch between both.' },
        { title: 'Declare operator and data', desc: 'Enter your SIM operator, plan type, and eligible transferable amount.' },
        { title: 'Smart matching', desc: 'DataBridge identifies compatible verified donors and seekers.' },
        { title: 'Dual consent', desc: 'Both donor and seeker explicitly approve the match before proceeding.' },
        { title: 'Authorized transfer verification', desc: 'Transfers proceed only through authorized operator-supported methods.' },
        { title: 'Earn reward points', desc: 'Donors earn 10 points per 1 GB of independently verified data transferred.' },
        { title: 'Redeem for personal recharge', desc: 'Redeem 500+ points for a recharge request on your own verified SIM.' },
      ],
      benefitsTitle: 'Why community data sharing matters',
      benefits: [
        'Helps people access reliable mobile internet connectivity across India.',
        'Supports students attending online classes, assignments, and exams.',
        'Enables job applications, skill building, and remote interviews.',
        'Encourages transparent community cooperation and digital inclusion.',
        'Rewards verified donors with points for genuine data contributions.',
        'Promotes responsible sharing of unused eligible mobile data.',
      ],
      donorPathTitle: 'For Donors',
      donorPathBody:
        'Offer eligible transferable data from your Jio, Airtel, Vi, or BSNL plan. Approve compatible requests, track verification, earn 10 points per verified GB, and request personal SIM recharges from 500 points.',
      seekerPathTitle: 'For Seekers',
      seekerPathBody:
        'Submit a data request for education, job interviews, healthcare, agriculture, or urgent connectivity needs. Personal phone numbers and exact addresses are never shown publicly.',
      operatorTitle: 'Indian Operator Support Status',
      operatorSubtitle:
        'DataBridge never invents telecom APIs or bypasses plan rules. Live transfer status is shown honestly below.',
    },
    auth: {
      welcome: 'Sign in to DataBridge',
      subtitle: 'Access donor tools, seeker requests, rewards, and transaction history.',
      googleButton: 'Continue with Google',
      loginTab: 'Sign In',
      registerTab: 'Register',
      email: 'Email address',
      password: 'Password',
      fullName: 'Full name',
      mobileNumber: 'Mobile number (10 digits)',
      state: 'State',
      district: 'District',
      cityOrVillage: 'City or village',
      language: 'Preferred language',
      operator: 'Mobile operator / SIM',
      submitLogin: 'Sign In with Email',
      submitRegister: 'Create Account',
      resetPassword: 'Forgot password?',
      providerNote:
        'Google Sign-In works immediately. Email/Password and Phone OTP verification require enabling those providers in the Firebase Console.',
      securityNote: 'Never share your SIM password, telecom app password, or operator OTP.',
    },
    verification: {
      requiredTitle: 'Account verification required',
      requiredBody:
        'Unverified accounts can browse platform information and operator status, but must complete profile verification before creating active donation offers or requests.',
      pendingTitle: 'Verification pending review',
      pendingBody:
        'Your profile verification request is submitted. An administrator will review and mark your account Verified.',
      goToProfile: 'Complete Verification in Profile',
    },
    donor: {
      title: 'Donate Your Mobile Data',
      subtitle: 'Share eligible transferable data with someone who needs internet access.',
      submitBtn: 'Submit Donation',
      statsOffered: 'Total offered',
      statsDonated: 'Verified donated',
      statsSuccessful: 'Successful',
      statsPending: 'Pending',
      statsPoints: 'Points earned',
      myDonations: 'Your donation offers',
      compatibleRequests: 'Compatible seeker requests',
      noDonations: 'You have not created any donation offers yet.',
    },
    seeker: {
      title: 'Request Mobile Data',
      subtitle: 'Request mobile data for educational, professional, or essential internet needs.',
      submitBtn: 'Submit Data Request',
      myRequests: 'Your data requests',
      compatibleDonations: 'Compatible donor offers',
      noRequests: 'You have not submitted any data requests yet.',
    },
    history: {
      title: 'Transaction History',
      subtitle: 'Track every donation, received transfer, demo simulation, and audit trail.',
      tabDonated: 'Data Donated',
      tabReceived: 'Data Received',
      searchPlaceholder: 'Search by transaction ID',
      noRecords: 'No transactions found matching your filter.',
    },
    rewards: {
      title: 'My Rewards',
      subtitle: 'Earn 10 reward points for every 1 GB of independently verified data transferred.',
      balance: 'Current balance',
      totalEarned: 'Total earned',
      totalRedeemed: 'Total redeemed',
      pending: 'Pending points',
      formulaTitle: 'Reward calculation table',
      redemptionTitle: 'Personal SIM recharge redemption',
      redemptionSubtitle:
        'Minimum 500 points (higher tier: 1,000 points). Recharges are submitted as a pending request for your own verified mobile number only.',
      submitRedemption: 'Submit Recharge Request',
      pointHistory: 'Reward points ledger',
      redemptionHistory: 'Recharge request history',
    },
    profile: {
      title: 'My Profile',
      subtitle: 'Manage your account details, mode, verification status, and privacy preferences.',
      saveBtn: 'Save Changes',
      accountMode: 'Account mode',
      donorMode: 'Donor',
      seekerMode: 'Seeker',
      bothMode: 'Both',
      verificationStatus: 'Verification status',
      submitVerification: 'Request Verification Review',
    },
    feedback: {
      title: 'Feedback & Support',
      subtitle: 'Share suggestions, report issues, or file a complaint with the DataBridge team.',
      submitBtn: 'Submit Feedback',
      historyTitle: 'Your submitted feedback',
    },
    common: {
      loading: 'Loading...',
      cancel: 'Cancel',
      accept: 'Accept',
      reject: 'Reject',
      save: 'Save',
      close: 'Close',
      status: 'Status',
      operator: 'Operator',
      amount: 'Amount',
      date: 'Date',
      actions: 'Actions',
      demoOnly: 'Demo Only',
      liveUnavailable: 'Live Transfer Unavailable',
      verified: 'Verified',
    },
  },
  te: {
    brand: 'DataBridge',
    tagline: 'డేటా పంచుకోండి. పాయింట్లు గెలుచుకోండి. కనెక్ట్ అయ్యి ఉండండి.',
    nav: {
      home: 'ఎలా పనిచేస్తుంది',
      donate: 'డేటా దానం',
      request: 'డేటా అభ్యర్థన',
      history: 'లావాదేవీలు',
      rewards: 'నా రివార్డులు',
      profile: 'ప్రొఫైల్',
      notifications: 'నోటిఫికేషన్లు',
      feedback: 'అభిప్రాయం',
      admin: 'అడ్మిన్',
      signIn: 'సైన్ ఇన్',
      signOut: 'సైన్ అవుట్',
      getStarted: 'ప్రారంభించండి',
    },
    hero: {
      eyebrow: 'భారతదేశం అంతటా కమ్యూనిటీ మొబైల్ డేటా షేరింగ్',
      title: 'ఉపయోగించని అర్హత గల మొబైల్ డేటాను పంచుకోండి.',
      subtitle:
        'ఇంటర్నెట్ అవసరమైన విద్యార్థులు మరియు ఉద్యోగార్థులను ధృవీకరించబడిన డోనర్లతో DataBridge కలుపుతుంది. పారదర్శక ఆపరేటర్ నియమాలు మరియు రివార్డు పాయింట్లు.',
      ctaPrimary: 'ప్రారంభించండి',
      ctaSecondary: 'ఆపరేటర్ మద్దతు చూడండి',
      transparencyNote:
        'మేము ఎప్పుడూ SIM పాస్‌వర్డ్‌లు, ఆపరేటర్ యాప్ లాగిన్‌లు లేదా OTPలు అడగము.',
    },
    howItWorks: {
      whatTitle: 'DataBridge అంటే ఏమిటి?',
      whatBody:
        'మొబైల్ ఇంటర్నెట్ అవసరమైన వ్యక్తులను అర్హత గల బదిలీ చేయగల డేటా ఉన్న ధృవీకరించబడిన సభ్యులతో కలిపే కమ్యూనిటీ ప్లాట్‌ఫారమ్.',
      stepsTitle: 'DataBridge ఎలా పనిచేస్తుంది',
      steps: [
        { title: 'నమోదు & ధృవీకరణ', desc: 'ఖాతా సృష్టించి మీ ఇమెయిల్ మరియు ప్రొఫైల్ వివరాలను ధృవీకరించండి.' },
        { title: 'మీ పాత్రను ఎంచుకోండి', desc: 'ఒకే ఖాతాతో డోనర్, సీకర్ లేదా రెండింటినీ ఉపయోగించండి.' },
        { title: 'ఆపరేటర్ & డేటా వివరాలు', desc: 'మీ SIM ఆపరేటర్, ప్లాన్ మరియు అర్హత గల డేటా మొత్తాన్ని నమోదు చేయండి.' },
        { title: 'స్మార్ట్ మ్యాచింగ్', desc: 'సరిపోయే ధృవీకరించబడిన డోనర్లు మరియు సీకర్లను గుర్తిస్తుంది.' },
        { title: 'ఇరువురి అనుమతి', desc: 'బదిలీకి ముందు డోనర్ మరియు సీకర్ ఇద్దరూ అంగీకరించాలి.' },
        { title: 'అధికారిక బదిలీ ధృవీకరణ', desc: 'అధికారిక ఆపరేటర్ పద్ధతుల ద్వారా మాత్రమే బదిలీలు ధృవీకరించబడతాయి.' },
        { title: 'రివార్డ్ పాయింట్లు', desc: 'ధృవీకరించబడిన ప్రతి 1 GB బదిలీకి 10 పాయింట్లు లభిస్తాయి.' },
        { title: 'వ్యక్తిగత రీఛార్జ్', desc: '500+ పాయింట్లతో మీ స్వంత ధృవీకరించబడిన SIM రీఛార్జ్ అభ్యర్థన పెట్టండి.' },
      ],
      benefitsTitle: 'కమ్యూనిటీ డేటా షేరింగ్ ప్రయోజనాలు',
      benefits: [
        'భారతదేశం అంతటా ప్రజలకు ఇంటర్నెట్ అందుబాటులో ఉండేలా సహాయపడుతుంది.',
        'ఆన్‌లైన్ తరగతులు మరియు పరీక్షలకు హాజరయ్యే విద్యార్థులకు మద్దతు.',
        'ఉద్యోగ దరఖాస్తులు మరియు ఆన్‌లైన్ ఇంటర్వ్యూలకు సహాయం.',
        'సమాజ సహకారం మరియు డిజిటల్ చేరికను ప్రోత్సహిస్తుంది.',
        'నిజమైన డేటా దానం చేసిన వారికి రివార్డ్ పాయింట్లు ఇస్తుంది.',
        'ఉపయోగించని అర్హత గల డేటాను బాధ్యతాయుతంగా పంచుకోవడాన్ని ప్రోత్సహిస్తుంది.',
      ],
      donorPathTitle: 'డోనర్ల కోసం',
      donorPathBody:
        'మీ అర్హత గల Jio, Airtel, Vi, లేదా BSNL డేటాను అందించండి. ధృవీకరించబడిన ప్రతి GBకి 10 పాయింట్లు సంపాదించండి.',
      seekerPathTitle: 'సీకర్ల కోసం',
      seekerPathBody:
        'విద్య, ఉద్యోగ ఇంటర్వ్యూలు, ఆరోగ్యం లేదా అత్యవసర ఇంటర్నెట్ కోసం డేటాను అభ్యర్థించండి. మీ ఫోన్ నంబర్ బహిర్గతం కాదు.',
      operatorTitle: 'ఆపరేటర్ మద్దతు స్థితి',
      operatorSubtitle:
        'DataBridge ఎప్పుడూ నకిలీ APIలను సృష్టించదు. ప్రత్యక్ష బదిలీ మద్దతు స్థితిని ఇక్కడ చూడండి.',
    },
    auth: {
      welcome: 'DataBridgeలో సైన్ ఇన్ చేయండి',
      subtitle: 'డోనర్, సీకర్, రివార్డులు మరియు లావాదేవీ చరిత్రను యాక్సెస్ చేయండి.',
      googleButton: 'Googleతో కొనసాగండి',
      loginTab: 'సైన్ ఇన్',
      registerTab: 'నమోదు',
      email: 'ఇమెయిల్ చిరునామా',
      password: 'పాస్‌వర్డ్',
      fullName: 'పూర్తి పేరు',
      mobileNumber: 'మొబైల్ నంబర్ (10 అంకెలు)',
      state: 'రాష్ట్రం',
      district: 'జిల్లా',
      cityOrVillage: 'నగరం లేదా గ్రామం',
      language: 'ప్రాధాన్య భాష',
      operator: 'మొబైల్ ఆపరేటర్ / SIM',
      submitLogin: 'ఇమెయిల్‌తో సైన్ ఇన్',
      submitRegister: 'ఖాతా సృష్టించండి',
      resetPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
      providerNote: 'Google సైన్-ఇన్ వెంటనే పనిచేస్తుంది. ఇమెయిల్/పాస్‌వర్డ్ మరియు ఫోన్ OTP కోసం Firebase Consoleలో ప్రారంభించాలి.',
      securityNote: 'మీ SIM పాస్‌వర్డ్ లేదా ఆపరేటర్ OTPని ఎప్పుడూ పంచుకోకండి.',
    },
    verification: {
      requiredTitle: 'ఖాతా ధృవీకరణ అవసరం',
      requiredBody:
        'ధృవీకరణ కాని ఖాతాలు సమాచారాన్ని చూడగలవు, కానీ డేటా ఆఫర్లు లేదా అభ్యర్థనల కోసం ధృవీకరణ పూర్తి చేయాలి.',
      pendingTitle: 'ధృవీకరణ సమీక్షలో ఉంది',
      pendingBody: 'మీ ధృవీకరణ అభ్యర్థన సమర్పించబడింది. అడ్మిన్ సమీక్షించి ఆమోదిస్తారు.',
      goToProfile: 'ప్రొఫైల్‌లో ధృవీకరణ పూర్తి చేయండి',
    },
    donor: {
      title: 'మీ మొబైల్ డేటాను దానం చేయండి',
      subtitle: 'ఇంటర్నెట్ అవసరమైన వారికి మీ అర్హత గల డేటాను పంచుకోండి.',
      submitBtn: 'దానం సమర్పించండి',
      statsOffered: 'మొత్తం ఆఫర్',
      statsDonated: 'ధృవీకరించిన దానం',
      statsSuccessful: 'విజయవంతం',
      statsPending: 'పెండింగ్',
      statsPoints: 'పాయింట్లు',
      myDonations: 'మీ డేటా ఆఫర్లు',
      compatibleRequests: 'సరిపోయే సీకర్ అభ్యర్థనలు',
      noDonations: 'మీరు ఇంకా ఏ డేటా ఆఫర్ సృష్టించలేదు.',
    },
    seeker: {
      title: 'మొబైల్ డేటాను అభ్యర్థించండి',
      subtitle: 'విద్య, ఉద్యోగం లేదా అత్యవసర ఇంటర్నెట్ అవసరాల కోసం అభ్యర్థించండి.',
      submitBtn: 'డేటా అభ్యర్థన సమర్పించండి',
      myRequests: 'మీ డేటా అభ్యర్థనలు',
      compatibleDonations: 'సరిపోయే డోనర్ ఆఫర్లు',
      noRequests: 'మీరు ఇంకా ఏ డేటా అభ్యర్థన పెట్టలేదు.',
    },
    history: {
      title: 'లావాదేవీ చరిత్ర',
      subtitle: 'ప్రతి దానం, స్వీకరించిన బదిలీ మరియు డెమో సిమ్యులేషన్‌ను ట్రాక్ చేయండి.',
      tabDonated: 'దానం చేసిన డేటా',
      tabReceived: 'స్వీకరించిన డేటా',
      searchPlaceholder: 'లావాదేవీ ID ద్వారా శోధించండి',
      noRecords: 'ఎటువంటి లావాదేవీలు కనుగొనబడలేదు.',
    },
    rewards: {
      title: 'నా రివార్డులు',
      subtitle: 'ధృవీకరించబడిన ప్రతి 1 GB బదిలీకి 10 రివార్డు పాయింట్లు గెలుచుకోండి.',
      balance: 'ప్రస్తుత బ్యాలెన్స్',
      totalEarned: 'మొత్తం సంపాదన',
      totalRedeemed: 'మొత్తం రీడీమ్',
      pending: 'పెండింగ్ పాయింట్లు',
      formulaTitle: 'రివార్డ్ లెక్కింపు పట్టిక',
      redemptionTitle: 'వ్యక్తిగత SIM రీఛార్జ్ రిడంప్షన్',
      redemptionSubtitle: 'కనీసం 500 పాయింట్లు (ఎక్కువ శ్రేణి: 1,000 పాయింట్లు). మీ స్వంత ధృవీకరించబడిన నంబర్‌కు మాత్రమే.',
      submitRedemption: 'రీఛార్జ్ అభ్యర్థన సమర్పించండి',
      pointHistory: 'పాయింట్ల చరిత్ర',
      redemptionHistory: 'రీఛార్జ్ అభ్యర్థన చరిత్ర',
    },
    profile: {
      title: 'నా ప్రొఫైల్',
      subtitle: 'మీ ఖాతా వివరాలు, మోడ్, ధృవీకరణ స్థితి మరియు గోప్యత సెట్టింగ్‌లను నిర్వహించండి.',
      saveBtn: 'మార్పులు సేవ్ చేయండి',
      accountMode: 'ఖాతా మోడ్',
      donorMode: 'డోనర్',
      seekerMode: 'సీకర్',
      bothMode: 'రెండూ',
      verificationStatus: 'ధృవీకరణ స్థితి',
      submitVerification: 'ధృవీకరణ సమీక్షను అభ్యర్థించండి',
    },
    feedback: {
      title: 'అభిప్రాయం & మద్దతు',
      subtitle: 'సూచనలు, సమస్యలు లేదా ఫిర్యాదులను DataBridge బృందంతో పంచుకోండి.',
      submitBtn: 'అభిప్రాయం సమర్పించండి',
      historyTitle: 'మీ అభిప్రాయాల చరిత్ర',
    },
    common: {
      loading: 'లోడ్ అవుతోంది...',
      cancel: 'రద్దు',
      accept: 'ఆమోదించు',
      reject: 'తిరస్కరించు',
      save: 'సేవ్',
      close: 'మూసివేయి',
      status: 'స్థితి',
      operator: 'ఆపరేటర్',
      amount: 'మొత్తం',
      date: 'తేదీ',
      actions: 'చర్యలు',
      demoOnly: 'డెమో మాత్రమే',
      liveUnavailable: 'ప్రత్యక్ష బదిలీ అందుబాటులో లేదు',
      verified: 'ధృవీకరించబడింది',
    },
  },
  hi: {
    brand: 'DataBridge',
    tagline: 'डेटा साझा करें। पॉइंट्स कमाएं। जुड़े रहें।',
    nav: {
      home: 'कैसे काम करता है',
      donate: 'डेटा दान करें',
      request: 'डेटा मांगें',
      history: 'लेन-देन',
      rewards: 'मेरे रिवॉर्ड्स',
      profile: 'प्रोफ़ाइल',
      notifications: 'सूचनाएं',
      feedback: 'फ़ीडबैक',
      admin: 'एडमिन',
      signIn: 'साइन इन',
      signOut: 'साइन आउट',
      getStarted: 'शुरू करें',
    },
    hero: {
      eyebrow: 'भारत भर में सामुदायिक मोबाइल डेटा साझाकरण',
      title: 'अतिरिक्त योग्य मोबाइल डेटा साझा करें। किसी को ऑनलाइन रहने में मदद करें।',
      subtitle:
        'DataBridge सत्यापित दाताओं को उन छात्रों, नौकरी चाहने वालों और परिवारों से जोड़ता है जिन्हें आवश्यक इंटरनेट की जरूरत है। पारदर्शी नियम और रिवॉर्ड पॉइंट्स।',
      ctaPrimary: 'शुरू करें',
      ctaSecondary: 'ऑपरेटर समर्थन देखें',
      transparencyNote:
        'हम कभी भी SIM पासवर्ड, टेलीकॉम ऐप लॉगिन या OTP नहीं मांगते।',
    },
    howItWorks: {
      whatTitle: 'DataBridge क्या है?',
      whatBody:
        'DataBridge एक सामुदायिक मंच है जो मोबाइल इंटरनेट की आवश्यकता वाले लोगों को योग्य हस्तांतरणीय डेटा वाले सत्यापित सदस्यों से जोड़ता है।',
      stepsTitle: 'DataBridge कैसे काम करता है',
      steps: [
        { title: 'रजिस्टर और सत्यापन', desc: 'अपना खाता बनाएं और ईमेल व प्रोफ़ाइल विवरण सत्यापित करें।' },
        { title: 'अपनी भूमिका चुनें', desc: 'एक ही खाते से डेटा दान करें, मांगें या दोनों उपयोग करें।' },
        { title: 'ऑपरेटर और डेटा दर्ज करें', desc: 'अपना SIM ऑपरेटर, प्लान और योग्य डेटा मात्रा दर्ज करें।' },
        { title: 'स्मार्ट मैचिंग', desc: 'उपयुक्त सत्यापित दाताओं और अनुरोधकर्ताओं की पहचान करता है।' },
        { title: 'दोनों पक्षों की सहमति', desc: 'प्रक्रिया से पहले दोनों उपयोगकर्ता प्रस्ताव को स्वीकृति देते हैं।' },
        { title: 'अधिकृत ट्रांसफर सत्यापन', desc: 'केवल अधिकृत ऑपरेटर-समर्थित तरीकों से ही ट्रांसफर सत्यापित होते हैं।' },
        { title: 'रिवॉर्ड पॉइंट्स कमाएं', desc: 'सत्यापित प्रति 1 GB डेटा ट्रांसफर पर 10 पॉइंट्स मिलते हैं।' },
        { title: 'व्यक्तिगत रिचार्ज रिडीम', desc: '500+ पॉइंट्स से अपने सत्यापित SIM पर रिचार्ज अनुरोध करें।' },
      ],
      benefitsTitle: 'सामुदायिक डेटा साझाकरण के लाभ',
      benefits: [
        'भारत भर में लोगों को आवश्यक इंटरनेट कनेक्टिविटी दिलाने में मदद।',
        'ऑनलाइन कक्षाओं और परीक्षाओं के लिए छात्रों का समर्थन।',
        'नौकरी के आवेदन और ऑनलाइन इंटरव्यू में सहायता।',
        'सामुदायिक सहयोग और डिजिटल समावेशन को बढ़ावा।',
        'सत्यापित दाताओं को उनके योगदान के लिए रिवॉर्ड पॉइंट्स।',
        'अतिरिक्त योग्य मोबाइल डेटा के जिम्मेदार साझाकरण को प्रोत्साहन।',
      ],
      donorPathTitle: 'दाताओं के लिए',
      donorPathBody:
        'अपने Jio, Airtel, Vi या BSNL प्लान से योग्य डेटा साझा करें। सत्यापित प्रति GB पर 10 पॉइंट्स कमाएं।',
      seekerPathTitle: 'अनुरोधकर्ताओं के लिए',
      seekerPathBody:
        'शिक्षा, इंटरव्यू, स्वास्थ्य या आपातकालीन इंटरनेट के लिए अनुरोध करें। फोन नंबर और पता सार्वजनिक नहीं होते।',
      operatorTitle: 'भारतीय ऑपरेटर समर्थन स्थिति',
      operatorSubtitle:
        'DataBridge कभी नकली API नहीं बनाता। लाइव ट्रांसफर की वास्तविक स्थिति नीचे देखें।',
    },
    auth: {
      welcome: 'DataBridge में साइन इन करें',
      subtitle: 'दाता टूल, अनुरोध, रिवॉर्ड्स और लेन-देन इतिहास तक पहुंचें।',
      googleButton: 'Google से जारी रखें',
      loginTab: 'साइन इन',
      registerTab: 'रजिस्टर',
      email: 'ईमेल पता',
      password: 'पासवर्ड',
      fullName: 'पूरा नाम',
      mobileNumber: 'मोबाइल नंबर (10 अंक)',
      state: 'राज्य',
      district: 'जिला',
      cityOrVillage: 'शहर या गाँव',
      language: 'पसंदीदा भाषा',
      operator: 'मोबाइल ऑपरेटर / SIM',
      submitLogin: 'ईमेल से साइन इन करें',
      submitRegister: 'खाता बनाएं',
      resetPassword: 'पासवर्ड भूल गए?',
      providerNote: 'Google साइन-इन तुरंत काम करता है। ईमेल/पासवर्ड व फोन OTP के लिए Firebase Console में सक्रिय करें।',
      securityNote: 'अपना SIM पासवर्ड या ऑपरेटर OTP कभी साझा न करें।',
    },
    verification: {
      requiredTitle: 'खाता सत्यापन आवश्यक है',
      requiredBody:
        'असत्यापित खाते जानकारी देख सकते हैं, लेकिन डेटा दान या अनुरोध करने से पहले सत्यापन आवश्यक है।',
      pendingTitle: 'सत्यापन समीक्षाधीन है',
      pendingBody: 'आपका सत्यापन अनुरोध सबमिट हो गया है। एडमिन समीक्षा के बाद स्वीकृति देंगे।',
      goToProfile: 'प्रोफ़ाइल में सत्यापन पूरा करें',
    },
    donor: {
      title: 'अपना मोबाइल डेटा दान करें',
      subtitle: 'इंटरनेट की जरूरत वाले किसी व्यक्ति के साथ योग्य डेटा साझा करें।',
      submitBtn: 'दान सबमिट करें',
      statsOffered: 'कुल प्रस्तावित',
      statsDonated: 'सत्यापित दान',
      statsSuccessful: 'सफल',
      statsPending: 'लंबित',
      statsPoints: 'पॉइंट्स कमाए',
      myDonations: 'आपके डेटा ऑफ़र',
      compatibleRequests: 'उपयुक्त अनुरोध',
      noDonations: 'आपने अभी कोई डेटा ऑफ़र नहीं बनाया है।',
    },
    seeker: {
      title: 'मोबाइल डेटा मांगें',
      subtitle: 'शिक्षा, नौकरी या आवश्यक इंटरनेट के लिए डेटा अनुरोध करें।',
      submitBtn: 'डेटा अनुरोध सबमिट करें',
      myRequests: 'आपके डेटा अनुरोध',
      compatibleDonations: 'उपयुक्त दाता ऑफ़र',
      noRequests: 'आपने अभी कोई डेटा अनुरोध नहीं किया है।',
    },
    history: {
      title: 'लेन-देन इतिहास',
      subtitle: 'हर दान, प्राप्त डेटा, डेमो सिमुलेशन और ऑडिट ट्रेल ट्रैक करें।',
      tabDonated: 'दान किया गया डेटा',
      tabReceived: 'प्राप्त डेटा',
      searchPlaceholder: 'लेन-देन ID से खोजें',
      noRecords: 'कोई लेन-देन नहीं मिला।',
    },
    rewards: {
      title: 'मेरे रिवॉर्ड्स',
      subtitle: 'सत्यापित प्रति 1 GB ट्रांसफर पर 10 रिवॉर्ड पॉइंट्स कमाएं।',
      balance: 'वर्तमान बैलेंस',
      totalEarned: 'कुल अर्जित',
      totalRedeemed: 'कुल रिडीम',
      pending: 'लंबित पॉइंट्स',
      formulaTitle: 'रिवॉर्ड गणना तालिका',
      redemptionTitle: 'व्यक्तिगत SIM रिचार्ज रिडेम्पशन',
      redemptionSubtitle: 'न्यूनतम 500 पॉइंट्स (उच्च विकल्प: 1,000 पॉइंट्स)। केवल आपके अपने सत्यापित नंबर के लिए।',
      submitRedemption: 'रिचार्ज अनुरोध सबमिट करें',
      pointHistory: 'पॉइंट्स खाता बही',
      redemptionHistory: 'रिचार्ज अनुरोध इतिहास',
    },
    profile: {
      title: 'मेरी प्रोफ़ाइल',
      subtitle: 'अपना विवरण, मोड, सत्यापन स्थिति और गोपनीयता सेटिंग्स प्रबंधित करें।',
      saveBtn: 'परिवर्तन सहेजें',
      accountMode: 'खाता मोड',
      donorMode: 'दाता',
      seekerMode: 'अनुरोधकर्ता',
      bothMode: 'दोनों',
      verificationStatus: 'सत्यापन स्थिति',
      submitVerification: 'सत्यापन समीक्षा का अनुरोध करें',
    },
    feedback: {
      title: 'फ़ीडबैक और सहायता',
      subtitle: 'DataBridge टीम के साथ सुझाव, समस्याएं या शिकायतें साझा करें।',
      submitBtn: 'फ़ीडबैक सबमिट करें',
      historyTitle: 'आपके भेजे गए फ़ीडबैक',
    },
    common: {
      loading: 'लोड हो रहा है...',
      cancel: 'रद्द करें',
      accept: 'स्वीकार करें',
      reject: 'अस्वीकार करें',
      save: 'सहेजें',
      close: 'बंद करें',
      status: 'स्थिति',
      operator: 'ऑपरेटर',
      amount: 'मात्रा',
      date: 'तारीख',
      actions: 'कार्रवाई',
      demoOnly: 'केवल डेमो',
      liveUnavailable: 'लाइव ट्रांसफर अनुपलब्ध',
      verified: 'सत्यापित',
    },
  },
};
