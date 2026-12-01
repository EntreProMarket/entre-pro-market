// pages/reset-password.js
// Choose a new password after tapping the reset link in the email.
// Works whichever way the link arrives, and never hangs: if the link can't be used, it says so and offers a new one.
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "../lib/supabaseClient";

export default function ResetPassword() {
  const router = useRouter();
  const [status, setStatus] = useState("checking"); // checking | ready | failed | done
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const ready = () => { if (!cancelled) setStatus((s) => (s === "checking" ? "ready" : s)); };

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION"))) {
        setTimeout(ready, 0);
      }
    });

    (async () => {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      try {
        const code = query.get("code");
        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
        } else if (hash.get("access_token") && hash.get("refresh_token")) {
          await supabase.auth.setSession({ access_token: hash.get("access_token"), refresh_token: hash.get("refresh_token") });
        }
      } catch (e) { /* the check below decides */ }
      const { data } = await supabase.auth.getSession();
      if (data?.session) ready();
    })();

    const timer = setTimeout(() => { if (!cancelled) setStatus((s) => (s === "checking" ? "failed" : s)); }, 8000);
    return () => { cancelled = true; clearTimeout(timer); listener?.subscription?.unsubscribe(); };
  }, []);

  const handleSave = async () => {
    if (password.length < 6) { setMessage("❌ Password must be at least 6 characters."); return; }
    if (password !== confirmPassword) { setMessage("❌ Passwords don't match."); return; }
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setMessage("❌ " + error.message); setBusy(false); return; }
    try { await supabase.auth.signOut(); } catch (e) { /* ignore */ }
    setBusy(false);
    setStatus("done");
  };

  const card = { backgroundColor: "white", borderRadius: 16, padding: "34px 26px", maxWidth: 420, width: "100%", boxShadow: "0 4px 24px rgba(0,0,0,0.08)", textAlign: "center" };
  const input = { display: "block", width: "100%", padding: "12px 14px", borderRadius: 8, border: "1px solid #ddd", fontSize: 15, marginBottom: 12, boxSizing: "border-box" };
  const purple = { display: "block", width: "100%", padding: "13px", backgroundColor: "#701890", color: "white", border: "none", borderRadius: 10, fontWeight: "bold", fontSize: 15, cursor: "pointer", marginBottom: 10 };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#f8f9fa", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "sans-serif" }}>
      <div style={card}>
        <img src="/logo-circle.png" alt="EntreProMarket" style={{ width: 110, height: 110, objectFit: "contain", borderRadius: "50%", marginBottom: 12 }} />

        {status === "checking" && <p style={{ color: "#888", fontSize: 15 }}>Verifying your reset link...</p>}

        {status === "ready" && (
          <>
            <h1 style={{ margin: "0 0 6px", fontSize: 20, color: "#111" }}>Choose a new password</h1>
            <p style={{ margin: "0 0 16px", color: "#666", fontSize: 14 }}>Enter the new password you'd like to use.</p>
            <input type={showPassword ? "text" : "password"} placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} style={input} />
            <input type={showPassword ? "text" : "password"} placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={input} />
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#555", marginBottom: 14, cursor: "pointer", textAlign: "left" }}>
              <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} /> Show passwords
            </label>
            {message && <p style={{ margin: "0 0 12px", fontSize: 13, fontWeight: "bold", color: "#991b1b" }}>{message}</p>}
            <button onClick={handleSave} disabled={busy} style={{ ...purple, opacity: busy ? 0.7 : 1 }}>{busy ? "Saving..." : "Save New Password"}</button>
          </>
        )}

        {status === "done" && (
          <>
            <h1 style={{ margin: "0 0 6px", fontSize: 20, color: "#166534" }}>✅ Password updated</h1>
            <p style={{ margin: "0 0 16px", color: "#666", fontSize: 14 }}>You can now log in with your new password.</p>
            <button onClick={() => router.push("/")} style={purple}>Go to Log In</button>
          </>
        )}

        {status === "failed" && (
          <>
            <h1 style={{ margin: "0 0 6px", fontSize: 20, color: "#111" }}>This reset link didn't work</h1>
            <p style={{ margin: "0 0 16px", color: "#666", fontSize: 14, lineHeight: 1.5 }}>
              It may have expired, been used already, or been opened in a different browser than the one you asked from. If your account was suspended, please contact support. You can ask for a new link and open it in the same browser.
            </p>
            <button onClick={() => router.push("/forgot-password")} style={purple}>Request a New Link</button>
            <button onClick={() => router.push("/")} style={{ ...purple, backgroundColor: "white", color: "#701890", border: "1px solid #701890" }}>Back to Log In</button>
          </>
        )}
      </div>
    </div>
  );
}
