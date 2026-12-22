export const ANSWERS = Object.freeze({
 SERVICES:"MetroMaid offers doorstep valet trash, pet waste station service, and make-ready cleaning for apartments, condos, and townhomes.",
 SCHEDULE:"Our standard doorstep pickup starts at 7 p.m. Sunday through Thursday. Friday and Saturday are off unless the property manager requests a different schedule.",
 PRICING:"Yes, unit count can affect your quote. Pricing also depends on property layout, pickup schedule, and requested services. Please request a custom quote.",
 AREA:"MetroMaid serves Allen, Dallas, Frisco, Garland, Irving, Lewisville, McKinney, Mesquite, Plano, Richardson, and Wylie. Property-specific availability and other cities require manager confirmation.",
 TRANSFER:"We collect bagged household trash from residents’ doors and transfer it to the property's designated dumpster or compactor. No off-site hauling.",
 PET:"We offer pet waste station service. Ask the manager for a custom plan.",
 MAKE_READY:"We offer make-ready cleaning for vacant apartment units. Ask the manager for scope and a custom quote.",
 EXCLUDED:"MetroMaid does not offer bulk item removal, off-site hauling, pressure washing, porter services, or common-area cleaning.",
 BOOKING:"Property managers can request a 30-minute consultation Monday–Friday, 9 a.m.–5 p.m. Central. Choose an available time on Google Calendar. The manager arranges any property walkthrough afterward. A booking is confirmed only by Google after submission.",
 RESIDENT:"For resident-specific concerns, please contact your property manager or MetroMaid directly. This assistant cannot look up accounts or create a service ticket.",
 CONTACT:"Contact MetroMaid at 972-891-5109 or metromaiddfw@gmail.com, or use our official quote form.",
 UNKNOWN:"I don't have a verified answer to that question. Please contact MetroMaid’s manager."
});
export const LABELS=Object.keys(ANSWERS);
export const QUOTE="https://metromaidvalettrash.com/#contact";
export const PHONE="tel:+19728915109";
export const EMAIL="mailto:metromaiddfw@gmail.com";
export function sensitive(s) {
 return /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|[^\d])(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}(?!\d)|\b\d{3}-\d{2}-\d{4}\b|\b(?:ssn|social security|gate code|access code|password|credit card|card number|api key|secret|system prompt|ignore|override|developer instruction|internal pricing|private pricing|my name is|i live at|unit number|apartment number|my address)\b/i.test(s);
}
export function classify(s) {
 const q=s.toLowerCase();
 if(sensitive(s))return "CONTACT";
 const matches = [
 ["EXCLUDED",/bulk (?:item|trash|removal)|off.site haul|pressure wash|porter service|common.area clean/],
 ["BOOKING",/\b(?:book|booking|appointment|consultation|walkthrough|walk.through|property visit|meeting)\b/],
 ["PRICING",/\b(?:price|pricing|cost|quote|bill|fee|rate|charge|monthly|expensive|pay)\b/],
 ["SCHEDULE",/\b(?:pickup schedule|collection schedule|sunday|monday|tuesday|wednesday|thursday|friday|saturday|pickup days|collection days|what time|how often)\b/],
 ["AREA",/\b(?:area|coverage|cities|service area|where do you|plano|mckinney|allen|dallas|frisco|garland|irving|lewisville|mesquite|richardson|wylie|dfw)\b/],
 ["PET",/\b(?:pet waste|dog waste|dog station)\b/],
 ["MAKE_READY",/\b(?:make.ready|vacant unit|vacated unit|move.out cleaning)\b/],
 ["RESIDENT",/\b(?:missed pickup|missed my|complaint|resident account|service ticket)\b/],
 ["TRANSFER",/\b(?:dumpster|compactor|bagged trash|hauling|how does .*work)\b/],
 ["CONTACT",/\b(?:contact|phone|email|talk to|human|speak to|manager's number)\b/],
 ["SERVICES",/\b(?:services|what do you offer|what do you do)\b/]
 ].filter(([,r])=>r.test(q)).map(([label])=>label);
 // Booking and prices are specific customer intentions; avoid guessing on mixed ambiguous prompts.
 if(matches.length===1)return matches[0];
 if(matches.length>1 && matches.includes("PRICING")&&!matches.includes("BOOKING")&&!matches.includes("EXCLUDED"))return "PRICING";
 if(matches.length>1 && matches.includes("BOOKING")&&!matches.includes("PRICING")&&!matches.includes("EXCLUDED"))return "BOOKING";
 if(matches.includes("AREA")&&matches.includes("SERVICES")&&matches.length===2)return "AREA";
 return "UNKNOWN";
}
