// Deploy to: components/AdminEventRegistrationTab.js
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { authHeaders } from "../lib/authFetch";

const PURPLE = "#701890";
const LIME = "#AABB23";
const VENDOR_TERMS_SAMPLE = "Good Afternoon,\n\nThank you for your previous response to my invitation to join us this year as a Vendor in this Summer’s business expo and networking party, META4/24 Shop N Net Expo.\n\nI have updates I need to do and I have other info I need to get to you all, like the M4M app link, ticket & promo links, flyers, etc. But I wanted to get all of these details to you ASAP so you can have time to go thru it and start to get prepared and start reserving your vending spaces. \n\nPardon me for just getting back to you all now with the details. But it was quite the hassle this season for me to find the appropriate venue that was the right size to fit all of the guests we should have in attendance, and of course...I didn't want to settle for anything but the best, in the best location!\n\nThat also caused me to make a productive decision, which resulted in me deciding to backup the event date to July 27th, 2024. That will allow more time to prepare and properly promote the event. Also a lot of people wanted a Saturday event due to work schedules.\n\nThe good news is that I found just the right place! This year's expo will be held at 38th Street & 8th Avenue...4 blocks from Penn Station in NYC.\n\nThis year is going to be just as amazing as our big show on Canal St back in 2017. It will be an all day expo and networking party with 2 different vending sessions, fun activities and entertainment.\n\n*FLOOR VENDORS...REGISTER WITHIN 24 HOURS & RECEIVE A $20 DISCOUNT \n\n*WALL VENDORS...REGISTER WITHIN 24 HOURS & RECEIVE 2 FREE ENTRIES \n\n\n\nWe are providing this opportunity for you to benefit from networking with other Creators and Entrepreneurs, promoting your business/talents, and selling your products and services to potential customers at the show, as well as marketing to your current customers, walk-ins, and potential customers via various marketing strategies, social media, and street promotions in which we will be conducting within the vicinity (and you should participate in doing this as well to maximize event attendance and your sales results) of the location of the show a month prior to the day of the event. I will also be hiring Promoters to work the streets on the day of the event to get the word out and to bring in walk-ins.\n\nEverything that you will need to know to join us (registration, event description, time, date, location, what you will need to bring, what we provide, etc.) will be announced and/or can be found in this email.\n\nPlease take the time to read all of the info below and confirm ASAP if you will indeed be joining us by letting me know by replying to this email and registering for your vending space/performance slot.\n\n****If you are serious about vending in this show, I suggest you respond and register ASAP since we only have a limited time to develop the show properly, arrange to promote the show, and a limited amount of table and wall spaces which will go very quickly as usual. Also, the price of the spaces will continue to go up in price as we get closer to the actual day of the event. So register early to lock in the best rate.\n\n\n\nEVENT DETAILS:\n\nThis event will be a business expo/trade show/networking party & art exhibition all in one, featuring local creative artists & crafts makers, designers, local business owners, book authors, poets, musicians, etc. It will be a day of networking, marketing, promotions and sales of creative products and services including entertainment, food, drinks and fun.\n\nThis event is produced by Meta4rikal Mindz to help bring exposure to local creative talent and local business owners! \n\nWe started doing these events a little over 10 years ago and due to the whole 2020 shutdown…this is our comeback show…META4/24!\n\nWe even got an app now...in beta mode (I will be sending the link soon). \n\nWe’re expecting a nice attendance of patrons to come out and support the event, due to many requests for us to start doing the events again. So come out and celebrate with us in our big comeback Summer event. \n\nWe will be aggressively marketing this event. But please make sure to help promote the show for your own guaranteed success. We are Event Organizers and Investors, not Promoters. Lets all do our part to win. Everyone should be capable to get at least 2-5 people to come out and support the event and yourselves as professional Entrepreneurs. So lets all put in the work together and make this successful for all of us. \n\nYou will soon see our promotions and advertisements for the event on social media and through other selected marketing methods. \n\n***We also will be offering each Vendor to include products and services of their choice to be added to our media circular brochures which will be distributed around and near the community where the event will take place. We will also be offering ad spaces on our and new app which also will be heavily promoted. \n\n\n\nEVENT LOCATION:\n\nM4M Studios \n\n*The venue is in Midtown @ 38th & 8th Ave. The exact location will be announced after we complete Vendor registrations.\n\nSubway Trains – A/C/E/LIRR/1/2/3 to Penn Station / B/D/F/M/N/Q/R/W to Herald Square – [blocks from the trains]\n\n\n\nPERFORMERS:\n\nEach Performer must bring all equipment as needed. This will be an acoustic/open mic and mildly amped audio show with a DJ. This will be a more personal style of performing for the Poets & Entertainers chosen to perform. Please see the\"REGISTRATION/EVENT FEE\" section for your requirements to perform. Other information will be sent to you later in a separate email as the event develops. \n\n\n\nSETUP/BREAKDOWN:\n\nVendors must bring all supplies needed to set up and break down their tablespace(s), wall display(s) and exhibit(s) if you need more than just a plain table. We will not have any tools or supplies (except the tables of course) on hand the day of the event. We suggest that you bring tablecloths to drape over your tablespace as decoration.\n\n*Nothing can be displayed standing or extending outside of your tablespace or in the walk space around your tablespace.\n\n*No nails can be inserted and no holes can be made in the walls of this venue. Removable adhesive, tape, stick pins (3M products recommended), easles, stand-up boards on walls, etc. can be used to support your canvases (be creative). Please keep all wall exhibits at least 2Ft above the floor.\n\nAll Artists who will be exhibiting and selling art on wall space must 1st submit the sizes of each piece that they want to register for our approval. You can purchase tablespace if you want to bring more than 4 pieces.\n\nAll Vendors must vacate the premises before or by 11:30PM. The floor space provided will accommodate 20-26 tables (4 and/or 6 Ft L x 3Ft W). We will be offering Vendors to purchase a full tablespace; private table (limited) or 1/2 tablespace; shared table. The actual size of Vendor allotted spaces will be at least 6Ft L x 4.5Ft W (full table space). Wall space will be based on canvas sizes and entry limits (More than 1 booth/wall space may be purchased or special arrangements may be subjected to accommodation...see Vendor Application - attached and details below).\n\n\n\nREGISTRATION/EVENT FEE:\n\nPerformers: The requirement to perform at this event is either pay a $25 event fee or have at least 5 guests who pre-purchased tickets before the day of the event, (i.e. Performer sells tickets from our ticket link to at least 5 people who pre-purchase tickets before the day of the show (or cut-off date) or the Performer can pay $25 before cut-off date.\n\nTicket links will be available online soon and will be given to you in a separate email.\n\nVendors: Refer to the information below and to the Vendor Application (attached) for event fees to register your products or services and to join us in this event as a Vendor. You are welcome to purchase more than one table/wall space (subject to availability). If you don't need a table and/or have your own display/clothing rack/kiosk/easel, etc., we can provide you with a space without a table. Your display will still have to fit the floor dimensions (3Ft L x 4.5Ft W; 1/2 or 6Ft L x 4.5Ft W; Full) assigned to each tablespace. If you need more space, but still less than 2 tablespaces, let us know and we will do our best to accommodate you.\n\n*Please fill out the Vendor Application (attached), fax/scan and email it back to us here as a PDF attachment and bring a copy with you on the day of the event as proof of your booth/wall space purchase and to be allowed in the event as a \"Registered Vendor\". (Your name/ID should match the name we have on our \"Paid By Cash/Square/CashApp/Google Wallet/Venmo\" list).\n\n***Please let me know when you are ready to make your payment and I will send you an invoice (including fees) and you can pay via Cash, Square/Cash App, Google Wallet or Venmo. (We no longer use PayPal).\n\nFYI....CASH, SQUARE, CASH APP, GOOGLE WALLET & VENMO do not charge taxes or fees to send money. We chose these payment options to avoid and eliminate charging Vendors tax fees when sending payments for registration!!! \n\n\n\nOur Cash App is $Meta4rikalMindz\n\nOur Google Wallet is meta4rikalmindz@gmail.com\n\nOur Venmo is @Meta4rikal-Mindz\n\n\n\n*FLOOR VENDORS...REGISTER WITHIN 24 HOURS & RECEIVE A $20 DISCOUNT \n\n*WALL VENDORS...REGISTER WITHIN 24 HOURS & RECEIVE 2 FREE ENTRIES \n\n\n\nThe registration/event fee is payable via Square, CashApp, Google Wallet or Venmo and is due by June 1st, 2024 [EARLY BIRD] or for a fee, paid by June 15th, 2024 [ON TIME BIRD]. --- SEE VENDOR APPLICATION ATTACHED\n\nIf you would prefer to pay by cash, you will have to arrange to meet up with me in person with the correct amount in cash (no forms of checks will be accepted).\n\n*Please see the attached Vendor Application for a complete summary of the [EARLY BIRD] time frame, [DAY VENDING, NIGHT VENDING, NIGHT SHOW] time frame, [LATE BIRD] time frame, 1/2 DAY fees, FULL DAY fees, 1/2 TABLE fees, FULL TABLE fees & WALL fees.\n\n*All registration/event fees paid to us are refundable up until July 6th, 2024. After that time frame, no fees paid to us will be refunded unless the event is cancelled.\n\nThe floor spaces will be a mixed categorization of Vendors (arts & crafts, fashion & accessories, bath & body, wellness, etc.). The table arrangements will be decided by the Event Producers and are subject to change based on available space, product marketing, and accommodations needed by certain Vendors. Keep in mind that we have limited space and a lot of inquiries are coming through. So the \"Early Birds\" win! Refer back to the \"Setup/Breakdown\" section in regards to wall space preference/options.\n\n\n\n******Tickets will be available soon on our app and Eventbrite. Promo links will be supplied to you as the show arrangements develop. \n\n\n\nDISCLAIMER:\n\nYou will be held responsible for all conditions regarding your personal property and merchandise. Meta4rikal Mindz, nor any of its colleagues, employees, business owners/partners or sponsors will be held accountable for any of your personal property, business practices, merchandise, etc. in any way (e.g. theft, damages, profit loss, etc.).\n\nAny property damages caused by you (the Vendor or Performer) will also not be a liability or the responsibility of Meta4rikal Mindz, nor any of its colleagues, employees, business owners/partners or sponsors. You, the Vendor or Performer will be held responsible (or even fined by the Property Owner and/or the Event Organizer for any damages you cause) for the space allotted (and/or for any damages that you cause anywhere in the building) during this event until 11:30PM (and/or until 6:30PM for Day Time Vendors) or until you remove all of your personal property and exit the venue's property (all Vendors).\n\nConsider this event as a privileged opportunity produced out of love to see you fully benefit from it. However, we cannot guarantee any certain results or be held accountable for your personal experience. Please treat everything as if it was your very own and everyone with the utmost respect....and lets all have an awesome and successful expo/trade show/art exhibit/network event!\n\nPlease feel free to ask us any questions or express any suggestions or concerns you may have at your earliest convenience.\n\nThanks again and hopefully you'll be joining us in our event on July 27th!!!\n\nSincerely,\n\n\nJay Reliford\nCEO/Events & Marketing\nMeta4rikal Mindz";
const uid = () => Math.random().toString(36).slice(2, 9);
const inp = { width: "100%", padding: 10, border: "1px solid #ddd", borderRadius: 8, fontSize: 14, boxSizing: "border-box", marginBottom: 8, fontFamily: "inherit" };
const lbl = { fontSize: 12, fontWeight: "bold", color: "#555", display: "block", marginBottom: 3 };
const btn = (bg = PURPLE, fg = "white") => ({ background: bg, color: fg, border: "none", borderRadius: 8, padding: "9px 14px", fontWeight: "bold", cursor: "pointer", fontSize: 13 });
const mini = { background: "#f3f4f6", border: "1px solid #ddd", borderRadius: 6, padding: "4px 9px", cursor: "pointer", fontSize: 13 };
const card = { border: "1px solid #e5e7eb", borderRadius: 12, padding: 14, marginBottom: 14, background: "white" };

const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c; };
const money = (c) => `$${((c || 0) / 100).toFixed(2)}`;

const fld = (label, required = false, kind = "text", half = false, options) => ({ id: uid(), label, kind, required, half, ...(options ? { options } : {}) });
const rate = (group, label, price, note = "") => ({ id: uid(), group, label, price, note });

function vendorTemplate() {
  return {
    category: "vendor",
    eventTitle: "Your Event Name",
    eventSubtitle: "Vendor Registration",
    footerText: "See you at the event!",
    terms: { buttonLabel: "Terms & Conditions", title: "Vendor Terms & Conditions", body: VENDOR_TERMS_SAMPLE },
    blocks: [
      { id: uid(), type: "flyer", title: "Event Flyer", images: [] },
      { id: uid(), type: "fields", title: "VENDOR APPLICATION", fields: [
        fld("Company Name", true), fld("Contact Name", true), fld("Address"), fld("City", false, "text", true), fld("State", false, "text", true), fld("Zip", false, "text", true),
        fld("Phone", true, "phone"), fld("E-mail", true, "email"), fld("Website"), fld("Description & Genre of Product/Service", true, "textarea"), fld("Facebook, Instagram or Twitter Name"),
      ] },
      { id: uid(), type: "rates", title: "TABLE/BOOTH RATES", note: "Early Bird fee due by [date]. On Time fee due by [date].", noteFills: {}, items: [
        rate("4 Hour (1/2 Day)", "Half Booth - Early Bird", 52), rate("4 Hour (1/2 Day)", "Half Booth - On Time", 60),
        rate("4 Hour (1/2 Day)", "Full Booth - Early Bird", 82), rate("4 Hour (1/2 Day)", "Full Booth - On Time", 90),
        rate("8 Hour (Full Day)", "Half Booth - Early Bird", 75), rate("8 Hour (Full Day)", "Half Booth - On Time", 85),
        rate("8 Hour (Full Day)", "Full Booth - Early Bird", 119), rate("8 Hour (Full Day)", "Full Booth - On Time", 130),
      ] },
      { id: uid(), type: "rates", title: "WALL RATES", note: "Early Bird fee due by [date]. On Time fee due by [date]. 4 Hour: 4 Entries (2 pieces at 24\"Wx50\"L max & 2 smaller pieces) or 2 Entries (1 piece at 48\"Wx50\"L max & 1 piece smaller than 24\"Wx50\"). 8 Hour: same entry options. All payments after these dates are LATE BIRD and require an additional $10 fee.", noteFills: {}, optional: true, items: [
        rate("4 Hour / Canvas Size Entry Options", "Early Bird", 32), rate("4 Hour / Canvas Size Entry Options", "On Time", 38),
        rate("8 Hour / Canvas Size Entry Options", "Early Bird", 42), rate("8 Hour / Canvas Size Entry Options", "On Time", 48),
      ] },
      { id: uid(), type: "fields", title: "ATTACHMENTS", fields: [fld("Attach documents (business license, ID, product photos)", false, "file")] },
      { id: uid(), type: "fields", title: "", fields: [fld("How did you hear about this event?", false, "textarea")] },
      { id: uid(), type: "agreement", title: "AGREEMENT", body: "I/We have read, understood & accepted the terms, conditions, rules & regulations of this event. I/We understand that this contract becomes legally binding upon acceptance by the event host.", checkboxLabel: "I agree to the terms above", signatureLabel: "Authorized Signature (type your full name)", titleLabel: "Title", dateLabel: "Date" },
    ],
    payment: {
      title: "METHOD OF PAYMENT",
      stripeFeeLabel: "Transaction fee",
      stripeFeePercent: 0,
      stripeFeeFlat: 0,
      methods: [
        { id: uid(), label: "Credit / Debit Card (Stripe)", kind: "stripe", detail: "" },
        { id: uid(), label: "Cash App", kind: "cashapp", detail: "$Meta4rikalMindz" },
        { id: uid(), label: "Venmo", kind: "venmo", detail: "@Meta4rikal-Mindz" },
      ],
      feeNotice: "Heads up: if you pay through Stripe, a registration fee and a Stripe transaction fee may apply to your total. Other payment options may have their own fees.",
    },
  };
}


const PERFORMER_TALENTS = ["Solo Music Artist", "Band / Group", "Singer", "Rapper / MC", "Spoken Word / Poet", "DJ", "Dancer / Dance Group", "Model", "Comedian", "Other"];
function performerTemplate() {
  const txt = (title, body) => ({ id: uid(), type: "text", title, body, fills: {} });
  return {
    category: "performer",
    eventTitle: "Your Event Name",
    eventSubtitle: "Music & Performance Registration",
    footerText: "God bless, and see you at the show!",
    terms: { buttonLabel: "Terms & Conditions", title: "Performer Terms & Conditions", body: PERFORMER_TERMS_SAMPLE },
    blocks: [
      { id: uid(), type: "flyer", title: "Event Flyer", images: [] },
      txt("EVENT DETAILS", "This is a family friendly expo / art exhibition featuring local creative artists, crafters, designers, creative small business owners, authors, poets, musicians and more. It is an evening of networking, marketing, promotion and sales of creative products and services, with entertainment, food, drinks and fun.\n\nThis event is produced by [your company] to bring exposure to local talent and creative business owners!\n\nWe expect a large attendance and will advertise in local newspapers and on popular online social/event sites."),
      txt("EVENT LOCATION", "[Venue name]\n[Street address]\n[City, State ZIP]\n\n[Neighborhood description, closest subway/bus lines and parking directions.]"),
      txt("SETUP / BREAKDOWN", "The venue doors open at [time] for artists/performers who need to set up early. The event runs [start time] - [end time]. Performers get 15-30 minutes (depending on set time) to set up before their set and must remove all equipment from the premises by [time]."),
      txt("REGISTRATION / EVENT FEE", "To perform, either bring at least 5 guests who pre-purchase tickets before the day of the event (you perform free), or pay the Performance Fee.\n\nIf you pay the fee and at least 5 guests attend for you, your fee is refunded.\n\nIf you draw more than 10 guests, we pay you 1/2 of the door profits after the 10th."),
      txt("TICKET & PROMO LINKS", "TICKETS: [link]\nFACEBOOK PROMO LINK: [link]\nWEBSITE: [link]\n\nIf you perform, please use these links to draw a crowd."),
      txt("PERFORMER REQUIREMENTS", "Each performer must bring all equipment needed. We provide a stage and a back line. The DJ will have speakers, an amp and a mic for poets. Bands must bring their own mics, amps, tools, extension cords, etc. More information will be sent later as the event gets closer."),
      { id: uid(), type: "fields", title: "PERFORMER APPLICATION", fields: [
        fld("Stage Name / Pseudonym", true), fld("Contact Name", true),
        fld("Talent Category", true, "select", false, PERFORMER_TALENTS), fld("Genre / Style"),
        fld("Group / Band Member Names (tap Add another name)", false, "list"),
        fld("Phone", true, "phone"), fld("E-mail", true, "email"),
        fld("City", false, "text", true), fld("State", false, "text", true),
        fld("Website / Social Media Names"), fld("Links to Music or Video Samples", false, "textarea"),
        fld("Short Bio", false, "textarea"),
        fld("Set Length Requested", false, "select", false, ["10 minutes", "15 minutes", "20 minutes", "30 minutes", "45 minutes", "Other (tell us below)"]),
        fld("Equipment You Will Bring", false, "textarea"), fld("Special Technical Needs", false, "textarea"),
        fld("How will you meet the performing requirement?", true, "select", false, ["I will bring at least 5 guests with pre-purchased tickets (perform free)", "I will pay the Performance Fee"]),
      ] },
      { id: uid(), type: "rates", title: "PERFORMANCE FEE", note: "Only if you are paying the fee instead of bringing 5 guests.", noteFills: {}, optional: true, items: [rate("", "Performance Fee (refunded if 5+ guests attend)", 30)] },
      { id: uid(), type: "fields", title: "ATTACHMENTS", fields: [fld("Attach photos, press kit or music/video samples", false, "file")] },
      { id: uid(), type: "fields", title: "", fields: [fld("How did you hear about this event?", false, "textarea")] },
      { id: uid(), type: "agreement", title: "AGREEMENT", body: "I have read, understood & accepted the terms, conditions, rules & regulations of this event. I understand that I must bring all equipment I need and remove it by the posted time.", checkboxLabel: "I agree to the terms above", signatureLabel: "Signature (type your full name)", titleLabel: "Title / Group Name", dateLabel: "Date" },
    ],
    payment: {
      title: "METHOD OF PAYMENT",
      stripeFeeLabel: "Transaction fee",
      stripeFeePercent: 0,
      stripeFeeFlat: 0,
      methods: [
        { id: uid(), label: "Credit / Debit Card (Stripe)", kind: "stripe", detail: "" },
        { id: uid(), label: "Cash App", kind: "cashapp", detail: "$Meta4rikalMindz" },
        { id: uid(), label: "Venmo", kind: "venmo", detail: "@Meta4rikal-Mindz" },
      ],
      feeNotice: "Heads up: if you pay through Stripe, a registration fee and a Stripe transaction fee may apply to your total. Other payment options may have their own fees.",
    },
  };
}

const SEED_BODIES = {
  "EVENT DETAILS": "This is a family friendly expo / art exhibition featuring local creative artists, crafters, designers, creative small business owners, authors, poets, musicians and more. It is an evening of networking, marketing, promotion and sales of creative products and services, with entertainment, food, drinks and fun.\n\nThis event is produced by [your company] to bring exposure to local talent and creative business owners!\n\nWe expect a large attendance and will advertise in local newspapers and on popular online social/event sites.",
  "EVENT LOCATION": "[Venue name]\n[Street address]\n[City, State ZIP]\n\n[Neighborhood description, closest subway/bus lines and parking directions.]",
  "SETUP / BREAKDOWN": "The venue doors open at [time] for artists/performers who need to set up early. The event runs [start time] - [end time]. Performers get 15-30 minutes (depending on set time) to set up before their set and must remove all equipment from the premises by [time].",
  "REGISTRATION / EVENT FEE": "To perform, either bring at least 5 guests who pre-purchase tickets before the day of the event (you perform free), or pay the Performance Fee.\n\nIf you pay the fee and at least 5 guests attend for you, your fee is refunded.\n\nIf you draw more than 10 guests, we pay you 1/2 of the door profits after the 10th.",
  "TICKET & PROMO LINKS": "TICKETS: [link]\nFACEBOOK PROMO LINK: [link]\nWEBSITE: [link]\n\nIf you perform, please use these links to draw a crowd.",
  "PERFORMER REQUIREMENTS": "Each performer must bring all equipment needed. We provide a stage and a back line. The DJ will have speakers, an amp and a mic for poets. Bands must bring their own mics, amps, tools, extension cords, etc. More information will be sent later as the event gets closer."
};
const SEED_NOTES = {
  "TABLE/BOOTH RATES": "Early Bird fee due by [date]. On Time fee due by [date]. (Sample prices: edit them here.)",
  "WALL RATES": "Early Bird fee due by [date]. On Time fee due by [date]. 4 Hour: 4 Entries (2 pieces at 24\"Wx50\"L max & 2 smaller pieces) or 2 Entries (1 piece at 48\"Wx50\"L max & 1 piece smaller than 24\"Wx50\"). 8 Hour: same entry options. All payments after these dates are LATE BIRD and require an additional $10 fee. (Sample prices: edit them here.)",
  "PERFORMANCE FEE": "Only if you are paying the fee instead of bringing 5 guests. (Sample price: edit it here.)"
};

const PERFORMER_TERMS_SAMPLE = "PERFORMERS:\n\nEach Performer must bring all equipment as needed. This will be an acoustic/open mic and mildly amped audio show with a DJ. This will be a more personal style of performing for the Poets & Entertainers chosen to perform. Please see the\"REGISTRATION/EVENT FEE\" section for your requirements to perform. Other information will be sent to you later in a separate email as the event develops.\n\nREGISTRATION/EVENT FEE:\n\nPerformers: The requirement to perform at this event is either pay a $25 event fee or have at least 5 guests who pre-purchased tickets before the day of the event, (i.e. Performer sells tickets from our ticket link to at least 5 people who pre-purchase tickets before the day of the show (or cut-off date) or the Performer can pay $25 before cut-off date.\n\nTicket links will be available online soon and will be given to you in a separate email.\n\nDISCLAIMER:\n\nYou will be held responsible for all conditions regarding your personal property and merchandise. Meta4rikal Mindz, nor any of its colleagues, employees, business owners/partners or sponsors will be held accountable for any of your personal property, business practices, merchandise, etc. in any way (e.g. theft, damages, profit loss, etc.).\n\nAny property damages caused by you (the Vendor or Performer) will also not be a liability or the responsibility of Meta4rikal Mindz, nor any of its colleagues, employees, business owners/partners or sponsors. You, the Vendor or Performer will be held responsible (or even fined by the Property Owner and/or the Event Organizer for any damages you cause) for the space allotted (and/or for any damages that you cause anywhere in the building) during this event until 11:30PM (and/or until 6:30PM for Day Time Vendors) or until you remove all of your personal property and exit the venue's property (all Vendors).\n\nConsider this event as a privileged opportunity produced out of love to see you fully benefit from it. However, we cannot guarantee any certain results or be held accountable for your personal experience. Please treat everything as if it was your very own and everyone with the utmost respect....and lets all have an awesome and successful expo/trade show/art exhibit/network event!";

// [Bracketed] words in a text become blanks Jay fills in (faint hint, Admin only)
const TOKEN_RE = /\[[^\]\n]+\]/g;
const tokensOf = (s) => String(s || "").match(TOKEN_RE) || [];

function Blanks({ text, fills, onChange }) {
  const toks = tokensOf(text);
  if (!toks.length) return null;
  const f = fills || {};
  const empty = toks.filter((tk, i) => !f[`${i}:${tk}`]).length;
  return (
    <div style={{ background: "#faf5ff", border: "1px dashed #c4a1d6", borderRadius: 8, padding: 10, marginBottom: 10 }}>
      <div style={{ fontSize: 12, fontWeight: "bold", color: PURPLE, marginBottom: 6 }}>✏️ Fill in the blanks. The faint text shows what goes there (only you see it){empty > 0 ? ` · ${empty} still empty` : " · all filled ✓"}</div>
      {toks.map((tk, i) => {
        const key = `${i}:${tk}`;
        const common = { style: { ...inp, marginBottom: 6 }, placeholder: tk, value: f[key] || "", onChange: (e) => onChange({ ...f, [key]: e.target.value }) };
        return tk.length > 32 ? <textarea key={key} {...common} /> : <input key={key} {...common} />;
      })}
    </div>
  );
}

// Opening an older form: put the regular wording back as real text, and make sure the Terms card is filled in
function migrateForm(f) {
  const cfg = { ...(f.config || {}) };
  const isPerf = cfg.category === "performer";
  const cleanNote = (s) => String(s || "").replace(/\s*\(Sample prices?: edit (?:them|it) here\.\)/g, "");
  const blocks = (cfg.blocks || []).map((b) => {
    if (b.type === "text" && SEED_BODIES[b.title]) {
      const { hint, ...rest } = b;
      if (!b.body && hint === SEED_BODIES[b.title]) return { ...rest, body: SEED_BODIES[b.title], fills: b.fills || {} };
      return { ...rest, fills: b.fills || {} };
    }
    if (b.type === "rates" && SEED_NOTES[b.title]) {
      const { noteHint, ...rest } = b;
      if (!b.note && noteHint === SEED_NOTES[b.title]) return { ...rest, note: cleanNote(SEED_NOTES[b.title]), noteFills: b.noteFills || {} };
      if (b.note === SEED_NOTES[b.title]) return { ...rest, note: cleanNote(b.note), noteFills: b.noteFills || {} };
      return { ...rest, noteFills: b.noteFills || {} };
    }
    return b;
  });
  const sample = isPerf ? PERFORMER_TERMS_SAMPLE : VENDOR_TERMS_SAMPLE;
  const OLD = ["Paste your full Music & Performance Terms & Conditions here.", "Paste your full Vendor Terms & Conditions here."];
  let terms = cfg.terms;
  if (!terms) terms = { buttonLabel: "Terms & Conditions", title: isPerf ? "Performer Terms & Conditions" : "Vendor Terms & Conditions", body: sample };
  else if (!terms.body || OLD.includes(terms.body)) { const { hint, ...rest } = terms; terms = { ...rest, body: sample }; }
  return { ...f, config: { ...cfg, blocks, terms } };
}

const Row = ({ children }) => <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>{children}</div>;

function Controls({ i, len, onMove, onDelete }) {
  return (
    <span style={{ display: "inline-flex", gap: 4 }}>
      <button type="button" style={mini} disabled={i === 0} onClick={() => onMove(-1)}>↑</button>
      <button type="button" style={mini} disabled={i === len - 1} onClick={() => onMove(1)}>↓</button>
      <button type="button" style={{ ...mini, color: "#b91c1c" }} onClick={onDelete}>✕</button>
    </span>
  );
}

function BlockEditor({ block, onChange, setMsg }) {
  const set = (patch) => onChange({ ...block, ...patch });
  const [uploading, setUploading] = useState(false);

  const uploadFlyer = async (file) => {
    if (!file) return;
    setUploading(true);
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await supabase.storage.from("event-flyers").upload(path, file, { contentType: file.type });
    if (error) { setMsg("❌ Upload failed: " + error.message); setUploading(false); return; }
    const { data } = supabase.storage.from("event-flyers").getPublicUrl(path);
    set({ images: [...(block.images || []), data.publicUrl] });
    setUploading(false);
  };

  return (
    <div>
      <label style={lbl}>Section title (shown above this part)</label>
      <input style={inp} value={block.title || ""} onChange={(e) => set({ title: e.target.value })} />

      {block.type === "flyer" && (
        <div>
          {(block.images || []).map((url, i) => (
            <Row key={url + i}>
              <img src={url} alt="" style={{ width: 70, height: 70, objectFit: "cover", borderRadius: 8, border: "1px solid #ddd" }} />
              <Controls i={i} len={block.images.length} onMove={(d) => set({ images: move(block.images, i, d) })} onDelete={() => set({ images: block.images.filter((_, k) => k !== i) })} />
            </Row>
          ))}
          <label style={{ ...btn(LIME, "white"), display: "inline-block" }}>
            {uploading ? "Uploading…" : "＋ Upload flyer"}
            <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { uploadFlyer(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
      )}

      {block.type === "text" && (
        <>
          <label style={lbl}>Text (anything in [brackets] becomes a blank to fill in below it)</label>
          <textarea style={{ ...inp, minHeight: 110 }} value={block.body || ""} onChange={(e) => set({ body: e.target.value })} />
          <Blanks text={block.body} fills={block.fills} onChange={(fl) => set({ fills: fl })} />
        </>
      )}

      {block.type === "fields" && (
        <div>
          {(block.fields || []).map((f, i) => (
            <div key={f.id} style={{ background: "#fafafa", border: "1px solid #eee", borderRadius: 8, padding: 8, marginBottom: 8 }}>
              <input style={inp} placeholder="Field name" value={f.label} onChange={(e) => set({ fields: block.fields.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} />
              <Row>
                <select style={{ ...inp, width: "auto", marginBottom: 0 }} value={f.kind} onChange={(e) => set({ fields: block.fields.map((x, k) => (k === i ? { ...x, kind: e.target.value } : x)) })}>
                  <option value="text">Short text</option><option value="textarea">Long text</option><option value="email">Email</option>
                  <option value="phone">Phone</option><option value="date">Date</option><option value="select">Choice list (pick one)</option><option value="list">Add-more list (e.g. member names)</option><option value="file">Attach files</option>
                </select>
                <label style={{ fontSize: 13 }}><input type="checkbox" checked={!!f.required} onChange={(e) => set({ fields: block.fields.map((x, k) => (k === i ? { ...x, required: e.target.checked } : x)) })} /> Required</label>
                <label style={{ fontSize: 13 }}><input type="checkbox" checked={!!f.half} onChange={(e) => set({ fields: block.fields.map((x, k) => (k === i ? { ...x, half: e.target.checked } : x)) })} /> Half width</label>
                <Controls i={i} len={block.fields.length} onMove={(d) => set({ fields: move(block.fields, i, d) })} onDelete={() => set({ fields: block.fields.filter((_, k) => k !== i) })} />
              </Row>
              {f.kind === "select" && (
                <div style={{ marginTop: 8 }}>
                  <label style={lbl}>Choices (one per line)</label>
                  <textarea style={{ ...inp, minHeight: 90 }} value={(f.options || []).join("\n")} onChange={(e) => set({ fields: block.fields.map((x, k) => (k === i ? { ...x, options: e.target.value.split("\n") } : x)) })} />
                </div>
              )}
            </div>
          ))}
          <button type="button" style={btn(LIME)} onClick={() => set({ fields: [...(block.fields || []), fld("New field")] })}>＋ Add field</button>
        </div>
      )}

      {block.type === "rates" && (
        <div>
          <label style={lbl}>Note under the title (dates, rules)</label>
          <textarea style={{ ...inp, minHeight: 70 }} value={block.note || ""} onChange={(e) => set({ note: e.target.value })} />
          <Blanks text={block.note} fills={block.noteFills} onChange={(fl) => set({ noteFills: fl })} />
          <label style={{ fontSize: 13, display: "block", marginBottom: 10 }}><input type="checkbox" checked={!!block.optional} onChange={(e) => set({ optional: e.target.checked })} /> Optional (the person may choose nothing here)</label>
          {(block.items || []).map((it, i) => (
            <div key={it.id} style={{ background: "#fafafa", border: "1px solid #eee", borderRadius: 8, padding: 8, marginBottom: 8 }}>
              <input style={inp} placeholder="Group heading (e.g. 8 Hour (Full Day))" value={it.group || ""} onChange={(e) => set({ items: block.items.map((x, k) => (k === i ? { ...x, group: e.target.value } : x)) })} />
              <input style={inp} placeholder="Option name" value={it.label} onChange={(e) => set({ items: block.items.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} />
              <Row>
                <span style={{ fontWeight: "bold" }}>$</span>
                <input style={{ ...inp, width: 110, marginBottom: 0 }} type="number" min="0" step="0.01" value={it.price} onChange={(e) => set({ items: block.items.map((x, k) => (k === i ? { ...x, price: e.target.value } : x)) })} />
                <input style={{ ...inp, flex: 1, minWidth: 120, marginBottom: 0 }} placeholder="Small note (optional)" value={it.note || ""} onChange={(e) => set({ items: block.items.map((x, k) => (k === i ? { ...x, note: e.target.value } : x)) })} />
                <Controls i={i} len={block.items.length} onMove={(d) => set({ items: move(block.items, i, d) })} onDelete={() => set({ items: block.items.filter((_, k) => k !== i) })} />
              </Row>
            </div>
          ))}
          <button type="button" style={btn(LIME)} onClick={() => set({ items: [...(block.items || []), rate((block.items || []).slice(-1)[0]?.group || "", "New option", 0)] })}>＋ Add price option</button>
        </div>
      )}

      {block.type === "agreement" && (
        <div>
          <label style={lbl}>Agreement text</label>
          <textarea style={{ ...inp, minHeight: 100 }} value={block.body || ""} onChange={(e) => set({ body: e.target.value })} />
          <label style={lbl}>Checkbox wording</label>
          <input style={inp} value={block.checkboxLabel || ""} onChange={(e) => set({ checkboxLabel: e.target.value })} />
          <label style={lbl}>Signature line name</label>
          <input style={inp} value={block.signatureLabel || ""} onChange={(e) => set({ signatureLabel: e.target.value })} />
          <label style={lbl}>Title line name</label>
          <input style={inp} value={block.titleLabel || ""} onChange={(e) => set({ titleLabel: e.target.value })} />
          <label style={lbl}>Date line name</label>
          <input style={inp} value={block.dateLabel || ""} onChange={(e) => set({ dateLabel: e.target.value })} />
        </div>
      )}
    </div>
  );
}

const TYPE_NAMES = { flyer: "🖼️ Flyer pictures", text: "📝 Text", fields: "✍️ Fill-in fields", rates: "💲 Price options", agreement: "📜 Agreement & signature" };

export default function AdminEventRegistrationTab() {
  const [forms, setForms] = useState([]);
  const [epmEvents, setEpmEvents] = useState([]);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [regs, setRegs] = useState([]);
  const [openReg, setOpenReg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const call = async (body) => {
    const r = await fetch("/api/admin-event-registration", { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Something went wrong.");
    return j;
  };
  const load = async () => { try { const j = await call({ action: "list" }); setForms(j.forms || []); } catch (e) { setMsg("❌ " + e.message); } };

  useEffect(() => {
    load();
    supabase.from("epm_events").select("id, event_name, event_date").order("event_date", { ascending: false }).limit(60).then(({ data }) => setEpmEvents(data || []));
  }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 6000); return () => clearTimeout(t); }, [msg]);

  const startNew = (kind) => setEditing({ title: kind === "performer" ? "New Music & Performance Registration" : "New Vendor Registration", is_active: false, epm_event_id: "", config: kind === "performer" ? performerTemplate() : vendorTemplate() });

  const save = async () => {
    setBusy(true);
    try {
      const j = await call({ action: "save", form: editing });
      setEditing(j.form);
      setMsg("✅ Saved.");
      load();
    } catch (e) { setMsg("❌ " + e.message); }
    setBusy(false);
  };

  const remove = async (f) => {
    if (!window.confirm(`Delete "${f.title}" and all of its ${f.registration_count} registrations? This cannot be undone.`)) return;
    try { await call({ action: "delete", id: f.id }); setMsg("✅ Deleted."); load(); } catch (e) { setMsg("❌ " + e.message); }
  };

  const openRegs = async (f) => {
    setViewing(f); setRegs([]); setOpenReg(null);
    try { const j = await call({ action: "registrations", formId: f.id }); setRegs(j.registrations || []); } catch (e) { setMsg("❌ " + e.message); }
  };
  const setStatus = async (r, status) => {
    try { const j = await call({ action: "setStatus", id: r.id, status }); setRegs((list) => list.map((x) => (x.id === r.id ? { ...x, status } : x))); if (status === "paid") setMsg(j.emailed ? "✅ Marked paid. Receipt emailed to the registrant." : "✅ Marked paid. (No email sent. Receipts need RESEND_API_KEY set in Vercel.)"); } catch (e) { setMsg("❌ " + e.message); }
  };

  const cfg = editing?.config || {};
  const setCfg = (patch) => setEditing({ ...editing, config: { ...cfg, ...patch } });
  const setBlock = (i, b) => setCfg({ blocks: cfg.blocks.map((x, k) => (k === i ? b : x)) });
  const addBlock = (type) => {
    const base = { id: uid(), type, title: "" };
    const extra = { flyer: { images: [] }, text: { body: "" }, fields: { fields: [fld("New field")] }, rates: { note: "", items: [rate("", "New option", 0)] }, agreement: { body: "", checkboxLabel: "I agree", signatureLabel: "Authorized Signature", titleLabel: "Title", dateLabel: "Date" } }[type];
    setCfg({ blocks: [...(cfg.blocks || []), { ...base, ...extra }] });
  };
  const pay = cfg.payment || { title: "METHOD OF PAYMENT", methods: [], feeNotice: "" };
  const setPay = (patch) => setCfg({ payment: { ...pay, ...patch } });
  const terms = cfg.terms || {};
  const setTerms = (patch) => setCfg({ terms: { ...terms, ...patch } });

  const exportCsv = () => {
    const blocks = viewing.config?.blocks || [];
    const cols = [];
    for (const b of blocks) {
      for (const f of b.fields || []) if (f.kind !== "file") cols.push({ key: f.id, label: f.label });
      if (b.type === "agreement") cols.push({ key: `sig:${b.id}`, label: b.signatureLabel || "Signature" }, { key: `sigtitle:${b.id}`, label: b.titleLabel || "Title" }, { key: `sigdate:${b.id}`, label: b.dateLabel || "Date" }, { key: `agree:${b.id}`, label: "Agreed to terms" });
    }
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Date", "Account name", "Account email", "Status", "Payment method", "Subtotal", "Card fee", "Total", "Chosen options", ...cols.map((c) => c.label), "Attachments (links expire in 1 hour)"];
    const rows = regs.map((r) => {
      const ans = r.answers || {};
      return [
        new Date(r.created_at).toLocaleString(), r.account_name, r.account_email, r.status, r.payment_method || "",
        ((r.total_cents || 0) / 100).toFixed(2), ((r.fee_cents || 0) / 100).toFixed(2), (((r.total_cents || 0) + (r.fee_cents || 0)) / 100).toFixed(2),
        (r.selections || []).map((s) => `${s.group ? s.group + " - " : ""}${s.label} x${s.qty} ($${(s.price * s.qty).toFixed(2)})`).join("; "),
        ...cols.map((c) => { const v = ans[c.key]; return v === true ? "Yes" : Array.isArray(v) ? v.join("; ") : v ?? ""; }),
        (r.attachments || []).map((x) => `${x.name}${x.url ? " " + x.url : ""}`).join(" | "),
      ].map(q).join(",");
    });
    const csv = "\ufeff" + [head.map(q).join(","), ...rows].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(viewing.title || "registrations").replace(/[^a-z0-9]+/gi, "-")}-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  };

  // ───────── Registrations list ─────────
  if (viewing) {
    const blocks = viewing.config?.blocks || [];
    const labelFor = (key) => {
      for (const b of blocks) {
        for (const f of b.fields || []) if (f.id === key) return f.label;
        if (key === `sig:${b.id}`) return b.signatureLabel || "Signature";
        if (key === `sigtitle:${b.id}`) return b.titleLabel || "Title";
        if (key === `sigdate:${b.id}`) return b.dateLabel || "Date";
        if (key === `agree:${b.id}`) return "Agreed";
      }
      return key;
    };
    return (
      <div>
        <button style={mini} onClick={() => setViewing(null)}>← Back</button>
        <h3 style={{ margin: "12px 0" }}>Registrations: {viewing.title} ({regs.length})</h3>
        <Row><button style={btn(LIME)} disabled={!regs.length} onClick={exportCsv}>⬇ Download spreadsheet (CSV)</button></Row>
        {msg && <p style={{ background: "#f3f4f6", padding: 10, borderRadius: 8 }}>{msg}</p>}
        {regs.length === 0 && <p style={{ color: "#888" }}>No registrations yet.</p>}
        {regs.map((r) => (
          <div key={r.id} style={card}>
            <div onClick={() => setOpenReg(openReg === r.id ? null : r.id)} style={{ cursor: "pointer" }}>
              <strong>{r.account_name || r.account_email || "Unknown"}</strong>
              <div style={{ fontSize: 13, color: "#666" }}>{r.account_email} · {new Date(r.created_at).toLocaleDateString()} · {money(r.total_cents)} · {r.payment_method || "no payment"}</div>
              <span style={{ fontSize: 12, fontWeight: "bold", color: r.status === "paid" ? "#15803d" : r.status === "cancelled" ? "#b91c1c" : "#b45309" }}>{r.status.toUpperCase()}</span> <span style={{ fontSize: 12, color: "#888" }}>{openReg === r.id ? "▲ hide" : "▼ details"}</span>
            </div>
            {openReg === r.id && (
              <div style={{ marginTop: 10, fontSize: 14 }}>
                {Object.entries(r.answers || {}).map(([k, v]) => <div key={k} style={{ marginBottom: 4 }}><strong>{labelFor(k)}:</strong> {v === true ? "Yes" : Array.isArray(v) ? v.join(", ") : String(v)}</div>)}
                {(r.selections || []).length > 0 && (
                  <div style={{ marginTop: 8 }}><strong>Chosen:</strong>
                    {r.selections.map((s) => <div key={s.id}>• {s.group ? s.group + " - " : ""}{s.label} × {s.qty} = ${(s.price * s.qty).toFixed(2)}</div>)}
                  </div>
                )}
                {(r.attachments || []).length > 0 && (
                  <div style={{ marginTop: 8 }}><strong>Attachments:</strong>
                    {r.attachments.map((a, i) => <div key={i}>{a.url ? <a href={a.url} target="_blank" rel="noreferrer" style={{ color: PURPLE, fontWeight: "bold" }}>📎 {a.name}</a> : a.name}</div>)}
                  </div>
                )}
                <Row>
                  <button style={btn("#15803d")} onClick={() => setStatus(r, "paid")}>Mark paid</button>
                  <button style={btn("#b45309")} onClick={() => setStatus(r, "submitted")}>Mark pending</button>
                  <button style={btn("#b91c1c")} onClick={() => setStatus(r, "cancelled")}>Cancel</button>
                </Row>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  // ───────── Form editor ─────────
  if (editing) {
    return (
      <div>
        <Row>
          <button style={mini} onClick={() => setEditing(null)}>← Back to list</button>
          {editing.id && <a href={`/event-registration?form=${editing.id}`} target="_blank" rel="noreferrer" style={{ ...mini, textDecoration: "none", color: "#111" }}>👁️ Preview page</a>}
        </Row>
        {msg && <p style={{ background: "#f3f4f6", padding: 10, borderRadius: 8 }}>{msg}</p>}

        <div style={card}>
          <label style={lbl}>Form name (for your list only)</label>
          <input style={inp} value={editing.title || ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
          <label style={lbl}>Linked EPM Event (optional)</label>
          <select style={inp} value={editing.epm_event_id || ""} onChange={(e) => setEditing({ ...editing, epm_event_id: e.target.value })}>
            <option value="">None</option>
            {epmEvents.map((ev) => <option key={ev.id} value={ev.id}>{ev.event_name} ({ev.event_date})</option>)}
          </select>
          <label style={lbl}>Registration type (decides which Home button opens it)</label>
          <select style={inp} value={cfg.category || "vendor"} onChange={(e) => setCfg({ category: e.target.value })}>
            <option value="vendor">⭐ Vendor Registration</option>
            <option value="performer">🎭 Music & Performance Registration</option>
          </select>
          <label style={{ fontSize: 14, fontWeight: "bold" }}>
            <input type="checkbox" checked={!!editing.is_active} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} /> Open for registration (shows the ⭐ button on Home)
          </label>
        </div>

        <div style={card}>
          <h4 style={{ margin: "0 0 8px" }}>Top of the page</h4>
          <label style={lbl}>Event title</label>
          <input style={inp} value={cfg.eventTitle || ""} onChange={(e) => setCfg({ eventTitle: e.target.value })} />
          <label style={lbl}>Subtitle</label>
          <input style={inp} value={cfg.eventSubtitle || ""} onChange={(e) => setCfg({ eventSubtitle: e.target.value })} />
          <label style={lbl}>Closing line at the bottom</label>
          <input style={inp} value={cfg.footerText || ""} onChange={(e) => setCfg({ footerText: e.target.value })} />
        </div>

        {(cfg.blocks || []).map((b, i) => (
          <div key={b.id} style={card}>
            <Row>
              <strong style={{ flex: 1 }}>{TYPE_NAMES[b.type] || b.type}</strong>
              <Controls i={i} len={cfg.blocks.length} onMove={(d) => setCfg({ blocks: move(cfg.blocks, i, d) })} onDelete={() => { if (window.confirm("Remove this whole section?")) setCfg({ blocks: cfg.blocks.filter((_, k) => k !== i) }); }} />
            </Row>
            <BlockEditor block={b} onChange={(nb) => setBlock(i, nb)} setMsg={setMsg} />
          </div>
        ))}

        <div style={card}>
          <strong>Add a section</strong>
          <Row>{Object.keys(TYPE_NAMES).map((t) => <button key={t} type="button" style={btn(LIME)} onClick={() => addBlock(t)}>{TYPE_NAMES[t]}</button>)}</Row>
        </div>

        <div style={card}>
          <h4 style={{ margin: "0 0 4px" }}>📜 Terms & Conditions (opens from a button on the page)</h4>
          <p style={{ margin: "0 0 8px", fontSize: 12, color: "#777" }}>Leave the text empty to hide the button.</p>
          <label style={lbl}>Button wording</label>
          <input style={inp} value={terms.buttonLabel || ""} onChange={(e) => setTerms({ buttonLabel: e.target.value })} />
          <label style={lbl}>Window title</label>
          <input style={inp} value={terms.title || ""} onChange={(e) => setTerms({ title: e.target.value })} />
          <label style={lbl}>Full terms text</label>
          <textarea style={{ ...inp, minHeight: 220 }} placeholder={terms.hint || ""} value={terms.body || ""} onChange={(e) => setTerms({ body: e.target.value })} />
          <button type="button" style={btn(LIME)} onClick={() => { const perf = cfg.category === "performer"; if (!terms.body || window.confirm("Replace the current terms text with the sample terms?")) setTerms({ body: perf ? PERFORMER_TERMS_SAMPLE : VENDOR_TERMS_SAMPLE, title: terms.title || (perf ? "Performer Terms & Conditions" : "Vendor Terms & Conditions"), buttonLabel: terms.buttonLabel || "Terms & Conditions" }); }}>{cfg.category === "performer" ? "↧ Fill with the sample Performer terms" : "↧ Fill with the sample Vendor terms"}</button>
        </div>

        <div style={card}>
          <h4 style={{ margin: "0 0 8px" }}>Payment options (shown under the contract)</h4>
          <label style={lbl}>Section title</label>
          <input style={inp} value={pay.title || ""} onChange={(e) => setPay({ title: e.target.value })} />
          {(pay.methods || []).map((m, i) => (
            <div key={m.id} style={{ background: "#fafafa", border: "1px solid #eee", borderRadius: 8, padding: 8, marginBottom: 8 }}>
              <input style={inp} placeholder="Name shown (e.g. Cash App)" value={m.label} onChange={(e) => setPay({ methods: pay.methods.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} />
              <Row>
                <select style={{ ...inp, width: "auto", marginBottom: 0 }} value={m.kind} onChange={(e) => setPay({ methods: pay.methods.map((x, k) => (k === i ? { ...x, kind: e.target.value } : x)) })}>
                  <option value="stripe">Stripe card checkout</option><option value="cashapp">Cash App</option><option value="venmo">Venmo</option><option value="other">Other (instructions)</option>
                </select>
                <Controls i={i} len={pay.methods.length} onMove={(d) => setPay({ methods: move(pay.methods, i, d) })} onDelete={() => setPay({ methods: pay.methods.filter((_, k) => k !== i) })} />
              </Row>
              {m.kind !== "stripe" && <input style={{ ...inp, marginTop: 6 }} placeholder={m.kind === "other" ? "Instructions the person will see" : "Handle (e.g. $YourCashApp or @YourVenmo)"} value={m.detail || ""} onChange={(e) => setPay({ methods: pay.methods.map((x, k) => (k === i ? { ...x, detail: e.target.value } : x)) })} />}
            </div>
          ))}
          <button type="button" style={btn(LIME)} onClick={() => setPay({ methods: [...(pay.methods || []), { id: uid(), label: "New option", kind: "other", detail: "" }] })}>＋ Add payment option</button>
          <label style={{ ...lbl, marginTop: 12 }}>ⓘ Fee notice (the caution about Stripe and registration fees)</label>
          <textarea style={{ ...inp, minHeight: 80 }} value={pay.feeNotice || ""} onChange={(e) => setPay({ feeNotice: e.target.value })} />
          <label style={{ ...lbl, marginTop: 8 }}>Card (Stripe) fee: added to the total ONLY when the person pays by card. Leave both at 0 for no fee.</label>
          <input style={inp} placeholder="Fee line name on the receipt" value={pay.stripeFeeLabel || ""} onChange={(e) => setPay({ stripeFeeLabel: e.target.value })} />
          <Row>
            <input style={{ ...inp, width: 110, marginBottom: 0 }} type="number" min="0" step="0.01" value={pay.stripeFeePercent ?? 0} onChange={(e) => setPay({ stripeFeePercent: e.target.value })} /><span>% of the total</span>
            <span>+ $</span><input style={{ ...inp, width: 110, marginBottom: 0 }} type="number" min="0" step="0.01" value={pay.stripeFeeFlat ?? 0} onChange={(e) => setPay({ stripeFeeFlat: e.target.value })} /><span>flat</span>
          </Row>
        </div>

        <button style={{ ...btn(), width: "100%", padding: 14, fontSize: 15 }} disabled={busy} onClick={save}>{busy ? "Saving…" : "💾 Save form"}</button>
      </div>
    );
  }

  // ───────── Forms list ─────────
  return (
    <div>
      <h3 style={{ margin: "0 0 6px" }}>⭐ Event Registration</h3>
      <p style={{ color: "#666", fontSize: 14, marginTop: 0 }}>Build the registration page for an EPM Event. When a form is open, the ⭐ button shows on Home.</p>
      {msg && <p style={{ background: "#f3f4f6", padding: 10, borderRadius: 8 }}>{msg}</p>}
      <Row><button style={btn()} onClick={() => startNew("vendor")}>＋ ⭐ Vendor form</button><button style={btn()} onClick={() => startNew("performer")}>＋ 🎭 Music & Performance form</button></Row>
      <div style={{ marginTop: 14 }}>
        {forms.length === 0 && <p style={{ color: "#888" }}>No forms yet.</p>}
        {forms.map((f) => (
          <div key={f.id} style={card}>
            <strong>{f.config?.category === "performer" ? "🎭" : "⭐"} {f.title}</strong> <span style={{ fontSize: 12, fontWeight: "bold", color: f.is_active ? "#15803d" : "#888" }}>{f.is_active ? "● OPEN" : "○ closed"}</span>
            <Row>
              <button style={btn()} onClick={() => setEditing(migrateForm(f))}>Edit</button>
              <button style={btn(LIME)} onClick={() => openRegs(f)}>Registrations ({f.registration_count})</button>
              <button style={btn("#b91c1c")} onClick={() => remove(f)}>Delete</button>
            </Row>
          </div>
        ))}
      </div>
    </div>
  );
}
