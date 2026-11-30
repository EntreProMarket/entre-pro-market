// pages/api/admin-suspend-user.js
// Suspend or unsuspend an account from the Admin → Users screen.
// (The "must be a logged-in admin" check is done for this route by middleware.js.)
// A suspended account cannot log in, and is flagged so it can be hidden from the app.

import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { userId, suspended } = req.body;
  if (!userId || typeof suspended !== "boolean") return res.status(400).json({ error: "Missing userId or suspended" });

  try {
    const { data: target } = await supabaseAdmin.from("profiles").select("id, is_admin").eq("id", userId).maybeSingle();
    if (!target) return res.status(404).json({ error: "User not found" });
    if (target.is_admin) return res.status(400).json({ error: "Admin accounts cannot be suspended." });

    // Stop (or allow) logging in
    const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      ban_duration: suspended ? "876000h" : "none",
    });
    if (banError) throw banError;

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({
        suspended,
        account_status: suspended ? "suspended" : "active",
        suspended_at: suspended ? new Date().toISOString() : null,
        suspended_reason: suspended ? "Suspended by admin" : null,
      })
      .eq("id", userId);

    if (error) throw error;

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("admin-suspend-user error:", err);
    return res.status(500).json({ error: err.message });
  }
}
