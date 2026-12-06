import { collapse, decodeEntities, htmlToText, mentionsCompany } from "./text.ts";
import type { SearchHit, SourceType } from "./types.ts";

const USER_AGENT = "team-dossier/0.1 (public onboarding research)";
const MAX_BYTES = 1_500_000;
const MAX_STORED_CHARS = 200_000;

export function linkedInHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "linkedin.com" || host.endsWith(".linkedin.com") || host === "lnkd.in";
}

export function fetchableUrl(raw: string): { ok: true; url: URL } | { ok: false; error: string } {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, error: "That is not a URL." };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Only http and https URLs can be fetched." };
  }
  if (linkedInHost(url.hostname)) {
    return { ok: false, error: "LinkedIn pages are not fetched. Record a person from the search snippet instead." };
  }
  return { ok: true, url };
}

export function robotsAllows(robotsTxt: string, pathname: string): boolean {
  let applies = false;
  let sawStar = false;
  const disallows: string[] = [];
  for (const line of robotsTxt.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf(":");
    if (separator < 0) continue;
    const key = trimmed.slice(0, separator).trim().toLowerCase();
    const value = trimmed.slice(separator + 1).trim();
    if (key === "user-agent") {
      if (sawStar && applies) break;
      applies = value === "*";
      if (applies) sawStar = true;
    } else if (applies && key === "disallow" && value) {
      disallows.push(value);
    }
  }
  return !disallows.some((rule) => pathname === rule || pathname.startsWith(rule));
}

function rawGithubUrl(url: URL): string {
  if (url.hostname !== "github.com") return url.toString();
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[2] !== "blob" || parts.length < 5) return url.toString();
  const [owner, repo, , ref, ...rest] = parts;
  return `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${rest.join("/")}`;
}

async function readLimited(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (received < MAX_BYTES) {
    const next = await reader.read();
    if (next.done) break;
    chunks.push(next.value);
    received += next.value.byteLength;
  }
  await reader.cancel().catch(() => undefined);
  return new TextDecoder().decode(Buffer.concat(chunks));
}

export async function fetchPublicPage(raw: string): Promise<
  | { ok: true; url: string; title: string; text: string; type: SourceType }
  | { ok: false; error: string }
> {
  const parsed = fetchableUrl(raw);
  if (!parsed.ok) return parsed;
  const pageUrl = parsed.url;

  try {
    const robotsResponse = await fetch(new URL("/robots.txt", pageUrl), {
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });
    if (robotsResponse.ok) {
      const robots = await robotsResponse.text();
      if (!robotsAllows(robots, pageUrl.pathname)) {
        return { ok: false, error: "robots.txt disallows this path." };
      }
    }
  } catch {
    // A missing robots file does not block the page.
  }

  let response: Response;
  try {
    response = await fetch(rawGithubUrl(pageUrl), {
      headers: { "user-agent": USER_AGENT, accept: "text/html, text/plain, application/json" },
      signal: AbortSignal.timeout(15000),
      redirect: "follow",
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Fetch failed." };
  }

  if (response.status === 401 || response.status === 403) {
    return { ok: false, error: `The page returned ${response.status}. Login walls are skipped.` };
  }
  if (!response.ok) return { ok: false, error: `The page returned ${response.status}.` };

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("pdf")) {
    return { ok: false, error: "PDF files are skipped. Fetch the HTML abstract or the docs page." };
  }

  const body = await readLimited(response);
  const text = contentType.includes("html") || body.trimStart().startsWith("<")
    ? htmlToText(body)
    : collapse(decodeEntities(body)).slice(0, MAX_STORED_CHARS);
  const title = contentType.includes("html")
    ? collapse(decodeEntities(body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ""))
    : "";
  if (text.length < 80 && /sign in|log in|login/i.test(text)) {
    return { ok: false, error: "The page looks like a login wall." };
  }
  if (!text) return { ok: false, error: "No text could be extracted." };
  return { ok: true, url: pageUrl.toString(), title, text: text.slice(0, MAX_STORED_CHARS), type: "other" };
}

function unwrapDuckDuckGo(href: string): string {
  try {
    const url = new URL(href, "https://duckduckgo.com");
    return url.searchParams.get("uddg") ?? url.toString();
  } catch {
    return href;
  }
}

function parseDuckDuckGo(html: string): SearchHit[] {
  const hits: SearchHit[] = [];
  const pattern = /class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|td|span)>/gi;
  for (const match of html.matchAll(pattern)) {
    const url = unwrapDuckDuckGo(decodeEntities(match[1] ?? ""));
    const title = collapse(decodeEntities((match[2] ?? "").replace(/<[^>]+>/g, " ")));
    const snippet = collapse(decodeEntities((match[3] ?? "").replace(/<[^>]+>/g, " ")));
    if (!url || !title) continue;
    hits.push({ title, url, snippet, fetchBlocked: false });
    if (hits.length === 5) break;
  }
  return hits;
}

async function searchGitHub(query: string): Promise<SearchHit[]> {
  const response = await fetch(
    `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5`,
    {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": USER_AGENT,
        ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok) return [];
  const payload = await response.json() as { items?: Array<{ full_name?: string; html_url?: string; description?: string }> };
  return (payload.items ?? []).flatMap((item) => {
    if (!item.html_url || !item.full_name) return [];
    return [{
      title: item.full_name,
      url: item.html_url,
      snippet: item.description ?? "",
      fetchBlocked: false,
    }];
  });
}

export async function searchPublic(query: string, sourceGroup: string): Promise<
  { ok: true; hits: SearchHit[] } | { ok: false; error: string }
> {
  const people = sourceGroup === "people";
  const q = people && !/site:linkedin\.com\/in/i.test(query) ? `${query} site:linkedin.com/in` : query;
  try {
    const response = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, {
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(15000),
      redirect: "follow",
    });
    if (!response.ok) return { ok: false, error: `Search returned ${response.status}.` };
    const html = await response.text();
    let hits = parseDuckDuckGo(html);
    if (sourceGroup === "code") {
      const github = await searchGitHub(query).catch(() => []);
      const seen = new Set(hits.map((hit) => hit.url));
      for (const hit of github) {
        if (seen.has(hit.url)) continue;
        hits.push(hit);
        seen.add(hit.url);
      }
      hits = hits.slice(0, 5);
    }
    hits = hits.map((hit) => {
      try {
        const blocked = linkedInHost(new URL(hit.url).hostname);
        return { ...hit, fetchBlocked: blocked };
      } catch {
        return hit;
      }
    });
    if (hits.length === 0 && /anomaly|captcha|bots/i.test(html)) {
      return { ok: false, error: "Search blocked the request. Try a narrower query." };
    }
    return { ok: true, hits };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Search failed." };
  }
}

export function companyMentioned(url: string, text: string, company: string): boolean {
  return mentionsCompany(url, text, company);
}
