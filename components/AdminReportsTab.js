// components/AdminReportsTab.js
// Admin → Reports. Shows who reported what, and lets the admin review, warn, suspend or delete the reported account.
// Every action is saved in the Admin log (the database table "admin_actions") and goes through the server route
// /api/admin-account-action, which checks that the person really is an admin.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { authHeaders } from "../lib/authFetch";

const FILTERS = ["pending", "reviewed", "resolved", "dismissed", "all"];
const WARN_TEMPLATE = "Your account or content was reported for possibly breaking our Community Guidelines. Please review them at app.entrepromarket.com/community-guidelines. Further violations may lead to your account being suspended or removed.";
const ACTION_LABELS = {
  report_pending: "Reopened report",
  report_reviewed: "Marked reviewed",
  report_resolved: "Marked resolved",
  report_dismissed: "Dismissed report",
  warn: "Warning sent",
  suspend: "Account suspended",
  unsuspend: "Account unsuspended",
  delete: "Account deleted",
  manual_tier_change: "Plan changed",
};
const STATUS_COLORS = {
  pending: { bg: "#fff7ed", fg: "#9a3412" },
  reviewed: { bg: "#eff6ff", fg: "#1d4ed8" },
  resolved: { bg: "#f0fdf4", fg: "#166534" },
  dismissed: { bg: "#f5f5f5", fg: "#666" },
};

export default function AdminReportsTab() {
  const [reports, setReports] = useState([]);
  const [people, setPeople] = useState({});
  const [blockCounts, setBlockCounts] = useState({});
  const [logs, setLogs] = useState([]);
  const [emails, setEmails] = useState({});
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null); // { id, kind } kind: warn | suspend | unsuspend | delete | history
  const [text, setText] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [showLog, setShowLog] = useState(false);

  const accusedOf = (r) => r.target_user_id || r.message?.sender_id || null;

  const load = async () => {
    const { data: rows } = await supabase
      .from("reports")
      .select("*, message:message_id(content, sender_id, recipient_id, created_at)")
      .order("created_at", { ascending: false })
      .limit(200);
    const list = rows || [];
    setReports(list);

    const ids = [...new Set(list.flatMap((r) => [r.reporter_id, accusedOf(r)]).filter(Boolean))];
    if (ids.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, role, business_name, organizer_name, handle, account_status, is_admin")
        .in("id", ids);
      setPeople(Object.fromEntries((profs || []).map((p) => [p.id, p])));
    }

    if (ids.length) {
      try {
        const emailRes = await fetch("/api/admin-account-action", { method: "POST", headers: await authHeaders(), body: JSON.stringify({ action: "emails", ids }) });
        const emailData = await emailRes.json();
        if (emailData.success) setEmails(emailData.emails || {});
      } catch (e) {}
    }

    const accusedIds = [...new Set(list.map(accusedOf).filter(Boolean))];
    if (accusedIds.length) {
      const { data: blocks } = await supabase.from("blocked_users").select("blocked_id").in("blocked_id", accusedIds);
      const counts = {};
      (blocks || []).forEach((b) => { counts[b.blocked_id] = (counts[b.blocked_id] || 0) + 1; });
      setBlockCounts(counts);
    }

    const { data: logRows } = await supabase.from("admin_actions").select("*").order("created_at", { ascending: false }).limit(200);
    setLogs(logRows || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const nameOf = (p) => (p ? (p.business_name || p.organizer_name || p.handle || "Unnamed account") : "Unknown account");
  const who = (p) => (p ? `${nameOf(p)}${p.handle ? ` (@${p.handle})` : ""}${p.role ? ` · ${p.role}` : ""}` : "Unknown account");
  const logNote = (l) => {
    if (l.note) return l.note;
    if (!l.details) return "";
    try {
      const d = typeof l.details === "string" ? JSON.parse(l.details) : l.details;
      if (d && (d.from || d.to)) return `${d.from || "?"} → ${d.to || "?"}${d.reason ? " — " + d.reason : ""}`;
      return (d && d.note) || "";
    } catch (e) { return ""; }
  };
  const profileLink = (p) => (p && p.handle && p.role ? `/${p.role}/${p.handle}` : null);

  const callAction = async (payload) => {
    setBusy(true);
    setMsg("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const res = await fetch("/api/admin-account-action", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData?.session?.access_token || ""}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMsg("❌ " + (data.error || "Something went wrong."));
        setBusy(false);
        return;
      }
      setMsg("✅ " + (data.message || "Done."));
      setOpen(null);
      setText("");
      setConfirmText("");
      await load();
    } catch (e) {
      setMsg("❌ " + e.message);
    }
    setBusy(false);
  };

  const openPanel = (kind, r) => {
    setOpen({ id: r.id, kind });
    setText(kind === "warn" ? WARN_TEMPLATE : "");
    setConfirmText("");
    setMsg("");
  };

  const submitPanel = async (r, accusedId) => {
    const kind = open?.kind;
    const base = { reportId: r.id, targetUserId: accusedId };
    if (kind === "warn") {
      if (text.trim().length < 10) { setMsg("❌ Please write the warning (at least 10 characters)."); return; }
      await callAction({ ...base, action: "warn", message: text.trim() });
    } else if (kind === "suspend") {
      if (text.trim().length < 3) { setMsg("❌ Please add a short reason. It is saved in the log."); return; }
      await callAction({ ...base, action: "suspend", note: text.trim() });
    } else if (kind === "unsuspend") {
      await callAction({ ...base, action: "unsuspend", note: text.trim() });
    } else if (kind === "delete") {
      if (text.trim().length < 3) { setMsg("❌ Please add a short reason. It is saved in the log."); return; }
      if (confirmText.trim() !== "DELETE") { setMsg("❌ Type DELETE in the box to confirm."); return; }
      await callAction({ ...base, action: "delete", note: text.trim(), confirm: "DELETE" });
    }
  };

  const counts = { all: reports.length };
  FILTERS.forEach((f) => { if (f !== "all") counts[f] = reports.filter((r) => (r.status || "pending") === f).length; });
  const shown = reports.filter((r) => filter === "all" || (r.status || "pending") === filter);

  const btn = (bg, fg, border) => ({ padding: "8px 14px", borderRadius: 8, border: border || "none", backgroundColor: bg, color: fg, cursor: "pointer", fontWeight: "bold", fontSize: 12 });
  const fmt = (d) => (d ? new Date(d).toLocaleString() : "");

  if (loading) return <p style={{ color: "#888" }}>Loading reports...</p>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>🚩 Reports</h2>
        <button onClick={() => setShowLog(!showLog)} style={btn(showLog ? "#701890" : "white", showLog ? "white" : "#701890", "1px solid #701890")}>📜 Admin log ({logs.length})</button>
      </div>

      {msg && (
        <div style={{ padding: "10px 14px", borderRadius: 8, marginBottom: 12, fontSize: 13, fontWeight: "bold", backgroundColor: msg.startsWith("✅") ? "#f0fdf4" : "#fef2f2", color: msg.startsWith("✅") ? "#166534" : "#991b1b", border: `1px solid ${msg.startsWith("✅") ? "#86efac" : "#fca5a5"}` }}>{msg}</div>
      )}

      {showLog && (
        <div style={{ backgroundColor: "white", border: "1px solid #eee", borderRadius: 10, padding: 14, marginBottom: 16 }}>
          <p style={{ margin: "0 0 10px", fontWeight: "bold" }}>📜 Admin log — every action taken from Reports</p>
          {logs.length === 0 ? <p style={{ color: "#888", fontSize: 13, margin: 0 }}>Nothing logged yet.</p> : logs.map((l) => (
            <div key={l.id} style={{ padding: "8px 0", borderTop: "1px solid #f0f0f0", fontSize: 12, color: "#444" }}>
              <strong>{ACTION_LABELS[l.action] || l.action}</strong>{l.target_name ? ` — ${l.target_name}` : ""}
              <span style={{ color: "#999" }}> · {fmt(l.created_at)}</span>
              {logNote(l) && <div style={{ color: "#666", marginTop: 2 }}>{logNote(l)}</div>}
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} style={btn(filter === f ? "#701890" : "white", filter === f ? "white" : "#555", filter === f ? "none" : "1px solid #ddd")}>
            {f.charAt(0).toUpperCase() + f.slice(1)} ({counts[f] || 0})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div style={{ backgroundColor: "white", border: "1px solid #eee", borderRadius: 10, padding: 30, textAlign: "center", color: "#888" }}><p>No {filter === "all" ? "" : filter + " "}reports. 🎉</p></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {shown.map((r) => {
            const status = r.status || "pending";
            const sc = STATUS_COLORS[status] || STATUS_COLORS.pending;
            const reporter = people[r.reporter_id];
            const accusedId = accusedOf(r);
            const accused = accusedId ? people[accusedId] : null;
            const accusedIsAdmin = !!accused?.is_admin;
            const suspended = accused?.account_status === "suspended";
            const type = r.target_type || "message";
            const isOpen = open && open.id === r.id;
            const history = logs.filter((l) => l.report_id === r.id || (accusedId && l.target_user_id === accusedId)).slice(0, 10);
            return (
              <div key={r.id} style={{ backgroundColor: "white", border: "1px solid #eee", borderRadius: 10, padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
                  <strong style={{ fontSize: 14 }}>🚩 {type === "profile" ? "Profile" : type === "product" ? "Product" : "Message"} report</strong>
                  <span style={{ fontSize: 11, fontWeight: "bold", padding: "3px 10px", borderRadius: 12, backgroundColor: sc.bg, color: sc.fg }}>{status.toUpperCase()}</span>
                </div>
                <p style={{ margin: "0 0 4px", fontSize: 12, color: "#999" }}>{fmt(r.created_at)}</p>

                <p style={{ margin: "6px 0", fontSize: 13 }}>
                  <strong>Reported by:</strong> {reporter ? who(reporter) : (r.reporter_id ? "Unknown account (may be deleted)" : "Unknown")}
                  {emails[r.reporter_id] && <span style={{ color: "#666" }}> · {emails[r.reporter_id]}</span>}
                  {profileLink(reporter) && <> — <a href={profileLink(reporter)} target="_blank" rel="noopener noreferrer" style={{ color: "#701890", fontWeight: "bold" }}>View profile →</a></>}
                </p>
                <p style={{ margin: "6px 0", fontSize: 13 }}>
                  <strong>Reported account:</strong> {accused ? who(accused) : "Unknown account"}
                  {emails[accusedId] && <span style={{ color: "#666" }}> · {emails[accusedId]}</span>}
                  {suspended && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: "bold", padding: "2px 8px", borderRadius: 10, backgroundColor: "#fee2e2", color: "#991b1b" }}>SUSPENDED</span>}
                  {profileLink(accused) && <> — <a href={profileLink(accused)} target="_blank" rel="noopener noreferrer" style={{ color: "#701890", fontWeight: "bold" }}>View profile →</a></>}
                </p>
                {accusedId && blockCounts[accusedId] > 0 && (
                  <p style={{ margin: "6px 0", fontSize: 12, color: "#9a3412", fontWeight: "bold" }}>🚫 Blocked by {blockCounts[accusedId]} account{blockCounts[accusedId] === 1 ? "" : "s"}</p>
                )}
                {type === "product" && r.target_id && (
                  <p style={{ margin: "6px 0", fontSize: 13 }}><a href={`/product/${r.target_id}`} target="_blank" rel="noopener noreferrer" style={{ color: "#701890", fontWeight: "bold" }}>View reported product →</a></p>
                )}

                <div style={{ backgroundColor: "#fafafa", border: "1px solid #eee", borderRadius: 8, padding: 10, margin: "8px 0" }}>
                  <p style={{ margin: 0, fontSize: 12, color: "#666" }}><strong>Reason:</strong> {r.reason}</p>
                  {r.details && <p style={{ margin: "6px 0 0", fontSize: 12, color: "#444" }}><strong>Details:</strong> {r.details}</p>}
                  {type === "message" && r.message?.content && <p style={{ margin: "6px 0 0", fontSize: 12, color: "#444" }}><strong>Message:</strong> “{r.message.content}”</p>}
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  {status !== "reviewed" && <button disabled={busy} onClick={() => callAction({ action: "status", reportId: r.id, status: "reviewed" })} style={btn("#eff6ff", "#1d4ed8")}>👀 Reviewed</button>}
                  {status !== "resolved" && <button disabled={busy} onClick={() => callAction({ action: "status", reportId: r.id, status: "resolved" })} style={btn("#f0fdf4", "#166534")}>✅ Resolve</button>}
                  {status !== "dismissed" && <button disabled={busy} onClick={() => callAction({ action: "status", reportId: r.id, status: "dismissed" })} style={btn("#f5f5f5", "#555")}>🗑 Dismiss</button>}
                  {status !== "pending" && <button disabled={busy} onClick={() => callAction({ action: "status", reportId: r.id, status: "pending" })} style={btn("#fff7ed", "#9a3412")}>↩ Reopen</button>}
                </div>

                {accusedId && !accusedIsAdmin && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                    <button onClick={() => openPanel("warn", r)} style={btn("#fff7ed", "#9a3412", "1px solid #fdba74")}>⚠️ Warn</button>
                    {suspended
                      ? <button onClick={() => openPanel("unsuspend", r)} style={btn("#f0fdf4", "#166534", "1px solid #86efac")}>▶ Unsuspend</button>
                      : <button onClick={() => openPanel("suspend", r)} style={btn("#fef2f2", "#991b1b", "1px solid #fca5a5")}>⏸ Suspend</button>}
                    <button onClick={() => openPanel("delete", r)} style={btn("#991b1b", "white")}>🗑 Delete account</button>
                  </div>
                )}
                <div style={{ marginTop: 8 }}>
                  <span onClick={() => (isOpen && open.kind === "history" ? setOpen(null) : setOpen({ id: r.id, kind: "history" }))} style={{ fontSize: 12, color: "#701890", cursor: "pointer", textDecoration: "underline" }}>
                    📜 History ({history.length})
                  </span>
                </div>

                {isOpen && open.kind === "history" && (
                  <div style={{ marginTop: 8, borderTop: "1px solid #eee", paddingTop: 8 }}>
                    {history.length === 0 ? <p style={{ margin: 0, fontSize: 12, color: "#888" }}>No actions logged for this report or account yet.</p> : history.map((l) => (
                      <div key={l.id} style={{ fontSize: 12, color: "#444", padding: "4px 0" }}>
                        <strong>{ACTION_LABELS[l.action] || l.action}</strong> <span style={{ color: "#999" }}>· {fmt(l.created_at)}</span>
                        {logNote(l) && <div style={{ color: "#666" }}>{logNote(l)}</div>}
                      </div>
                    ))}
                  </div>
                )}

                {isOpen && open.kind !== "history" && (
                  <div style={{ marginTop: 10, padding: 12, borderRadius: 8, backgroundColor: open.kind === "delete" ? "#fef2f2" : "#fffbeb", border: `1px solid ${open.kind === "delete" ? "#fca5a5" : "#fcd34d"}` }}>
                    {open.kind === "warn" && <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: "bold" }}>⚠️ Send a warning to {nameOf(accused)}. It arrives in their Messages from Entre PRO Market.</p>}
                    {open.kind === "suspend" && <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: "bold", color: "#991b1b" }}>⏸ Suspend {nameOf(accused)}? They will not be able to log in. Their content is kept, and you can unsuspend them any time. Are you sure?</p>}
                    {open.kind === "unsuspend" && <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: "bold" }}>▶ Let {nameOf(accused)} log in again?</p>}
                    {open.kind === "delete" && <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: "bold", color: "#991b1b" }}>🗑 Permanently delete {nameOf(accused)}? This cannot be undone, and their data or content may be lost. Are you sure you want to proceed?</p>}

                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      rows={open.kind === "warn" ? 5 : 2}
                      maxLength={1000}
                      placeholder={open.kind === "warn" ? "Warning message" : open.kind === "unsuspend" ? "Note (optional)" : "Reason (saved in the log)"}
                      style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #ddd", fontSize: 13, boxSizing: "border-box", fontFamily: "sans-serif", marginBottom: 8 }}
                    />
                    {open.kind === "delete" && (
                      <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="Type DELETE to confirm"
                        style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #ddd", fontSize: 13, boxSizing: "border-box", marginBottom: 8 }} />
                    )}
                    <div style={{ display: "flex", gap: 8 }}>
                      <button disabled={busy} onClick={() => submitPanel(r, accusedId)} style={btn(open.kind === "delete" ? "#991b1b" : "#701890", "white")}>
                        {busy ? "Working..." : open.kind === "warn" ? "Send warning" : open.kind === "suspend" ? "Yes, suspend" : open.kind === "unsuspend" ? "Yes, unsuspend" : "Yes, delete permanently"}
                      </button>
                      <button disabled={busy} onClick={() => setOpen(null)} style={btn("#ccc", "#333")}>Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
