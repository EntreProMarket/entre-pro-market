// Deploy to: pages/event-registration.js
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "../lib/supabaseClient";
import { authHeaders } from "../lib/authFetch";

const PURPLE = "#701890";
const LIME = "#AABB23";
const inp = { width: "100%", padding: 11, border: "1px solid #ddd", borderRadius: 8, fontSize: 15, boxSizing: "border-box", fontFamily: "inherit", background: "white" };
const lbl = { fontSize: 13, fontWeight: "bold", color: "#444", display: "block", marginBottom: 4 };
const section = { background: "white", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16, marginBottom: 16 };
const heading = { margin: "0 0 12px", fontSize: 16, color: PURPLE, borderBottom: `2px solid ${LIME}`, paddingBottom: 6, letterSpacing: 0.3 };
const money = (n) => `$${Number(n || 0).toFixed(2)}`;
const stripHandle = (d) => String(d || "").replace(/^[$@]/, "").trim();
// [Bracketed] blanks are replaced by what Admin filled in (an empty blank shows nothing)
const TOKEN_RE = /\[[^\]\n]+\]/g;
const goHome = () => { try { window.sessionStorage.setItem("epmScrollTo", "reg-buttons"); } catch (e) {} window.location.assign("/home#reg-buttons"); };
const fillText = (s, fills) => { let i = -1; return String(s || "").replace(TOKEN_RE, (m) => { i += 1; return (fills && fills[`${i}:${m}`]) || ""; }); };

function Header({ cfg }) {
  return (
    <div style={{ textAlign: "center", marginBottom: 18 }}>
      <img src="/logo-circle.png" alt="Entre PRO Market" style={{ width: 90, height: 90, objectFit: "contain", borderRadius: "50%" }} />
      {cfg.eventTitle && <h1 style={{ margin: "10px 0 2px", fontSize: 24, color: PURPLE }}>{cfg.eventTitle}</h1>}
      {cfg.eventSubtitle && <div style={{ fontSize: 16, fontWeight: "bold", color: "#8a9a10" }}>{cfg.eventSubtitle}</div>}
    </div>
  );
}

function Shell({ children }) {
  return (
    <div style={{ minHeight: "100vh", background: "#faf7fc", padding: "16px 14px 60px" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <button onClick={goHome} style={{ background: "none", border: "none", color: PURPLE, fontWeight: "bold", cursor: "pointer", fontSize: 14, padding: "6px 0" }}>← Back to Home</button>
        {children}
      </div>
    </div>
  );
}

function Receipt({ items, feeCents, feeLabel, paid }) {
  const lines = items || [];
  const sub = lines.reduce((n, it) => n + Math.round((Number(it.price) || 0) * 100) * (it.qty || 0), 0);
  const fee = feeCents || 0;
  const row = { display: "flex", justifyContent: "space-between", gap: 10, padding: "4px 0" };
  return (
    <div style={{ textAlign: "left", background: "#fafafa", border: "1px solid #e5e7eb", borderRadius: 10, padding: 14, margin: "14px 0", fontSize: 14 }}>
      <div style={{ fontWeight: "bold", marginBottom: 6 }}>🧾 {paid ? "Receipt" : "Your order"}</div>
      {lines.map((it) => (
        <div key={it.id} style={row}>
          <span>{it.group ? it.group + " - " : ""}{it.label}{it.qty > 1 ? ` × ${it.qty}` : ""}</span>
          <span>${((Number(it.price) || 0) * it.qty).toFixed(2)}</span>
        </div>
      ))}
      {fee > 0 && <div style={row}><span>{feeLabel || "Transaction fee"}</span><span>${(fee / 100).toFixed(2)}</span></div>}
      <div style={{ ...row, borderTop: "1px solid #ddd", marginTop: 6, paddingTop: 8, fontWeight: "bold", fontSize: 16 }}>
        <span>{paid ? "Total paid" : "Total"}</span><span style={{ color: PURPLE }}>${((sub + fee) / 100).toFixed(2)}</span>
      </div>
    </div>
  );
}

function TermsWindow({ terms, onClose }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "white", borderRadius: 14, maxWidth: 640, width: "100%", maxHeight: "86vh", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid #eee", fontWeight: "bold", fontSize: 17, color: PURPLE }}>📜 {terms.title || "Terms & Conditions"}</div>
        <div style={{ padding: 16, overflowY: "auto", whiteSpace: "pre-wrap", lineHeight: 1.55, fontSize: 14 }}>{terms.body}</div>
        <div style={{ padding: 12, borderTop: "1px solid #eee", textAlign: "right" }}>
          <button onClick={onClose} style={{ background: PURPLE, color: "white", border: "none", borderRadius: 10, padding: "10px 22px", fontWeight: "bold", cursor: "pointer" }}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default function EventRegistration() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [forms, setForms] = useState([]);
  const [form, setForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [qty, setQty] = useState({});
  const [files, setFiles] = useState({});
  const [method, setMethod] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const [notice, setNotice] = useState("");
  const [termsOpen, setTermsOpen] = useState(false);

  useEffect(() => {
    if (!router.isReady) return;
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      setUser(s?.session?.user || null);
      const fid = router.query.form;
      let q = supabase.from("event_registration_forms").select("*").order("created_at", { ascending: false });
      q = fid ? q.eq("id", fid) : q.eq("is_active", true);
      const { data } = await q;
      let list = data || [];
      const type = router.query.type;
      if (!fid && type) list = list.filter((f) => (f.config?.category || "vendor") === type);
      setForms(list);
      if (list.length === 1) setForm(list[0]);

      if (router.query.paid && router.query.session_id && s?.session) {
        try {
          const r = await fetch("/api/event-registration", { method: "POST", headers: await authHeaders(), body: JSON.stringify({ action: "verify", sessionId: router.query.session_id }) });
          const j = await r.json().catch(() => ({}));
          setDone(j.paid ? { paidNow: true, receipt: j.receipt } : { pendingCard: true });
        } catch (e) { setDone({ pendingCard: true }); }
      } else if (router.query.canceled) {
        setNotice("Your card payment was not completed. Your registration was saved as pending. You can contact us or register again with another payment option.");
      }
      setLoading(false);
    })();
  }, [router.isReady, router.query.form, router.query.type]);

  const cfg = form?.config || {};
  const blocks = cfg.blocks || [];
  const pay = cfg.payment || { methods: [] };
  const items = blocks.filter((b) => b.type === "rates").flatMap((b) => b.items || []);
  const total = items.reduce((sum, it) => sum + (Number(it.price) || 0) * (qty[it.id] || 0), 0);
  const chosen = (pay.methods || []).find((m) => m.id === method);
  const showFee = infoOpen || chosen?.kind === "stripe";
  const totalCents = Math.round(total * 100);
  const feeCents = chosen?.kind === "stripe" && totalCents > 0 ? Math.round((totalCents * (Number(pay.stripeFeePercent) || 0)) / 100) + Math.round((Number(pay.stripeFeeFlat) || 0) * 100) : 0;
  const grand = (totalCents + feeCents) / 100;
  const agreed = blocks.filter((b) => b.type === "agreement").every((b) => answers[`agree:${b.id}`] === true);
  const orderLines = items.filter((it) => (qty[it.id] || 0) > 0).map((it) => ({ ...it, qty: qty[it.id] }));

  const setA = (k, v) => setAnswers((a) => ({ ...a, [k]: v }));
  const step = (id, d) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(20, (q[id] || 0) + d)) }));

  const uploadFiles = async (fieldId, list) => {
    if (!user) { setError("Please log in first to attach files."); return; }
    setUploading(true); setError("");
    for (const file of Array.from(list).slice(0, 5)) {
      if (file.size > 10 * 1024 * 1024) { setError(`"${file.name}" is over 10 MB.`); continue; }
      const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: upErr } = await supabase.storage.from("registration-files").upload(path, file, { contentType: file.type });
      if (upErr) { setError("Upload failed: " + upErr.message); continue; }
      setFiles((f) => ({ ...f, [fieldId]: [...(f[fieldId] || []), { path, name: file.name }] }));
    }
    setUploading(false);
  };
  const removeFile = async (fieldId, path) => {
    await supabase.storage.from("registration-files").remove([path]);
    setFiles((f) => ({ ...f, [fieldId]: (f[fieldId] || []).filter((x) => x.path !== path) }));
  };

  const submit = async () => {
    setError(""); setBusy(true);
    const attachments = Object.entries(files).flatMap(([field, list]) => list.map((x) => ({ field, ...x })));
    const selections = Object.entries(qty).filter(([, n]) => n > 0).map(([id, n]) => ({ id, qty: n }));
    try {
      const r = await fetch("/api/event-registration", { method: "POST", headers: await authHeaders(), body: JSON.stringify({ action: "submit", formId: form.id, answers, selections, attachments, paymentMethod: method }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setError(j.error || "Something went wrong."); setBusy(false); return; }
      if (j.url) { window.location.assign(j.url); return; }
      setDone({ total: j.totalCents, method: j.method, items: j.items || [], emailed: !!j.emailed });
      window.scrollTo(0, 0);
    } catch (e) { setError("Could not reach the server. Please try again."); }
    setBusy(false);
  };

  if (loading) return <Shell><p style={{ textAlign: "center", color: "#888", marginTop: 60 }}>Loading…</p></Shell>;

  // Finished screens
  if (done) {
    const m = done.method;
    const amt = ((done.total || 0) / 100).toFixed(2);
    return (
      <Shell>
        <Header cfg={cfg} />
        <div style={{ ...section, textAlign: "center" }}>
          {done.paidNow ? (<><p style={{ fontSize: 42, margin: 0 }}>✅</p><h2 style={{ color: PURPLE }}>Payment received. You are registered!</h2>{done.receipt && <Receipt paid items={done.receipt.selections} feeCents={done.receipt.fee_cents} feeLabel={pay.stripeFeeLabel} />}<p style={{ fontSize: 13, color: "#666" }}>A receipt is also emailed to you.</p></>)
            : done.pendingCard ? (<><p style={{ fontSize: 42, margin: 0 }}>⏳</p><h2 style={{ color: PURPLE }}>Registration received</h2><p>We could not confirm your card payment yet. It will be checked, and we will mark it paid once it clears.</p></>)
            : (<>
                <p style={{ fontSize: 42, margin: 0 }}>🎉</p>
                <h2 style={{ color: PURPLE }}>Registration received!</h2>
                {(done.items || []).length > 0 && <Receipt items={done.items} />}
                {done.emailed && <p style={{ fontSize: 13, color: "#666" }}>A confirmation was emailed to you.</p>}
                {m && Number(amt) > 0 ? <p>Total: <strong>${amt}</strong>. Your registration shows as <strong>pending</strong> until your {m.label} payment is confirmed.</p> : <p>Thank you! We will be in touch.</p>}
                {m?.kind === "cashapp" && m.detail && <a href={`https://cash.app/$${stripHandle(m.detail)}/${amt}`} target="_blank" rel="noreferrer" style={{ display: "inline-block", background: "#00D632", color: "white", fontWeight: "bold", padding: "12px 20px", borderRadius: 10, textDecoration: "none" }}>Pay ${amt} on Cash App ({m.detail})</a>}
                {m?.kind === "venmo" && m.detail && <a href={`https://venmo.com/${stripHandle(m.detail)}?txn=pay&amount=${amt}&note=${encodeURIComponent(form?.title || "Event registration")}`} target="_blank" rel="noreferrer" style={{ display: "inline-block", background: "#008CFF", color: "white", fontWeight: "bold", padding: "12px 20px", borderRadius: 10, textDecoration: "none" }}>Pay ${amt} on Venmo ({m.detail})</a>}
                {m?.kind === "other" && m.detail && <p style={{ background: "#f3f4f6", padding: 12, borderRadius: 8, whiteSpace: "pre-wrap", textAlign: "left" }}>{m.detail}</p>}
              </>)}
          <button onClick={goHome} style={{ marginTop: 16, background: PURPLE, color: "white", border: "none", borderRadius: 10, padding: "12px 22px", fontWeight: "bold", cursor: "pointer" }}>Back to Home</button>
        </div>
        {cfg.footerText && <p style={{ textAlign: "center", color: "#666" }}>{cfg.footerText}</p>}
      </Shell>
    );
  }

  if (!form) {
    return (
      <Shell>
        <Header cfg={cfg} />
        {forms.length > 1 ? (
          <div>{forms.map((f) => (
            <button key={f.id} onClick={() => window.location.assign(`/event-registration?form=${f.id}`)} style={{ ...section, display: "block", width: "100%", textAlign: "left", cursor: "pointer" }}>
              <strong style={{ color: PURPLE }}>{f.config?.category === "performer" ? "🎭" : "⭐"} {f.config?.eventTitle || f.title}</strong><div style={{ color: "#666", fontSize: 13 }}>{f.config?.eventSubtitle}</div>
            </button>
          ))}</div>
        ) : <div style={{ ...section, textAlign: "center", color: "#666" }}>No event registration is open right now. Please check back soon!</div>}
      </Shell>
    );
  }

  return (
    <Shell>
      <Header cfg={cfg} />
      {notice && <div style={{ background: "#fff7ed", border: "1px solid #fdba74", borderRadius: 10, padding: 12, marginBottom: 14, fontSize: 14 }}>{notice}</div>}
      {cfg.terms?.body && <div style={{ textAlign: "center" }}><button onClick={() => setTermsOpen(true)} style={{ background: "white", border: `2px solid ${PURPLE}`, color: PURPLE, borderRadius: 10, padding: "9px 14px", fontWeight: "bold", cursor: "pointer", fontSize: 14, marginBottom: 12 }}>📜 {cfg.terms.buttonLabel || "Terms & Conditions"}</button></div>}
      {!user && (
        <div style={{ background: "#f5eefa", border: `1px solid ${PURPLE}`, borderRadius: 10, padding: 12, marginBottom: 14, fontSize: 14 }}>
          You need to be logged in to register. <button onClick={() => window.location.assign("/")} style={{ background: PURPLE, color: "white", border: "none", borderRadius: 8, padding: "6px 12px", fontWeight: "bold", cursor: "pointer", marginLeft: 6 }}>Log in</button>
        </div>
      )}

      {blocks.filter((b) => !(b.type === "text" && !fillText(b.body, b.fills).trim())).map((b) => (
        <div key={b.id} style={section}>
          {b.title && <h3 style={heading}>{b.title}</h3>}

          {b.type === "flyer" && (b.images || []).map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt="Event flyer" style={{ width: "100%", height: "auto", display: "block", borderRadius: 8, marginBottom: 10 }} /></a>
          ))}

          {b.type === "text" && <p style={{ margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{fillText(b.body, b.fills)}</p>}

          {b.type === "fields" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
              {(b.fields || []).map((f) => (
                <div key={f.id} style={{ gridColumn: f.half ? "auto" : "1 / -1" }}>
                  <label style={lbl}>{f.label}{f.required && <span style={{ color: "#b91c1c" }}> *</span>}</label>
                  {f.kind === "textarea" ? <textarea style={{ ...inp, minHeight: 90 }} value={answers[f.id] || ""} onChange={(e) => setA(f.id, e.target.value)} />
                    : f.kind === "select" ? (
                      <select style={inp} value={answers[f.id] || ""} onChange={(e) => setA(f.id, e.target.value)}>
                        <option value="">Choose…</option>
                        {(f.options || []).filter(Boolean).map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : f.kind === "list" ? (() => {
                      const names = Array.isArray(answers[f.id]) && answers[f.id].length ? answers[f.id] : [""];
                      return (
                        <div>
                          {names.map((n, ni) => (
                            <div key={ni} style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                              <input style={inp} placeholder={`Name ${ni + 1}`} value={n} onChange={(e) => setA(f.id, names.map((x, k) => (k === ni ? e.target.value : x)))} />
                              {names.length > 1 && <button onClick={() => setA(f.id, names.filter((_, k) => k !== ni))} style={{ background: "none", border: "none", color: "#b91c1c", fontWeight: "bold", cursor: "pointer", fontSize: 18 }}>✕</button>}
                            </div>
                          ))}
                          <button onClick={() => setA(f.id, [...names, ""])} style={{ background: LIME, color: "white", border: "none", borderRadius: 8, padding: "8px 14px", fontWeight: "bold", cursor: "pointer", fontSize: 14 }}>＋ Add another name</button>
                        </div>
                      );
                    })() : f.kind === "file" ? (
                      <div>
                        {(files[f.id] || []).map((x) => (
                          <div key={x.path} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f3f4f6", borderRadius: 8, padding: "6px 10px", marginBottom: 6, fontSize: 14 }}>
                            <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>📎 {x.name}</span>
                            <button onClick={() => removeFile(f.id, x.path)} style={{ background: "none", border: "none", color: "#b91c1c", cursor: "pointer", fontWeight: "bold" }}>✕</button>
                          </div>
                        ))}
                        <label style={{ display: "inline-block", background: LIME, color: "white", fontWeight: "bold", padding: "9px 14px", borderRadius: 8, cursor: "pointer", fontSize: 14 }}>
                          {uploading ? "Uploading…" : "＋ Attach files"}
                          <input type="file" multiple style={{ display: "none" }} onChange={(e) => { uploadFiles(f.id, e.target.files); e.target.value = ""; }} />
                        </label>
                        <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>Up to 10 MB each.</div>
                      </div>
                    )
                    : <input style={inp} type={f.kind === "email" ? "email" : f.kind === "date" ? "date" : f.kind === "phone" ? "tel" : "text"} value={answers[f.id] || ""} onChange={(e) => setA(f.id, e.target.value)} />}
                </div>
              ))}
            </div>
          )}

          {b.type === "rates" && (
            <div>
              {fillText(b.note, b.noteFills).trim() && <p style={{ margin: "0 0 12px", fontSize: 13, color: "#b91c1c", whiteSpace: "pre-wrap" }}>{fillText(b.note, b.noteFills)}</p>}
              {(b.items || []).map((it, i) => (
                <div key={it.id}>
                  {it.group && it.group !== (b.items[i - 1]?.group || "") && <div style={{ fontWeight: "bold", margin: "12px 0 6px", color: "#555" }}>{it.group}</div>}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "8px 0", borderBottom: "1px solid #f0f0f0" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 15 }}>{it.label}</div>
                      {it.note && <div style={{ fontSize: 12, color: "#888" }}>{it.note}</div>}
                    </div>
                    <div style={{ fontWeight: "bold", color: PURPLE, minWidth: 64, textAlign: "right" }}>{money(it.price)}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <button onClick={() => step(it.id, -1)} style={{ width: 32, height: 32, borderRadius: "50%", border: "1px solid #ddd", background: "white", fontSize: 18, cursor: "pointer" }}>−</button>
                      <span style={{ minWidth: 18, textAlign: "center", fontWeight: "bold" }}>{qty[it.id] || 0}</span>
                      <button onClick={() => step(it.id, 1)} style={{ width: 32, height: 32, borderRadius: "50%", border: "none", background: PURPLE, color: "white", fontSize: 18, cursor: "pointer" }}>+</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {b.type === "agreement" && (
            <div>
              <p style={{ margin: "0 0 12px", fontSize: 14, whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{b.body}</p>
              {cfg.terms?.body && <div><button onClick={() => setTermsOpen(true)} style={{ background: "white", border: `2px solid ${PURPLE}`, color: PURPLE, borderRadius: 10, padding: "9px 14px", fontWeight: "bold", cursor: "pointer", fontSize: 14, marginBottom: 12 }}>📜 {cfg.terms.buttonLabel || "Terms & Conditions"}</button></div>}
              <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 14, fontWeight: "bold", marginBottom: 12 }}>
                <input type="checkbox" checked={answers[`agree:${b.id}`] === true} onChange={(e) => setA(`agree:${b.id}`, e.target.checked)} style={{ marginTop: 3, width: 18, height: 18 }} />
                <span>{b.checkboxLabel || "I agree"} <span style={{ color: "#b91c1c" }}>*</span></span>
              </label>
              <label style={lbl}>{b.signatureLabel || "Authorized Signature"} <span style={{ color: "#b91c1c" }}>*</span></label>
              <input style={{ ...inp, marginBottom: 10, fontStyle: "italic" }} value={answers[`sig:${b.id}`] || ""} onChange={(e) => setA(`sig:${b.id}`, e.target.value)} />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                <div><label style={lbl}>{b.titleLabel || "Title"}</label><input style={inp} value={answers[`sigtitle:${b.id}`] || ""} onChange={(e) => setA(`sigtitle:${b.id}`, e.target.value)} /></div>
                <div><label style={lbl}>{b.dateLabel || "Date"}</label><input style={inp} type="date" value={answers[`sigdate:${b.id}`] || ""} onChange={(e) => setA(`sigdate:${b.id}`, e.target.value)} /></div>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Payment options, under the contract */}
      <div style={section}>
        <h3 style={{ ...heading, display: "flex", alignItems: "center", gap: 8 }}>
          {pay.title || "METHOD OF PAYMENT"}
          <button onClick={() => setInfoOpen((v) => !v)} aria-label="Payment fee information" title="Fee information" style={{ width: 26, height: 26, borderRadius: "50%", border: `2px solid ${PURPLE}`, background: infoOpen ? PURPLE : "white", color: infoOpen ? "white" : PURPLE, fontWeight: "bold", fontStyle: "italic", cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0 }}>i</button>
        </h3>
        {showFee && pay.feeNotice && (
          <div style={{ background: "#fffbeb", border: "1px solid #fcd34d", borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 14, lineHeight: 1.45 }}>⚠️ {pay.feeNotice}</div>
        )}
        {(pay.methods || []).map((m) => (
          <label key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, border: method === m.id ? `2px solid ${PURPLE}` : "1px solid #ddd", background: method === m.id ? "#f5eefa" : "white", borderRadius: 10, padding: 12, marginBottom: 8, cursor: "pointer" }}>
            <input type="radio" name="paymethod" checked={method === m.id} onChange={() => setMethod(m.id)} style={{ width: 18, height: 18 }} />
            <span style={{ fontWeight: "bold" }}>{m.label}</span>
            {m.kind !== "stripe" && m.detail && m.kind !== "other" && <span style={{ color: "#666", fontSize: 13 }}>{m.detail}</span>}
          </label>
        ))}
        {orderLines.length > 0 && <Receipt items={orderLines} feeCents={feeCents} feeLabel={pay.stripeFeeLabel} />}
        {orderLines.length === 0 && <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 18, fontWeight: "bold" }}><span>Total</span><span style={{ color: PURPLE }}>{money(0)}</span></div>}
      </div>

      {error && <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", color: "#b91c1c", borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 14, fontWeight: "bold" }}>❌ {error}</div>}
      {!agreed && <p style={{ color: "#b91c1c", fontSize: 13, fontWeight: "bold", margin: "0 0 8px" }}>⚠️ You must check the agreement box (after reading the terms) to register.</p>}
      <button onClick={submit} disabled={busy || uploading || !user || !agreed} style={{ width: "100%", background: !user || !agreed ? "#bbb" : `linear-gradient(135deg, ${PURPLE}, ${LIME})`, color: "white", border: "none", borderRadius: 12, padding: 16, fontSize: 17, fontWeight: "bold", cursor: !user || !agreed ? "not-allowed" : "pointer" }}>
        {busy ? "Sending…" : chosen?.kind === "stripe" && total > 0 ? `Submit & pay ${money(grand)} by card` : "Submit registration"}
      </button>
      {cfg.footerText && <p style={{ textAlign: "center", color: "#666", marginTop: 20, letterSpacing: 0.5 }}>{cfg.footerText}</p>}
      {termsOpen && cfg.terms?.body && <TermsWindow terms={cfg.terms} onClose={() => setTermsOpen(false)} />}
    </Shell>
  );
}
