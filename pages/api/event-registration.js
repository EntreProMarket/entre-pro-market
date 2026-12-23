// Deploy to: pages/api/event-registration.js
// Saves a registration. The total is worked out HERE from the saved prices (never trusted from the phone).
// Picking Stripe starts a Stripe Checkout; "verify" confirms the payment when the person comes back.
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

const clean = (v, max = 2000) => String(v ?? "").slice(0, max);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!token) return res.status(401).json({ error: "Please log in to register." });

  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData?.user) return res.status(401).json({ error: "Please log in again." });
  const user = authData.user;
  const { action } = req.body || {};

  try {
    // ── Confirm a Stripe payment after the person returns ──
    if (action === "verify") {
      const { sessionId } = req.body;
      if (!sessionId) return res.status(400).json({ error: "Missing payment session." });
      const Stripe = require("stripe");
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const regId = session.metadata?.registration_id;
      if (!regId) return res.status(400).json({ error: "That is not a registration payment." });
      const { data: reg } = await admin.from("event_registrations").select("id, user_id, status, selections, total_cents, fee_cents, payment_method, form_id, answers").eq("id", regId).maybeSingle();
      if (!reg || reg.user_id !== user.id) return res.status(403).json({ error: "That is not your registration." });
      const paid = session.payment_status === "paid";
      if (paid && reg.status !== "paid") {
        await admin.from("event_registrations").update({ status: "paid" }).eq("id", regId);
        const { data: f } = await admin.from("event_registration_forms").select("*").eq("id", reg.form_id).maybeSingle();
        if (f) {
          const mail = registrationEmail({ form: f, reg, kind: "paid", method: { label: reg.payment_method || "Card (Stripe)", kind: "stripe" } });
          await sendEmail({ to: recipients(f, reg.answers, user.email), ...mail });
        }
      }
      return res.status(200).json({ ok: true, paid, receipt: { selections: reg.selections || [], total_cents: reg.total_cents || 0, fee_cents: reg.fee_cents || 0, payment_method: reg.payment_method || "" } });
    }

    if (action !== "submit") return res.status(400).json({ error: "Unknown action." });

    // ── Save a registration ──
    const { formId, answers = {}, selections = [], attachments = [], paymentMethod } = req.body;
    const { data: form } = await admin.from("event_registration_forms").select("*").eq("id", formId).maybeSingle();
    if (!form || !form.is_active) return res.status(404).json({ error: "This registration is not open right now." });
    const blocks = form.config?.blocks || [];

    const files = (Array.isArray(attachments) ? attachments : [])
      .slice(0, 15)
      .filter((a) => a && typeof a.path === "string" && a.path.startsWith(`${user.id}/`))
      .map((a) => ({ field: clean(a.field, 60), path: clean(a.path, 300), name: clean(a.name, 200) }));

    const cleanAnswers = {};
    for (const b of blocks) {
      if (b.type === "fields") {
        for (const f of b.fields || []) {
          if (f.kind === "file") {
            if (f.required && !files.some((x) => x.field === f.id)) return res.status(400).json({ error: `Please attach a file for "${f.label}".` });
            continue;
          }
          if (f.kind === "list") {
            const names = (Array.isArray(answers[f.id]) ? answers[f.id] : []).map((x) => clean(x, 100).trim()).filter(Boolean).slice(0, 20);
            if (f.required && !names.length) return res.status(400).json({ error: `Please add at least one name for "${f.label}".` });
            cleanAnswers[f.id] = names;
            continue;
          }
          const v = clean(answers[f.id], f.kind === "textarea" ? 3000 : 300).trim();
          if (f.required && !v) return res.status(400).json({ error: `Please fill in "${f.label}".` });
          if (v && f.kind === "select" && !(f.options || []).includes(v)) return res.status(400).json({ error: `Please pick one of the choices for "${f.label}".` });
          if (v && f.kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return res.status(400).json({ error: `"${f.label}" does not look like a valid email.` });
          cleanAnswers[f.id] = v;
        }
      }
      if (b.type === "agreement") {
        if (answers[`agree:${b.id}`] !== true) return res.status(400).json({ error: "Please check the agreement box." });
        const sig = clean(answers[`sig:${b.id}`], 200).trim();
        if (!sig) return res.status(400).json({ error: `Please fill in "${b.signatureLabel || "Authorized Signature"}".` });
        cleanAnswers[`agree:${b.id}`] = true;
        cleanAnswers[`sig:${b.id}`] = sig;
        cleanAnswers[`sigtitle:${b.id}`] = clean(answers[`sigtitle:${b.id}`], 200).trim();
        cleanAnswers[`sigdate:${b.id}`] = clean(answers[`sigdate:${b.id}`], 40).trim();
      }
    }

    // The total comes from the saved prices only
    const rateBlocks = blocks.filter((b) => b.type === "rates");
    const items = rateBlocks.flatMap((b) => b.items || []);
    const picked = [];
    let totalCents = 0;
    for (const s of Array.isArray(selections) ? selections : []) {
      const it = items.find((i) => i.id === s?.id);
      const qty = Math.max(0, Math.min(20, parseInt(s?.qty, 10) || 0));
      if (!it || !qty) continue;
      const cents = Math.round((Number(it.price) || 0) * 100);
      totalCents += cents * qty;
      picked.push({ id: it.id, label: clean(it.label, 200), group: clean(it.group, 100), price: cents / 100, qty });
    }
    for (const rb of rateBlocks) {
      if (rb.optional) continue;
      const ids = (rb.items || []).map((i) => i.id);
      if (ids.length && !picked.some((p) => ids.includes(p.id))) return res.status(400).json({ error: `Please choose at least one option under "${rb.title || "price options"}".` });
    }

    const methods = form.config?.payment?.methods || [];
    const method = methods.find((m) => m.id === paymentMethod);
    if (totalCents > 0 && !method) return res.status(400).json({ error: "Please choose a payment method." });
    // Card fee (set in Admin → Payment options): added only when the person pays by card
    const payCfg = form.config?.payment || {};
    let feeCents = 0;
    if (method?.kind === "stripe" && totalCents > 0) feeCents = Math.round((totalCents * (Number(payCfg.stripeFeePercent) || 0)) / 100) + Math.round((Number(payCfg.stripeFeeFlat) || 0) * 100);
    const chargeCents = totalCents + feeCents;
    if (method?.kind === "stripe" && totalCents > 0 && chargeCents < 50) return res.status(400).json({ error: "Card payments need a total of at least $0.50." });

    const { data: reg, error: insertError } = await admin
      .from("event_registrations")
      .insert([{ form_id: form.id, user_id: user.id, answers: cleanAnswers, selections: picked, attachments: files, total_cents: totalCents, fee_cents: feeCents, payment_method: method ? method.label : null, status: "submitted" }])
      .select("id")
      .single();
    if (insertError) return res.status(500).json({ error: "Could not save your registration. Please try again." });

    if (method?.kind === "stripe" && totalCents > 0) {
      const Stripe = require("stripe");
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const origin = req.headers.origin;
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: user.email || undefined,
        line_items: [
          ...picked.map((p) => ({ quantity: p.qty, price_data: { currency: "usd", unit_amount: Math.round(p.price * 100), product_data: { name: `${p.group ? p.group + " - " : ""}${p.label}`.slice(0, 120) } } })),
          ...(feeCents > 0 ? [{ quantity: 1, price_data: { currency: "usd", unit_amount: feeCents, product_data: { name: clean(payCfg.stripeFeeLabel || "Transaction fee", 80) } } }] : []),
        ],
        payment_intent_data: { description: clean(form.title, 120), ...(user.email && !process.env.RESEND_API_KEY ? { receipt_email: user.email } : {}) },
        metadata: { registration_id: reg.id, form_id: form.id },
        success_url: `${origin}/event-registration?form=${form.id}&paid=1&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/event-registration?form=${form.id}&canceled=1`,
      });
      await admin.from("event_registrations").update({ stripe_session_id: session.id }).eq("id", reg.id);
      return res.status(200).json({ ok: true, registrationId: reg.id, url: session.url, totalCents: chargeCents, feeCents });
    }

    const methodInfo = method ? { label: method.label, kind: method.kind, detail: method.detail || "" } : null;
    const mail = registrationEmail({ form, reg: { id: reg.id, selections: picked, total_cents: totalCents, fee_cents: feeCents }, kind: "received", method: methodInfo });
    const sent = await sendEmail({ to: recipients(form, cleanAnswers, user.email), ...mail });
    return res.status(200).json({ ok: true, registrationId: reg.id, totalCents, items: picked, method: methodInfo, emailed: !!sent.ok });
  } catch (err) {
    console.error("event-registration error:", err);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}
