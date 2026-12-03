// pages/api/become-vendor.js
// Turns the logged-in person into a FREE Vendor (role = vendor, plan = free).
// It checks the person's login token, makes the change on the server, then double-checks it really saved.
// Paid plans can never be started here — they only ever come from a real payment.
import { createClient } from "@supabase/supabase-js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Not logged in." });

  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData?.user) return res.status(401).json({ error: "Not logged in." });
  const userId = authData.user.id;

  try {
    let { data: profile } = await admin.from("profiles").select("id, role, account_type").eq("id", userId).maybeSingle();
    if (!profile) {
      const { error: insertError } = await admin.from("profiles").insert([{ id: userId }]);
      if (insertError) return res.status(500).json({ error: insertError.message });
      profile = { id: userId, role: null, account_type: null };
    }

    if (profile.role === "organizer") {
      return res.status(400).json({ error: "You are already registered as an Organizer and cannot become a Vendor." });
    }
    if (profile.role === "vendor") {
      return res.status(200).json({ success: true, alreadyVendor: true });
    }

    const { error: updateError } = await admin.from("profiles").update({ role: "vendor", account_type: "free" }).eq("id", userId);
    if (updateError) return res.status(500).json({ error: updateError.message });

    // Double-check it really saved
    const { data: check } = await admin.from("profiles").select("role").eq("id", userId).maybeSingle();
    if (!check || check.role !== "vendor") return res.status(500).json({ error: "The change did not save. Please try again." });

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("become-vendor error:", err);
    return res.status(500).json({ error: err.message });
  }
}
