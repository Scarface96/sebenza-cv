// Shared (frontend + backend): the tiny Markdown dialect the AI writes documents in, parsed into blocks.
// The same blocks drive the on-screen preview, the Word export and the PDF export, so all three match.
//   # Name / title      ## Section heading      ### Role or qualification line
//   - bullet            plain paragraph          **bold** inline

export type DocRun = { text: string; bold: boolean };
export type DocBlock =
  | { type: "title"; runs: DocRun[] }
  | { type: "h2"; runs: DocRun[] }
  | { type: "h3"; runs: DocRun[] }
  | { type: "bullet"; runs: DocRun[] }
  | { type: "p"; runs: DocRun[] }
  | { type: "gap" };

function runs(text: string): DocRun[] {
  const out: DocRun[] = [];
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) out.push({ text: part.slice(2, -2), bold: true });
    else out.push({ text: part.replace(/\*\*/g, ""), bold: false });
  }
  return out.length ? out : [{ text: "", bold: false }];
}

function parse(body: string): DocBlock[] {
  const blocks: DocBlock[] = [];
  const lines = body.replace(/\r\n?/g, "\n").split("\n");
  for (const raw of lines) {
    const line = raw.trimEnd();
    const t = line.trim();
    if (!t) {
      if (blocks.length && blocks[blocks.length - 1].type !== "gap") blocks.push({ type: "gap" });
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) continue;
    if (t.startsWith("### ")) blocks.push({ type: "h3", runs: runs(t.slice(4).trim()) });
    else if (t.startsWith("## ")) blocks.push({ type: "h2", runs: runs(t.slice(3).trim()) });
    else if (t.startsWith("# ")) blocks.push({ type: "title", runs: runs(t.slice(2).trim()) });
    else if (/^[-*•]\s+/.test(t)) blocks.push({ type: "bullet", runs: runs(t.replace(/^[-*•]\s+/, "")) });
    else blocks.push({ type: "p", runs: runs(t) });
  }
  while (blocks.length && blocks[blocks.length - 1].type === "gap") blocks.pop();
  return blocks;
}

/** Plain text (for copy-paste into LinkedIn, email, WhatsApp). */
function toPlainText(body: string): string {
  return parse(body)
    .map((b) => {
      if (b.type === "gap") return "";
      const text = b.runs.map((r) => r.text).join("");
      if (b.type === "bullet") return `• ${text}`;
      if (b.type === "h2") return text.toUpperCase();
      return text;
    })
    .join("\n");
}

export const docMarkdown = { parse, toPlainText };