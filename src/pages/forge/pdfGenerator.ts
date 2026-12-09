import { jsPDF } from "jspdf";
import type { ResumeData } from "./types";

/**
 * Builds the resume PDF in the browser, in the same layout as the LaTeX template: centred name and contact line,
 * ruled section headings, left and right aligned sub-headings, bulleted details. Nothing leaves the device.
 */

// The built-in PDF fonts only cover Western characters, so map or drop anything else instead of printing garbage.
const MAP: Record<string, string> = {
  "₹": "Rs ",
  "→": "->",
  "←": "<-",
  "×": "x",
  "≥": ">=",
  "≤": "<=",
  "−": "-",
  " ": " ",
};
const clean = (s: string) =>
  (s ?? "").replace(/[₹→←×≥≤− ]/g, (c) => MAP[c] ?? c).replace(/[^ -ÿ–—‘’“”•…]/g, "");

const W = 612; // US letter, points
const H = 792;
const M = 42; // page margin
const CW = W - M * 2;

export function buildResumePdf(data: ResumeData): Blob {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const { personal, education, skills, projects, experience, certifications, achievements } = data;
  let y = M + 6;

  const need = (h: number) => {
    if (y + h > H - M) {
      doc.addPage();
      y = M;
    }
  };
  const font = (style: "normal" | "bold" | "italic", size: number) => {
    doc.setFont("times", style);
    doc.setFontSize(size);
  };
  const wrap = (text: string, width: number) => doc.splitTextToSize(clean(text), width) as string[];

  /* ── Header ── */
  font("bold", 24);
  const name = clean(personal.name || "Your Name");
  doc.text(name, W / 2, y + 14, { align: "center" });
  y += 30;

  const contacts: Array<{ text: string; href?: string }> = [];
  if (personal.phone) contacts.push({ text: clean(personal.phone) });
  if (personal.email)
    contacts.push({ text: clean(personal.email), href: `mailto:${personal.email}` });
  if (personal.location) contacts.push({ text: clean(personal.location) });
  if (personal.linkedin)
    contacts.push({
      text: clean(personal.linkedin),
      href: `https://${personal.linkedin.replace(/^https?:\/\//, "")}`,
    });
  if (personal.github)
    contacts.push({
      text: clean(personal.github),
      href: `https://${personal.github.replace(/^https?:\/\//, "")}`,
    });
  if (personal.portfolio)
    contacts.push({
      text: clean(personal.portfolio),
      href: `https://${personal.portfolio.replace(/^https?:\/\//, "")}`,
    });
  if (contacts.length) {
    let size = 10;
    const sep = "  |  ";
    font("normal", size);
    const width = () =>
      contacts.reduce((a, c) => a + doc.getTextWidth(c.text), 0) +
      doc.getTextWidth(sep) * (contacts.length - 1);
    while (width() > CW && size > 7) {
      size -= 0.5;
      font("normal", size);
    }
    let x = (W - width()) / 2;
    contacts.forEach((c, i) => {
      if (c.href) {
        doc.setTextColor(30, 64, 175);
        doc.textWithLink(c.text, x, y, { url: c.href });
        doc.setTextColor(0, 0, 0);
      } else doc.text(c.text, x, y);
      x += doc.getTextWidth(c.text);
      if (i < contacts.length - 1) {
        doc.text(sep, x, y);
        x += doc.getTextWidth(sep);
      }
    });
    y += 8;
  }

  /* ── Pieces ── */
  const section = (title: string) => {
    need(40);
    y += 12;
    font("bold", 12);
    doc.text(clean(title).toUpperCase(), M, y);
    y += 4;
    doc.setDrawColor(0);
    doc.setLineWidth(0.7);
    doc.line(M, y, W - M, y);
    y += 11;
  };

  const row = (leftBold: string, right: string, leftItalic?: string, rightItalic?: string) => {
    need(32);
    font("bold", 10.5);
    doc.text(clean(leftBold), M, y);
    font("normal", 10.5);
    if (right) doc.text(clean(right), W - M, y, { align: "right" });
    y += 12.5;
    if (leftItalic || rightItalic) {
      font("italic", 9.5);
      if (leftItalic) doc.text(clean(leftItalic), M, y);
      if (rightItalic) doc.text(clean(rightItalic), W - M, y, { align: "right" });
      y += 12;
    }
  };

  const bullets = (lines: string[]) => {
    font("normal", 10);
    for (const raw of lines) {
      const parts = wrap(raw, CW - 22);
      need(parts.length * 12 + 2);
      doc.text("•", M + 10, y);
      parts.forEach((p, i) => doc.text(p, M + 22, y + i * 12));
      y += parts.length * 12 + 1.5;
    }
    y += 2;
  };

  /* ── Education ── */
  const eduRows = education.filter((e) => e.degree || e.institution);
  if (eduRows.length) {
    section("Education");
    eduRows.forEach((e) =>
      row(
        e.institution,
        e.year,
        `${e.degree}${e.branch ? `, ${e.branch}` : ""}`,
        e.cgpa ? `CGPA: ${e.cgpa}` : "",
      ),
    );
  }

  /* ── Experience ── */
  const expRows = experience.filter((x) => x.company || x.role);
  if (expRows.length) {
    section("Experience");
    expRows.forEach((x) => {
      row(x.company, x.duration, x.role);
      bullets(
        x.description
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      );
    });
  }

  /* ── Projects ── */
  const projRows = projects.filter((p) => p.name);
  if (projRows.length) {
    section("Projects");
    projRows.forEach((p) => {
      need(30);
      font("bold", 10.5);
      const title = clean(p.name);
      doc.text(title, M, y);
      let tx = M + doc.getTextWidth(title);
      if (p.tech) {
        font("italic", 10);
        const t = `  |  ${clean(p.tech)}`;
        doc.text(t, tx, y);
        tx += doc.getTextWidth(t);
      }
      if (p.link) {
        font("normal", 9.5);
        doc.setTextColor(30, 64, 175);
        doc.textWithLink(clean(p.link), W - M - doc.getTextWidth(clean(p.link)), y, {
          url: p.link.startsWith("http") ? p.link : `https://${p.link}`,
        });
        doc.setTextColor(0, 0, 0);
      }
      y += 13;
      bullets(
        p.description
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      );
    });
  }

  /* ── Skills ── */
  const skillRows: Array<[string, string[]]> = [
    ["Languages", skills.languages],
    ["Frameworks", skills.technical],
    ["Tools", skills.tools],
    ["Soft skills", skills.soft],
  ];
  const haveSkills = skillRows.filter(([, v]) => v.length);
  if (haveSkills.length) {
    section("Technical Skills");
    haveSkills.forEach(([label, vals]) => {
      font("bold", 10);
      const lead = `${label}: `;
      const lw = doc.getTextWidth(lead) + doc.getTextWidth(" ");
      font("normal", 10);
      const lines = wrap(vals.join(", "), CW - lw - 10);
      need(lines.length * 12 + 2);
      font("bold", 10);
      doc.text(lead, M + 10, y);
      font("normal", 10);
      lines.forEach((l, i) => doc.text(l, M + 10 + lw, y + i * 12));
      y += lines.length * 12 + 2;
    });
  }

  /* ── Certifications ── */
  const certRows = certifications.filter((c) => c.name);
  if (certRows.length) {
    section("Certifications");
    certRows.forEach((c) => row(c.name, c.date, c.issuer));
  }

  /* ── Achievements ── */
  const ach = achievements.filter(Boolean);
  if (ach.length) {
    section("Achievements");
    bullets(ach);
  }

  return doc.output("blob");
}
