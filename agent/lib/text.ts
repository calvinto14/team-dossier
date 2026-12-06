const STOP = new Set([
  "this", "that", "with", "from", "have", "been", "were", "their", "about",
  "into", "when", "where", "which", "there", "these", "those", "does", "each",
  "only", "also", "than", "then", "them", "they", "will", "would", "could",
  "should", "because", "while", "after", "before", "under", "over", "such",
  "other", "some", "more", "most", "many", "using", "used", "uses", "based",
  "public", "page", "team", "role", "company", "system", "service", "stack",
  "runs", "stores", "built", "build", "makes", "make", "made", "provides",
  "provide", "includes", "include", "supports", "support", "handles", "handle",
  "called", "known", "means", "refers", "wrote", "write", "works", "work",
  "working", "through", "during", "across", "within", "without", "between",
  "against", "around", "another", "what", "how", "who", "the", "and", "for",
]);

export function collapse(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, digits: string) => String.fromCodePoint(Number(digits)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)));
}

export function htmlToText(html: string): string {
  const withoutNoise = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");
  const title = withoutNoise.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const body = withoutNoise
    .replace(/<[^>]+>/g, " ");
  return collapse(decodeEntities(`${title} ${body}`));
}

export function containsQuote(sourceText: string, quote: string): boolean {
  const normalizedQuote = collapse(quote);
  if (normalizedQuote.length < 12) return false;
  return collapse(sourceText).toLowerCase().includes(normalizedQuote.toLowerCase());
}

export function significantWords(value: string): string[] {
  return (value.toLowerCase().match(/[a-z][a-z0-9+.#-]{3,}/g) ?? []).filter((word) => !STOP.has(word));
}

export function uncoveredWord(statement: string, allowed: string): string | null {
  const haystack = new Set(significantWords(allowed));
  for (const word of significantWords(statement)) {
    if (!haystack.has(word)) return word;
  }
  return null;
}

export function mentionsCompany(url: string, text: string, company: string): boolean {
  const slug = company.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const haystack = `${url} ${text}`.toLowerCase();
  if (company.trim().length >= 2 && haystack.includes(company.trim().toLowerCase())) return true;
  return slug.length >= 3 && haystack.includes(slug);
}

export function overlapScore(question: string, ...parts: string[]): number {
  const questionWords = new Set(
    (question.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).filter((word) => !STOP.has(word)),
  );
  if (questionWords.size === 0) return 0;
  let score = 0;
  for (const part of parts) {
    for (const word of part.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []) {
      if (questionWords.has(word)) score += 1;
    }
  }
  return score;
}

export function slugify(company: string, role: string): string {
  const slug = `${company}-${role}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug.slice(0, 80) || "dossier";
}

export function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = collapse(value);
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}
