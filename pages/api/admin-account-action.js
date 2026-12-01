// pages/api/admin-account-action.js
// Admin-only actions from Admin → Reports: change a report's status, warn, suspend / unsuspend, or delete an account.
// The caller must send their login token. We check that token belongs to a real admin before doing anything,
// and every action is written to the "admin_actions" log BEFORE it is carried out.
import { createClient } from "@supabase/supabase-js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Not logged in." });

  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData?.user) return res.status(401).json({ error: "Not logged in." });
  const adminId = authData.user.id;

  const { data: adminProfile } = await admin.from("profiles").select("is_admin").eq("id", adminId).maybeSingle();
  if (!adminProfile?.is_admin) return res.status(403).json({ error: "Admins only." });

  const { action, reportId, targetUserId, note, message, status, confirm } = req.body || {};
  // Read-only: look up the email addresses behind some account ids (so Admin can see who is who)
  if (action === "emails") {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.slice(0, 100) : [];
    const emails = {};
    for (const id of ids) {
      try {
        const { data } = await admin.auth.admin.getUserById(id);
        if (data?.user?.email) emails[id] = data.user.email;
      } catch (_) {}
    }
    return res.status(200).json({ success: true, emails });
  }

  const ACTIONS = ["status", "warn", "suspend", "unsuspend", "delete", "emails"];
  if (!ACTIONS.includes(action)) return res.status(400).json({ error: "Unknown action." });

  const writeLog = async (logAction, targetName, logNote) => {
    const { error } = await admin.from("admin_actions").insert([{
      admin_id: adminId,
      report_id: reportId || null,
      target_user_id: targetUserId || null,
      target_name: targetName || null,
      action: logAction,
      note: logNote || null,
      details: JSON.stringify({ note: logNote || null, report_id: reportId || null }),
    }]);
    return !error;
  };

  try {
    // ── Report status only ──
    if (action === "status") {
      if (!reportId) return res.status(400).json({ error: "Missing report." });
      if (!["pending", "reviewed", "resolved", "dismissed"].includes(status)) return res.status(400).json({ error: "Unknown status." });
      if (!(await writeLog(`report_${status}`, null, note))) return res.status(500).json({ error: "Could not write the log, so nothing was changed." });
      const { error } = await admin.from("reports").update({ status }).eq("id", reportId);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ success: true, message: "Report updated." });
    }

    // ── Everything below acts on an account ──
    if (!targetUserId) return res.status(400).json({ error: "Missing account." });
    if (targetUserId === adminId) return res.status(400).json({ error: "You cannot do this to your own account." });

    const { data: target } = await admin.from("profiles").select("id, is_admin, business_name, organizer_name, handle, account_status").eq("id", targetUserId).maybeSingle();
    if (!target) return res.status(404).json({ error: "That account was not found." });
    if (target.is_admin) return res.status(400).json({ error: "Admin accounts cannot be changed from here." });
    const targetName = target.business_name || target.organizer_name || target.handle || "Unnamed account";

    if (action === "warn") {
      const text = (message || "").trim();
      if (text.length < 10 || text.length > 1000) return res.status(400).json({ error: "The warning must be 10 to 1000 characters." });
      if (!(await writeLog("warn", targetName, text))) return res.status(500).json({ error: "Could not write the log, so nothing was sent." });
      const { error } = await admin.from("messages").insert([{ sender_id: adminId, recipient_id: targetUserId, content: "⚠️ Warning from Entre PRO Market\n\n" + text, read: false }]);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ success: true, message: `Warning sent to ${targetName}.` });
    }

    if (action === "suspend") {
      if (!(await writeLog("suspend", targetName, note))) return res.status(500).json({ error: "Could not write the log, so nothing was changed." });
      const { error: banError } = await admin.auth.admin.updateUserById(targetUserId, { ban_duration: "876000h" });
      if (banError) return res.status(500).json({ error: banError.message });
      await admin.from("profiles").update({ suspended: true, account_status: "suspended", suspended_at: new Date().toISOString(), suspended_reason: note || null }).eq("id", targetUserId);
      return res.status(200).json({ success: true, message: `${targetName} is suspended. They cannot log in again, and an open session ends within about an hour.` });
    }

    if (action === "unsuspend") {
      if (!(await writeLog("unsuspend", targetName, note))) return res.status(500).json({ error: "Could not write the log, so nothing was changed." });
      const { error: unbanError } = await admin.auth.admin.updateUserById(targetUserId, { ban_duration: "none" });
      if (unbanError) return res.status(500).json({ error: unbanError.message });
      await admin.from("profiles").update({ suspended: false, account_status: "active", suspended_at: null, suspended_reason: null }).eq("id", targetUserId);
      return res.status(200).json({ success: true, message: `${targetName} can log in again.` });
    }

    if (action === "delete") {
      if (confirm !== "DELETE") return res.status(400).json({ error: "Type DELETE to confirm." });
      if (!(await writeLog("delete", targetName, note))) return res.status(500).json({ error: "Could not write the log, so nothing was deleted." });
      // Reports this person filed stay on record, just without their name attached
      await admin.from("reports").update({ reporter_id: null }).eq("reporter_id", targetUserId);
      const { error: delError } = await admin.auth.admin.deleteUser(targetUserId);
      if (delError) {
        return res.status(500).json({ error: "Could not delete the account: " + delError.message + " (this usually means other records still point to it — tell Claude this message)." });
      }
      await admin.from("profiles").delete().eq("id", targetUserId);
      return res.status(200).json({ success: true, message: `${targetName}'s account was deleted.` });
    }
  } catch (err) {
    console.error("admin-account-action error:", err);
    return res.status(500).json({ error: err.message });
  }
}
