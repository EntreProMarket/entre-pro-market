// Deploy to: components/AdminEventRegistrationTab.js
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { authHeaders } from "../lib/authFetch";

const PURPLE = "#701890";
const LIME = "#AABB23";
const uid = () => Math.random().toString(36).slice(2, 9);
const inp = { width: "100%", padding: 10, border: "1px solid #ddd", borderRadius: 8, fontSize: 14, boxSizing: "border-box", marginBottom: 8, fontFamily: "inherit" };
const lbl = { fontSize: 12, fontWeight: "bold", color: "#555", display: "block", marginBottom: 3 };
const btn = (bg = PURPLE, fg = "white") => ({ background: bg, color: fg, border: "none", borderRadius: 8, padding: "9px 14px", fontWeight: "bold", cursor: "pointer", fontSize: 13 });
const mini = { background: "#f3f4f6", border: "1px solid #ddd", borderRadius: 6, padding: "4px 9px", cursor: "pointer", fontSize: 13 };
const card = { border: "1px solid #e5e7eb", borderRadius: 12, padding: 14, marginBottom: 14, background: "white" };

const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c; };
const money = (c) => `$${((c || 0) / 100).toFixed(2)}`;

const fld = (label, required = false, kind = "text", half = false) => ({ id: uid(), label, kind, required, half });
const rate = (group, label, price, note = "") => ({ id: uid(), group, label, price, note });

function templateConfig() {
  return {
    eventTitle: "Your Event Name",
    eventSubtitle: "Vendor Registration",
    footerText: "See you at the event!",
    blocks: [
      { id: uid(), type: "flyer", title: "Event Flyer", images: [] },
      { id: uid(), type: "fields", title: "VENDOR APPLICATION", fields: [
        fld("Company Name", true), fld("Contact Name", true), fld("Address"), fld("City", false, "text", true), fld("State", false, "text", true), fld("Zip", false, "text", true),
        fld("Phone", true, "phone"), fld("E-mail", true, "email"), fld("Website"), fld("Description & Genre of Product/Service", true, "textarea"), fld("Facebook, Instagram or Twitter Name"),
      ] },
      { id: uid(), type: "rates", title: "TABLE/BOOTH RATES", note: "Early Bird fee due by [date]. On Time fee due by [date]. (Sample prices: edit them here.)", items: [
        rate("4 Hour (1/2 Day)", "Half Booth - Early Bird", 52), rate("4 Hour (1/2 Day)", "Half Booth - On Time", 60),
        rate("4 Hour (1/2 Day)", "Full Booth - Early Bird", 82), rate("4 Hour (1/2 Day)", "Full Booth - On Time", 90),
        rate("8 Hour (Full Day)", "Half Booth - Early Bird", 75), rate("8 Hour (Full Day)", "Half Booth - On Time", 85),
        rate("8 Hour (Full Day)", "Full Booth - Early Bird", 119), rate("8 Hour (Full Day)", "Full Booth - On Time", 130),
      ] },
      { id: uid(), type: "fields", title: "ATTACHMENTS", fields: [fld("Attach documents (business license, ID, product photos)", false, "file")] },
      { id: uid(), type: "fields", title: "", fields: [fld("How did you hear about this event?", false, "textarea")] },
      { id: uid(), type: "agreement", title: "AGREEMENT", body: "I/We have read, understood & accepted the terms, conditions, rules & regulations of this event. I/We understand that this contract becomes legally binding upon acceptance by the event host.", checkboxLabel: "I agree to the terms above", signatureLabel: "Authorized Signature (type your full name)", titleLabel: "Title", dateLabel: "Date" },
    ],
    payment: {
      title: "METHOD OF PAYMENT",
      methods: [
        { id: uid(), label: "Credit / Debit Card (Stripe)", kind: "stripe", detail: "" },
        { id: uid(), label: "Cash App", kind: "cashapp", detail: "$Meta4rikalMindz" },
        { id: uid(), label: "Venmo", kind: "venmo", detail: "@Meta4rikal-Mindz" },
      ],
      feeNotice: "Heads up: if you pay through Stripe, a registration fee and a Stripe transaction fee may apply to your total. Other payment options may have their own fees.",
    },
  };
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
          <label style={lbl}>Text</label>
          <textarea style={{ ...inp, minHeight: 110 }} value={block.body || ""} onChange={(e) => set({ body: e.target.value })} />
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
                  <option value="phone">Phone</option><option value="date">Date</option><option value="file">Attach files</option>
                </select>
                <label style={{ fontSize: 13 }}><input type="checkbox" checked={!!f.required} onChange={(e) => set({ fields: block.fields.map((x, k) => (k === i ? { ...x, required: e.target.checked } : x)) })} /> Required</label>
                <label style={{ fontSize: 13 }}><input type="checkbox" checked={!!f.half} onChange={(e) => set({ fields: block.fields.map((x, k) => (k === i ? { ...x, half: e.target.checked } : x)) })} /> Half width</label>
                <Controls i={i} len={block.fields.length} onMove={(d) => set({ fields: move(block.fields, i, d) })} onDelete={() => set({ fields: block.fields.filter((_, k) => k !== i) })} />
              </Row>
            </div>
          ))}
          <button type="button" style={btn(LIME)} onClick={() => set({ fields: [...(block.fields || []), fld("New field")] })}>＋ Add field</button>
        </div>
      )}

      {block.type === "rates" && (
        <div>
          <label style={lbl}>Note under the title (dates, rules)</label>
          <textarea style={{ ...inp, minHeight: 70 }} value={block.note || ""} onChange={(e) => set({ note: e.target.value })} />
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

  const startNew = () => setEditing({ title: "New Event Registration", is_active: false, epm_event_id: "", config: templateConfig() });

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
    try { await call({ action: "setStatus", id: r.id, status }); setRegs((list) => list.map((x) => (x.id === r.id ? { ...x, status } : x))); } catch (e) { setMsg("❌ " + e.message); }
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
                {Object.entries(r.answers || {}).map(([k, v]) => <div key={k} style={{ marginBottom: 4 }}><strong>{labelFor(k)}:</strong> {v === true ? "Yes" : String(v)}</div>)}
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
          <label style={{ fontSize: 14, fontWeight: "bold" }}>
            <input type="checkbox" checked={!!editing.is_active} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} /> Open for registration (shows the 💊 button on Home)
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
        </div>

        <button style={{ ...btn(), width: "100%", padding: 14, fontSize: 15 }} disabled={busy} onClick={save}>{busy ? "Saving…" : "💾 Save form"}</button>
      </div>
    );
  }

  // ───────── Forms list ─────────
  return (
    <div>
      <h3 style={{ margin: "0 0 6px" }}>💊 Event Registration</h3>
      <p style={{ color: "#666", fontSize: 14, marginTop: 0 }}>Build the registration page for an EPM Event. When a form is open, the 💊 button shows on Home.</p>
      {msg && <p style={{ background: "#f3f4f6", padding: 10, borderRadius: 8 }}>{msg}</p>}
      <button style={btn()} onClick={startNew}>＋ New registration form</button>
      <div style={{ marginTop: 14 }}>
        {forms.length === 0 && <p style={{ color: "#888" }}>No forms yet.</p>}
        {forms.map((f) => (
          <div key={f.id} style={card}>
            <strong>{f.title}</strong> <span style={{ fontSize: 12, fontWeight: "bold", color: f.is_active ? "#15803d" : "#888" }}>{f.is_active ? "● OPEN" : "○ closed"}</span>
            <Row>
              <button style={btn()} onClick={() => setEditing(f)}>Edit</button>
              <button style={btn(LIME)} onClick={() => openRegs(f)}>Registrations ({f.registration_count})</button>
              <button style={btn("#b91c1c")} onClick={() => remove(f)}>Delete</button>
            </Row>
          </div>
        ))}
      </div>
    </div>
  );
}
