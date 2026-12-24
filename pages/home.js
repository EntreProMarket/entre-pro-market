// pages/home.js
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/router";
import { supabase } from "../lib/supabaseClient";
import useForceLogoutIfExpired from "../hooks/useForceLogoutIfExpired";
import AnnouncementBanner from "../components/AnnouncementBanner";
import FooterBar from "../components/FooterBar";
import PageFooter from "../components/PageFooter";
import ZoomableLightbox from "../components/ZoomableLightbox";
import LinkedText from "../components/LinkedText";

// Reads a saved date like "2027-12-24" as that exact calendar day (not shifted a day by the time zone).
const dayOf = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(s); };


// Light brick texture behind the empty-space block (picture files live in /public). 0.6 = how much white is laid over the bricks.
const brickBg = (image, fallback) => ({
  backgroundColor: fallback,
  backgroundImage: `linear-gradient(rgba(255,255,255,0.6), rgba(255,255,255,0.6)), url(${image})`,
  backgroundSize: "100% 100%, 760px auto",
  backgroundRepeat: "no-repeat, repeat",
  backgroundPosition: "center, left top",
});

// Even grid: every card in a row is the same height. Each picture fills the card from side to side at its own
// proportions (nothing cropped, no bars, no blur) and the white title area stretches to take up the difference.
function ThumbMasonry({ items, renderItem }) {
  const [cols, setCols] = useState(2);
  useEffect(() => {
    const update = () => { const w = window.innerWidth; setCols(w >= 1000 ? 4 : w >= 600 ? 3 : 2); };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return (
    <>
      <style>{`
        .adfill { container-type: size; }
        .adfill .adlabel { display: none; height: 100%; box-sizing: border-box; align-items: center; justify-content: center; text-align: center; padding: 8px; font-size: 12px; font-weight: bold; line-height: 1.3; opacity: 0.85; }
        .adfill .adlabel span { background: rgba(255,255,255,0.85); padding: 6px 12px; border-radius: 20px; }
        @container (min-height: 70px) { .adfill .adlabel { display: flex; } }
      `}</style>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 14 }}>
        {items.map((it) => renderItem(it))}
      </div>
    </>
  );
}

function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}
function linkify(text) {
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, i) => {
    if (part.match(urlRegex)) {
      const href = part.startsWith("http") ? part : `https://${part}`;
      return <a key={i} href={href} target="_blank" rel="noreferrer" style={{ color: "#701890", fontWeight: "bold", textDecoration: "underline" }}>{part}</a>;
    }
    return part;
  });
}
function parsePos(url) {
  if (!url) return { src: url, position: { x: 50, y: 50 }, zoom: 1 };
  const [base, frag] = url.split("#pos=");
  if (!frag) return { src: base, position: { x: 50, y: 50 }, zoom: 1 };
  const [x, y, z] = frag.split(",").map(Number);
  return { src: base, position: { x: isNaN(x) ? 50 : x, y: isNaN(y) ? 50 : y }, zoom: isNaN(z) || z < 1 ? 1 : z };
}
const COVER_ASPECT_RATIO = "8 / 5";

// Gold star with a very thin red border (used on the Vendor Registration button and the Become a Vendor button)
const starPts = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const ang = (Math.PI / 5) * i - Math.PI / 2; const rad = i % 2 ? r : R; return `${(cx + rad * Math.cos(ang)).toFixed(2)},${(cy + rad * Math.sin(ang)).toFixed(2)}`; }).join(" ");
function StarIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ display: "block" }}>
      <polygon points={starPts(50, 53, 46, 19)} fill="#FFD43B" stroke="#E11D2E" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
// Saved for later: the 🖍 crayon icon. Mirror it by giving its span className="reg-flip" (the CSS is kept in the style block).
const CRAYON_ICON = "🖍️";
let epmWantRegScroll = false;

export default function HomePage() {
  useForceLogoutIfExpired();
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [featuredVendors, setFeaturedVendors] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [newsArticles, setNewsArticles] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [flyerFullscreen, setFlyerFullscreen] = useState(false);
  const [articleZoomSrc, setArticleZoomSrc] = useState(null);
  // ── EPM Shop badge — only shows when at least one admin-added product is active ──
  const [epmShopHasProducts, setEpmShopHasProducts] = useState(false);
  const [regKinds, setRegKinds] = useState({ vendor: false, performer: false });
  useEffect(() => {
    supabase.from("event_registration_forms").select("id, config").eq("is_active", true).then(({ data }) => {
      const list = data || [];
      setRegKinds({
        vendor: list.some((f) => (f.config?.category || "vendor") === "vendor"),
        performer: list.some((f) => f.config?.category === "performer"),
      });
    });
  }, []);
  // Coming back from a registration page: land on the registration buttons instead of the top of Home
  useEffect(() => {
    let flag = false;
    try { flag = window.sessionStorage.getItem("epmScrollTo") === "reg-buttons"; window.sessionStorage.removeItem("epmScrollTo"); } catch (e) {}
    epmWantRegScroll = flag || window.location.hash === "#reg-buttons";
  }, []);
  useEffect(() => {
    if (!epmWantRegScroll || !(regKinds.vendor || regKinds.performer)) return;
    let stopped = false;
    const stop = () => { stopped = true; };
    const go = () => { if (stopped) return; const el = document.getElementById("reg-buttons"); if (el) el.scrollIntoView({ block: "center" }); };
    ["touchstart", "wheel", "mousedown", "keydown"].forEach((ev) => window.addEventListener(ev, stop, { passive: true }));
    go();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(go) : null;
    if (ro) ro.observe(document.body);
    const done = setTimeout(() => { stopped = true; epmWantRegScroll = false; if (ro) ro.disconnect(); }, 6000);
    return () => { clearTimeout(done); if (ro) ro.disconnect(); ["touchstart", "wheel", "mousedown", "keydown"].forEach((ev) => window.removeEventListener(ev, stop)); };
  }, [regKinds]);

  useEffect(() => {
    const load = async () => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      if (!user) { router.replace("/"); return; }
      const { data: profileData } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      setProfile(profileData);
      const { data: vendors } = await supabase.from("profiles").select("*").eq("role", "vendor").eq("account_type", "featured").not("business_name", "is", null);
      if (vendors?.length) setFeaturedVendors([...vendors].sort(() => Math.random() - 0.5).slice(0, 6));

      const now = new Date();
      const todayStr = now.toISOString().split("T")[0];

      const { data: eliteData } = await supabase.from("organizer_events").select("*, organizer:organizer_id(organizer_name, handle, logo_url, account_type)").gte("event_date", todayStr).order("event_date", { ascending: true }).limit(20);
      const eliteOnly = (eliteData || []).filter(e => e.organizer?.account_type === "elite").map(e => ({ ...e, _source: "elite" }));

      const { data: epmData } = await supabase.from("epm_events").select("*").gte("event_date", todayStr).order("event_date", { ascending: true }).limit(20);
      const epmOnly = (epmData || []).map(e => ({ ...e, _source: "epm" }));

      const combined = [...eliteOnly, ...epmOnly].sort((a, b) => {
        if (!a.event_date) return 1;
        if (!b.event_date) return -1;
        return new Date(a.event_date) - new Date(b.event_date);
      });
      // Pinned EPM Events: the first 4 upcoming events in the admin's chosen order stay at the top;
      // everything after them stays in date order.
      const { data: eventAdmins } = await supabase.from("profiles").select("event_order").eq("is_admin", true);
      const eventOrderIds = [];
      (eventAdmins || []).forEach(a => (a.event_order || []).forEach(id => { if (!eventOrderIds.includes(id)) eventOrderIds.push(id); }));
      const epmById = new Map(epmOnly.map(e => [e.id, e]));
      const pinnedEvents = eventOrderIds.map(id => epmById.get(id)).filter(Boolean).slice(0, 4);
      const pinnedEventIds = new Set(pinnedEvents.map(e => e.id));
      setUpcomingEvents([...pinnedEvents, ...combined.filter(e => !pinnedEventIds.has(e.id))]);

      const { data: newsData } = await supabase.from("community_news").select("*").eq("published", true).order("created_at", { ascending: false }).limit(12);
      let newsList = newsData || [];
      // Pinned Community News: the first 4 published articles in the admin's chosen order
      // stay at the top; everything after them stays newest-first.
      const { data: newsAdmins } = await supabase.from("profiles").select("news_order").eq("is_admin", true);
      const newsOrderIds = [];
      (newsAdmins || []).forEach(a => (a.news_order || []).forEach(id => { if (!newsOrderIds.includes(id)) newsOrderIds.push(id); }));
      if (newsOrderIds.length > 0) {
        const { data: orderedRows } = await supabase.from("community_news").select("*").eq("published", true).in("id", newsOrderIds.slice(0, 30));
        const byId = new Map([...(orderedRows || []), ...newsList].map(a => [a.id, a]));
        const pinned = newsOrderIds.map(id => byId.get(id)).filter(a => a && (orderedRows || []).some(r => r.id === a.id)).slice(0, 4);
        const pinnedIds = new Set(pinned.map(a => a.id));
        newsList = [...pinned, ...newsList.filter(a => !pinnedIds.has(a.id))].slice(0, 12);
      }
      setNewsArticles(newsList);

      const { data: adminProfiles } = await supabase.from("profiles").select("id").eq("is_admin", true);
      const adminIds = (adminProfiles || []).map(a => a.id);
      if (adminIds.length > 0) {
        const { count } = await supabase.from("vendor_products").select("*", { count: "exact", head: true }).in("vendor_id", adminIds).eq("is_active", true);
        setEpmShopHasProducts((count || 0) > 0);
      }

      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>Loading...</div>;

  // Homepage cards: the whole picture at its own proportions (never cropped, no bars) + the title
  // (and the category for events). Tapping a card opens the full details.
  const thumbImg = { width: "100%", height: "auto", display: "block" };
  const thumbNone = { width: "100%", aspectRatio: "4 / 5", backgroundColor: "#f5f5f5", display: "flex", alignItems: "center", justifyContent: "center", color: "#bbb", fontSize: 13 };
  const thumbTitle = { margin: 0, fontSize: 14, lineHeight: 1.3 };
  const renderEventCard = (it) => {
    const event = it.event;
    return (
      <div key={it.id} className="thumb-card" onClick={() => { setSelectedEvent(event); setFlyerFullscreen(false); }}>
        <div style={{ position: "relative" }}>
          {event._source === "epm" && <div style={{ position: "absolute", top: 8, left: 8, backgroundColor: "#111", color: "white", fontSize: 10, fontWeight: "bold", padding: "3px 8px", borderRadius: 10, zIndex: 1 }}>🏢 EPM</div>}
          {it.src ? <img src={it.src} alt={event.event_name} style={thumbImg} /> : <div style={thumbNone}>No Flyer</div>}
        </div>
        <div style={{ padding: "10px 12px", flex: "0 0 auto" }}>
          <h3 style={thumbTitle}>{event.event_name}</h3>
          {event.category && <p style={{ margin: "4px 0 0", fontSize: 11, fontWeight: "bold", color: "#8a9a10" }}>{event.category}</p>}
        </div>
        <div className="adfill" style={{ flex: 1, minHeight: 0, ...brickBg("/brick-purple.jpg", "#f3e8ff"), color: "#701890" }}>
          <div className="adlabel"><span>📢 Ad space available</span></div>
        </div>
      </div>
    );
  };
  const renderNewsCard = (it) => {
    const article = it.article;
    return (
      <div key={it.id} className="thumb-card" onClick={() => setSelectedArticle(article)}>
        {it.src ? <img src={it.src} alt={article.title} style={thumbImg} /> : <div style={thumbNone}>📰</div>}
        <div style={{ padding: "10px 12px", flex: "0 0 auto" }}>
          <h3 style={thumbTitle}>{article.title}</h3>
        </div>
        <div className="adfill" style={{ flex: 1, minHeight: 0, ...brickBg("/brick-lime.jpg", "#f4f8dc"), color: "#5f6b0c" }}>
          <div className="adlabel"><span>📢 Ad space available</span></div>
        </div>
      </div>
    );
  };

  const visibleEvents = upcomingEvents.slice(0, 6);

  return (
    <div className="home-shell" style={{ fontFamily: "sans-serif" }}>
      {/* ── Page always fills at least the full screen height, so PageFooter's
           purple bar is pushed flush to the true bottom with no gap — the
           same fix already used on epm-shop.js. Without this, a short page
           (few events/news items) leaves visible white space below the
           footer before the screen ends. ── */}
      <style>{`
        .home-shell { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; }
        .home-shell-main { flex: 1 0 auto; width: 100%; }
        /* EPM Shop badge: far right on phones, centered on iPads / tablets / desktops */
        /* Homepage thumbnails: every card the same size — 2 per row on phones, 3 on tablets, 4 on iPad landscape / desktop */
        .home-nav-btns { display: flex; flex-direction: column; gap: 10px; }
        @media (min-width: 700px) { .home-nav-btns { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 12px; } }
        .thumb-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
        @media (min-width: 600px) { .thumb-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; } }
        @media (min-width: 1000px) { .thumb-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; } }
        .thumb-card { border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; cursor: pointer; background: white; box-sizing: border-box; min-width: 0;  display:flex; flex-direction:column; height:100%;}
        .epm-badge-row { display: flex; justify-content: flex-end; margin-bottom: 10px; padding: 8px 6px; }
        @media (min-width: 700px) { .epm-badge-row { justify-content: center; } }
        /* about 1/2 inch of space above and below each round-button row */
        .epm-badge-row.gap-half { padding-top: 48px; padding-bottom: 48px; margin-bottom: 0; }
        .epm-badge-btn { animation: epmGlow 3.4s ease-in-out infinite; }
        .epm-badge-btn { width: 84px !important; height: 84px !important; }
        .epm-badge-btn > span:first-child { font-size: 17px !important; }
        .epm-badge-btn > span:last-child { font-size: 11px !important; }
        @media (min-width: 700px) { .epm-badge-btn { width: 112px !important; height: 112px !important; } .epm-badge-btn > span:first-child { font-size: 23px !important; } .epm-badge-btn > span:last-child { font-size: 14px !important; } }
        @media (min-width: 1100px) { .epm-badge-btn { width: 136px !important; height: 136px !important; } .epm-badge-btn > span:first-child { font-size: 28px !important; } .epm-badge-btn > span:last-child { font-size: 17px !important; } }
        .reg-badge-row { justify-content: space-between; align-items: center; }
        .reg-badge-btn.reg-perf { margin-left: auto; }
        @media (min-width: 700px) { .reg-badge-row { justify-content: center; gap: 56px; } .reg-badge-btn.reg-perf { margin-left: 0; } }
        .reg-badge-btn { display: block; width: 84px; height: 84px; border-radius: 50%; background: linear-gradient(180deg, #701890 0%, #701890 38%, #AABB23 78%, #AABB23 100%); border: 3px solid white; cursor: pointer; padding: 0; animation: epmGlow 3.4s ease-in-out infinite; }
        @media (min-width: 700px) { .reg-badge-btn { width: 112px; height: 112px; } }
        @media (min-width: 1100px) { .reg-badge-btn { width: 136px; height: 136px; } }
        .reg-svg { width: 100%; height: 100%; display: block; }
        .reg-top { font-size: 13px; font-weight: 700; fill: #fff; letter-spacing: 0.3px; }
        .reg-arc { font-family: "Comfortaa", "Quicksand", "Trebuchet MS", sans-serif; font-weight: 300; font-size: 10px; fill: #000; letter-spacing: 0.2px; }
        .reg-flip { display: inline-block; transform: scaleX(-1); }
        @media (prefers-reduced-motion: reduce) { .reg-badge-btn { animation: none; } }
        .section-gap { height: 110px; }
        @media (min-width: 700px) { .section-gap { height: 138px; } }
        @media (min-width: 1100px) { .section-gap { height: 162px; } }
        @keyframes epmGlow {
          0%   { box-shadow: 0 0 5px 1px rgba(170,187,35,0.25), 0 4px 12px rgba(0,0,0,0.2); }
          20%  { box-shadow: 0 0 16px 6px rgba(170,187,35,0.95), 0 0 36px 14px rgba(170,187,35,0.55), 0 4px 12px rgba(0,0,0,0.2); }
          45%  { box-shadow: 0 0 5px 1px rgba(112,24,144,0.25), 0 4px 12px rgba(0,0,0,0.2); }
          70%  { box-shadow: 0 0 16px 6px rgba(165,60,205,0.95), 0 0 36px 14px rgba(112,24,144,0.6), 0 4px 12px rgba(0,0,0,0.2); }
          100% { box-shadow: 0 0 5px 1px rgba(170,187,35,0.25), 0 4px 12px rgba(0,0,0,0.2); }
        }
        @media (prefers-reduced-motion: reduce) { .epm-badge-btn { animation: none; } }
      `}</style>
      <div className="home-shell-main">
    <div style={{ maxWidth: 900, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderBottom: "1px solid #eee", backgroundColor: "white", position: "sticky", top: 0, zIndex: 10 }}>
        <img src="/logo-circle.png" alt="EntreProMarket" style={{ width: 110, height: 110, objectFit: "contain", borderRadius: "50%", flexShrink: 0 }} />
        <div style={{ display: "flex", flex: 1, marginLeft: 24, alignItems: "center", justifyContent: "space-between" }}>
          <div className="home-nav-btns">
            <button onClick={() => router.push("/marketplace")} style={{ padding: "8px 16px", backgroundColor: "#AABB23", color: "white", border: "none", borderRadius: 20, cursor: "pointer", fontWeight: "bold", fontSize: 13 }}><span style={{ filter: "brightness(0)" }}>🛒</span> Marketplace</button>
            {profile?.role === "vendor" && <button onClick={() => router.push("/vendor-dashboard")} style={{ padding: "8px 16px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, cursor: "pointer", fontWeight: "bold", fontSize: 13 }}>📊 Dashboard</button>}
            {profile?.role === "organizer" && <button onClick={() => router.push("/organizer-dashboard")} style={{ padding: "8px 16px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, cursor: "pointer", fontWeight: "bold", fontSize: 13 }}>📊 Dashboard</button>}
            {profile?.is_admin && <button onClick={() => router.push("/admin")} style={{ padding: "8px 16px", backgroundColor: "#111", color: "white", border: "1px solid #701890", borderRadius: 20, cursor: "pointer", fontWeight: "bold", fontSize: 13 }}>🛠️ Admin Panel</button>}
          </div>
          <div style={{ alignSelf: "flex-start" }}>
            <button onClick={async () => { await supabase.auth.signOut(); router.replace("/"); }} style={{ padding: "8px 16px", backgroundColor: "white", color: "#666", border: "1px solid #ddd", borderRadius: 20, cursor: "pointer", fontSize: 13 }}>Log Out</button>
          </div>
        </div>
      </div>

      <div style={{ padding: 20 }}>
        <AnnouncementBanner />

        {profile && !profile.role && !profile.is_admin && (
          <div style={{ backgroundColor: "#f0fdf4", border: "1px solid #86efac", borderRadius: 10, padding: "14px 20px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <p style={{ margin: 0, fontWeight: "bold", color: "#166534", fontSize: 14 }}>👋 Welcome to EntreProMarket!</p>
              <p style={{ margin: 0, fontSize: 12, color: "#555" }}>Join as a Vendor or Organizer to unlock all features.</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => router.push("/vendor-info")} style={{ padding: "8px 14px", backgroundColor: "#AABB23", color: "white", border: "none", borderRadius: 20, fontWeight: "bold", fontSize: 12, cursor: "pointer" }}><span style={{ filter: "brightness(0)" }}>🛒</span> Become a Vendor</button>
              <button onClick={() => router.push("/organizer-info")} style={{ padding: "8px 14px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, fontWeight: "bold", fontSize: 12, cursor: "pointer" }}>🎪 Become an Organizer</button>
            </div>
          </div>
        )}

        <div style={{ background: "linear-gradient(135deg, #701890, #9b2fc4)", borderRadius: 16, padding: "32px 24px", marginBottom: 28, textAlign: "center", color: "white" }}>
          <h1 style={{ margin: "0 0 8px", fontSize: 22 }}>Welcome to Entre PRO Market</h1>
          <p style={{ margin: "0 0 20px", opacity: 0.9, fontSize: 15 }}>Connecting vendors with event organizers</p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button onClick={() => router.push("/marketplace")} style={{ padding: "12px 24px", backgroundColor: "#AABB23", color: "white", border: "none", borderRadius: 8, fontWeight: "bold", cursor: "pointer", fontSize: 14 }}>🔍 Browse Vendors</button>
            <button onClick={() => router.push("/vendor-info")} style={{ padding: "12px 24px", backgroundColor: "white", color: "#701890", border: "none", borderRadius: 8, fontWeight: "bold", cursor: "pointer", fontSize: 14, display: "inline-flex", alignItems: "center", gap: 8 }}><StarIcon size={20} /> Become a Vendor</button>
            <button onClick={() => router.push("/organizer-info")} style={{ padding: "12px 24px", backgroundColor: "rgba(255,255,255,0.2)", color: "white", border: "2px solid rgba(255,255,255,0.5)", borderRadius: 8, fontWeight: "bold", cursor: "pointer", fontSize: 14 }}>🎪 Become an Organizer</button>
          </div>
        </div>

        <div style={{ backgroundColor: "#f9ffe8", border: "1px solid #AABB23", borderRadius: 10, padding: "14px 20px", marginBottom: 28, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <p style={{ margin: 0, fontWeight: "bold", color: "#888B00", fontSize: 14 }}>📢 Advertise on EntreProMarket</p>
            <p style={{ margin: 0, fontSize: 12, color: "#888" }}>Reach thousands of vendors and event organizers</p>
          </div>
          <button onClick={() => router.push("/contact")} style={{ padding: "8px 16px", backgroundColor: "#AABB23", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold", fontSize: 13 }}>Learn More</button>
        </div>

        <div style={{ marginBottom: epmShopHasProducts ? 0 : 32 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>🔥 Featured Vendors</h2>
            <button onClick={() => router.push("/marketplace")} style={{ background: "none", border: "none", color: "#701890", cursor: "pointer", fontWeight: "bold", fontSize: 13 }}>See all →</button>
          </div>
          {featuredVendors.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
              {featuredVendors.map(vendor => (
                <div key={vendor.id} onClick={() => router.push(`/vendor/${vendor.handle}`)} style={{ border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden", cursor: "pointer", backgroundColor: "white", display: "flex", flexDirection: "column" }}>
                  <div style={{ backgroundColor: "white" }}>
                    {vendor.logo_url ? <img src={vendor.logo_url} alt={vendor.business_name} style={{ width: "100%", height: "auto", display: "block" }} /> : <div style={{ width: "100%", height: 120, backgroundColor: "#f5f5f5", display: "flex", alignItems: "center", justifyContent: "center", color: "#bbb", fontSize: 13 }}>No Image</div>}
                  </div>
                  <div style={{ padding: 12 }}>
                    <h3 style={{ margin: "0 0 4px", fontSize: 14 }}>{vendor.business_name}</h3>
                    <p style={{ margin: 0, color: "#888", fontSize: 12 }}>{vendor.category} · {vendor.city}</p>
                  </div>
                  {/* Light lime bricks fill any extra height when neighbors in the row are taller (nothing shows on a one-column phone) */}
                  <div className="adfill" style={{ flex: 1, minHeight: 0, ...brickBg("/brick-lime.jpg", "#f4f8dc"), color: "#5f6b0c" }}>
                    <div className="adlabel"><span>📢 Ad space available</span></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ backgroundColor: "white", border: "1px solid #eee", borderRadius: 10, padding: 24, textAlign: "center", color: "#aaa" }}>
              <p style={{ fontSize: 14, margin: 0 }}>Featured vendors will appear here. 🔥 Coming soon!</p>
            </div>
          )}
        </div>

        <div style={{ marginBottom: regKinds.vendor || regKinds.performer ? 0 : 32 }}>
          {epmShopHasProducts && (
            <div className="epm-badge-row gap-half">
              <button
                className="epm-badge-btn"
                onClick={() => router.push("/epm-shop")}
                title="EPM Shop"
                style={{
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                  width: 64, height: 64, borderRadius: "50%",
                  background: "linear-gradient(135deg, #701890, #AABB23)",
                  color: "white", border: "3px solid white",
                  cursor: "pointer", fontWeight: "bold", lineHeight: 1.1, padding: 0
                }}
              >
                <span style={{ fontSize: 13 }}>EPM</span>
                <span style={{ fontSize: 9 }}>SHOP</span>
              </button>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>👑 Upcoming Events</h2>
            {upcomingEvents.length > 6 && <button onClick={() => router.push("/events")} style={{ background: "none", border: "none", color: "#701890", cursor: "pointer", fontWeight: "bold", fontSize: 13 }}>See all →</button>}
          </div>
          {visibleEvents.length > 0 ? (
            <ThumbMasonry items={visibleEvents.map(event => ({ id: `${event._source}-${event.id}`, src: event.flyer_url ? parsePos(event.flyer_url).src.split("#")[0] : null, event }))} renderItem={renderEventCard} />
          ) : (
            <div style={{ backgroundColor: "white", border: "1px solid #eee", borderRadius: 10, padding: 24, textAlign: "center", color: "#aaa" }}>
              <p style={{ fontSize: 14, margin: 0 }}>Elite Organizer and Entre PRO Market events will appear here. 🎪 Coming soon!</p>
            </div>
          )}
        </div>

        <style>{'@import url("https://fonts.googleapis.com/css2?family=Comfortaa:wght@300;400&display=swap");'}</style>
        {regKinds.vendor || regKinds.performer ? (
          <div className="epm-badge-row gap-half reg-badge-row" id="reg-buttons">
            {regKinds.vendor && (
              <button className="reg-badge-btn reg-vendor" onClick={() => router.push("/event-registration?type=vendor")} title="Vendor Registration" aria-label="Vendor Registration">
                <svg viewBox="0 0 100 100" className="reg-svg" aria-hidden="true">
                  <defs><path id="reg-arc-v" d="M 5.8 50 A 44.2 44.2 0 0 0 94.2 50" /><path id="reg-top-v" d="M 16 50 A 34 34 0 0 1 84 50" /></defs>
                  <text className="reg-top"><textPath href="#reg-top-v" startOffset="50%" textAnchor="middle">VENDOR</textPath></text>
                  <polygon points={starPts(50, 52, 22, 9)} fill="#FFD43B" stroke="#E11D2E" strokeWidth="0.8" strokeLinejoin="round" />
                  <text className="reg-arc"><textPath href="#reg-arc-v" startOffset="50%" textAnchor="middle">REGISTRATION</textPath></text>
                </svg>
              </button>
            )}
            {regKinds.performer && (
              <button className="reg-badge-btn reg-perf" onClick={() => router.push("/event-registration?type=performer")} title="Music & Performance Registration" aria-label="Music & Performance Registration">
                <svg viewBox="0 0 100 100" className="reg-svg" aria-hidden="true">
                  <defs><path id="reg-arc-p" d="M 5.8 50 A 44.2 44.2 0 0 0 94.2 50" /><path id="reg-top-p" d="M 16 50 A 34 34 0 0 1 84 50" /></defs>
                  <text className="reg-top"><textPath href="#reg-top-p" startOffset="50%" textAnchor="middle">PERFORM</textPath></text>
                  <text x="50" y="64" textAnchor="middle" fontSize="38">🎭</text>
                  <text className="reg-arc"><textPath href="#reg-arc-p" startOffset="50%" textAnchor="middle">REGISTRATION</textPath></text>
                </svg>
              </button>
            )}
          </div>
        ) : <div className="section-gap" />}

        <div style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 18, marginBottom: 14 }}>📰 Community & News</h2>
          {newsArticles.length > 0 ? (
            <ThumbMasonry items={newsArticles.map(article => ({ id: article.id, src: article.cover_image_url ? parsePos(article.cover_image_url).src.split("#")[0] : null, article }))} renderItem={renderNewsCard} />
          ) : (
            <div style={{ backgroundColor: "white", border: "1px solid #eee", borderRadius: 10, padding: 24, textAlign: "center", color: "#aaa" }}>
              <p style={{ fontSize: 14, margin: 0 }}>Community news and event highlights coming soon! 🎉</p>
            </div>
          )}
        </div>
      </div>
    </div>
      </div>

    <PageFooter />
    <FooterBar />

      {selectedEvent && !flyerFullscreen && (
        <div onClick={() => setSelectedEvent(null)}
          style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.75)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={e => e.stopPropagation()} style={{ backgroundColor: "white", borderRadius: 16, maxWidth: 480, width: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 8px 40px rgba(0,0,0,0.4)" }}>
            {selectedEvent.flyer_url && (() => { const p = parsePos(selectedEvent.flyer_url); return (
              <div style={{ position: "relative", width: "100%", height: 320, backgroundColor: "#000", borderRadius: "16px 16px 0 0", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <img src={p.src} alt={selectedEvent.event_name} onClick={e => { e.stopPropagation(); setFlyerFullscreen(true); }} style={{ maxWidth: "100%", maxHeight: "100%", width: "auto", height: "auto", minWidth: 0, minHeight: 0, cursor: "zoom-in", display: "block" }} />
                <div style={{ position: "absolute", bottom: 8, right: 10, backgroundColor: "rgba(0,0,0,0.5)", color: "white", fontSize: 11, padding: "3px 8px", borderRadius: 10 }}>Tap to enlarge</div>
              </div>
            ); })()}
            <div style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                <button onClick={() => setSelectedEvent(null)} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#888" }}>✕</button>
              </div>
              <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>{selectedEvent.event_name}</h2>
              {selectedEvent.category && <p style={{ margin: "0 0 10px", fontSize: 12, color: "#AABB23", fontWeight: "bold" }}>{selectedEvent.category}</p>}
              <p style={{ margin: "0 0 6px", fontSize: 14, color: "#701890", fontWeight: "bold" }}>📅 {selectedEvent.event_date ? dayOf(selectedEvent.event_date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : "TBD"}</p>
              {selectedEvent.venue && <p style={{ margin: "0 0 8px", fontSize: 14, color: "#444", whiteSpace: "pre-line" }}>📍 {selectedEvent.venue}{selectedEvent.venue_address ? `\n${selectedEvent.venue_address}` : ""}</p>}
              {selectedEvent.price && <p style={{ margin: "0 0 8px", fontSize: 14, color: "#701890", fontWeight: "bold", whiteSpace: "pre-line" }}>💵 {selectedEvent.price}</p>}
              {selectedEvent.description && <p style={{ margin: "0 0 20px", fontSize: 14, color: "#444", lineHeight: 1.6, whiteSpace: "pre-wrap" }}><LinkedText text={selectedEvent.description} allowLinks /></p>}
              {selectedEvent.info_url && <a href={selectedEvent.info_url.startsWith("http") ? selectedEvent.info_url : `https://${selectedEvent.info_url}`} target="_blank" rel="noreferrer" style={{ display: "block", padding: "13px 20px", backgroundColor: "#AABB23", color: "white", borderRadius: 30, fontWeight: "bold", fontSize: 15, textDecoration: "none", textAlign: "center", marginBottom: 16 }}>🎟️ Get Tickets / More Info</a>}
              {selectedEvent._source === "epm" ? (
                <p style={{ margin: 0, fontSize: 13, color: "#888", textAlign: "center" }}>Hosted by <span style={{ color: "#701890", fontWeight: "bold" }}>Entre PRO Market</span></p>
              ) : selectedEvent.organizer?.handle ? (
                <p style={{ margin: 0, fontSize: 13, color: "#888", textAlign: "center" }}>Event by <span onClick={() => { setSelectedEvent(null); router.push(`/organizer/${selectedEvent.organizer.handle}`); }} style={{ color: "#701890", fontWeight: "bold", cursor: "pointer", textDecoration: "underline" }}>@{selectedEvent.organizer.handle}</span></p>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {selectedEvent && flyerFullscreen && (
        <ZoomableLightbox src={parsePos(selectedEvent.flyer_url).src} onClose={() => setFlyerFullscreen(false)} />
      )}

      {selectedArticle && (
        <div onClick={() => setSelectedArticle(null)} style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.75)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={e => e.stopPropagation()} style={{ backgroundColor: "white", borderRadius: 16, maxWidth: 560, width: "100%", maxHeight: "88vh", overflowY: "auto", overflowX: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.4)" }}>
            {selectedArticle.cover_image_url && (() => { const cover = parsePos(selectedArticle.cover_image_url); return (
              <div style={{ position: "relative", width: "100%", minWidth: 0, overflow: "hidden", backgroundColor: "#f0f0f0", borderRadius: "16px 16px 0 0", display: "flex", justifyContent: "center" }}>
                <img src={cover.src} alt={selectedArticle.title} onClick={() => setArticleZoomSrc(cover.src)} style={{ maxWidth: "100%", width: "auto", height: "auto", minWidth: 0, display: "block", margin: "0 auto", cursor: "zoom-in" }} />
                <div style={{ position: "absolute", bottom: 8, right: 10, backgroundColor: "rgba(0,0,0,0.5)", color: "white", fontSize: 11, padding: "3px 8px", borderRadius: 10 }}>Tap to enlarge</div>
              </div>
            ); })()}
            <div style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                <button onClick={() => setSelectedArticle(null)} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#888" }}>✕</button>
              </div>
              <h2 style={{ margin: "0 0 16px", fontSize: 20 }}>{selectedArticle.title}</h2>
              {(selectedArticle.content_blocks || []).map((block, i) => block.type === "paragraph" ? (
                <p key={i} style={{ margin: "0 0 16px", fontSize: 14, color: "#333", lineHeight: 1.7, whiteSpace: "pre-line" }}><LinkedText text={block.text} allowLinks /></p>
              ) : (() => {
                const img = parsePos(block.url);
                return (
                  <div key={i} style={{ marginBottom: 16, position: "relative" }}>
                    <img src={img.src} alt={block.caption || ""} onClick={() => setArticleZoomSrc(img.src)} style={{ width: "100%", height: "auto", borderRadius: 8, objectFit: "contain", display: "block", cursor: "zoom-in" }} />
                    <div style={{ position: "absolute", bottom: 8, right: 10, backgroundColor: "rgba(0,0,0,0.5)", color: "white", fontSize: 11, padding: "3px 8px", borderRadius: 10 }}>Tap to enlarge</div>
                    {block.caption && <p style={{ margin: "6px 0 0", fontSize: 12, color: "#888", textAlign: "center", fontStyle: "italic" }}>{block.caption}</p>}
                  </div>
                );
              })())}
            </div>
          </div>
        </div>
      )}

      {articleZoomSrc && (
        <ZoomableLightbox src={articleZoomSrc} onClose={() => setArticleZoomSrc(null)} />
      )}
    </div>
  );
}
