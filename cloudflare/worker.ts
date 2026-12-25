import placement from "../api/placement-meta";
import og from "../api/og";

type Env = { ASSETS: { fetch(request: Request): Promise<Response> }; STAGING?: string };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const response = await route(request, env);
    if (env.STAGING !== "true") return response;
    // Staging must never appear in search results next to the real site.
    const tagged = new Response(response.body, response);
    tagged.headers.set("X-Robots-Tag", "noindex, nofollow");
    return tagged;
  },
};

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/placement\/([a-z0-9-]+)\/?$/i);
  const api = url.pathname.startsWith("/api/");
  if (!match && !api) return env.ASSETS.fetch(request);
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  if (url.pathname === "/api/og") return og.fetch(request);
  if (!match && url.pathname !== "/api/placement-meta") {
    return new Response("Not found", { status: 404 });
  }
  if (match) url.searchParams.set("code", match[1]);
  const shell = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (!shell.ok) return shell;
  return placement(new Request(url), shell);
}
