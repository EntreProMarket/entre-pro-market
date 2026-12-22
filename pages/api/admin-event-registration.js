// Deploy to: pages/api/admin-event-registration.js
// Admin-only: list / save / delete registration forms, view registrations (with private attachment links), change a registration's status.
import { createClient } from "@supabase/supabase-js";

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
      const { error } = await admin.from("event_registrations").update({ status }).eq("id", id);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: "Unknown action." });
  } catch (err) {
    console.error("admin-event-registration error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}
