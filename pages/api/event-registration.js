// Deploy to: pages/api/event-registration.js
// Saves a registration. The total is worked out HERE from the saved prices (never trusted from the phone).
// Picking Stripe starts a Stripe Checkout; "verify" confirms the payment when the person comes back.
import { createClient } from "@supabase/supabase-js";
import { sendEmail, registrationEmail, recipients } from "../../lib/sendEmail";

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
