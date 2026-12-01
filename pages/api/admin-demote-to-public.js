// pages/api/admin-demote-to-public.js
// Moves an account back to a Public User: removes their role and plan, AND cancels any running Stripe subscription
// so they are not billed for a plan they no longer have. (The admin-login check is done by middleware.js.)
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: "Missing userId" });

  try {
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (!profile) return res.status(404).json({ error: "User not found" });
    if (profile.is_admin) return res.status(400).json({ error: "Admin accounts cannot be demoted from here." });

    // Cancel any running subscription FIRST. If that fails we stop, so nobody ends up billed for nothing.
    let cancelled = 0;
    if (profile.stripe_customer_id) {
      try {
        const subs = await stripe.subscriptions.list({ customer: profile.stripe_customer_id, status: "all", limit: 20 });
        for (const sub of subs.data) {
          if (["active", "trialing", "past_due"].includes(sub.status)) {
            await stripe.subscriptions.cancel(sub.id);
            cancelled += 1;
          }
        }
      } catch (stripeErr) {
        console.error("admin-demote-to-public Stripe error:", stripeErr.message);
        return res.status(500).json({ error: "Could not cancel their Stripe subscription, so nothing was changed: " + stripeErr.message });
      }
    }

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ role: null, account_type: null, subscription_expires_at: null })
      .eq("id", userId);
    if (error) throw error;

    // Save it in the Admin log, with a full copy of the profile (a failed log never blocks the change)
    try {
      await supabaseAdmin.from("admin_actions").insert({
        target_user_id: userId,
        target_name: profile.business_name || profile.organizer_name || profile.handle || null,
        action: "manual_tier_change",
        details: JSON.stringify({
          from: profile.account_type || profile.role || "none",
          to: "public",
          reason: "Moved to Public User",
          stripe_subscriptions_cancelled: cancelled,
          // A full copy of the profile as it was BEFORE the change, so nothing is ever lost for good
          profile_snapshot: profile,
        }),
      });
    } catch (_) {}

    return res.status(200).json({ success: true, stripeCancelled: cancelled });
  } catch (err) {
    console.error("admin-demote-to-public error:", err);
    return res.status(500).json({ error: err.message });
  }
}
