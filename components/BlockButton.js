// components/BlockButton.js
// "🚫 Block" / "✅ Unblock" for another account. A blocked account cannot send messages to the person who blocked it.
// (The database enforces this, not just the screen.) Confirmation is shown on the page itself, not in a pop-up,
// because some in-app browsers hide pop-ups.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function BlockButton({ targetUserId, targetName, onChange }) {
  const [userId, setUserId] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data?.user?.id || null;
      if (cancelled) return;
      setUserId(uid);
      setConfirming(false);
      if (!uid || !targetUserId || uid === targetUserId) {
        setBlocked(false);
        if (onChange) onChange(false);
        return;
      }
      const { data: rows } = await supabase
        .from("blocked_users")
        .select("blocked_id")
        .eq("blocker_id", uid)
        .eq("blocked_id", targetUserId)
        .limit(1);
      if (cancelled) return;
      const isBlocked = !!(rows && rows.length);
      setBlocked(isBlocked);
      if (onChange) onChange(isBlocked);
    };
    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUserId]);

  if (!userId || !targetUserId || userId === targetUserId) return null;

  const doBlock = async () => {
    setBusy(true);
    setError("");
    const { error: e } = await supabase.from("blocked_users").insert([{ blocker_id: userId, blocked_id: targetUserId }]);
    setBusy(false);
    if (e) { setError("Couldn't block this account. Please try again."); return; }
    setBlocked(true);
    setConfirming(false);
    if (onChange) onChange(true);
  };

  const doUnblock = async () => {
    setBusy(true);
    setError("");
    const { error: e } = await supabase.from("blocked_users").delete().eq("blocker_id", userId).eq("blocked_id", targetUserId);
    setBusy(false);
    if (e) { setError("Couldn't unblock this account. Please try again."); return; }
    setBlocked(false);
    if (onChange) onChange(false);
  };

  const pill = { padding: "7px 14px", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: "bold", opacity: busy ? 0.7 : 1 };

  if (blocked) {
    return (
      <span>
        <button onClick={doUnblock} disabled={busy} style={{ ...pill, backgroundColor: "white", color: "#166534", border: "1px solid #86efac" }}>✅ Unblock</button>
        {error && <span style={{ marginLeft: 8, fontSize: 12, color: "#cc0000" }}>{error}</span>}
      </span>
    );
  }

  if (confirming) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap", backgroundColor: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 12, padding: "8px 12px", fontSize: 13, color: "#991b1b" }}>
        <span>Block {targetName || "this account"}? They won't be able to message you. You can unblock any time.</span>
        <button onClick={doBlock} disabled={busy} style={{ ...pill, backgroundColor: "#cc0000", color: "white", border: "none" }}>{busy ? "Blocking..." : "Yes, block"}</button>
        <button onClick={() => setConfirming(false)} style={{ ...pill, backgroundColor: "#ccc", color: "#333", border: "none" }}>Cancel</button>
        {error && <span style={{ fontSize: 12, color: "#cc0000" }}>{error}</span>}
      </span>
    );
  }

  return (
    <button onClick={() => setConfirming(true)} style={{ ...pill, backgroundColor: "white", color: "#555", border: "1px solid #ddd" }}>🚫 Block</button>
  );
}
