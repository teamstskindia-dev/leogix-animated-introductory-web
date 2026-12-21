/**
 * Language lists for the pickers.
 * - CONTACT: "Preferred language" in Contact us (Leogix Sales): India's languages first (the 22 of the Eighth Schedule
 *   and English), then every other language A–Z. The backend gets the English name ("Tamil").
 * - TALK: the languages Leo can speak in the live demo (Sarvam Bulbul v4). The backend gets the code ("ta-IN").
 * Each one shows its English name and its own name, and is found by either.
 */

export interface Language {
  /** "ta" (contact) or "ta-IN" (talk) */
  code: string;
  /** "Tamil" */
  name: string;
  /** "தமிழ்": shown beside the name; empty when it is the same */
  native: string;
}

/** India's languages, by number of speakers; their names are written out so every browser shows them. */
const INDIAN: Language[] = [
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "en", name: "English", native: "" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
  { code: "mr", name: "Marathi", native: "मराठी" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "ur", name: "Urdu", native: "اردو" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "as", name: "Assamese", native: "অসমীয়া" },
  { code: "mai", name: "Maithili", native: "मैथिली" },
  { code: "sat", name: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ" },
  { code: "ks", name: "Kashmiri", native: "کٲشُر" },
  { code: "ne", name: "Nepali", native: "नेपाली" },
  { code: "sd", name: "Sindhi", native: "سنڌي" },
  { code: "doi", name: "Dogri", native: "डोगरी" },
  { code: "kok", name: "Konkani", native: "कोंकणी" },
  { code: "mni", name: "Manipuri", native: "ꯃꯤꯇꯩꯂꯣꯟ" },
  { code: "brx", name: "Bodo", native: "बड़ो" },
  { code: "sa", name: "Sanskrit", native: "संस्कृतम्" },
];

/** ISO 639-1 languages for the rest of the world (constructed, liturgical and retired codes left out). */
const WORLD_CODES =
  "aa ab af ak am an ar av ay az ba be bg bi bm bo br bs ca ce ch co cr cs cv cy da de dv dz ee el es et eu fa ff fi fj " +
  "fo fr fy ga gd gl gn gv ha he ho hr ht hu hy hz id ig ii ik is it iu ja jv ka kg ki kj kk kl km ko kr ku kv kw ky " +
  "la lb lg li ln lo lt lu lv mg mh mi mk mn ms mt my na nd ng nl no nr nv ny oc oj om os pl ps pt qu rm rn ro ru rw " +
  "sc se sg si sk sl sm sn so sq sr ss st su sv sw tg th ti tk tl tn to tr ts tt tw ty ug uk uz ve vi wa wo xh yi " +
  "yo za zh zu";

/** The Indian list's group heading, and the rest's. */
export const INDIAN_GROUP = "Indian languages";
export const WORLD_GROUP = "All languages";

let contact: (Language & { group: string })[] | null = null;

/** Contact us: India's languages, then the world's A–Z (names from the browser; without Intl.DisplayNames, India's only). */
export function contactLanguages(): (Language & { group: string })[] {
  if (contact) return contact;
  const indian = INDIAN.map((l) => ({ ...l, group: INDIAN_GROUP }));
  let world: (Language & { group: string })[] = [];
  try {
    const en = new Intl.DisplayNames(["en"], { type: "language", fallback: "none" });
    const seen = new Set(INDIAN.map((l) => l.name));
    world = WORLD_CODES.split(" ")
      .map((code) => {
        const name = en.of(code);
        if (!name || seen.has(name)) return null;
        seen.add(name);
        let native = "";
        try {
          const own = new Intl.DisplayNames([code], { type: "language", fallback: "none" }).of(code);
          if (own && own.toLowerCase() !== name.toLowerCase()) native = own.charAt(0).toLocaleUpperCase(code) + own.slice(1);
        } catch {
          /* no name of its own in this browser */
        }
        return { code, name, native, group: WORLD_GROUP };
      })
      .filter((l): l is Language & { group: string } => l !== null)
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    /* an old browser: India's languages only */
  }
  contact = [...indian, ...world];
  return contact;
}

/** The contact list's language for this browser ("ta-IN" → Tamil), else English. */
export function browserContactLanguage(): string {
  const list = contactLanguages();
  const wanted = typeof navigator === "undefined" ? [] : [...(navigator.languages ?? []), navigator.language];
  for (const tag of wanted) {
    const base = tag?.toLowerCase().split("-")[0];
    if (base && list.some((l) => l.code === base)) return base;
  }
  return "en";
}

/** The English name the backend stores ("ta" → "Tamil"). */
export const contactLanguageName = (code: string) => contactLanguages().find((l) => l.code === code)?.name ?? code;

/** Talk to Leo: what Sarvam Bulbul v4 speaks (the backend accepts these codes only). */
export const TALK_LANGUAGES: Language[] = [
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "en-IN", name: "English", native: "" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
];
export const DEFAULT_TALK_LANGUAGE = "hi-IN";
export const isTalkLanguage = (code: unknown): code is string =>
  typeof code === "string" && TALK_LANGUAGES.some((l) => l.code === code);
