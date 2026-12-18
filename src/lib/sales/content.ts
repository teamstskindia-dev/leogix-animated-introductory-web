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

/** Talk to Leo sample calls: [industry, title, lines], each line ["L" (Leo) | "C" (customer), text]. */
export type SampleCall = [industry: string, title: string, lines: ["L" | "C", string][]];
export const SAMPLE_CALLS: SampleCall[] = [["Real estate", "Follow-up call", [["L", "Hi Rahul, this is Leo from Sky Rise. You asked about our 3 BHK homes. Is now a good time?"], ["C", "Yes, go ahead."], ["L", "Great. What budget do you have in mind?"], ["C", "Around one and a half crore."], ["L", "Tower B fits well. Would Saturday at 11 work for a site visit?"], ["C", "Saturday works."]]], ["Education", "Admission enquiry", [["L", "Hi Meera, Leo here from the admissions team. You asked about the weekend MBA."], ["C", "Yes. What are the fees?"], ["L", "I've just sent the fee sheet on WhatsApp. Would you like a counselling call on Friday at 5?"], ["C", "Friday at 5 is perfect."]]], ["Insurance", "Renewal call", [["L", "Hello Arjun, this is Leo. Your health policy renews next month. Can I help you compare options?"], ["C", "Sure, I want better cover."], ["L", "I found three plans with higher cover. Shall I call you at 6 today to go through them?"], ["C", "Six works."]]], ["Automotive", "Test drive booking", [["L", "Hi Anika, Leo from the showroom. You asked about the new SUV."], ["C", "Yes, can I test drive it?"], ["L", "Of course. Petrol automatic, right? Would Saturday at 11 work?"], ["C", "Yes, book it."]]], ["Healthcare", "Appointment booking", [["L", "Hello Mr Rao, this is Leo from the clinic. You wanted a dental check-up this week."], ["C", "Yes. Any slots?"], ["L", "Doctor Shah is free on Tuesday at 10. Shall I book it?"], ["C", "Please do."]]]];

/** One Leo, every industry: [industry, initials, name, source, question, Leo's reply, outcome, when]. */
export type IndustryChat = [string, string, string, string, string, string, string, string];
export const INDUSTRIES: IndustryChat[] = [["Real estate", "RS", "Rahul Sharma", "Website enquiry", "I'm looking for a 3 BHK under 1.5 Cr.", "Tower B fits your budget. Would Saturday 11 am work for a site visit?", "Site visit booked", "Sat, 11:00 am"], ["Education", "MK", "Meera Kapoor", "Course enquiry", "What are the fees for the weekend MBA?", "I've sent you the fee sheet. Shall I book a counselling call for Friday at 5 pm?", "Counselling call booked", "Fri, 5:00 pm"], ["Insurance", "AM", "Arjun Mehta", "Renewal due", "My health policy renews next month.", "I can compare three renewal options for you. Shall I call you at 6 pm today?", "Renewal call booked", "Today, 6:00 pm"], ["Automotive", "AS", "Anika Shah", "Test drive request", "Is the new SUV available for a test drive?", "Yes! Would Saturday 11 am at our nearest showroom work for you?", "Test drive booked", "Sat, 11:00 am"], ["Healthcare", "VR", "Vikram Rao", "New patient", "I need a dental check-up this week.", "Dr Shah has a slot on Tuesday at 10 am. Shall I book it for you?", "Appointment booked", "Tue, 10:00 am"], ["Finance", "KS", "Kabir Singh", "Loan enquiry", "What rate can I get on a personal loan?", "Let me check what you qualify for. Can I ask three quick questions?", "Application started", "Eligibility checked"], ["Travel", "SA", "Sara Ali", "Holiday enquiry", "Looking for a 5-day Bali trip in March.", "Here are two packages that fit. Want me to hold the first one for you?", "Package on hold", "Valid for 48 hours"], ["Software", "PN", "Priya Nair", "Demo request", "Can your tool handle 20 sales reps?", "Easily. Shall I book a demo with our team for Thursday at 3 pm?", "Demo booked", "Thu, 3:00 pm"]];
