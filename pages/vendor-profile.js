// pages/vendor-profile.js
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useRouter } from "next/router";
import useInactivityLogout from "../hooks/useInactivityLogout";
import ImageEditor from "../components/ImageEditor";
import useDragReorder from "../components/useDragReorder";
import { sharpenCanvas, useHighQualitySmoothing } from "../lib/imageQuality";
import CropModal from "../components/CropModal";
import { getOrigUrl, baseUrl, tagOrig } from "../components/cropTags";
import HelpTip from "../components/HelpTip";
import RichTextArea from "../components/RichTextArea";
import { stripLinks, stripLinksAndPhones } from "../lib/linkRules";
import { authHeaders } from "../lib/authFetch";

// One stable preview URL per file. (Making a new one on every render made photos reload and
// "stick" while you dragged them.)
const previewUrlCache = new WeakMap();
function previewUrl(file) {
  let u = previewUrlCache.get(file);
  if (!u) { u = URL.createObjectURL(file); previewUrlCache.set(file, u); }
  return u;
}

function cleanHandle(value) { return value.trim().replace(/^@/, "").replace(/\s+/g, ""); }
function sanitizeHandle(value) { return value.trim().replace(/^@/, "").replace(/[^a-zA-Z0-9_-]/g, ""); }
function isValidHandle(value) { return value.length > 0 && /^[a-zA-Z0-9_-]+$/.test(value); }

// ── DRAFT SAVING — every text field below auto-saves to this device's
// localStorage as the user types, and restores automatically if they leave
// without saving. Cleared the moment Save Profile succeeds. ──
const DRAFT_PREFIX = "draft_vendor_profile_";
function loadDraft(key, fallback) {
  if (typeof window === "undefined") return fallback;
  const v = window.localStorage.getItem(DRAFT_PREFIX + key);
  return v !== null ? v : fallback;
}
function saveDraft(key, value) {
  if (typeof window === "undefined") return;
  if (value) window.localStorage.setItem(DRAFT_PREFIX + key, value);
  else window.localStorage.removeItem(DRAFT_PREFIX + key);
}
const PROFILE_DRAFT_KEYS = ["businessName", "handle", "category", "city", "state", "description", "website", "instagram", "facebook", "tiktok", "youtube", "xTwitter", "tags"];
function clearDrafts(keys) { keys.forEach(k => saveDraft(k, "")); }
const FEATURED_COUNT = 4; // first 4 photos in the saved order are the featured/top ones

function formatSocialLink(platform, value) {
  if (!value || !value.trim()) return "";
  const v = value.trim();
  if (v.startsWith("https://")) return v;
  if (v.startsWith("http://")) return v.replace("http://", "https://");
  if (v.startsWith("www.")) return `https://${v}`;
  const domains = { instagram: "instagram.com", facebook: "facebook.com", tiktok: "tiktok.com", youtube: "youtube.com" };
  if (domains[platform] && v.toLowerCase().includes(domains[platform])) return `https://${v}`;
  const h = cleanHandle(v);
  switch (platform) {
    case "instagram": return `https://instagram.com/${h}`;
    case "facebook": return `https://facebook.com/${h}`;
    case "tiktok": return `https://tiktok.com/@${h}`;
    case "youtube": return `https://youtube.com/@${h}`;
    case "x_twitter": return `https://x.com/${h}`;
    case "website": return `https://${h}`;
    default: return `https://${h}`;
  }
}

function compressImage(file, maxWidth = 1200, quality = 0.9) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const width = img.width, height = img.height;
        if (width <= maxWidth) { resolve(file); return; }
        const newWidth = maxWidth, newHeight = Math.round((height * maxWidth) / width);
        const canvas = document.createElement("canvas");
        canvas.width = newWidth; canvas.height = newHeight;
        const ctx = canvas.getContext("2d");
        useHighQualitySmoothing(ctx);
        ctx.drawImage(img, 0, 0, newWidth, newHeight);
        sharpenCanvas(ctx, newWidth, newHeight, 0.25);
        canvas.toBlob((blob) => resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" })), "image/jpeg", quality);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// ── Product images: non-destructive drag-to-reposition, same technique as the
// EPM Events flyer. The position is stored as a #pos=x,y tag on the image's
// own URL — never a separate cropped file — so the edit screen and every
// place the image is shown use the identical box + position and can never
// disagree. This also fixes the Shop grid's ragged whitespace: every card
// now uses the same fixed box, so rows always line up evenly. ──
const PRODUCT_ASPECT = 0.8; // 4:5, a standard product-photo ratio
function parseProductPos(url) {
  if (!url) return { src: url, position: { x: 50, y: 50 } };
  const [base, frag] = url.split("#pos=");
  if (!frag) return { src: base, position: { x: 50, y: 50 } };
  const [x, y] = frag.split(",").map(Number);
  return { src: base, position: { x: isNaN(x) ? 50 : x, y: isNaN(y) ? 50 : y } };
}
function withProductPos(url, pos) {
  if (!url) return url;
  const base = url.split("#pos=")[0];
  if (!pos) return base;
  return `${base}#pos=${pos.x.toFixed(1)},${pos.y.toFixed(1)}`;
}
function PositionableProductImage({ src, position, onChange, readOnly = false, badge = null, onReplace, onRestore, canRestore, cropSrc }) {
  const shown = baseUrl(src);
  const origUrl = getOrigUrl(src);
  const cropFrom = cropSrc || origUrl || shown;
  const restorable = !readOnly && !!onRestore && (canRestore !== undefined ? canRestore : !!origUrl);
  const ref = useRef(null);
  const dragState = useRef(null);
  const [adjusting, setAdjusting] = useState(false);
  const [cropping, setCropping] = useState(false);
  const active = adjusting && !readOnly; // moving only works while "Adjust" is on, so the page scrolls normally otherwise
  const btn = { flex: 1, padding: "10px 4px", border: "none", borderRadius: 8, color: "white", fontSize: 13, fontWeight: "bold", cursor: "pointer", boxShadow: "0 2px 4px rgba(0,0,0,0.3)", whiteSpace: "nowrap" };
  return (
    <div>
      <div
        ref={ref}
        onPointerDown={(e) => { if (!active) return; dragState.current = { x: e.clientX, y: e.clientY, posX: position.x, posY: position.y }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }}
        onPointerMove={(e) => {
          const d = dragState.current;
          if (!active || !d || !ref.current) return;
          const rect = ref.current.getBoundingClientRect();
          onChange({
            x: Math.min(100, Math.max(0, d.posX - ((e.clientX - d.x) / rect.width) * 100)),
            y: Math.min(100, Math.max(0, d.posY - ((e.clientY - d.y) / rect.height) * 100)),
          });
        }}
        onPointerUp={() => { dragState.current = null; }}
        onPointerCancel={() => { dragState.current = null; }}
        style={{ width: "100%", aspectRatio: PRODUCT_ASPECT, borderRadius: 8, overflow: "hidden", border: readOnly ? "1px solid #e5e7eb" : (active ? "3px solid #AABB23" : "2px solid #701890"), cursor: active ? "grab" : "default", touchAction: active ? "none" : "pan-y", position: "relative", backgroundColor: "#eee" }}
      >
        <img src={shown} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${position.x}% ${position.y}%`, display: "block", pointerEvents: "none" }} />
        {active && <div style={{ position: "absolute", bottom: 6, left: 6, right: 6, textAlign: "center", backgroundColor: "rgba(112,24,144,0.9)", color: "white", fontSize: 11, fontWeight: "bold", padding: "4px 6px", borderRadius: 8, pointerEvents: "none" }}>Drag to move</div>}
        {badge}
      </div>
      {!readOnly && (
        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
          {onReplace && <button type="button" onClick={() => setCropping(true)} style={{ ...btn, backgroundColor: "#701890" }}>✂️ Crop</button>}
          <button type="button" onClick={() => setAdjusting((a) => !a)} style={{ ...btn, backgroundColor: adjusting ? "#222" : "#8a9a10" }}>{adjusting ? "✓ Done" : "✋ Adjust"}</button>
        </div>
      )}
      {restorable && (<button type="button" onClick={onRestore} style={{ width: "100%", marginTop: 6, padding: "9px 4px", border: "2px solid #701890", borderRadius: 8, backgroundColor: "white", color: "#701890", fontSize: 12, fontWeight: "bold", cursor: "pointer" }}>↩ Restore original</button>)}
      {cropping && <CropModal src={cropFrom} onCancel={() => setCropping(false)} onDone={(file) => { setCropping(false); if (onReplace) onReplace(file); }} />}
    </div>
  );
}

// ── Portfolio: same non-destructive drag-to-reposition technique as Products
// and the EPM Events flyer, but the box for each photo is sized to that
// photo's OWN natural aspect ratio (measured on load) instead of one fixed
// shape — this is what keeps the collage/puzzle look of different-sized
// images, while still replacing the old crop-and-trim flow. Position (and
// pinch/scroll zoom, per standing preference — never a slider) is stored as
// a #pos=x,y,zoom tag on the image's own URL, the original file is never
// altered. ──
function parsePortfolioPos(url) {
  if (!url) return { src: url, position: { x: 50, y: 50 }, zoom: 1 };
  const [base, frag] = url.split("#pos=");
  if (!frag) return { src: base, position: { x: 50, y: 50 }, zoom: 1 };
  const [x, y, z] = frag.split(",").map(Number);
  return { src: base, position: { x: isNaN(x) ? 50 : x, y: isNaN(y) ? 50 : y }, zoom: isNaN(z) || z < 1 ? 1 : z };
}
function withPortfolioPos(url, pos, zoom = 1) {
  if (!url) return url;
  const base = url.split("#pos=")[0];
  if (!pos) return base;
  return `${base}#pos=${pos.x.toFixed(1)},${pos.y.toFixed(1)},${zoom.toFixed(2)}`;
}
function PositionablePortfolioImage({ src, position, zoom, onChange, onZoomChange, onReplace, onRestore, canRestore, cropSrc }) {
  const shown = baseUrl(src);
  const origUrl = getOrigUrl(src);
  const cropFrom = cropSrc || origUrl || shown;
  const restorable = !!onRestore && (canRestore !== undefined ? canRestore : !!origUrl);
  const [aspect, setAspect] = useState(1);
  const [adjusting, setAdjusting] = useState(false);
  const [cropping, setCropping] = useState(false);
  const ref = useRef(null);
  const dragState = useRef(null);
  const pinchState = useRef(null);
  const handleImgLoad = (e) => { const el = e.target; if (el.naturalWidth && el.naturalHeight) setAspect(el.naturalWidth / el.naturalHeight); };
  // Moving/zooming only works while "Adjust" is on for this photo, so the page always scrolls normally otherwise.
  const handlePointerDown = (e) => { if (!adjusting) return; dragState.current = { x: e.clientX, y: e.clientY, posX: position.x, posY: position.y }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } };
  const handlePointerMove = (e) => {
    if (!adjusting || !dragState.current || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - dragState.current.x, dy = e.clientY - dragState.current.y;
    onChange({ x: Math.min(100, Math.max(0, dragState.current.posX - (dx / rect.width) * 100)), y: Math.min(100, Math.max(0, dragState.current.posY - (dy / rect.height) * 100)) });
  };
  const handlePointerUp = () => { dragState.current = null; };
  const handleWheel = (e) => { if (!adjusting) return; onZoomChange(Math.min(3, Math.max(1, zoom + (e.deltaY < 0 ? 0.1 : -0.1)))); };
  const handleTouchStart = (e) => { if (adjusting && e.touches.length === 2) { const [t0, t1] = e.touches; pinchState.current = { dist: Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY), startZoom: zoom }; } };
  const handleTouchMove = (e) => {
    if (adjusting && e.touches.length === 2 && pinchState.current) {
      const [t0, t1] = e.touches;
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      onZoomChange(Math.min(3, Math.max(1, pinchState.current.startZoom * (dist / pinchState.current.dist))));
    }
  };
  const handleTouchEnd = () => { pinchState.current = null; };
  const btn = { flex: 1, padding: "10px 4px", border: "none", borderRadius: 8, color: "white", fontSize: 13, fontWeight: "bold", cursor: "pointer", boxShadow: "0 2px 4px rgba(0,0,0,0.3)", whiteSpace: "nowrap" };
  return (
    <div>
      <div ref={ref} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp}
        onWheel={handleWheel} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}
        style={{ width: "100%", aspectRatio: aspect, borderRadius: 8, overflow: "hidden", border: adjusting ? "3px solid #701890" : "2px solid #701890", cursor: adjusting ? "grab" : "default", touchAction: adjusting ? "none" : "pan-y", position: "relative", backgroundColor: "#eee" }}>
        <img src={shown} onLoad={handleImgLoad} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${position.x}% ${position.y}%`, transform: `scale(${zoom})`, transformOrigin: "center", display: "block", pointerEvents: "none" }} />
        {adjusting && <div style={{ position: "absolute", bottom: 6, left: 6, right: 6, textAlign: "center", backgroundColor: "rgba(112,24,144,0.9)", color: "white", fontSize: 11, fontWeight: "bold", padding: "4px 6px", borderRadius: 8, pointerEvents: "none" }}>Pinch to zoom, then drag</div>}
      </div>
      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
        {onReplace && <button type="button" onClick={() => setCropping(true)} style={{ ...btn, backgroundColor: "#701890" }}>✂️ Crop</button>}
        <button type="button" onClick={() => setAdjusting((a) => !a)} style={{ ...btn, backgroundColor: adjusting ? "#222" : "#8a9a10" }}>{adjusting ? `✓ Done${zoom > 1 ? ` ${zoom.toFixed(1)}x` : ""}` : "✋ Adjust"}</button>
      </div>
      {restorable && (<button type="button" onClick={onRestore} style={{ width: "100%", marginTop: 6, padding: "9px 4px", border: "2px solid #701890", borderRadius: 8, backgroundColor: "white", color: "#701890", fontSize: 12, fontWeight: "bold", cursor: "pointer" }}>↩ Restore original</button>)}
      {cropping && <CropModal src={cropFrom} onCancel={() => setCropping(false)} onDone={(file) => { setCropping(false); if (onReplace) onReplace(file); }} />}
    </div>
  );
}

const DEFAULT_LOGOS = ["/default-logos/EPM-PH1.png", "/default-logos/EPM-PH2.png", "/default-logos/EPM-PH3.png"];
const PRODUCT_LIMITS = { free: 4, premium: 10, featured: 30 };
const PRODUCT_IMAGE_LIMITS = { free: 6, premium: 14, featured: 40 };

export default function VendorProfile() {
  useInactivityLogout();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [activeTab, setActiveTab] = useState("profile");
  const [businessName, setBusinessName] = useState("");
  const [handle, setHandle] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [tiktok, setTiktok] = useState("");
  const [youtube, setYoutube] = useState("");
  const [xTwitter, setXTwitter] = useState("");
  const [cashappHandle, setCashappHandle] = useState("");
  const [venmoHandle, setVenmoHandle] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [showLogoPicker, setShowLogoPicker] = useState(false);
  const [logoFilePreview, setLogoFilePreview] = useState(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [editingLogo, setEditingLogo] = useState(false);
  const [logoEditSrc, setLogoEditSrc] = useState(null);
  const [logoOriginalSrc, setLogoOriginalSrc] = useState(null);
  // ── portfolioFiles: [{ file, position, zoom }] — staged new uploads. ──
  const [portfolioFiles, setPortfolioFiles] = useState([]);
  const [portfolioImages, setPortfolioImages] = useState([]);
  // ── portfolioPositions: position/zoom for each EXISTING saved image,
  // parsed from its URL when loaded, keyed by index into portfolioImages. ──
  const [portfolioPositions, setPortfolioPositions] = useState([]);
  const portfolioDrag = useDragReorder((from, to) => movePortfolioImage(from, to));
  const productDrag = useDragReorder((from, to) => reorderShopProducts(from, to));
  const [productOrder, setProductOrder] = useState([]);
  const [accountType, setAccountType] = useState("free");
  const [videoUrls, setVideoUrls] = useState(["","","","","","","","","",""]);
  const [photoLimits, setPhotoLimits] = useState({ free: 5, premium: 20, featured: 40 });
  const [videoLimits, setVideoLimits] = useState({ free: 0, premium: 5, featured: 10 });
  const photoLimit = photoLimits[accountType] ?? photoLimits.free;
  const videoLimit = videoLimits[accountType] ?? videoLimits.free;
  const productLimit = PRODUCT_LIMITS[accountType] ?? PRODUCT_LIMITS.free;
  const productImageLimit = PRODUCT_IMAGE_LIMITS[accountType] ?? PRODUCT_IMAGE_LIMITS.free;
  const canReorder = accountType !== "free";
  const isPaidVendor = accountType !== "free"; // Premium / Featured
  // Links (and, on free accounts, phone numbers) are only allowed in messages and shop product descriptions.
  const noLinks = (t) => (isPaidVendor ? stripLinks(t || "") : stripLinksAndPhones(t || "")); // hold-and-drag ordering + top-4 pinning: Premium and Featured only
  const [shopProducts, setShopProducts] = useState([]);
  const [newProduct, setNewProduct] = useState({
    title: loadDraft("newProductTitle", ""),
    description: loadDraft("newProductDescription", ""),
    price: loadDraft("newProductPrice", ""),
  });
  const setNewProductField = (field, draftKey) => (value) => { setNewProduct(prev => ({ ...prev, [field]: value })); saveDraft(draftKey, value); };
  const fNewProductTitle = setNewProductField("title", "newProductTitle");
  const fNewProductDescription = setNewProductField("description", "newProductDescription");
  const fNewProductPrice = setNewProductField("price", "newProductPrice");
  // ── Each entry: { file, position: {x,y} } — no crop step, just a file + a
  // draggable position, set before the product is even added. ──
  const [newProductImages, setNewProductImages] = useState([]);
  const [newProductImageKey, setNewProductImageKey] = useState(0);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", description: "", price: "" });
  // ── Edit-product drafts are keyed by product id, so an unsaved edit on one
  // product never bleeds onto a different product you open next. ──
  const setEditFormField = (field) => (value) => { setEditForm(prev => ({ ...prev, [field]: value })); if (editingProduct) saveDraft(`editProduct_${editingProduct}_${field}`, value); };
  const fEditTitle = setEditFormField("title");
  const fEditDescription = setEditFormField("description");
  const fEditPrice = setEditFormField("price");
  // ── Each entry: { url, position: {x,y} } — position parsed from the saved
  // URL's #pos= tag when editing starts. ──
  const [editProductImages, setEditProductImages] = useState([]);
  // ── Each entry: { file, position: {x,y} } — newly added while editing. ──
  const [editProductNewFiles, setEditProductNewFiles] = useState([]);
  const [editProductFileKey, setEditProductFileKey] = useState(0);
  const [userId, setUserId] = useState(null);

  const [markSaleProductId, setMarkSaleProductId] = useState(null);
  const [markSaleEmail, setMarkSaleEmail] = useState("");
  const [markSaleMethod, setMarkSaleMethod] = useState("cashapp");
  const [markSaleProofFile, setMarkSaleProofFile] = useState(null);
  const [markingSale, setMarkingSale] = useState(false);
  const [markSaleMessage, setMarkSaleMessage] = useState("");

  const [repoUploading, setRepoUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) { router.push("/"); return; }
      setUserId(user.id);
      const { data: s } = await supabase.from("app_settings").select("*");
      if (s) {
        const m = {};
        s.forEach(r => { m[r.key] = parseInt(r.value, 10); });
        setPhotoLimits({ free: m.vendor_free_photos ?? 5, premium: m.vendor_premium_photos ?? 20, featured: m.vendor_featured_photos ?? 40 });
        setVideoLimits({ free: m.vendor_free_videos ?? 0, premium: m.vendor_premium_videos ?? 5, featured: m.vendor_featured_videos ?? 10 });
      }
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (p) {
        setBusinessName(loadDraft("businessName", p.business_name || "")); setHandle(loadDraft("handle", p.handle || "")); setCategory(loadDraft("category", p.category || ""));
        setTags(loadDraft("tags", p.tags ? p.tags.join(", ") : "")); setAccountType(p.account_type || "free"); setProductOrder(p.product_order || []);
        if (p.video_urls) setVideoUrls(p.video_urls.concat(["","","","","","","","","",""]).slice(0, 10));
        setCity(loadDraft("city", p.city || "")); setState(loadDraft("state", p.state || "")); setDescription(loadDraft("description", p.description || ""));
        setWebsite(loadDraft("website", p.website || "")); setInstagram(loadDraft("instagram", p.instagram || "")); setFacebook(loadDraft("facebook", p.facebook || ""));
        setTiktok(loadDraft("tiktok", p.tiktok || "")); setYoutube(loadDraft("youtube", p.youtube || "")); setXTwitter(loadDraft("xTwitter", p.x_twitter || ""));
        const pImgs = p.portfolio_images || [];
        setPortfolioImages(pImgs.map(u => parsePortfolioPos(u).src));
        setPortfolioPositions(pImgs.map(u => { const parsed = parsePortfolioPos(u); return { position: parsed.position, zoom: parsed.zoom }; }));
        setLogoUrl(p.logo_url ? p.logo_url.split("#")[0] : "");
        setCashappHandle(p.cashapp_handle || ""); setVenmoHandle(p.venmo_handle || "");
      }
      await loadProducts(user.id);
      setLoading(false);
    };
    load();
  }, [router]);

  const loadProducts = async (uid) => {
    const { data } = await supabase.from("vendor_products").select("*").eq("vendor_id", uid).order("created_at", { ascending: false });
    setShopProducts(data || []);
  };

  const uploadFile = async (file, bucket) => {
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}.jpg`;
    const { error } = await supabase.storage.from(bucket).upload(fileName, file);
    if (error) { setMessage("❌ Upload error: " + error.message); return null; }
    return supabase.storage.from(bucket).getPublicUrl(fileName).data.publicUrl;
  };

  // ── field helper: updates state + saves draft in one call ──
  const setField = (setter, draftKey) => (value) => { setter(value); saveDraft(draftKey, value); };
  const fBusinessName = setField(setBusinessName, "businessName");
  const fHandle = (v) => { const clean = sanitizeHandle(v); setHandle(clean); saveDraft("handle", clean); };
  const fCategory = setField(setCategory, "category");
  const fCity = setField(setCity, "city");
  const fState = setField(setState, "state");
  const fDescription = setField(setDescription, "description");
  const fWebsite = setField(setWebsite, "website");
  const fInstagram = setField(setInstagram, "instagram");
  const fFacebook = setField(setFacebook, "facebook");
  const fTiktok = setField(setTiktok, "tiktok");
  const fYoutube = setField(setYoutube, "youtube");
  const fXTwitter = setField(setXTwitter, "xTwitter");
  const fTags = setField(setTags, "tags");

const handleSave = async () => {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user?.email) { setMessage("❌ Your account has no email. Update it in Settings first."); return; }
    if (!handle) { setMessage("❌ Please enter a handle."); return; }
    if (!isValidHandle(handle)) { setMessage("❌ Handle can only contain letters, numbers, hyphens and underscores. No spaces."); return; }
    if (!logoFile && !logoUrl) { setMessage("❌ Please upload a logo before saving."); return; }
    setSaving(true); setMessage("");
    const user = authData.user;
    try {
      let finalLogoUrl = logoUrl || null;
      if (logoFile) {
        setMessage("⏳ Compressing logo...");
        const comp = await compressImage(logoFile, 800, 0.92);
        setMessage("⏳ Uploading logo...");
        const up = await uploadFile(comp, "vendor-logos");
        if (up) finalLogoUrl = up;
      }
      let portfolio = portfolioImages.map((url, i) => withPortfolioPos(url, portfolioPositions[i]?.position, portfolioPositions[i]?.zoom));
      if (portfolioFiles.length > 0) {
        for (let i = 0; i < portfolioFiles.length; i++) {
          setMessage(`⏳ Uploading ${i + 1} of ${portfolioFiles.length} images...`);
          const comp = await compressImage(portfolioFiles[i].file, 1200, 0.9);
          const url = await uploadFile(comp, "vendor-portfolio");
          if (url) portfolio.push(withPortfolioPos(tagOrig(url, portfolioFiles[i].origUrl), portfolioFiles[i].position, portfolioFiles[i].zoom));
        }
      }
      if (portfolio.length > photoLimit) portfolio = portfolio.slice(0, photoLimit);
      setMessage("⏳ Saving profile...");
      const { error } = await supabase.from("profiles").update({
        business_name: noLinks(businessName), handle, category,
        tags: noLinks(tags).split(",").map(t => t.trim()).filter(Boolean),
        video_urls: videoUrls.filter(v => v.trim()),
        city: noLinks(city), state: noLinks(state), description: noLinks(description),
        website: formatSocialLink("website", website),
        instagram: formatSocialLink("instagram", instagram),
        facebook: formatSocialLink("facebook", facebook),
        tiktok: formatSocialLink("tiktok", tiktok),
        youtube: formatSocialLink("youtube", youtube),
        x_twitter: formatSocialLink("x_twitter", xTwitter),
        cashapp_handle: cashappHandle.replace(/^\$/, "").trim(),
        venmo_handle: venmoHandle.replace(/^@/, "").trim(),
        logo_url: finalLogoUrl, portfolio_images: portfolio, pinned_portfolio: [],
      }).eq("id", user.id);
      if (error) throw error;
      // Double-check the database really kept the photo order + positions.
      const { data: check } = await supabase.from("profiles").select("portfolio_images").eq("id", user.id).single();
      const savedList = check?.portfolio_images || [];
      if (savedList.length !== portfolio.length || savedList.some((u, i) => u !== portfolio[i])) {
        setMessage("⚠️ Saved, but the database did not keep your photo order/positions exactly. Please screenshot this and send it to Claude.");
        setSaving(false);
        return;
      }
      setPortfolioImages(portfolio.map(u => parsePortfolioPos(u).src));
      setPortfolioPositions(portfolio.map(u => { const parsed = parsePortfolioPos(u); return { position: parsed.position, zoom: parsed.zoom }; }));
      setPortfolioFiles([]); setLogoUrl(finalLogoUrl); setLogoFile(null); setLogoFilePreview(null);
      clearDrafts(PROFILE_DRAFT_KEYS);
      // Safety net: anyone who saves a vendor profile is a Free Vendor at the very least.
      // This fixes any account that ended up with a profile but no role. (Organizers are refused by the server and ignored here.)
      try { await fetch("/api/become-vendor", { method: "POST", headers: await authHeaders() }); } catch (e) { /* ignore */ }
      setMessage("✅ Profile saved!");
      setTimeout(() => router.replace(`/vendor/${handle}`), 1200);
    } catch (err) { setMessage(/unique_handle|handle_key|duplicate key/i.test(err.message || "") ? "❌ That page link name is already taken. Please choose a different one." : "❌ Error: " + err.message); }
    setSaving(false);
  };

  // ── ✂️ Crop: the cropped photo replaces the original in the same slot ──
  const replaceSavedPortfolioImage = async (i, file) => {
    setMessage("⏳ Uploading cropped photo...");
    const uploaded = await uploadFile(file, "vendor-portfolio");
    if (!uploaded) { setMessage("❌ Couldn't upload the cropped photo."); return; }
    const url = tagOrig(uploaded, getOrigUrl(portfolioImages[i]) || baseUrl(portfolioImages[i]));
    setPortfolioImages(prev => prev.map((u, idx) => (idx === i ? url : u)));
    setPortfolioPositions(prev => prev.map((p, idx) => (idx === i ? { position: { x: 50, y: 50 }, zoom: 1 } : p)));
    setMessage("✅ Photo cropped — tap Save Profile to keep it.");
  };
  const replaceEditProductImage = async (i, file) => {
    setMessage("⏳ Uploading cropped photo...");
    const uploaded = await uploadFile(file, "vendor-portfolio");
    if (!uploaded) { setMessage("❌ Couldn't upload the cropped photo."); return; }
    const curSrc = editProductImages[i]?.src;
    const url = tagOrig(uploaded, getOrigUrl(curSrc) || baseUrl(curSrc));
    setEditProductImages(prev => prev.map((it, idx) => (idx === i ? { ...it, url, src: url, position: { x: 50, y: 50 } } : it)));
    setMessage("✅ Photo cropped — tap Save on the product to keep it.");
  };

  const restoreSavedPortfolioImage = (i) => {
    const orig = getOrigUrl(portfolioImages[i]);
    if (!orig) return;
    setPortfolioImages(prev => prev.map((u, idx) => (idx === i ? orig : u)));
    setPortfolioPositions(prev => prev.map((p, idx) => (idx === i ? { position: { x: 50, y: 50 }, zoom: 1 } : p)));
    setMessage("↩ Original photo restored — tap Save Profile to keep it.");
  };
  const restoreEditProductImage = (i) => {
    const orig = getOrigUrl(editProductImages[i]?.src);
    if (!orig) return;
    setEditProductImages(prev => prev.map((it, idx) => (idx === i ? { ...it, url: orig, src: orig, position: { x: 50, y: 50 } } : it)));
  };
  // ── ✂️ Crop on a NEW (not yet saved) photo: the original is kept too, so it can be restored
  // before AND after saving. ──
  const cropStaged = async (list, setList, i, file, bucket) => {
    const cur = list[i];
    const origFile = cur.origFile || cur.file;
    let origUrl = cur.origUrl;
    if (!origUrl) {
      setMessage("⏳ Saving the original photo...");
      origUrl = (await uploadFile(await compressImage(origFile), bucket)) || undefined;
      setMessage("");
    }
    setList(prev => prev.map((it, idx) => (idx === i ? { ...it, file, origFile, origUrl, position: { x: 50, y: 50 }, ...(it.zoom !== undefined ? { zoom: 1 } : {}) } : it)));
  };
  const restoreStaged = (setList, i) => setList(prev => prev.map((it, idx) => (idx === i && it.origFile ? { ...it, file: it.origFile, origFile: undefined, origUrl: undefined, position: { x: 50, y: 50 }, ...(it.zoom !== undefined ? { zoom: 1 } : {}) } : it)));

  const removePortfolioImage = (idx) => {
    setPortfolioImages(prev => prev.filter((_, i) => i !== idx));
    setPortfolioPositions(prev => prev.filter((_, i) => i !== idx));
  };

  // ── Drag to reorder: moves the photo from one slot to another in BOTH
  // arrays together so each photo keeps its own position/zoom. The saved
  // order IS the display order — the first 4 are the featured ones. ──
  const movePortfolioImage = (from, to) => {
    if (from === to || from < 0 || to < 0) return;
    const reorder = (arr) => { const a = [...arr]; const [item] = a.splice(from, 1); a.splice(to, 0, item); return a; };
    setPortfolioImages(prev => reorder(prev));
    setPortfolioPositions(prev => reorder(prev));
  };

  // ── Shop product order: the vendor's dragged order. The first 4 are pinned to
  // the top of the public shop; the rest keep rotating for each visitor. ──
  const reorderShopProducts = async (from, to) => {
    const ids = orderedShopProducts.map(p => p.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    setProductOrder(ids);
    const { error } = await supabase.from("profiles").update({ product_order: ids }).eq("id", userId);
    if (error) setMessage("❌ Couldn't save the product order: " + error.message);
  };

  const addProduct = async () => {
    if (!newProduct.title || !newProduct.price) { alert("Title and price are required."); return; }
    if (newProductImages.length === 0) { alert("At least one product image is required."); return; }
    if (shopProducts.length >= productLimit) { alert(`Your ${accountType} plan allows up to ${productLimit} products.`); return; }
    setMessage("⏳ Uploading product images...");
    const uploadedUrls = [];
    for (const item of newProductImages) {
      const comp = await compressImage(item.file, 1200, 0.9);
      const url = await uploadFile(comp, "vendor-portfolio");
      if (url) uploadedUrls.push(withProductPos(tagOrig(url, item.origUrl), item.position));
    }
    if (uploadedUrls.length === 0) return;
    const { error } = await supabase.from("vendor_products").insert({ vendor_id: userId, title: noLinks(newProduct.title), description: isPaidVendor ? newProduct.description : noLinks(newProduct.description), price: Math.round(parseFloat(newProduct.price) * 100), image_url: uploadedUrls[0], images: uploadedUrls, is_active: true });
    if (error) { setMessage("❌ Error: " + error.message); return; }
    clearDrafts(["newProductTitle", "newProductDescription", "newProductPrice"]);
    setMessage("✅ Product added!");
    setNewProduct({ title: "", description: "", price: "" });
    setNewProductImages([]); setNewProductImageKey(k => k + 1);
    await loadProducts(userId);
  };

  const saveEditProduct = async () => {
    if (!editForm.title || !editForm.price) { alert("Title and price are required."); return; }
    // Apply each image's current drag position into its URL.
    let updatedImages = editProductImages.map(item => withProductPos(item.url, item.position));
    if (editProductNewFiles.length > 0) {
      setMessage("⏳ Uploading new images...");
      const remaining = productImageLimit - updatedImages.length;
      for (const item of editProductNewFiles.slice(0, remaining)) {
        const comp = await compressImage(item.file, 1200, 0.9);
        const url = await uploadFile(comp, "vendor-portfolio");
        if (url) updatedImages.push(withProductPos(tagOrig(url, item.origUrl), item.position));
      }
    }
    const { error } = await supabase.from("vendor_products").update({ title: noLinks(editForm.title), description: isPaidVendor ? editForm.description : noLinks(editForm.description), price: Math.round(parseFloat(editForm.price) * 100), image_url: updatedImages[0] || null, images: updatedImages }).eq("id", editingProduct);
    if (error) { setMessage("❌ Error: " + error.message); return; }
    clearDrafts([`editProduct_${editingProduct}_title`, `editProduct_${editingProduct}_description`, `editProduct_${editingProduct}_price`]);
    setMessage("✅ Product updated!"); setEditingProduct(null);
    setEditProductNewFiles([]); setEditProductFileKey(k => k + 1);
    await loadProducts(userId);
  };

  const removeEditImage = (url) => setEditProductImages(editProductImages.filter(item => item.url !== url));
  const toggleProduct = async (id, current) => { await supabase.from("vendor_products").update({ is_active: !current }).eq("id", id); await loadProducts(userId); };
  const deleteProduct = async (id) => { if (!confirm("Delete this product?")) return; await supabase.from("vendor_products").delete().eq("id", id); await loadProducts(userId); };

  const submitMarkSale = async () => {
    if (!markSaleEmail.trim() || !markSaleEmail.includes("@")) { setMarkSaleMessage("⚠️ Enter a valid buyer email."); return; }
    if (!markSaleProofFile) { setMarkSaleMessage("⚠️ Upload a screenshot of the payment as proof."); return; }
    setMarkingSale(true); setMarkSaleMessage("⏳ Uploading proof...");
    try {
      const comp = await compressImage(markSaleProofFile, 1200, 0.9);
      const proofUrl = await uploadFile(comp, "payment-proofs");
      if (!proofUrl) { setMarkSaleMessage("❌ Failed to upload proof image."); setMarkingSale(false); return; }

      setMarkSaleMessage("⏳ Recording sale...");
      const res = await fetch("/api/mark-manual-sale", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorId: userId, productId: markSaleProductId, buyerEmail: markSaleEmail.trim(), paymentMethod: markSaleMethod, proofImageUrl: proofUrl }),
      });
      const data = await res.json();
      if (data.success) {
        setMarkSaleMessage("✅ Sale recorded! Buyer can review now — subject to admin review within 3 business days.");
        setTimeout(() => { setMarkSaleProductId(null); setMarkSaleEmail(""); setMarkSaleProofFile(null); setMarkSaleMessage(""); }, 3000);
      } else {
        setMarkSaleMessage("❌ " + data.error);
      }
    } catch (err) {
      setMarkSaleMessage("❌ " + err.message);
    }
    setMarkingSale(false);
  };

  const orderedShopProducts = (() => {
    const byId = new Map(shopProducts.map(p => [p.id, p]));
    const inOrder = productOrder.map(id => byId.get(id)).filter(Boolean);
    const seen = new Set(inOrder.map(p => p.id));
    return [...inOrder, ...shopProducts.filter(p => !seen.has(p.id))];
  })();

  const [handleTaken, setHandleTaken] = useState(false);
  useEffect(() => {
    const me = userId;
    if (!handle || !isValidHandle(handle) || !me) { setHandleTaken(false); return undefined; }
    const timer = setTimeout(async () => {
      const safe = handle.replace(/[\\%_]/g, "\\$&");
      let taken = false;
      const rpc = await supabase.rpc("handle_taken", { h: handle, me });
      if (!rpc.error) taken = !!rpc.data;
      else {
        const { data } = await supabase.from("profiles").select("id").ilike("handle", safe).neq("id", me).limit(1);
        taken = !!(data && data.length);
      }
      setHandleTaken(taken);
    }, 500);
    return () => clearTimeout(timer);
  }, [handle, userId]); // eslint-disable-line

  if (loading) return <div style={{ padding: 20 }}>Loading...</div>;

  return (
    <div style={{ maxWidth: 700, margin: "auto", padding: 20, fontFamily: "sans-serif" }}>
      {/* ── UPLOADING OVERLAY ── */}
      {(saving || repoUploading) && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.75)", zIndex: 9999, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 30, textAlign: "center" }}>
          <style>{`@keyframes epm-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
          <div style={{ fontSize: 56, animation: "epm-spin 1.6s linear infinite", marginBottom: 20 }}>⏳</div>
          <p style={{ color: "white", fontWeight: "bold", fontSize: 17, margin: "0 0 8px" }}>Uploading your files...</p>
          <p style={{ color: "#ddd", fontSize: 14, maxWidth: 320, lineHeight: 1.6, margin: 0 }}>Photos can take a moment, especially on mobile data. Please stay on this page and be patient.</p>
        </div>
      )}

      <h1 style={{ marginBottom: 20 }}>Edit Vendor Profile</h1>
      <div style={{ display: "flex", marginBottom: 24, borderBottom: "2px solid #ddd" }}>
        <button onClick={() => setActiveTab("profile")} style={{ flex: 1, padding: 12, fontWeight: activeTab === "profile" ? "bold" : "normal", borderBottom: activeTab === "profile" ? "4px solid #701890" : "none", background: "none", border: "none", cursor: "pointer" }}>📋 Profile</button>
        <button onClick={() => setActiveTab("shop")} style={{ flex: 1, padding: 12, fontWeight: activeTab === "shop" ? "bold" : "normal", borderBottom: activeTab === "shop" ? "4px solid #701890" : "none", background: "none", border: "none", cursor: "pointer" }}>🛒 Shop / Products</button>
      </div>

      {activeTab === "profile" && (
        <>
          <input placeholder="Business name * — shown at the top of your page (e.g. Sweet Treats Bakery)" value={businessName} onChange={e => fBusinessName(noLinks(e.target.value))} style={iS} />
          <div style={{ marginBottom: 12 }}>
            <input placeholder="Page link name — letters & numbers only (e.g. SweetTreats)" value={handle} onChange={e => fHandle(e.target.value)} style={{ ...iS, marginBottom: 4, borderColor: handle && !isValidHandle(handle) ? "#cc0000" : "#d1d5db" }} />
            {handle ? (isValidHandle(handle) ? (handleTaken ? <p style={{ margin: 0, fontSize: 12, color: "#cc0000" }}>❌ That page link name is already taken. Please choose a different one.</p> : <p style={{ margin: 0, fontSize: 12, color: "#166534" }}>✅ app.entrepromarket.com/vendor/{handle}</p>) : <p style={{ margin: 0, fontSize: 12, color: "#cc0000" }}>❌ Only letters, numbers, hyphens and underscores. No spaces.</p>) : <p style={{ margin: 0, fontSize: 12, color: "#888" }}>Your URL: app.entrepromarket.com/vendor/YourHandle</p>}
          </div>
          <select value={category} onChange={e => fCategory(e.target.value)} style={iS}>
            <option value="">Select a Category...</option>
            {["DJ","Photographer","Videographer","Caterer","Decorator","Florist","Hair & Makeup","Music","Bakery","Clothing & Apparel","Jewelry","Crafts & Art","Food & Beverage","Health & Wellness","Entertainment","Security","Transportation","Poetry & Literature","Performing Arts","Theater & Acting","Other"].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="City where you are based (e.g. Atlanta)" value={city} onChange={e => fCity(noLinks(e.target.value))} style={iS} />
          <input placeholder="State (e.g. Georgia)" value={state} onChange={e => fState(noLinks(e.target.value))} style={iS} />
          <RichTextArea value={description} onChange={(v) => fDescription(v)} canLink={false} blockedHere canPhone={isPaidVendor} placeholder="Tell shoppers about your business — what you sell and what makes you special" style={{ ...iS, resize: "vertical" }} rows={4} />
          <input placeholder="Search tags, separated by commas (e.g. candles, handmade, gifts)" value={tags} onChange={e => fTags(noLinks(e.target.value))} style={iS} />
          <div style={{ backgroundColor: "#fff0f0", border: "1px solid #f5c6c6", borderRadius: 6, padding: "10px 14px", marginBottom: 12, fontSize: 13, color: "#cc0000" }}>⚠️ Links must be public or they may not open correctly.</div>
          <input placeholder="Your website link (e.g. https://yourwebsite.com)" value={website} onChange={e => fWebsite(e.target.value)} style={iS} />
          <input placeholder="Your Instagram link (or @username)" value={instagram} onChange={e => fInstagram(e.target.value)} style={iS} />
          <input placeholder="Your Facebook page link" value={facebook} onChange={e => fFacebook(e.target.value)} style={iS} />
          <input placeholder="Your TikTok link (or @username)" value={tiktok} onChange={e => fTiktok(e.target.value)} style={iS} />
          <input placeholder="Your YouTube channel link" value={youtube} onChange={e => fYoutube(e.target.value)} style={iS} />
          <input placeholder="Your X / Twitter link (or @username)" value={xTwitter} onChange={e => fXTwitter(e.target.value)} style={iS} />

              <div style={{ marginTop: 16, marginBottom: 8 }}>
            <label style={lS}>Logo <span style={{ color: "#cc0000" }}>*</span></label>
            {editingLogo ? (
              <ImageEditor
                src={logoEditSrc}
                aspect={null}
                onCancel={() => setEditingLogo(false)}
                onDone={(file, previewUrl) => { setLogoFile(file); setLogoFilePreview(previewUrl); setEditingLogo(false); }}
              />
            ) : (logoFilePreview || logoUrl) ? (
              <div style={{ maxWidth: 220, marginBottom: 8, position: "relative" }}>
                <div style={{ borderRadius: 8, overflow: "hidden", border: "2px solid #701890" }}>
                  <img src={logoFilePreview || logoUrl} style={{ width: "100%", height: "auto", display: "block" }} />
                </div>
                <button type="button" onClick={() => { setLogoEditSrc(logoOriginalSrc || logoFilePreview || logoUrl); setEditingLogo(true); }} style={{ position: "absolute", bottom: 8, right: 8, background: "rgba(0,0,0,0.6)", color: "white", border: "none", borderRadius: 10, padding: "4px 10px", fontSize: 11, cursor: "pointer" }}>🎯 Reposition</button>
              </div>
            ) : (
              <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "10px 14px", marginBottom: 10 }}><p style={{ margin: 0, fontSize: 13, color: "#991b1b", fontWeight: "bold" }}>⚠️ A logo image is required to save your profile.</p></div>
            )}
            {!editingLogo && (
              <>
                <input type="file" accept="image/*" onChange={e => { const f = e.target.files[0]; if (!f) return; const url = URL.createObjectURL(f); setLogoOriginalSrc(url); setLogoEditSrc(url); setEditingLogo(true); e.target.value = ""; }} style={{ display: "block", marginBottom: 10 }} />
                <button type="button" onClick={() => setShowLogoPicker(!showLogoPicker)} style={{ padding: "4px 12px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, cursor: "pointer", fontSize: 12 }}>{showLogoPicker ? "Hide" : "Browse Placeholders"}</button>
                {showLogoPicker && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))", gap: 10, marginTop: 10, padding: 12, backgroundColor: "#f9f9f9", borderRadius: 8, border: "1px solid #eee" }}>
                    {DEFAULT_LOGOS.map((src, i) => (
                      <div key={i} onClick={() => { setLogoOriginalSrc(src); setLogoEditSrc(src); setShowLogoPicker(false); setEditingLogo(true); }}
                        style={{ height: 80, borderRadius: 8, overflow: "hidden", cursor: "pointer", border: "2px solid transparent" }}>
                        <img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div style={{ marginTop: 20, marginBottom: 8 }}>
            <label style={lS}>Portfolio</label>
            <p style={{ fontSize: 12, color: portfolioImages.length >= photoLimit ? "#cc0000" : "#888", marginBottom: 8, fontWeight: "bold" }}>{portfolioImages.length} / {photoLimit} images</p>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
            <HelpTip title="Portfolio photos">
              <p style={{ margin: "0 0 8px" }}>⚠️ JPG, PNG or WebP only — no HEIC. If a photo won't show, pick it from your Gallery app (not Google Photos).</p>
              <p style={{ margin: "0 0 8px" }}><strong>✂️ Crop</strong> — tap the purple button under a photo to cut it down. Changed your mind? Tap <strong>↩ Restore original</strong> to undo the crop, any time.</p>
              <p style={{ margin: "0 0 8px" }}><strong>✋ Adjust</strong> — tap the green button, then pinch to zoom and drag to move the photo. Tap <strong>✓ Done</strong> when finished.</p>
              {canReorder && <p style={{ margin: "0 0 8px" }}><strong>⠿ Number</strong> — hold and drag the number on a photo to move it. The first {FEATURED_COUNT} photos are pinned at the top of your page.</p>}
              <p style={{ margin: 0 }}>Then tap <strong>Save Profile</strong> at the bottom to keep your changes.</p>
            </HelpTip>
          </div>
            {portfolioImages.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 10, marginBottom: 12 }}>
                {portfolioImages.map((img, i) => (
                  <div key={img} ref={portfolioDrag.setItemRef(i)} style={{ position: "relative", borderRadius: 8, ...portfolioDrag.itemStyle(i) }}>
                    <PositionablePortfolioImage
                      src={img}
                      onReplace={(file) => replaceSavedPortfolioImage(i, file)}
                      onRestore={() => restoreSavedPortfolioImage(i)}
                      position={portfolioPositions[i]?.position || { x: 50, y: 50 }}
                      zoom={portfolioPositions[i]?.zoom || 1}
                      onChange={(pos) => setPortfolioPositions(prev => prev.map((p, idx) => idx === i ? { ...p, position: pos } : p))}
                      onZoomChange={(z) => setPortfolioPositions(prev => prev.map((p, idx) => idx === i ? { ...p, zoom: z } : p))}
                    />
                    <button onClick={() => removePortfolioImage(i)} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: 12, lineHeight: "22px", textAlign: "center", padding: 0 }}>×</button>
                    {canReorder && (
                      <div
                        {...portfolioDrag.handleProps(i)}
                        title="Hold and drag to reorder"
                        style={{ position: "absolute", top: 4, left: 4, ...portfolioDrag.handleBaseStyle, background: i < FEATURED_COUNT ? "#AABB23" : "rgba(0,0,0,0.6)", color: "white", borderRadius: 10, padding: "4px 9px", fontSize: 13, fontWeight: "bold" }}
                      >⠿ {i + 1}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {portfolioFiles.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <HelpTip title="New photos">
                <p style={{ margin: "0 0 8px" }}>Your new photos upload when you tap <strong>Save Profile</strong> at the bottom.</p>
                <p style={{ margin: "0 0 8px" }}><strong>✂️ Crop</strong> cuts a photo down (you can restore the original later). <strong>✋ Adjust</strong> lets you pinch to zoom and drag to move it.</p>
              </HelpTip>
            </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 10 }}>
                  {portfolioFiles.map((item, i) => (
                    <div key={i} style={{ position: "relative" }}>
                      <PositionablePortfolioImage
                        src={previewUrl(item.file)}
                        onReplace={(file) => cropStaged(portfolioFiles, setPortfolioFiles, i, file, "vendor-portfolio")}
                      onRestore={() => restoreStaged(setPortfolioFiles, i)}
                      canRestore={!!item.origFile}
                      cropSrc={item.origFile ? previewUrl(item.origFile) : undefined}
                        position={item.position}
                        zoom={item.zoom}
                        onChange={(pos) => setPortfolioFiles(prev => prev.map((it, idx) => idx === i ? { ...it, position: pos } : it))}
                        onZoomChange={(z) => setPortfolioFiles(prev => prev.map((it, idx) => idx === i ? { ...it, zoom: z } : it))}
                      />
                      <button onClick={() => setPortfolioFiles(prev => prev.filter((_, idx) => idx !== i))} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: 12, lineHeight: "22px", textAlign: "center", padding: 0 }}>×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {portfolioImages.length + portfolioFiles.length < photoLimit && (
              <input type="file" accept="image/*" multiple onChange={e => {
                const remaining = photoLimit - portfolioImages.length - portfolioFiles.length;
                const files = Array.from(e.target.files).slice(0, remaining);
                if (Array.from(e.target.files).length > remaining) alert(`You can only add ${remaining} more image(s).`);
                e.target.value = "";
                if (files.length === 0) return;
                setPortfolioFiles(prev => [...prev, ...files.map(file => ({ file, position: { x: 50, y: 50 }, zoom: 1 }))]);
              }} />
            )}
          </div>

          {videoLimit > 0 && (
            <div style={{ marginBottom: 20 }}>
              <label style={lS}>🎬 Video Links (up to {videoLimit}) — YouTube, Instagram or TikTok</label>
              {Array.from({ length: videoLimit }).map((_, i) => <input key={i} value={videoUrls[i] || ""} onChange={e => { const u = [...videoUrls]; u[i] = e.target.value; setVideoUrls(u); }} placeholder={`Video ${i + 1} — paste a YouTube, Instagram or TikTok link`} style={iS} />)}
            </div>
          )}

          {message && <p style={{ padding: "12px 16px", backgroundColor: message.startsWith("✅") ? "#f0fdf4" : message.startsWith("❌") ? "#fef2f2" : "#eff6ff", border: `1px solid ${message.startsWith("✅") ? "#86efac" : message.startsWith("❌") ? "#fca5a5" : "#93c5fd"}`, borderRadius: 6, color: message.startsWith("✅") ? "#166534" : message.startsWith("❌") ? "#991b1b" : "#1e40af", fontWeight: "bold", marginTop: 16 }}>{message}</p>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 24 }}>
            <button onClick={() => router.replace("/vendor-dashboard")} style={{ padding: "12px 20px", backgroundColor: "#ccc", border: "none", borderRadius: 20, fontWeight: "bold", cursor: "pointer" }}>← Back</button>
            <button onClick={handleSave} disabled={saving} style={{ padding: "12px 24px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 20, fontWeight: "bold", cursor: "pointer" }}>{saving ? "Saving..." : "Save Profile"}</button>
          </div>
        </>
      )}

{activeTab === "shop" && (
        <div>
          <div style={{ backgroundColor: "#f9ffe8", border: "1px solid #AABB23", borderRadius: 8, padding: "14px 16px", marginBottom: 20 }}>
            <label style={{ ...lS, color: "#888B00", marginBottom: 10 }}>💸 Your Payment Handles</label>
            <p style={{ fontSize: 12, color: "#888", marginBottom: 10, marginTop: -4 }}>Buyers send payments directly to these accounts.</p>
            <input placeholder="CashApp $cashtag buyers pay (e.g. $YourHandle)" value={cashappHandle} onChange={e => setCashappHandle(e.target.value)} style={iS} />
            <input placeholder="Venmo username buyers pay (e.g. @YourHandle)" value={venmoHandle} onChange={e => setVenmoHandle(e.target.value)} style={iS} />
            <button onClick={async () => { setSaving(true); await supabase.from("profiles").update({ cashapp_handle: cashappHandle.replace(/^\$/, "").trim(), venmo_handle: venmoHandle.replace(/^@/, "").trim() }).eq("id", userId); setSaving(false); setMessage("✅ Payment handles saved!"); }} style={{ padding: "8px 20px", backgroundColor: "#AABB23", color: "white", border: "none", borderRadius: 6, fontWeight: "bold", cursor: "pointer", fontSize: 13 }}>{saving ? "Saving..." : "Save Handles"}</button>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <h2 style={{ margin: 0 }}>Your Products</h2>
            <span style={{ fontSize: 13, color: shopProducts.length >= productLimit ? "#cc0000" : "#888", fontWeight: "bold" }}>{shopProducts.length} / {productLimit}</span>
          </div>
          <p style={{ fontSize: 12, color: "#888", marginBottom: 16, marginTop: 0 }}>Your <strong style={{ textTransform: "capitalize" }}>{accountType}</strong> plan: up to <strong>{productLimit} products</strong>, <strong>{productImageLimit} images</strong> each.</p>
          {canReorder && shopProducts.length > 0 && (<div style={{ margin: "0 0 12px" }}><HelpTip title="Reordering"><p style={{ margin: 0 }}>Hold and drag the ⠿ handle to reorder. The first 4 are pinned to the top of your shop; the rest rotate for each visitor.</p></HelpTip></div>)}

          {shopProducts.length >= productLimit && <div style={{ backgroundColor: "#fff8e1", border: "1px solid #f0c040", borderRadius: 8, padding: "12px 16px", marginBottom: 24, fontSize: 13, color: "#856404" }}>⚠️ You've reached your {productLimit}-product limit. Upgrade to add more.</div>}

          {shopProducts.length < productLimit && (
            <div style={{ backgroundColor: "#f9f9f9", border: "1px solid #eee", borderRadius: 10, padding: 16, marginBottom: 24 }}>
              <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>➕ Add New Product</h3>
              <input placeholder="Product name * (e.g. Vanilla Soy Candle)" value={newProduct.title} onChange={e => fNewProductTitle(noLinks(e.target.value))} style={iS} />
              <RichTextArea value={newProduct.description} onChange={(v) => fNewProductDescription(v)} canLink={isPaidVendor} placeholder="Describe your product — size, materials, colors, how it is used" style={{ ...iS, height: 80, resize: "vertical" }} />
              <input type="number" step="0.01" placeholder="Price in USD * (e.g. 19.99)" value={newProduct.price} onChange={e => fNewProductPrice(e.target.value)} style={iS} />
              <label style={lS}>Product Images * <span style={{ fontSize: 12, color: "#888", fontWeight: "normal" }}>(up to {productImageLimit} — first is main. Tap ✂️ Crop to cut a photo, or ✋ Adjust to move it)</span></label>
              {newProductImages.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10, marginBottom: 12 }}>
                  {newProductImages.map((item, i) => (
                    <div key={i} style={{ position: "relative" }}>
                      <PositionableProductImage
                        src={previewUrl(item.file)}
                        onReplace={(file) => cropStaged(newProductImages, setNewProductImages, i, file, "vendor-portfolio")}
                    onRestore={() => restoreStaged(setNewProductImages, i)}
                    canRestore={!!item.origFile}
                    cropSrc={item.origFile ? previewUrl(item.origFile) : undefined}
                        position={item.position}
                        onChange={(pos) => setNewProductImages(prev => prev.map((it, idx) => idx === i ? { ...it, position: pos } : it))}
                        badge={i === 0 && <div style={{ position: "absolute", bottom: 4, left: 6, backgroundColor: "#701890", color: "white", fontSize: 9, padding: "2px 6px", borderRadius: 4, fontWeight: "bold" }}>MAIN</div>}
                      />
                      <button onClick={() => setNewProductImages(prev => prev.filter((_, idx) => idx !== i))} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: 12, lineHeight: "22px", textAlign: "center", padding: 0 }}>×</button>
                    </div>
                  ))}
                </div>
              )}
              {newProductImages.length < productImageLimit && (
                <input key={newProductImageKey} type="file" accept="image/*" multiple onChange={e => {
                  const remaining = productImageLimit - newProductImages.length;
                  const files = Array.from(e.target.files).slice(0, remaining);
                  e.target.value = "";
                  if (files.length === 0) return;
                  setNewProductImages(prev => [...prev, ...files.map(file => ({ file, position: { x: 50, y: 50 } }))]);
                }} style={{ display: "block", marginBottom: 12 }} />
              )}
              <button onClick={addProduct} style={{ padding: "12px 24px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 8, fontWeight: "bold", cursor: "pointer" }}>Add Product</button>
            </div>
          )}

          {accountType !== "free" && (
            <div style={{ marginBottom: 14 }}>
        <HelpTip title="About reviews">
          <p style={{ margin: 0 }}>ℹ️ As a {accountType} vendor, reviews on your products require a verified purchase. Use "💸 Mark Sale Paid" below for CashApp/Venmo sales — the buyer gets review access right away, subject to a proof review by Entre PRO Market within 3 business days.</p>
        </HelpTip>
      </div>
          )}

          {shopProducts.length === 0 ? <p style={{ color: "#888", textAlign: "center" }}>No products yet. Add your first product above!</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {orderedShopProducts.map((p, pIdx) => {
                const productImages = p.images?.length > 0 ? p.images : (p.image_url ? [p.image_url] : []);
                const mainParsed = productImages[0] ? parseProductPos(productImages[0]) : null;
                return (
                  <div key={p.id} ref={productDrag.setItemRef(pIdx)} style={{ position: "relative", backgroundColor: "white", border: `1px solid ${p.is_active ? "#eee" : "#fca5a5"}`, borderRadius: 10, padding: 14, display: "flex", gap: 14, alignItems: "flex-start", ...productDrag.itemStyle(pIdx) }}>
                    {canReorder && editingProduct !== p.id && (
                      <div
                        {...productDrag.handleProps(pIdx)}
                        title="Hold and drag to reorder"
                        style={{ position: "absolute", top: 8, right: 8, zIndex: 2, ...productDrag.handleBaseStyle, background: pIdx < 4 ? "#AABB23" : "rgba(0,0,0,0.55)", color: "white", borderRadius: 10, padding: "4px 9px", fontSize: 13, fontWeight: "bold" }}
                      >⠿ {pIdx + 1}</div>
                    )}
                    {mainParsed && <div style={{ width: 80, height: 100, borderRadius: 8, overflow: "hidden", border: "1px solid #e5e7eb", flexShrink: 0 }}><img src={mainParsed.src} alt={p.title} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${mainParsed.position.x}% ${mainParsed.position.y}%`, display: "block" }} /></div>}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {editingProduct === p.id ? (
                        <>
                          <input value={editForm.title} placeholder="Product name (e.g. Vanilla Soy Candle)" onChange={e => fEditTitle(noLinks(e.target.value))} style={{ ...iS, marginBottom: 6 }} />
                          <RichTextArea value={editForm.description} onChange={(v) => fEditDescription(v)} canLink={isPaidVendor} placeholder="Describe your product — size, materials, colors, how it is used" style={{ ...iS, height: 60, resize: "vertical", marginBottom: 6 }} />
                          <input type="number" step="0.01" value={editForm.price} placeholder="Price in USD (e.g. 19.99)" onChange={e => fEditPrice(e.target.value)} style={{ ...iS, marginBottom: 8 }} />
                          {editProductImages.length > 0 && (
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, marginBottom: 8 }}>
                              {editProductImages.map((item, i) => (
                                <div key={i} style={{ position: "relative" }}>
                                  <PositionableProductImage
                                    src={item.src}
                                    onReplace={(file) => replaceEditProductImage(i, file)}
                                onRestore={() => restoreEditProductImage(i)}
                                    position={item.position}
                                    onChange={(pos) => setEditProductImages(prev => prev.map((it, idx) => idx === i ? { ...it, position: pos } : it))}
                                    badge={i === 0 && <div style={{ position: "absolute", bottom: 4, left: 6, backgroundColor: "#701890", color: "white", fontSize: 9, padding: "2px 6px", borderRadius: 4, fontWeight: "bold" }}>MAIN</div>}
                                  />
                                  <button onClick={() => removeEditImage(item.url)} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: 12, lineHeight: "22px", textAlign: "center", padding: 0 }}>×</button>
                                </div>
                              ))}
                            </div>
                          )}
                          {editProductNewFiles.length > 0 && (
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, marginBottom: 8 }}>
                              {editProductNewFiles.map((item, i) => (
                                <div key={i} style={{ position: "relative" }}>
                                  <PositionableProductImage
                                    src={previewUrl(item.file)}
                                    onReplace={(file) => cropStaged(editProductNewFiles, setEditProductNewFiles, i, file, "vendor-portfolio")}
                                onRestore={() => restoreStaged(setEditProductNewFiles, i)}
                                canRestore={!!item.origFile}
                                cropSrc={item.origFile ? previewUrl(item.origFile) : undefined}
                                    position={item.position}
                                    onChange={(pos) => setEditProductNewFiles(prev => prev.map((it, idx) => idx === i ? { ...it, position: pos } : it))}
                                  />
                                  <button onClick={() => setEditProductNewFiles(prev => prev.filter((_, idx) => idx !== i))} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: 12, lineHeight: "22px", textAlign: "center", padding: 0 }}>×</button>
                                </div>
                              ))}
                            </div>
                          )}
                          {(editProductImages.length + editProductNewFiles.length) < productImageLimit && (
                            <div style={{ marginBottom: 8 }}>
                              <label style={{ fontSize: 12, color: "#555", display: "block", marginBottom: 4 }}>Add more ({editProductImages.length + editProductNewFiles.length}/{productImageLimit}) — drag each to position</label>
                              <input key={editProductFileKey} type="file" accept="image/*" multiple onChange={e => {
                                const remaining = productImageLimit - (editProductImages.length + editProductNewFiles.length);
                                const files = Array.from(e.target.files).slice(0, remaining);
                                e.target.value = "";
                                if (files.length === 0) return;
                                setEditProductNewFiles(prev => [...prev, ...files.map(file => ({ file, position: { x: 50, y: 50 } }))]);
                              }} style={{ display: "block" }} />
                            </div>
                          )}
                          <div style={{ display: "flex", gap: 8 }}>
                            <button onClick={saveEditProduct} style={{ padding: "6px 14px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold", fontSize: 12 }}>Save</button>
                            <button onClick={() => { setEditingProduct(null); setEditProductNewFiles([]); setEditProductFileKey(k => k + 1); }} style={{ padding: "6px 14px", backgroundColor: "#ccc", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold", fontSize: 12 }}>Cancel</button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p style={{ margin: "0 0 4px", fontWeight: "bold", fontSize: 14 }}>{p.title}</p>
                          {p.description && <p style={{ margin: "0 0 4px", fontSize: 12, color: "#666" }}>{p.description}</p>}
                          <p style={{ margin: "0 0 8px", color: "#701890", fontWeight: "bold", fontSize: 14 }}>${(p.price / 100).toFixed(2)}</p>
                          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, backgroundColor: p.is_active ? "#f0fdf4" : "#fef2f2", color: p.is_active ? "#166534" : "#991b1b", fontWeight: "bold" }}>{p.is_active ? "Active" : "Hidden"}</span>

                          {markSaleProductId === p.id ? (
                            <div style={{ marginTop: 10, backgroundColor: "#f9ffe8", border: "1px solid #AABB23", borderRadius: 8, padding: 12 }}>
                              <p style={{ margin: "0 0 8px", fontWeight: "bold", fontSize: 12, color: "#888B00" }}>💸 Mark CashApp/Venmo Sale as Paid</p>
                              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                                <button onClick={() => setMarkSaleMethod("cashapp")} style={{ flex: 1, padding: "6px 10px", backgroundColor: markSaleMethod === "cashapp" ? "#00D632" : "#eee", color: markSaleMethod === "cashapp" ? "white" : "#555", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: "bold" }}>CashApp</button>
                                <button onClick={() => setMarkSaleMethod("venmo")} style={{ flex: 1, padding: "6px 10px", backgroundColor: markSaleMethod === "venmo" ? "#008CFF" : "#eee", color: markSaleMethod === "venmo" ? "white" : "#555", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: "bold" }}>Venmo</button>
                              </div>
                              <input placeholder="Buyer's email — the email on their Entre PRO Market account" value={markSaleEmail} onChange={e => setMarkSaleEmail(e.target.value)} style={{ ...iS, marginBottom: 8, fontSize: 13 }} />
                              <label style={{ fontSize: 12, fontWeight: "bold", color: "#555", display: "block", marginBottom: 4 }}>Screenshot proof of payment *</label>
                              {markSaleProofFile ? (
                                <div style={{ marginBottom: 8, position: "relative", maxWidth: 200 }}>
                                  <div style={{ borderRadius: 6, overflow: "hidden", border: "1px solid #AABB23" }}>
                                    <img src={URL.createObjectURL(markSaleProofFile)} alt="proof" style={{ width: "100%", height: "auto", display: "block" }} />
                                  </div>
                                  <button onClick={() => setMarkSaleProofFile(null)} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: 12 }}>×</button>
                                </div>
                              ) : (
                                <input type="file" accept="image/*" onChange={e => setMarkSaleProofFile(e.target.files[0] || null)} style={{ display: "block", marginBottom: 8 }} />
                              )}
                              <p style={{ fontSize: 11, color: "#888", margin: "0 0 8px" }}>The buyer must have an EntreProMarket account with this email. Buyer gets review access immediately — this proof will be reviewed by Entre PRO Market within 3 business days; a rejected proof removes the review.</p>
                              {markSaleMessage && <p style={{ fontSize: 12, margin: "0 0 8px", color: markSaleMessage.startsWith("✅") ? "#166534" : "#991b1b", fontWeight: "bold" }}>{markSaleMessage}</p>}
                              <div style={{ display: "flex", gap: 8 }}>
                                <button onClick={submitMarkSale} disabled={markingSale} style={{ padding: "6px 14px", backgroundColor: "#AABB23", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold", fontSize: 12 }}>{markingSale ? "Saving..." : "Confirm Sale"}</button>
                                <button onClick={() => { setMarkSaleProductId(null); setMarkSaleEmail(""); setMarkSaleProofFile(null); setMarkSaleMessage(""); }} style={{ padding: "6px 14px", backgroundColor: "#ccc", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold", fontSize: 12 }}>Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                              <button onClick={() => {
                                const imgs = p.images?.length > 0 ? p.images : (p.image_url ? [p.image_url] : []);
                                setEditingProduct(p.id);
                                setEditForm({
                                  title: loadDraft(`editProduct_${p.id}_title`, p.title),
                                  description: loadDraft(`editProduct_${p.id}_description`, p.description || ""),
                                  price: loadDraft(`editProduct_${p.id}_price`, (p.price / 100).toFixed(2)),
                                });
                                setEditProductImages(imgs.map(url => { const parsed = parseProductPos(url); return { url: parsed.src, src: parsed.src, position: parsed.position }; }));
                                setEditProductNewFiles([]);
                              }} style={{ padding: "5px 12px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: "bold" }}>Edit</button>
                              <button onClick={() => toggleProduct(p.id, p.is_active)} style={{ padding: "5px 12px", backgroundColor: p.is_active ? "#888" : "#AABB23", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: "bold" }}>{p.is_active ? "Hide" : "Show"}</button>
                              <button onClick={() => deleteProduct(p.id)} style={{ padding: "5px 12px", backgroundColor: "#cc0000", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: "bold" }}>Delete</button>
                              <button onClick={() => { setMarkSaleProductId(p.id); setMarkSaleEmail(""); setMarkSaleProofFile(null); setMarkSaleMessage(""); }} style={{ padding: "5px 12px", backgroundColor: "#00D632", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: "bold" }}>💸 Mark Sale Paid</button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {message && <p style={{ padding: "12px 16px", backgroundColor: message.startsWith("✅") ? "#f0fdf4" : "#fef2f2", borderRadius: 6, color: message.startsWith("✅") ? "#166534" : "#991b1b", fontWeight: "bold", marginTop: 16 }}>{message}</p>}
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 32 }}>
            <button onClick={() => setActiveTab("profile")} style={{ padding: "12px 20px", backgroundColor: "#ccc", border: "none", borderRadius: 20, fontWeight: "bold", cursor: "pointer" }}>← Back to Profile</button>
          </div>
        </div>
      )}
    </div>
  );
}

const iS = { display: "block", width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: 14, marginBottom: 12, boxSizing: "border-box" };
const lS = { display: "block", fontWeight: "bold", marginBottom: 6, fontSize: 14, color: "#333" };
