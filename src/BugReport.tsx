import { useState, useSyncExternalStore } from "react";
import { SUPABASE_URL, SUPABASE_KEY } from "./config";
import { getLog, clearLog, subscribeLog } from "./bugLog";

type Status = "idle" | "sending" | "sent" | "failed";

export default function BugReport() {
  const log = useSyncExternalStore(subscribeLog, getLog);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const hasContent = log.length > 0 || message.trim().length >= 10;

  const send = async () => {
    if (!hasContent || status === "sending") return;
    setStatus("sending");
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/bug_reports`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          message: message.trim().slice(0, 2000),
          contact: contact.trim().slice(0, 200) || null,
          app_version: __APP_VERSION__,
          device: navigator.userAgent.slice(0, 400),
          log: log.slice(-50),
        }),
      });
      if (!r.ok) throw new Error(String(r.status));
      clearLog();
      setMessage("");
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  const emailInstead = () => {
    const lines = log.slice(-10).map((e) => `${e.t} [${e.kind}] ${e.msg}${e.n > 1 ? ` (x${e.n})` : ""}`).join("\n");
    const body = `${message.trim()}\n\nContact: ${contact.trim() || "-"}\nLampstand ${__APP_VERSION__}\n${navigator.userAgent}\n\nLogged problems:\n${lines || "none"}`;
    window.location.href = `mailto:support@ccgworld.org?subject=${encodeURIComponent("Lampstand bug report")}&body=${encodeURIComponent(body.slice(0, 1800))}`;
  };

  return (
    <>
      <h2>Submit bugs</h2>
      <p><small>
        {log.length === 0
          ? "No problems have been logged on this phone."
          : `${log.length} problem${log.length === 1 ? "" : "s"} logged automatically. Tap Submit to send them.`}
      </small></p>
      <textarea
        rows={3}
        maxLength={2000}
        value={message}
        onChange={(e) => { setMessage(e.target.value); if (status !== "sending") setStatus("idle"); }}
        placeholder="Tell us what happened (optional)"
        aria-label="Describe the bug"
      />
      <input
        type="text"
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        placeholder="Phone or email, if you'd like a reply (optional)"
        aria-label="Contact (optional)"
        style={{ boxSizing: "border-box", width: "100%", margin: "8px 0", padding: 12, font: "15px Montserrat, sans-serif", borderRadius: 10, border: "1px solid var(--accent)", background: "var(--bg)", color: "var(--fg)" }}
      />
      <button onClick={send} disabled={!hasContent || status === "sending"}>
        {status === "sending" ? "Sending…" : "Submit bugs"}
      </button>
      {status === "failed" && hasContent && <button onClick={emailInstead}>Send by email instead</button>}
      <p role="status"><small>
        {status === "sent" && "Thank you. Your report was sent."}
        {status === "failed" && "Couldn't send. Try again, or send it by email to support@ccgworld.org."}
        {status === "idle" && "Your app version and phone model are included to help us fix it."}
      </small></p>
    </>
  );
}
