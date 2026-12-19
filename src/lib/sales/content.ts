/**
 * Page data for Leogix Sales, word for word from the original page. The same data is served by the
 * sales-backend at GET /api/content.
 */

export type ModeRow = { who: "ai" | "p"; title: string; detail: string; status: string; tone: "" | "g" | "o" };
export type ModeKey = "ai" | "man";

const row = (who: ModeRow["who"], title: string, detail: string, status: string, tone: ModeRow["tone"]): ModeRow => ({
  who,
  title,
  detail,
  status,
  tone,
});

/** RI Mode / Manual: what the lead card shows in each mode. */
export const MODES: Record<ModeKey, { rows: ModeRow[]; foot: string; badge: string }> = {
  ai: {
    rows: [
      row("ai", "Leo called Rahul and qualified him", "Needs, budget and timeline confirmed", "Done", "g"),
      row("ai", "Leo sent the brochure on WhatsApp", "Product brochure and price list", "Read ✓✓", "g"),
      row("ai", "Leo followed up on day 3", "Answered his questions on price", "Replied", "g"),
      row("ai", "Leo booked the meeting", "Saturday, 11:00 am", "Booked", "o"),
      row("ai", "Leo briefed Pooja before the meeting", "What Rahul needs and his budget", "Sent", "g"),
    ],
    foot: "Leo does the work. Your team can take over any lead, anytime.",
    badge: "RI Mode",
  },
  man: {
    rows: [
      row("p", "Pooja called Rahul", "Sales executive", "Called", ""),
      row("ai", "Leo wrote the call summary", "Needs, budget and next step", "Leo assists", "o"),
      row("ai", "Leo scored the call", "Call QA: 84 out of 100", "Leo assists", "o"),
      row("p", "Pooja sent the brochure on WhatsApp", "Product brochure and price list", "Sent", ""),
      row("p", "Pooja booked the meeting", "Saturday, 11:00 am", "Booked", "g"),
    ],
    foot: "Your team leads. Nothing happens automatically until you switch to RI Mode.",
    badge: "Manual",
  },
};

/**
 * Talk to Leo sample calls: about 30 seconds cut from real calls with Leo (public/voicesamples/clips/, from the
 * recordings in public/voicesamples/). `level` is the clip's loudness, one digit (0 silent to 9) per 100 ms, which
 * pulses the orb; each line is ["L" (Leo) | "C" (customer), text, second in the clip it starts at].
 */
export type SampleLine = [who: "L" | "C", text: string, at: number];
export type SampleCall = { industry: string; title: string; audio: string; seconds: number; level: string; lines: SampleLine[] };
export const SAMPLE_CALLS: SampleCall[] = [
  {
    industry: "Real estate",
    title: "Follow-up call",
    audio: "/voicesamples/clips/real-estate.mp3",
    seconds: 28,
    level: "000085507887859769867747855330007798778393786777375588000566858677601867088677766075553000044881748868886857886998600000000001769798987886666100000000000000000000009750089599888777675252200045959888846440007976896729998986648460186646883554135740003677778887806852100389986786000",
    lines: [
      ["L", "बिल्कुल, मैं अभी brochure आपके WhatsApp पर भेज देता हूँ।", 0.4],
      ["L", "Second visit के लिए कल सुबह 11:30 AM, कल शाम 5:00 PM, या फिर Sunday 12:00 PM का slot available है।", 3.2],
      ["L", "आप और आपकी family के लिए कौन सा time सही रहेगा?", 9.1],
      ["C", "Sunday को 12 बजे वाला ठीक है।", 12.6],
      ["L", "ठीक है, मैंने Sunday 12:00 PM का slot book कर दिया है।", 16.4],
      ["L", "मैं brochure भी अभी भेज देता हूँ।", 19],
      ["L", "अगर आप चाहें, तो senior advisor के साथ एक short discussion भी schedule कर सकते हैं, जिससे आगे की details clear हो जाएँ।", 20.6],
      ["L", "क्या मैं वो arrange कर दूँ?", 26.7],
    ],
  },
  {
    industry: "Education",
    title: "Admission enquiry",
    audio: "/voicesamples/clips/education.mp3",
    seconds: 33,
    level: "02884776787786056777762285307760657616837087652007968884777707487777537767525572774855036775865557472687765000000000999999720000000000190708500089886509808607860006698975754000693286207870995788627644875200488453648665787365000980957378645474095685577198476300579888364187647067887540507408630068781949763777575707077686454700000",
    lines: [
      ["L", "Aman के लिए हमारा nurturing environment और experienced teachers बहुत helpful रहेंगे।", 0.1],
      ["L", "क्या आप जानना चाहेंगे कि हमारे यहाँ कौन-कौन सी facilities और extra-curricular activities available हैं?", 4.9],
      ["C", "जी हाँ, ज़रूर।", 11.6],
      ["L", "बिल्कुल। हमारे यहाँ smart classrooms, एक बड़ा library,", 13.5],
      ["L", "sports ground और art & music classes भी हैं जो बच्चे की creativity बढ़ाते हैं।", 16.2],
      ["L", "साथ ही हम हर बच्चे पर personal attention देते हैं।", 22.7],
      ["L", "अभी हमारे पास 15 seats available हैं इस class के लिए।", 26],
      ["L", "क्या मैं आपको आगे की admission process के बारे में बता दूँ?", 29.4],
    ],
  },
  {
    industry: "Insurance",
    title: "Renewal call",
    audio: "/voicesamples/clips/insurance.mp3",
    seconds: 32,
    level: "00477851653422004777976768816873763120057764772776066265200060828777006877688677768387746256557600100069667846885687707070737785724634055400086878797777878611100547764463000000000000005998599984079988981786978859948789896000099998860000049999710989778720000000000000084200099889188708470727766663543000865817878545577364100",
    lines: [
      ["L", "मैं समझ सकता हूँ Shaban ji, कभी-कभी budget manage करना मुश्किल हो जाता है।", 0.2],
      ["L", "लेकिन अगर policy lapse हो जाती है, तो future में risk और medical या underwriting formalities की परेशानी आ सकती है।", 3.9],
      ["L", "अगर आप चाहें, तो मैं आपको WhatsApp पर payment link भेज सकता हूँ, या फिर हम बाद में callback भी कर सकते हैं।", 10.2],
      ["L", "आप क्या prefer करेंगे?", 16.1],
      ["C", "जी, आप ऐसा करो कि आप मुझे payment link भेज देना, और मैं फिर कर दूँगा।", 18.4],
      ["L", "ठीक है, मैं आज ही आपको WhatsApp पर payment link भेज देता हूँ।", 27.2],
      ["L", "आप अपनी सुविधा के अनुसार payment कर दीजिएगा।", 30.1],
    ],
  },
  {
    industry: "Automotive",
    title: "Test drive booking",
    audio: "/voicesamples/clips/automotive.mp3",
    seconds: 31,
    level: "0099999969989967799612996898994877007697474020000969991499992998871669568208878600557868788540000000000000000000048277505745972537551554404047660563964556420058873771863773566040502866666100373515743548366366704665765310036878686085388688606144565087086189507945544255162935755400168486376647034666668447675700000",
    lines: [
      ["C", "मैं आपके नए EV, जो car launch हुई है hatchback segment में, उसके test drive के लिए आपको call किया है।", 0.2],
      ["C", "क्या एक slot available हो जाएगा?", 4.9],
      ["L", "मैं समझ सकती हूँ कि आप अपनी family के लिए एक अच्छी और safe गाड़ी ढूँढ रहे हैं।", 11.3],
      ["L", "हमारा EV Crossover commute को सिर्फ travel नहीं, बल्कि एक confident और comfortable experience बनाता है।", 15.8],
      ["L", "अभी हमारे पास कल सुबह 11:30 AM और कल शाम 4:30 PM के slots available हैं।", 22.1],
      ["L", "आप doorstep test drive prefer करेंगे या showroom visit?", 28.1],
    ],
  },
  {
    industry: "Healthcare",
    title: "Appointment booking",
    audio: "/voicesamples/clips/healthcare.mp3",
    seconds: 32,
    level: "00034466763100090525097347736867674508760660660747442000000829375274367984660625896760000002999919979997967978588587674810004988765998787498600097968587578857860000000000000000000006498080676486055745742641000038778268665961300006067839606740296706056076070788653373662862402000069885779067364775600001069877693788600000",
    lines: [
      ["L", "ठीक है शबान जी। आपको किस तरह की समस्या है या किस service के लिए checkup करवाना है?", 0.3],
      ["L", "और क्या अभी कोई pain या emergency तो नहीं है?", 5.9],
      ["C", "जी हाँ, pain हो रहा है काफ़ी ज़्यादा, तो मैं चाह रहा था कि आज ही शाम के time तक मैं visit कर लूँ।", 9.1],
      ["L", "मैं समझ सकती हूँ कि आपको काफी दर्द हो रहा है।", 18.1],
      ["L", "चूंकि यह pain की बात है, इसलिए मैं आज शाम 6:30 PM का priority slot आपको दे देती हूँ।", 21],
      ["L", "क्या यह समय आपके लिए ठीक रहेगा?", 27.9],
      ["C", "जी हाँ, बिल्कुल ठीक रहेगा।", 30.3],
    ],
  },
];

/** One Leo, every industry: [industry, initials, name, source, question, Leo's reply, outcome, when]. */
export type IndustryChat = [string, string, string, string, string, string, string, string];
export const INDUSTRIES: IndustryChat[] = [["Real estate", "RS", "Rahul Sharma", "Website enquiry", "I'm looking for a 3 BHK under 1.5 Cr.", "Tower B fits your budget. Would Saturday 11 am work for a site visit?", "Site visit booked", "Sat, 11:00 am"], ["Education", "MK", "Meera Kapoor", "Course enquiry", "What are the fees for the weekend MBA?", "I've sent you the fee sheet. Shall I book a counselling call for Friday at 5 pm?", "Counselling call booked", "Fri, 5:00 pm"], ["Insurance", "AM", "Arjun Mehta", "Renewal due", "My health policy renews next month.", "I can compare three renewal options for you. Shall I call you at 6 pm today?", "Renewal call booked", "Today, 6:00 pm"], ["Automotive", "AS", "Anika Shah", "Test drive request", "Is the new SUV available for a test drive?", "Yes! Would Saturday 11 am at our nearest showroom work for you?", "Test drive booked", "Sat, 11:00 am"], ["Healthcare", "VR", "Vikram Rao", "New patient", "I need a dental check-up this week.", "Dr Shah has a slot on Tuesday at 10 am. Shall I book it for you?", "Appointment booked", "Tue, 10:00 am"], ["Finance", "KS", "Kabir Singh", "Loan enquiry", "What rate can I get on a personal loan?", "Let me check what you qualify for. Can I ask three quick questions?", "Application started", "Eligibility checked"], ["Travel", "SA", "Sara Ali", "Holiday enquiry", "Looking for a 5-day Bali trip in March.", "Here are two packages that fit. Want me to hold the first one for you?", "Package on hold", "Valid for 48 hours"], ["Software", "PN", "Priya Nair", "Demo request", "Can your tool handle 20 sales reps?", "Easily. Shall I book a demo with our team for Thursday at 3 pm?", "Demo booked", "Thu, 3:00 pm"]];
