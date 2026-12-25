// WhatsApp, LinkedIn, Telegram etc. don't run JavaScript, so the React app can't set link-preview tags.
// vercel.json routes /placement/:code here; we return the normal index.html with job-specific
// Open Graph tags injected. If anything fails we return the untouched page, so the app still loads.
import { fetchJob, money, type FullJob } from "./_job.js";

export const config = { runtime: "edge" };

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The top of the job page as plain HTML, so the title and Apply button show before the app has downloaded.
 * React replaces it with the full page, using the job data saved next to it instead of fetching it again.
 * Colours and sizes follow the hero in src/pages/PlacementPage.tsx and the `.ws` tokens in src/app/app.css.
 */
export function firstPaint(job: FullJob, facts: string) {
  const link = job.apply_url?.trim() ?? "";
  const apply = /^https?:\/\//i.test(link)
    ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer" style="display:block;margin-top:20px;padding:14px;border-radius:999px;background:#f25820;color:#130e0b;font-weight:700;text-align:center;text-decoration:none">Apply now</a>`
    : "";
  const company = job.company
    ? `<p style="margin:6px 0 0;font-weight:700">${esc(job.company)}</p>`
    : "";
  // "<" is escaped so nothing in the job text can close the script tag.
  const data = JSON.stringify(job).replace(/</g, "\\u003c");
  return `<div id="root"><div style="min-height:100vh;box-sizing:border-box;padding:72px 12px 24px;background:#f7f5ef;color:#130e0b;font-family:Inter,system-ui,sans-serif"><section style="box-sizing:border-box;max-width:64rem;margin:0 auto;padding:20px;background:#fdfcf9;border:2px solid #130e0b;border-radius:24px;box-shadow:4px 4px 0 #130e0b"><p style="margin:0;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#a93a0c">Now hiring</p><h1 style="margin:4px 0 0;font:400 1.75rem/1.1 Anton,Impact,sans-serif;text-transform:uppercase;overflow-wrap:anywhere">${esc(job.title)}</h1>${company}<p style="margin:14px 0 0;font-size:14px">${esc(facts)}</p>${apply}</section></div></div><script type="application/json" id="job-data">${data}</script>`;
}

export default async function handler(req: Request, assetShell?: Response): Promise<Response> {
  const origin = new URL(req.url).origin;
  const code = new URL(req.url).searchParams.get("code");
  const shell = assetShell ?? (await fetch(`${origin}/index.html`, { cache: "no-store" }));
  let html = await shell.text();

  const job = await fetchJob(code);
  if (job) {
    const pageUrl = `${origin}/placement/${encodeURIComponent(job.code || code || "")}`;
    const title = job.company
      ? `${job.company} is hiring: ${job.title}`
      : `Now hiring: ${job.title}`;
    const facts = [money(job), job.location, job.type].filter(Boolean).join(" · ");
    const desc = `${facts ? facts + ". " : ""}Apply ASAP on you’re selected. Tap to see the full details and apply link.`;
    const image = `${origin}/api/og?code=${encodeURIComponent(code || "")}`;

    const set = (re: RegExp, tag: string) => {
      html = re.test(html) ? html.replace(re, tag) : html.replace("</head>", `  ${tag}\n</head>`);
    };
    html = html.replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${esc(title)} | you’re selected</title>`,
    );
    set(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(pageUrl)}" />`);
    set(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`);
    set(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="article" />`);
    set(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(pageUrl)}" />`);
    set(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`);
    set(
      /<meta property="og:description"[^>]*>/,
      `<meta property="og:description" content="${esc(desc)}" />`,
    );
    set(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(image)}" />`);
    set(
      /<meta property="og:image:alt"[^>]*>/,
      `<meta property="og:image:alt" content="${esc(title)}" />`,
    );
    set(
      /<meta name="twitter:title"[^>]*>/,
      `<meta name="twitter:title" content="${esc(title)}" />`,
    );
    set(
      /<meta name="twitter:description"[^>]*>/,
      `<meta name="twitter:description" content="${esc(desc)}" />`,
    );
    set(
      /<meta name="twitter:image"[^>]*>/,
      `<meta name="twitter:image" content="${esc(image)}" />`,
    );
    // A function, so "$" in the job text is not read as a replacement pattern.
    html = html.replace('<div id="root"></div>', () => firstPaint(job, facts));
  }

  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      // Never keep this page on the CDN. It names the current release's script files, and a copy
      // that outlives a release points to files that are gone, which shows a blank page.
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}
