// All reader-facing text, in Telugu and English (same shape as the admin
// portal's i18n). Use {name} placeholders for values.
import type { Lang } from "./dates";

export type { Lang };

const translations = {
  // ── Site ──
  brand: { te: "జనసైన్యం", en: "Janasainyam" },
  tagline: { te: "ప్రజల పక్షం", en: "People's Voice" },
  teluguDaily: { te: "తెలుగు దినపత్రిక", en: "Telugu Daily" },
  epaper: { te: "ఈ-పేపర్", en: "E-Paper" },
  home: { te: "హోమ్", en: "Home" },
  read: { te: "చదవండి", en: "Read" },
  pastPapers: { te: "పాత పేపర్లు", en: "Past papers" },
  share: { te: "షేర్", en: "Share" },
  linkCopied: { te: "లింక్ కాపీ అయింది", en: "Link copied" },
  copyThisLink: { te: "ఈ లింక్ కాపీ చేయండి", en: "Copy this link" },
  shareSiteText: { te: "జనసైన్యం దినపత్రిక – ప్రతి రోజూ ఈ-పేపర్", en: "Janasainyam Telugu daily – e-paper every day" },
  mainMenu: { te: "ప్రధాన మెనూ", en: "Main menu" },
  language: { te: "భాష", en: "Language" },
  goHome: { te: "జనసైన్యం హోమ్", en: "Janasainyam home" },

  // ── Footer ──
  footerAbout: {
    te: "జనసైన్యం తెలుగు దినపత్రిక. ప్రజల సమస్యలపై నిజాయితీ గల వార్తలు, ప్రతి రోజూ మీ మొబైల్‌లో.",
    en: "Janasainyam Telugu daily. Honest news on people's issues, every day on your phone.",
  },
  todaysPaper: { te: "నేటి పేపర్", en: "Today's paper" },
  latestPaper: { te: "తాజా పేపర్", en: "Latest paper" },
  pastEditions: { te: "పాత సంచికలు", en: "Past editions" },
  contact: { te: "సంప్రదించండి", en: "Contact" },
  links: { te: "లింకులు", en: "Links" },
  copyright: {
    te: "© 2026 జనసైన్యం దినపత్రిక. సర్వహక్కులు ప్రత్యేకించబడ్డాయి.",
    en: "© 2026 Janasainyam Daily. All rights reserved.",
  },

  // ── Home ──
  openAndRead: { te: "తెరిచి చదవండి", en: "Open & read" },
  readPaperFor: { te: "{date} పేపర్ చదవండి", en: "Read the {date} paper" },
  frontPageOf: { te: "జనసైన్యం {date} మొదటి పేజీ", en: "Janasainyam front page, {date}" },
  heroBlurb: {
    te: "పేపర్ కొన్నట్లే – ప్రతి పేజీ మీ ఫోన్‌లో. జూమ్ చేసి చదవండి, నచ్చిన వార్తను కత్తిరించి వాట్సాప్‌లో పంపండి.",
    en: "Just like the printed paper – every page on your phone. Zoom in to read, clip any story and send it on WhatsApp.",
  },
  readPaper: { te: "పేపర్ చదవండి", en: "Read the paper" },
  whatsapp: { te: "వాట్సాప్", en: "WhatsApp" },
  pagesCount: { te: "{n} పేజీలు", en: "{n} pages" },
  paperShareText: { te: "జనసైన్యం దినపత్రిక – {date}", en: "Janasainyam daily – {date}" },
  archiveSub: { te: "తేదీ ఎంచుకుని ఏ రోజు పేపరైనా చదవండి", en: "Pick a date to read any day's paper" },
  archiveEmpty: {
    te: "పాత సంచికలు ఇంకా లేవు. కొత్త పేపర్లు వచ్చిన కొద్దీ ఇక్కడ కనిపిస్తాయి.",
    en: "No past editions yet. They will appear here as new papers come out.",
  },
  paperOf: { te: "{date} పేపర్", en: "{date} paper" },
  pickDate: { te: "తేదీ ఎంచుకోండి", en: "Pick a date" },
  dateMissing: { te: "{date} పేపర్ అందుబాటులో లేదు", en: "No paper for {date}" },
  comingSoonTitle: { te: "నేటి పేపర్ త్వరలో", en: "Today's paper is coming soon" },
  comingSoonBody: {
    te: "కొత్త సంచిక అప్‌లోడ్ అవ్వగానే ఇక్కడ కనిపిస్తుంది. కొద్దిసేపటి తర్వాత మళ్లీ చూడండి.",
    en: "The new edition will appear here as soon as it is uploaded. Please check back shortly.",
  },
  today: { te: "నేడు", en: "Today" },
  yesterday: { te: "నిన్న", en: "Yesterday" },
  dayBefore: { te: "మొన్న", en: "2 days ago" },

  // ── Articles ──
  articles: { te: "వార్తలు", en: "Articles" },
  news: { te: "వార్తలు", en: "News" },
  latestNews: { te: "తాజా వార్తలు", en: "Latest news" },
  latestNewsSub: { te: "మా విలేకరుల నుండి ఈరోజు వార్తలు", en: "Today's stories from our reporters" },
  allNews: { te: "అన్ని వార్తలు", en: "All news" },
  allCategories: { te: "అన్నీ", en: "All" },
  newsPageSub: { te: "జనసైన్యం విలేకరులు రాసిన తాజా వార్తలు", en: "The latest stories from Janasainyam reporters" },
  noArticlesYet: { te: "ఈ విభాగంలో ఇంకా వార్తలు లేవు.", en: "No stories in this section yet." },
  minRead: { te: "{n} నిమిషాల చదువు", en: "{n} min read" },
  backToNews: { te: "అన్ని వార్తలు", en: "All news" },
  moreNews: { te: "మరిన్ని వార్తలు", en: "More news" },
  shareArticle: { te: "ఈ వార్త షేర్ చేయండి", en: "Share this story" },
  articleShareText: { te: "జనసైన్యం వార్త", en: "Janasainyam news" },

  // ── Videos ──
  videos: { te: "వీడియోలు", en: "Videos" },
  videosPageSub: { te: "జనసైన్యం వీడియో వార్తలు", en: "Video news from Janasainyam" },
  latestVideosSub: { te: "తాజా వీడియో వార్తలు చూడండి", en: "Watch the latest video news" },
  allVideos: { te: "అన్ని వీడియోలు", en: "All videos" },
  moreVideos: { te: "మరిన్ని వీడియోలు", en: "More videos" },
  noVideosYet: { te: "ఇంకా వీడియోలు లేవు.", en: "No videos yet." },
  playVideo: { te: "వీడియో ప్లే చేయండి: {title}", en: "Play video: {title}" },
  watchOnYoutube: { te: "యూట్యూబ్‌లో చూడండి", en: "Watch on YouTube" },
  backToVideos: { te: "అన్ని వీడియోలు", en: "All videos" },
  readFullPaper: { te: "నేటి పూర్తి పేపర్ చదవండి", en: "Read today's full paper" },

  // ── 404 ──
  notFoundTitle: { te: "ఈ పేజీ దొరకలేదు", en: "Page not found" },
  notFoundBody: {
    te: "మీరు వెతుకుతున్న పేపర్ లేదా పేజీ అందుబాటులో లేదు.",
    en: "The paper or page you are looking for is not available.",
  },

  // ── Reader ──
  readerTitle: { te: "జనసైన్యం ఈ-పేపర్", en: "Janasainyam E-Paper" },
  backHome: { te: "హోమ్‌కి వెళ్ళండి", en: "Back to home" },
  downloadPdf: { te: "PDF డౌన్‌లోడ్", en: "Download PDF" },
  fullscreen: { te: "ఫుల్ స్క్రీన్", en: "Full screen" },
  exitFullscreen: { te: "ఫుల్ స్క్రీన్ నుండి బయటకు", en: "Exit full screen" },
  loading: { te: "లోడ్ అవుతోంది…", en: "Loading…" },
  loadErrorTitle: { te: "పేపర్ తెరవడంలో సమస్య వచ్చింది", en: "Couldn't open the paper" },
  loadErrorBody: {
    te: "ఇంటర్నెట్ కనెక్షన్ చూసి మళ్లీ ప్రయత్నించండి. లేదా PDF డౌన్‌లోడ్ చేసుకోండి.",
    en: "Check your internet connection and try again, or download the PDF.",
  },
  retry: { te: "మళ్లీ ప్రయత్నించండి", en: "Try again" },
  prevPage: { te: "ముందు పేజీ", en: "Previous page" },
  nextPage: { te: "తర్వాత పేజీ", en: "Next page" },
  page: { te: "పేజీ", en: "Page" },
  pageN: { te: "పేజీ {n}", en: "Page {n}" },
  zoomIn: { te: "పెద్దదిగా", en: "Zoom in" },
  zoomOut: { te: "చిన్నదిగా", en: "Zoom out" },
  clip: { te: "క్లిప్", en: "Clip" },
  clipHint: {
    te: "బాక్స్‌ను జరపండి, మూలలను లాగి వార్తను ఎంచుకోండి",
    en: "Move the box and drag its corners to frame the story",
  },
  cropShare: { te: "కట్ చేసి షేర్", en: "Crop & share" },
  wholePage: { te: "పూర్తి పేజీ", en: "Whole page" },
  cancel: { te: "రద్దు", en: "Cancel" },
  close: { te: "మూసివేయి", en: "Close" },
  resumeAt: { te: "చివరిసారి పేజీ {n} వరకు చదివారు", en: "You stopped at page {n}" },
  continue: { te: "కొనసాగించండి", en: "Continue" },
  gestureHint: {
    te: "పక్కకు స్వైప్ చేస్తే పేజీ మారుతుంది · రెండు వేళ్లతో జూమ్ · ఒకసారి తాకితే మెనూ దాగుతుంది",
    en: "Swipe to turn pages · pinch to zoom · tap to hide the menu",
  },
  readerShareText: { te: "జనసైన్యం ఈ-పేపర్ – {date}", en: "Janasainyam e-paper – {date}" },
  pageSuffix: { te: " (పేజీ {n})", en: " (page {n})" },
  allPages: { te: "అన్ని పేజీలు", en: "All pages" },
  pages: { te: "పేజీలు", en: "Pages" },
  prevDayPaper: { te: "ముందు రోజు పేపర్", en: "Previous day" },
  nextDayPaper: { te: "తర్వాతి రోజు పేపర్", en: "Next day" },

  // ── Clipping ──
  clipping: { te: "వార్తా క్లిప్పింగ్", en: "News clipping" },
  clipReady: { te: "మీ క్లిప్పింగ్ సిద్ధం", en: "Your clipping is ready" },
  clipAlt: { te: "కత్తిరించిన వార్త", en: "Clipped story" },
  sendWhatsapp: { te: "వాట్సాప్‌లో పంపండి", en: "Send on WhatsApp" },
  save: { te: "సేవ్", en: "Save" },
  copy: { te: "కాపీ", en: "Copy" },
  copied: { te: "కాపీ అయింది", en: "Copied" },
  shareLink: { te: "లింక్ షేర్", en: "Share link" },
  shareOn: { te: "{app}లో షేర్ చేయండి", en: "Share on {app}" },
  notePasteImage: {
    te: "క్లిప్పింగ్ చిత్రం కాపీ అయింది – పోస్ట్‌లో పేస్ట్ (Ctrl+V) చేయండి",
    en: "Clipping image copied – paste it (Ctrl+V) into your post",
  },
  noteInstagramOpening: {
    te: "చిత్రం ఫోన్‌లో సేవ్ అయింది – ఇన్‌స్టాగ్రామ్‌లో + నొక్కి దాన్ని ఎంచుకోండి",
    en: "Image saved to your phone – in Instagram tap + and pick it",
  },
  noteInstagramSaved: {
    te: "చిత్రం సేవ్ అయింది – ఇన్‌స్టాగ్రామ్‌లో అప్‌లోడ్ చేయండి",
    en: "Image saved – upload it on Instagram",
  },
  clipCaption: { te: "జనసైన్యం దినపత్రిక – {date}, పేజీ {n}", en: "Janasainyam daily – {date}, page {n}" },
  clipFooter: { te: "ప్రజల పక్షం · తెలుగు దినపత్రిక", en: "People's Voice · Telugu Daily" },
} satisfies Record<string, Record<Lang, string>>;

export type TranslationKey = keyof typeof translations;
export type Vars = Record<string, string | number>;

export function t(key: TranslationKey, lang: Lang, vars?: Vars): string {
  let text: string = translations[key][lang];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
