// components/ReportButton.js
// A "🚩 Report" button + small form. Used on public profiles and product pages.
// Reports go into the same "reports" table the Messages page already uses, and show up in Admin → Reports.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const REASONS = [
  { value: "spam", label: "Spam or unwanted messages" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "scam", label: "Scam or fraud" },
  { value: "misleading", label: "Fake or misleading" },
  { value: "other", label: "Other" },
];

export default function ReportButton({ targetType, targetId, targetUserId, targetName, label = "🚩 Report" }) {
  const [userId, setUserId] = useState(null);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data?.user?.id || null));
  }, []);

  // Only logged-in people can report, and nobody reports themselves
  if (!userId || userId === targetUserId) return null;

  const close = () => { setOpen(false); setDone(""); setError(""); };

  const submit = async () => {
    if (!reason) { setError("Please choose a reason."); return; }
    if (reason === "other" && !details.trim()) { setError("Please tell us a little more."); return; }
    setBusy(true);
    setError("");
    const { data: existing } = await supabase
      .from("reports")
      .select("id")
      .eq("reporter_id", userId)
      .eq("target_type", targetType)
      .eq("target_id", String(targetId))
      .eq("status", "pending")
      .limit(1);
    if (existing && existing.length) {
      setDone("You've already reported this. Our team is reviewing it.");
      setBusy(false);
      return;
    }
    const { error: insertError } = await supabase.from("reports").insert([{
      reporter_id: userId,
      target_type: targetType,
      target_id: String(targetId),
      target_user_id: targetUserId || null,
      reason,
      details: details.trim() || null,
      status: "pending",
    }]);
    setBusy(false);
    if (insertError) { setError("Sorry, we couldn't send your report. Please try again."); return; }
    setDone("✅ Thank you. Your report was sent and our team will review it.");
    setReason("");
    setDetails("");
  };

  return (
    <>
      <button onClick={() => setOpen(true)} style={{ padding: "7px 14px", backgroundColor: "white", color: "#cc0000", border: "1px solid #fca5a5", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: "bold" }}>
        {label}
      </button>

      {open && (
        <div onClick={close} style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: "white", borderRadius: 12, padding: 22, maxWidth: 400, width: "100%", maxHeight: "90vh", overflowY: "auto", fontFamily: "sans-serif" }}>
            <h3 style={{ marginTop: 0, marginBottom: 6 }}>🚩 Report {targetType === "product" ? "this product" : "this profile"}</h3>
            {targetName && <p style={{ margin: "0 0 14px", fontSize: 13, color: "#666" }}>{targetName}</p>}

            {done ? (
              <>
                <p style={{ margin: "0 0 16px", fontSize: 14, color: "#166534", fontWeight: "bold" }}>{done}</p>
                <button onClick={close} style={{ padding: "10px 18px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold" }}>Close</button>
              </>
            ) : (
              <>
                <select value={reason} onChange={(e) => setReason(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #ddd", fontSize: 14, marginBottom: 10 }}>
                  <option value="">Select a reason...</option>
                  {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={1000}
                  placeholder={reason === "other" ? "Please tell us what's wrong (required)" : "Anything else we should know? (optional)"}
                  style={{ width: "100%", minHeight: 80, padding: "10px 12px", borderRadius: 6, border: "1px solid #ddd", fontSize: 14, boxSizing: "border-box", marginBottom: 10, fontFamily: "sans-serif" }}
                />
                {error && <p style={{ margin: "0 0 10px", fontSize: 13, color: "#cc0000", fontWeight: "bold" }}>{error}</p>}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button onClick={close} style={{ padding: "10px 18px", backgroundColor: "#ccc", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold" }}>Cancel</button>
                  <button onClick={submit} disabled={busy} style={{ padding: "10px 18px", backgroundColor: "#cc0000", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold", opacity: busy ? 0.7 : 1 }}>
                    {busy ? "Sending..." : "Submit Report"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
