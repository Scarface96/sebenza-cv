// Server-only: emails the business owner(s) about new activity. Never throws.
import { sendEmail } from "@floot/email";
import { db } from "./db";

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export async function notifyOwner({ subject, lines }: { subject: string; lines: string[] }) {
  try {
    const admins = await db.selectFrom("users").select("email").where("role", "=", "admin").execute();
    if (admins.length === 0) return;
    const body = lines.filter(Boolean);
    const result = await sendEmail({
      from: "Sebenza CV <noreply@sebenzacv.floot.app>",
      to: admins.map((a) => a.email),
      subject,
      text: [...body, "", "Open your dashboard: https://sebenzacv.floot.app/admin"].join("\n"),
      html:
        body.map((l) => `<p style="margin:0 0 8px">${escapeHtml(l)}</p>`).join("") +
        `<p style="margin:16px 0 0"><a href="https://sebenzacv.floot.app/admin">Open your dashboard</a></p>`,
    });
    if (!result.ok) console.error("notifyOwner email failed:", result.error.message);
  } catch (e) {
    console.error("notifyOwner failed", e);
  }
}