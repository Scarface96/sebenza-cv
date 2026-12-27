// Server-only: turns a document into a Word (.docx) or PDF file, or fills the official Z83 PDF,
// stores it privately and returns a short-lived download link.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { AlignmentType, BorderStyle, Document, Packer, Paragraph, TextRun } from "docx";
import { upload, getUrl } from "@floot/storage";
import { docMarkdown, type DocBlock, type DocRun } from "./docMarkdown";
import type { Z83Data, YesNo } from "./z83";

// ---------- shared ----------

function safeName(s: string) {
  return s.replace(/[^A-Za-z0-9 _-]+/g, "").trim().replace(/\s+/g, "_").slice(0, 60) || "document";
}

async function store(bytes: Uint8Array, filename: string, contentType: string): Promise<string> {
  const key = `exports/${crypto.randomUUID()}/${filename}`;
  const up = await upload({ visibility: "private", filename: key, contentType, sizeBytes: bytes.byteLength });
  if (!up.ok) throw new Error(`Could not prepare the download (${up.error.message})`);
  const put = await fetch(up.presignedUrl, { method: "PUT", headers: up.headers, body: new Blob([bytes as BlobPart]) });
  if (!put.ok) throw new Error(`Could not save the file (${put.status})`);
  const url = await getUrl({ visibility: "private", filename: key, expiresInSeconds: 3600 });
  if (!url.ok) throw new Error("Could not create the download link");
  return url.url;
}

// ---------- Word ----------

function docxRuns(rs: DocRun[], size: number, extraBold = false, color?: string) {
  return rs.map((r) => new TextRun({ text: r.text, bold: r.bold || extraBold, size, font: "Calibri", color }));
}

async function toDocx(blocks: DocBlock[]): Promise<Uint8Array> {
  const children: Paragraph[] = [];
  let afterTitle = false;
  for (const b of blocks) {
    if (b.type === "gap") continue;
    if (b.type === "title") {
      children.push(new Paragraph({ children: docxRuns(b.runs, 40, true, "0B3B2A"), spacing: { after: 60 } }));
      afterTitle = true;
      continue;
    }
    if (b.type === "h2") {
      afterTitle = false;
      children.push(
        new Paragraph({
          children: docxRuns(b.runs.map((r) => ({ ...r, text: r.text.toUpperCase() })), 24, true, "0B3B2A"),
          spacing: { before: 240, after: 80 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "0E5A3A", space: 2 } },
        }),
      );
      continue;
    }
    if (b.type === "h3") {
      children.push(new Paragraph({ children: docxRuns(b.runs, 22, true), spacing: { before: 140, after: 20 }, keepNext: true }));
      continue;
    }
    if (b.type === "bullet") {
      children.push(new Paragraph({ children: docxRuns(b.runs, 21), bullet: { level: 0 }, spacing: { after: 40 } }));
      continue;
    }
    children.push(
      new Paragraph({
        children: docxRuns(b.runs, afterTitle ? 19 : 21, false, afterTitle ? "4A5A52" : undefined),
        spacing: { after: afterTitle ? 40 : 100 },
        alignment: AlignmentType.LEFT,
      }),
    );
  }
  const doc = new Document({
    styles: { default: { document: { run: { font: "Calibri", size: 21 } } } },
    sections: [{ properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } }, children }],
  });
  const buf = await Packer.toBuffer(doc);
  return new Uint8Array(buf);
}

// ---------- PDF (text documents) ----------

/** Helvetica (WinAnsi) can't draw every character: swap the common ones and drop the rest. */
function cleanText(font: PDFFont, s: string) {
  const swapped = s
    .replace(/[→➔➤]/g, "->")
    .replace(/[✓✔]/g, "v")
    .replace(/ /g, " ")
    .replace(/[​-‍﻿]/g, "");
  let out = "";
  for (const ch of swapped) {
    try {
      font.widthOfTextAtSize(ch, 10);
      out += ch;
    } catch {
      out += "";
    }
  }
  return out;
}

type Word = { text: string; bold: boolean };

async function toPdf(blocks: DocBlock[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28;
  const H = 841.89;
  const M = 56;
  const ink = rgb(0.08, 0.13, 0.11);
  const green = rgb(0.043, 0.231, 0.165);
  const grey = rgb(0.29, 0.35, 0.32);
  let page: PDFPage = pdf.addPage([W, H]);
  let y = H - M;

  const newPage = () => {
    page = pdf.addPage([W, H]);
    y = H - M;
  };
  const ensure = (h: number) => {
    if (y - h < M) newPage();
  };

  const drawWrapped = (rs: DocRun[], size: number, opts: { x?: number; width?: number; forceBold?: boolean; color?: ReturnType<typeof rgb>; lead?: number; upper?: boolean } = {}) => {
    const x0 = opts.x ?? M;
    const width = opts.width ?? W - M - x0;
    const lead = opts.lead ?? size * 1.38;
    const words: Word[] = [];
    for (const r of rs) {
      const font = r.bold || opts.forceBold ? bold : regular;
      const t = cleanText(font, opts.upper ? r.text.toUpperCase() : r.text);
      for (const piece of t.split(/(\s+)/)) if (piece) words.push({ text: piece, bold: r.bold || !!opts.forceBold });
    }
    let line: Word[] = [];
    let lineW = 0;
    const flush = () => {
      while (line.length && /^\s+$/.test(line[line.length - 1].text)) line.pop();
      ensure(lead);
      let x = x0;
      for (const w of line) {
        const f = w.bold ? bold : regular;
        page.drawText(w.text, { x, y: y - size, size, font: f, color: opts.color ?? ink });
        x += f.widthOfTextAtSize(w.text, size);
      }
      y -= lead;
      line = [];
      lineW = 0;
    };
    for (const w of words) {
      const f = w.bold ? bold : regular;
      const ww = f.widthOfTextAtSize(w.text, size);
      if (/^\s+$/.test(w.text) && line.length === 0) continue;
      if (lineW + ww > width && line.length) {
        flush();
        if (/^\s+$/.test(w.text)) continue;
      }
      line.push(w);
      lineW += ww;
    }
    if (line.length) flush();
  };

  let afterTitle = false;
  for (const b of blocks) {
    switch (b.type) {
      case "gap":
        y -= 4;
        break;
      case "title":
        ensure(30);
        drawWrapped(b.runs, 20, { forceBold: true, color: green, lead: 24 });
        afterTitle = true;
        break;
      case "h2":
        afterTitle = false;
        ensure(34);
        y -= 8;
        drawWrapped(b.runs, 11, { forceBold: true, color: green, upper: true, lead: 14 });
        page.drawLine({ start: { x: M, y: y - 1 }, end: { x: W - M, y: y - 1 }, thickness: 0.8, color: green });
        y -= 8;
        break;
      case "h3":
        ensure(28);
        y -= 3;
        drawWrapped(b.runs, 10.5, { forceBold: true, lead: 14 });
        break;
      case "bullet": {
        ensure(14);
        page.drawText("•", { x: M + 2, y: y - 10, size: 10, font: regular, color: ink });
        drawWrapped(b.runs, 10, { x: M + 14, lead: 13.6 });
        y -= 1.5;
        break;
      }
      case "p":
        drawWrapped(b.runs, afterTitle ? 9.5 : 10, { color: afterTitle ? grey : ink, lead: afterTitle ? 13 : 13.8 });
        if (!afterTitle) y -= 3;
        break;
    }
  }
  return new Uint8Array(await pdf.save());
}

// ---------- Z83 (official DPSA form, effective 01 January 2021) ----------

const Z83_SOURCES = ["https://www.education.gov.za/Portals/0/Vacancies/Z83.pdf"];
const TEMPLATE_KEY = "templates/z83-official-2021.pdf";

async function z83Template(origin: string): Promise<Uint8Array> {
  const cached = await getUrl({ visibility: "private", filename: TEMPLATE_KEY, expiresInSeconds: 300 });
  if (cached.ok) {
    const r = await fetch(cached.url);
    if (r.ok) {
      const b = new Uint8Array(await r.arrayBuffer());
      if (b[0] === 0x25) return b;
    }
  }
  const candidates = [`${origin}/_cdn/static/z83-official-2021.pdf`, ...Z83_SOURCES];
  for (const u of candidates) {
    try {
      const r = await fetch(u);
      if (!r.ok) continue;
      const b = new Uint8Array(await r.arrayBuffer());
      if (b[0] !== 0x25) continue;
      const doc = await PDFDocument.load(b, { ignoreEncryption: true });
      if (doc.getPageCount() !== 2) continue;
      const up = await upload({ visibility: "private", filename: TEMPLATE_KEY, contentType: "application/pdf", sizeBytes: b.byteLength });
      if (up.ok) await fetch(up.presignedUrl, { method: "PUT", headers: up.headers, body: new Blob([b as BlobPart]) }).catch(() => undefined);
      return b;
    } catch (e) {
      console.error("z83 template fetch failed", u, e);
    }
  }
  throw new Error("The official Z83 form couldn't be loaded. Try again in a minute.");
}

async function z83Pdf(d: Z83Data, origin: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(await z83Template(origin), { ignoreEncryption: true });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const [p1, p2] = pdf.getPages();
  const ink = rgb(0.04, 0.12, 0.42);

  const fit = (page: PDFPage, text: string, x: number, y: number, maxW: number, size = 9, min = 6) => {
    const t = cleanText(font, text ?? "").trim();
    if (!t) return;
    let s = size;
    while (s > min && font.widthOfTextAtSize(t, s) > maxW) s -= 0.25;
    let out = t;
    while (font.widthOfTextAtSize(out, s) > maxW && out.length > 1) out = out.slice(0, -1);
    page.drawText(out, { x, y, size: s, font, color: ink });
  };
  const center = (page: PDFPage, text: string, x0: number, x1: number, y: number, size = 9) => {
    const t = cleanText(font, text ?? "").trim();
    if (!t) return;
    let s = size;
    while (s > 5.5 && font.widthOfTextAtSize(t, s) > x1 - x0 - 3) s -= 0.25;
    const w = font.widthOfTextAtSize(t, s);
    page.drawText(t, { x: x0 + (x1 - x0 - w) / 2, y, size: s, font, color: ink });
  };
  const wrap = (page: PDFPage, text: string, x: number, yTop: number, maxW: number, lines: number, size = 9, lead = 10) => {
    const t = cleanText(font, text ?? "").replace(/\s+/g, " ").trim();
    if (!t) return;
    let s = size;
    const layout = (sz: number) => {
      const out: string[] = [];
      let cur = "";
      for (const w of t.split(" ")) {
        const next = cur ? `${cur} ${w}` : w;
        if (font.widthOfTextAtSize(next, sz) > maxW && cur) {
          out.push(cur);
          cur = w;
        } else cur = next;
      }
      if (cur) out.push(cur);
      return out;
    };
    let ls = layout(s);
    while (ls.length > lines && s > 6) {
      s -= 0.5;
      ls = layout(s);
    }
    const l = lead * (s / size);
    ls.slice(0, lines).forEach((line, i) => fit(page, line, x, yTop - i * l, maxW, s, s));
  };
  // Circle a printed option, as you would with a pen.
  const circle = (page: PDFPage, x: number, w: number, y: number) => {
    page.drawEllipse({ x: x + w / 2, y: y + 3, xScale: w / 2 + 6, yScale: 7.5, borderColor: ink, borderWidth: 1.1 });
  };
  const yesNo = (page: PDFPage, v: YesNo, y: number, yes = { x: 488, w: 14 }, no = { x: 544, w: 10 }, naX = 457) => {
    if (v === "yes") circle(page, yes.x, yes.w, y);
    else if (v === "no") circle(page, no.x, no.w, y);
    else if (v === "na") fit(page, "N/A", naX, y, 14, 7.5, 6);
  };

  // A. The advertised post
  wrap(p1, d.position, 244, 637, 158, 2);
  wrap(p1, d.department, 411, 646, 162, 3);
  wrap(p1, d.reference, 244, 598, 158, 4);
  wrap(p1, d.availability, 411, 582, 162, 3);

  // B. Personal information
  wrap(p1, d.fullName, 352, 515, 222, 2, 9.5, 12);
  fit(p1, d.dateOfBirth, 287, 487, 58, 9.5);
  const boxes = [404, 421.5, 435, 448.5, 461, 475, 489, 502, 515, 528.5, 541, 554, 567, 578.5];
  const digits = (text: string, y: number) => {
    const chars = text.replace(/\s+/g, "").slice(0, 13).split("");
    chars.forEach((c, i) => center(p1, c, boxes[i], boxes[i + 1], y, 9.5));
  };
  if (d.idNumber) digits(d.idNumber, 485);
  if (d.passportNumber) {
    if (d.passportNumber.replace(/\s+/g, "").length <= 13) digits(d.passportNumber, 466.5);
    else fit(p1, d.passportNumber, 407, 466.5, 170);
  }
  const race: Record<string, [number, number]> = { African: [287, 28], White: [355, 22], Coloured: [409, 35], Indian: [483, 24], Other: [538, 21] };
  if (d.race && race[d.race]) circle(p1, race[d.race][0], race[d.race][1], 450);
  if (d.gender === "Female") circle(p1, 481, 27, 435);
  if (d.gender === "Male") circle(p1, 540, 17, 435);
  yesNo(p1, d.disability, 420);
  yesNo(p1, d.saCitizen, 405);
  fit(p1, d.nationality, 474, 389, 102);
  yesNo(p1, d.workPermit, 374);
  yesNo(p1, d.criminalOffence, 361);
  fit(p1, d.criminalOffence === "yes" ? d.criminalDetails : d.criminalOffence === "no" ? "N/A" : "", 474, 343, 102, 7.5, 5.5);
  yesNo(p1, d.pendingCriminal, 331);
  fit(p1, d.pendingCriminal === "yes" ? d.pendingCriminalDetails : d.pendingCriminal === "no" ? "N/A" : "", 474, 312, 102, 7.5, 5.5);
  yesNo(p1, d.dismissedMisconduct, 300);
  fit(p1, d.dismissedMisconduct === "yes" ? d.dismissedDetails : d.dismissedMisconduct === "no" ? "N/A" : "", 474, 278, 102, 7.5, 5.5);
  yesNo(p1, d.pendingDisciplinary, 266);
  fit(p1, d.pendingDisciplinary === "yes" ? d.pendingDisciplinaryDetails : d.pendingDisciplinary === "no" ? "N/A" : "", 474, 247, 102, 7.5, 5.5);
  yesNo(p1, d.resignedPendingDisciplinary, 235);
  yesNo(p1, d.dischargedIllHealth, 193);
  yesNo(p1, d.businessWithState, 165);
  wrap(p1, d.businessWithState === "yes" ? d.businessDetails : d.businessWithState === "no" ? "N/A" : "", 474, 150, 102, 2, 7.5, 9);
  yesNo(p1, d.relinquishBusiness, 128);
  center(p1, d.yearsPrivate, 471.5, 517.5, 79);
  center(p1, d.yearsPublic, 518.5, 578.5, 79);
  center(p1, d.registrationDate, 471.5, 517.5, 48, 8);
  center(p1, d.registrationNumber, 518.5, 578.5, 48, 8);

  // C. Contact details
  fit(p2, d.preferredLanguage, 474, 701, 102);
  const method: Record<string, [number, number]> = { Post: [352, 17], "E-mail": [414, 24], Fax: [482, 14], Telephone: [530, 40] };
  if (d.contactMethod && method[d.contactMethod]) circle(p2, method[d.contactMethod][0], method[d.contactMethod][1], 679);
  wrap(p2, d.contactDetails.replace(/\s*\|\s*/g, " | "), 331, 656, 244, 4);

  // D. Language proficiency
  const langCols = [210, 281.5, 353.5, 425.5, 502, 578.5];
  const lvl = (v: string) => (v ? v[0].toUpperCase() + v.slice(1) : "");
  d.languages.slice(0, 5).forEach((l, i) => {
    center(p2, l.language, langCols[i], langCols[i + 1], 571.5, 7.5);
    center(p2, lvl(l.speak), langCols[i], langCols[i + 1], 556);
    center(p2, lvl(l.writeRead), langCols[i], langCols[i + 1], 537);
  });

  // E. Qualifications
  const qRows = [473, 454.5, 436, 417];
  d.qualifications.slice(0, 4).forEach((q, i) => {
    fit(p2, q.institution, 82, qRows[i], 183, 8.5);
    fit(p2, q.qualification, 271, qRows[i], 174, 8.5);
    center(p2, q.year, 448.5, 578.5, qRows[i], 8.5);
  });
  fit(p2, d.currentStudy, 240, 403, 336, 8.5);

  // F. Work experience
  const wRows = [328, 309.5, 291];
  const yy = (v: string) => (v.length === 4 ? v.slice(2) : v);
  d.work.slice(0, 3).forEach((w, i) => {
    fit(p2, w.employer, 82, wRows[i], 134, 8);
    fit(p2, w.post, 221, wRows[i], 85, 8);
    center(p2, w.fromMonth, 308.5, 340, wRows[i], 8.5);
    center(p2, yy(w.fromYear), 340, 371, wRows[i], 8.5);
    center(p2, w.toMonth, 371, 398.5, wRows[i], 8.5);
    center(p2, yy(w.toYear), 398.5, 439, wRows[i], 8.5);
    fit(p2, w.reason, 442, wRows[i], 134, 8);
  });
  yesNo(p2, d.reappointmentCondition, 273, { x: 445, w: 14 }, { x: 483, w: 11 }, 428);
  fit(p2, d.reappointmentCondition === "yes" ? d.reappointmentDetails : d.reappointmentCondition === "no" ? "N/A" : "", 375, 253, 200, 8);

  // G. References
  const rRows = [190, 172.5, 155];
  d.references.slice(0, 3).forEach((r, i) => {
    fit(p2, r.name, 82, rRows[i], 144, 8.5);
    fit(p2, r.relationship, 232, rRows[i], 144, 8.5);
    fit(p2, r.phone, 382, rRows[i], 194, 8.5);
  });

  pdf.setTitle("Z83 Application for Employment");
  return new Uint8Array(await pdf.save());
}

// ---------- entry point ----------

type ExportInput = { title: string; body: string; kind: string; z83: Z83Data | null; clientName: string; format: "pdf" | "docx"; origin: string };

async function exportDocument(input: ExportInput): Promise<{ url: string; filename: string }> {
  const base = safeName(`${input.clientName} ${input.title.split("·")[0]}`);
  if (input.kind === "z83") {
    if (!input.z83) throw new Error("This Z83 has no details yet.");
    const bytes = await z83Pdf(input.z83, input.origin);
    const filename = `${base}.pdf`;
    return { url: await store(bytes, filename, "application/pdf"), filename };
  }
  const blocks = docMarkdown.parse(input.body);
  if (blocks.length === 0) throw new Error("This document is empty.");
  if (input.format === "docx") {
    const filename = `${base}.docx`;
    return {
      url: await store(await toDocx(blocks), filename, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
      filename,
    };
  }
  const filename = `${base}.pdf`;
  return { url: await store(await toPdf(blocks), filename, "application/pdf"), filename };
}

export const documentExport = { exportDocument, z83Pdf, toPdf, toDocx };
