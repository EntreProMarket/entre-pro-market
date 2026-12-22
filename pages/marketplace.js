// pages/marketplace.js
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "../lib/supabaseClient";
import useForceLogoutIfExpired from "../hooks/useForceLogoutIfExpired";
import AnnouncementBanner from "../components/AnnouncementBanner";
import FooterBar from "../components/FooterBar";
import PageFooter from "../components/PageFooter";

const CATEGORIES = ["All","DJ","Photographer","Videographer","Caterer","Decorator","Florist","Hair & Makeup","Music","Bakery","Clothing & Apparel","Jewelry","Crafts & Art","Food & Beverage","Health & Wellness","Entertainment","Security","Transportation","Poetry & Literature","Performing Arts","Theater & Acting","Other"];
function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

// ── Layout switches. Set either one to false to turn that feature off ──
const FILL_EMPTY_SPACE = true;      // colored block (a future ad space) under a card's info when its neighbor on the row is taller
const GROUP_SIMILAR_SHAPES = true;  // short pictures share rows with short pictures, tall with tall, so there is less empty space

// Light brick textures for the empty-space block, matched to each plan (the picture files live in the /public folder).
// The 0.6 is how much white is laid over the bricks to keep them light: higher = lighter, lower = more visible bricks.
const FILL_STYLES = {
  featured: { image: "/brick-lime.jpg", bg: "#f4f8dc", fg: "#5f6b0c" },
  premium: { image: "/brick-purple.jpg", bg: "#f3e8ff", fg: "#701890" },
  other: { image: "/brick-gray.jpg", bg: "#f0f0f5", fg: "#4b5563" },
};
const fillFor = (tier) => FILL_STYLES[tier] || FILL_STYLES.other;
const brickStyle = (f) => ({
  backgroundColor: f.bg,
  backgroundImage: `linear-gradient(rgba(255,255,255,0.6), rgba(255,255,255,0.6)), url(${f.image})`,
  backgroundSize: "100% 100%, 760px auto",
  backgroundRepeat: "no-repeat, repeat",
  backgroundPosition: "center, left top",
});

// Works out a picture's shape (height / width) so similar shapes can be placed together
function measureRatio(url) {
  return new Promise((resolve) => {
    if (!url || typeof window === "undefined") { resolve(1); return; }
    const img = new window.Image();
    const timer = setTimeout(() => resolve(1), 2500);
    img.onload = () => { clearTimeout(timer); resolve(img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1); };
    img.onerror = () => { clearTimeout(timer); resolve(1); };
    img.src = url;
  });
}

export default function Marketplace() {
  useForceLogoutIfExpired();
  const router = useRouter();
  const [vendors, setVendors] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [emailGateOpen, setEmailGateOpen] = useState(false);
  const [gateEmail, setGateEmail] = useState("");
  const [gateSubmitted, setGateSubmitted] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: userData } = await supabase.auth.getUser();
      const currentUser = userData?.user || null;
      setUser(currentUser);
      if (currentUser) {
        const { data: profileData } = await supabase.from("profiles").select("role, is_admin").eq("id", currentUser.id).single();
        setUserRole(profileData?.role || null);
        setIsAdmin(profileData?.is_admin === true);
      }
      // Suspended vendors are hidden from the Marketplace
      const { data } = await supabase.from("profiles").select("id, business_name, category, city, state, description, logo_url, account_type, handle, tags").eq("role", "vendor").not("handle", "is", null).not("business_name", "is", null).or("suspended.is.null,suspended.eq.false");
      if (data) {
        let order = shuffle;
        if (GROUP_SIMILAR_SHAPES) {
          const ratios = await Promise.all(data.map(v => measureRatio(v.logo_url)));
          const ratioById = {};
          data.forEach((v, i) => { ratioById[v.id] = ratios[i] || 1; });
          const shapeOf = (v) => { const r = ratioById[v.id] || 1; return r < 0.85 ? 0 : r < 1.25 ? 1 : 2; };
          order = (list) => [0, 1, 2].flatMap(sh => shuffle(list.filter(v => shapeOf(v) === sh)));
        }
        const sorted = [...order(data.filter(v => v.account_type === "featured")), ...order(data.filter(v => v.account_type === "premium")), ...order(data.filter(v => !["featured","premium"].includes(v.account_type)))];
        setVendors(sorted); setFiltered(sorted);
      }
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    let result = vendors;
    if (selectedCategory !== "All") result = result.filter(v => v.category === selectedCategory);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(v => v.business_name?.toLowerCase().includes(q) || v.category?.toLowerCase().includes(q) || v.city?.toLowerCase().includes(q) || v.tags?.some(t => t.toLowerCase().includes(q)));
    }
    setFiltered(result);
  }, [selectedCategory, searchQuery, vendors]);

  const handleVendorClick = (vendor) => {
    if (!user) { setEmailGateOpen(true); return; }
    router.push(`/vendor/${vendor.handle}`);
  };

  const handleGateSubmit = () => {
    if (!gateEmail.includes("@")) return;
    setGateSubmitted(true);
    setTimeout(() => { setEmailGateOpen(false); setGateSubmitted(false); setGateEmail(""); }, 2000);
  };

  const tierBadge = (tier) => {
    if (tier === "featured") return <span style={{ fontSize: 10, backgroundColor: "#AABB23", color: "white", padding: "2px 7px", borderRadius: 10, fontWeight: "bold", position: "absolute", top: 8, left: 8 }}>🔥 Featured</span>;
    if (tier === "premium") return <span style={{ fontSize: 10, backgroundColor: "#701890", color: "white", padding: "2px 7px", borderRadius: 10, fontWeight: "bold", position: "absolute", top: 8, left: 8 }}>💜 Premium</span>;
    return null;
  };
  const tierBorder = (tier) => tier === "featured" ? "1px solid #AABB23" : tier === "premium" ? "1px solid #701890" : "1px solid #e5e7eb";

  if (loading) return <div style={{ padding: 40, textAlign: "center", fontFamily: "sans-serif" }}>Loading marketplace...</div>;

  return (
    <div style={{ fontFamily: "sans-serif" }}>
    <style>{`
      .adfill { container-type: size; }
      .adfill .adlabel { display: none; height: 100%; box-sizing: border-box; align-items: center; justify-content: center; text-align: center; padding: 8px; font-size: 12px; font-weight: bold; line-height: 1.3; opacity: 0.85; }
      .adfill .adlabel span { background: rgba(255,255,255,0.85); padding: 6px 12px; border-radius: 20px; }
      @container (min-height: 70px) { .adfill .adlabel { display: flex; } }
    `}</style>
    <div style={{ maxWidth: 900, margin: "0 auto" }}>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderBottom: "1px solid #eee", backgroundColor: "white", position: "sticky", top: 0, zIndex: 10 }}>
        <img src="/logo-circle.png" alt="EntreProMarket" style={{ width: 110, height: 110, objectFit: "contain", borderRadius: "50%", flexShrink: 0 }} />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <button onClick={() => router.push("/home")} style={{ padding: "7px 14px", backgroundColor: "white", color: "#701890", border: "1px solid #701890", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: "bold" }}>🏡 Home</button>
          {isAdmin && <button onClick={() => router.push("/admin")} style={{ padding: "7px 14px", backgroundColor: "#111", color: "white", border: "1px solid #701890", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: "bold" }}>🛠️ Admin Panel</button>}
          {userRole === "vendor" && <button onClick={() => router.push("/vendor-dashboard")} style={{ padding: "7px 14px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: "bold" }}>📊 Dashboard</button>}
          {userRole === "organizer" && <button onClick={() => router.push("/organizer-dashboard")} style={{ padding: "7px 14px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: "bold" }}>📊 Dashboard</button>}
          {!user && <button onClick={() => router.push("/")} style={{ padding: "7px 14px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: "bold" }}>Log In</button>}
        </div>
      </div>

      <div style={{ padding: "20px 16px 0" }}>
        <AnnouncementBanner />
        <h1 style={{ margin: "0 0 4px", fontSize: 20 }}>🛒 Vendor Marketplace</h1>
        <p style={{ color: "#888", fontSize: 13, marginBottom: 16 }}>{filtered.length} vendor{filtered.length !== 1 ? "s" : ""} found</p>

        <div style={{ position: "relative", marginBottom: 14 }}>
          <input type="text" placeholder="Search by name, category, city..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            style={{ display: "block", width: "100%", padding: "11px 16px 11px 38px", borderRadius: 30, border: "1px solid #ddd", fontSize: 14, boxSizing: "border-box" }} />
          <span style={{ position: "absolute", left: 13, top: 12, color: "#aaa", fontSize: 15 }}>🔍</span>
          {searchQuery && <button onClick={() => setSearchQuery("")} style={{ position: "absolute", right: 13, top: 9, background: "none", border: "none", color: "#aaa", fontSize: 18, cursor: "pointer" }}>✕</button>}
        </div>

        <div style={{ marginBottom: 20 }}>
          <button onClick={() => setShowFilters(!showFilters)} style={{ padding: "7px 16px", backgroundColor: showFilters ? "#701890" : "white", color: showFilters ? "white" : "#701890", border: "1px solid #701890", borderRadius: 20, cursor: "pointer", fontWeight: "bold", fontSize: 13, marginBottom: 10 }}>
            🏷️ {selectedCategory === "All" ? "Filter by Category" : selectedCategory} {showFilters ? "▲" : "▼"}
          </button>
          {showFilters && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {CATEGORIES.map(cat => (
                <button key={cat} onClick={() => { setSelectedCategory(cat); setShowFilters(false); }}
                  style={{ padding: "5px 13px", borderRadius: 20, border: `1px solid ${selectedCategory === cat ? "#701890" : "#ddd"}`, backgroundColor: selectedCategory === cat ? "#701890" : "white", color: selectedCategory === cat ? "white" : "#555", fontSize: 12, cursor: "pointer", fontWeight: selectedCategory === cat ? "bold" : "normal" }}>
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: 60, color: "#aaa" }}>
            <p style={{ fontSize: 48, margin: 0 }}>🔍</p>
            <p style={{ fontSize: 15, marginTop: 12 }}>No vendors found.</p>
            <button onClick={() => { setSearchQuery(""); setSelectedCategory("All"); }} style={{ marginTop: 16, padding: "10px 20px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, cursor: "pointer", fontWeight: "bold" }}>Clear Filters</button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 14 }}>
            {filtered.map(vendor => (
              <div key={vendor.id} onClick={() => handleVendorClick(vendor)}
                style={{ border: tierBorder(vendor.account_type), borderRadius: 10, overflow: "hidden", cursor: "pointer", backgroundColor: "white", display: "flex", flexDirection: "column" }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.1)"}
                onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}>
                <div style={{ position: "relative", width: "100%", backgroundColor: "white" }}>
                  {vendor.logo_url
                    ? <img src={vendor.logo_url} alt={vendor.business_name} style={{ width: "100%", height: "auto", maxHeight: 520, objectFit: "contain", display: "block", backgroundColor: "white" }} />
                    : <div style={{ width: "100%", height: 140, display: "flex", alignItems: "center", justifyContent: "center", color: "#ccc", fontSize: 13, backgroundColor: "#f5f5f5" }}>No Image</div>}
                  {tierBadge(vendor.account_type)}
                </div>
                <div style={{ padding: "10px 12px 12px", flex: FILL_EMPTY_SPACE ? "0 0 auto" : 1 }}>
                  <p style={{ margin: "0 0 3px", fontWeight: "bold", fontSize: 14, color: "#111" }}>{vendor.business_name}</p>
                  <p style={{ margin: "0 0 3px", color: "#701890", fontSize: 12, fontWeight: "bold" }}>{vendor.category}</p>
                  <p style={{ margin: 0, color: "#888", fontSize: 12 }}>{vendor.city}{vendor.state ? `, ${vendor.state}` : ""}</p>
                  {vendor.tags?.length > 0 && (
                    <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {vendor.tags.slice(0, 2).map(tag => <span key={tag} style={{ fontSize: 10, backgroundColor: "#f0f0f0", padding: "2px 6px", borderRadius: 8, color: "#666" }}>{tag}</span>)}
                    </div>
                  )}
                </div>
                {FILL_EMPTY_SPACE && (
                  <div className="adfill" style={{ flex: 1, minHeight: 0, ...brickStyle(fillFor(vendor.account_type)), color: fillFor(vendor.account_type).fg }}>
                    <div className="adlabel"><span>📢 Ad space available</span></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    <PageFooter />
    <FooterBar />

      {emailGateOpen && (
        <div onClick={() => setEmailGateOpen(false)} style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.6)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 9999, padding: 20 }}>
          <div onClick={e => e.stopPropagation()} style={{ backgroundColor: "white", borderRadius: 16, padding: "32px 28px", maxWidth: 380, width: "100%", textAlign: "center" }}>
            <img src="/logo-circle.png" alt="EntreProMarket" style={{ width: 100, height: 100, objectFit: "contain", borderRadius: "50%", marginBottom: 20 }} />
            <h2 style={{ margin: "0 0 8px" }}>Browse Our Vendors</h2>
            {!gateSubmitted ? (
              <>
                <p style={{ color: "#666", fontSize: 14, marginBottom: 20 }}>Sign up free to browse and shop a variety of vendors by category.</p>
                <input type="email" placeholder="Your email address" value={gateEmail} onChange={e => setGateEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleGateSubmit()} style={{ display: "block", width: "100%", padding: "12px 14px", borderRadius: 8, border: "1px solid #ddd", fontSize: 14, marginBottom: 12, boxSizing: "border-box" }} />
                <button onClick={handleGateSubmit} style={{ width: "100%", padding: "13px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 8, fontWeight: "bold", fontSize: 15, cursor: "pointer", marginBottom: 12 }}>Get Free Access</button>
                <button onClick={() => { setEmailGateOpen(false); router.push("/"); }} style={{ background: "none", border: "none", color: "#888", fontSize: 13, cursor: "pointer", textDecoration: "underline" }}>Already have an account? Log in</button>
              </>
            ) : (
              <div style={{ padding: 20 }}>
                <p style={{ fontSize: 40, margin: 0 }}>🎉</p>
                <p style={{ fontWeight: "bold", fontSize: 16, color: "#701890" }}>You're in!</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
