// Deploy to: pages/api/admin-event-registration.js
// Admin-only: list / save / delete registration forms, view registrations (with private attachment links), change a registration's status.
import { createClient } from "@supabase/supabase-js";
// ── Email receipts (built in, so no extra file is needed). Needs RESEND_API_KEY in Vercel to actually send. ──// Sends the app's own emails (registration receipts) through Resend.
// Needs the environment variable RESEND_API_KEY in Vercel (the same Resend account your Supabase email uses). Without it, nothing is sent and nothing breaks.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cents = (c) => `$${((c || 0) / 100).toFixed(2)}`;

async function sendEmail({ to, subject, html, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { skipped: true };
  const list = [...new Set((Array.isArray(to) ? to : [to]).filter(Boolean))];
  if (!list.length) return { skipped: true };
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || "Entre PRO Market <noreply@entrepromarket.com>", to: list, subject, html, text }),
    });
    if (!r.ok) { console.error("sendEmail failed:", r.status, await r.text()); return { ok: false }; }
    return { ok: true };
  } catch (e) {
    console.error("sendEmail error:", e);
    return { ok: false };
  }
}

// The account email, plus any email the person typed on the form
function recipients(form, answers, accountEmail) {
  const out = [accountEmail];
  for (const b of form?.config?.blocks || []) {
    for (const f of b.fields || []) {
      if (f.kind === "email" && answers && typeof answers[f.id] === "string" && answers[f.id].includes("@")) out.push(answers[f.id].trim());
    }
  }
  return [...new Set(out.filter(Boolean))];
}

// kind: "received" (just submitted) or "paid" (payment confirmed)
function registrationEmail({ form, reg, kind, method }) {
  const title = form?.config?.eventTitle || form?.title || "Event";
  const sub = form?.config?.eventSubtitle || "Registration";
  const feeLabel = form?.config?.payment?.stripeFeeLabel || "Transaction fee";
  const items = reg?.selections || [];
  const fee = reg?.fee_cents || 0;
  const total = (reg?.total_cents || 0) + fee;
  const ref = String(reg?.id || "").slice(0, 8).toUpperCase();

  let status;
  if (kind === "paid") status = "✅ Payment received. You are registered!";
  else if (total === 0) status = "🎉 You are registered!";
  else if (method?.kind === "stripe") status = "⏳ We received your registration. We will confirm your card payment shortly.";
  else status = `⏳ Registration received. It stays pending until your ${method?.label || "payment"} is confirmed.`;

  const how = kind !== "paid" && total > 0 && method && method.kind !== "stripe" && method.detail ? `<p style="margin:12px 0;font-size:14px;">Pay with <strong>${esc(method.label)}</strong>: ${esc(method.detail)}</p>` : "";

  const rows = items.map((it) => `<tr><td style="padding:5px 0;">${esc(it.group ? it.group + " - " : "")}${esc(it.label)}${it.qty > 1 ? ` × ${it.qty}` : ""}</td><td style="padding:5px 0;text-align:right;">$${((Number(it.price) || 0) * it.qty).toFixed(2)}</td></tr>`).join("");
  const feeRow = fee > 0 ? `<tr><td style="padding:5px 0;">${esc(feeLabel)}</td><td style="padding:5px 0;text-align:right;">${cents(fee)}</td></tr>` : "";
  const table = items.length ? `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:12px 0;">${rows}${feeRow}<tr><td style="padding:8px 0;border-top:1px solid #ddd;font-weight:bold;">${kind === "paid" ? "Total paid" : "Total"}</td><td style="padding:8px 0;border-top:1px solid #ddd;text-align:right;font-weight:bold;color:#701890;">${cents(total)}</td></tr></table>` : "";

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
  <div style="background:linear-gradient(135deg,#701890,#AABB23);color:white;padding:18px 20px;"><div style="font-size:13px;opacity:.9;">Entre PRO Market</div><div style="font-size:20px;font-weight:bold;">${esc(title)}</div><div style="font-size:14px;">${esc(sub)}</div></div>
  <div style="padding:18px 20px;"><p style="margin:0 0 6px;font-size:16px;font-weight:bold;">${esc(status)}</p>${how}
  <div style="font-weight:bold;margin-top:14px;">🧾 ${kind === "paid" ? "Receipt" : "Your order"}</div>${table}
  <p style="font-size:12px;color:#888;margin:14px 0 0;">Reference: ${esc(ref)}</p></div></div>`;

  const lines = items.map((it) => `- ${it.group ? it.group + " - " : ""}${it.label}${it.qty > 1 ? ` x ${it.qty}` : ""}: $${((Number(it.price) || 0) * it.qty).toFixed(2)}`);
  if (fee > 0) lines.push(`- ${feeLabel}: ${cents(fee)}`);
  const text = `${title} - ${sub}\n\n${status}\n\n${lines.join("\n")}\n${items.length ? `Total${kind === "paid" ? " paid" : ""}: ${cents(total)}\n` : ""}\nReference: ${ref}`;

  return { subject: kind === "paid" ? `Receipt: ${title}` : `Registration received: ${title}`, html, text };
}
// ── end of email helpers ──

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!token) return res.status(401).json({ error: "Please log in." });

  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData?.user) return res.status(401).json({ error: "Please log in again." });
  const { data: adminProfile } = await admin.from("profiles").select("is_admin").eq("id", authData.user.id).maybeSingle();
  if (!adminProfile?.is_admin) return res.status(403).json({ error: "Admins only." });

  const { action } = req.body || {};
  try {
    if (action === "list") {
      const { data: forms, error } = await admin.from("event_registration_forms").select("*").order("created_at", { ascending: false });
      if (error) return res.status(500).json({ error: error.message });
      const { data: regs } = await admin.from("event_registrations").select("form_id");
      const counts = {};
      (regs || []).forEach((r) => { counts[r.form_id] = (counts[r.form_id] || 0) + 1; });
      return res.status(200).json({ forms: (forms || []).map((f) => ({ ...f, registration_count: counts[f.id] || 0 })) });
    }

    if (action === "save") {
      const f = req.body.form || {};
      const row = {
        title: String(f.title || "Event Registration").slice(0, 200),
        is_active: !!f.is_active,
        epm_event_id: f.epm_event_id ? String(f.epm_event_id) : null,
        config: f.config && typeof f.config === "object" ? f.config : {},
        updated_at: new Date().toISOString(),
      };
      if (JSON.stringify(row.config).length > 400000) return res.status(400).json({ error: "This form is too large to save." });
      const q = f.id
        ? admin.from("event_registration_forms").update(row).eq("id", f.id).select().single()
        : admin.from("event_registration_forms").insert([row]).select().single();
      const { data, error } = await q;
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ form: data });
    }

    if (action === "delete") {
      if (!req.body.id) return res.status(400).json({ error: "Missing form." });
      const { error } = await admin.from("event_registration_forms").delete().eq("id", req.body.id);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true });
    }

    if (action === "registrations") {
      const { data: rows, error } = await admin.from("event_registrations").select("*").eq("form_id", req.body.formId).order("created_at", { ascending: false });
      if (error) return res.status(500).json({ error: error.message });
      const ids = [...new Set((rows || []).map((r) => r.user_id).filter(Boolean))];
      const { data: profs } = ids.length ? await admin.from("profiles").select("id, business_name, organizer_name").in("id", ids) : { data: [] };
      const emails = {};
      for (const id of ids) {
        const { data: u } = await admin.auth.admin.getUserById(id);
        emails[id] = u?.user?.email || "";
      }
      const out = [];
      for (const r of rows || []) {
        const p = (profs || []).find((x) => x.id === r.user_id);
        const files = [];
        for (const a of r.attachments || []) {
          const { data: s } = await admin.storage.from("registration-files").createSignedUrl(a.path, 3600);
          files.push({ ...a, url: s?.signedUrl || null });
        }
        out.push({ ...r, attachments: files, account_name: p?.business_name || p?.organizer_name || "", account_email: emails[r.user_id] || "" });
      }
      return res.status(200).json({ registrations: out });
    }

    if (action === "setStatus") {
      const { id, status } = req.body;
      if (!["submitted", "paid", "cancelled"].includes(status)) return res.status(400).json({ error: "Bad status." });
      const { data: prev } = await admin.from("event_registrations").select("*").eq("id", id).maybeSingle();
      const { error } = await admin.from("event_registrations").update({ status }).eq("id", id);
      if (error) return res.status(500).json({ error: error.message });
      let emailed = false;
      if (status === "paid" && prev && prev.status !== "paid") {
        const { data: f } = await admin.from("event_registration_forms").select("*").eq("id", prev.form_id).maybeSingle();
        const { data: u } = prev.user_id ? await admin.auth.admin.getUserById(prev.user_id) : { data: null };
        if (f) {
          const mail = registrationEmail({ form: f, reg: prev, kind: "paid", method: { label: prev.payment_method || "", kind: "other" } });
          const sent = await sendEmail({ to: recipients(f, prev.answers, u?.user?.email), ...mail });
          emailed = !!sent.ok;
        }
      }
      return res.status(200).json({ ok: true, emailed });
    }

    return res.status(400).json({ error: "Unknown action." });
  } catch (err) {
    console.error("admin-event-registration error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}
