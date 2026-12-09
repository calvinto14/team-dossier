import type { Claim, ClaimScope, Dossier, Person, PersonOrigin, Seed, Source, SourceClass, SourceType } from "./types.ts";
import { MAX_ANSWER_CLAIMS, MAX_PAGES, MAX_QUERIES } from "./types.ts";
import { collapse, containsQuote, mentionsCompany, overlapScore, slugify, uncoveredWord, uniqueStrings } from "./text.ts";

export type DraftSeed = {
  company: string;
  role: string;
  team?: string;
  responsibilities: string[];
  technologies: string[];
  domainTerms?: string[];
};

export function createDraft(input: DraftSeed, now = new Date().toISOString()): Dossier {
  const seed: Seed = {
    company: collapse(input.company),
    role: collapse(input.role),
    team: collapse(input.team ?? ""),
    responsibilities: uniqueStrings(input.responsibilities),
    technologies: uniqueStrings(input.technologies),
    domainTerms: uniqueStrings(input.domainTerms ?? []),
  };
  return {
    slug: slugify(seed.company, seed.role),
    status: "draft",
    createdAt: now,
    committedAt: "",
    seed,
    queries: 0,
    pages: 0,
    sources: [],
    claims: [],
    people: [],
    brief: "",
  };
}

export function coverageItems(seed: Seed): string[] {
  return [...seed.technologies, ...seed.responsibilities];
}

export function coverageGaps(dossier: Dossier): string[] {
  const covered = new Set(dossier.claims.map((claim) => claim.seedItem.toLowerCase()));
  return coverageItems(dossier.seed).filter((item) => !covered.has(item.toLowerCase()));
}

function seedItem(seed: Seed, item: string): string | null {
  const wanted = item.trim().toLowerCase();
  return [...seed.technologies, ...seed.responsibilities, ...seed.domainTerms]
    .find((candidate) => candidate.toLowerCase() === wanted) ?? null;
}

function nextId(prefix: string, count: number): string {
  return `${prefix}${count + 1}`;
}

export function beginQuery(dossier: Dossier): { ok: true; dossier: Dossier } | { ok: false; error: string } {
  if (dossier.queries >= MAX_QUERIES) {
    return { ok: false, error: `Query budget is spent (${MAX_QUERIES}). Commit with the records you have.` };
  }
  return { ok: true, dossier: { ...dossier, queries: dossier.queries + 1 } };
}

export function beginPage(dossier: Dossier): { ok: true; dossier: Dossier } | { ok: false; error: string } {
  if (dossier.pages >= MAX_PAGES) {
    return { ok: false, error: `Page budget is spent (${MAX_PAGES}). Commit with the records you have.` };
  }
  return { ok: true, dossier: { ...dossier, pages: dossier.pages + 1 } };
}

export function sourceClassOf(source: Source): SourceClass {
  if (source.sourceClass) return source.sourceClass;
  if (source.type === "posting") return "posting";
  if (source.type === "search-snippet") return "pointer";
  return "primary";
}

function defaultClass(type: SourceType, sourceClass?: SourceClass): SourceClass {
  if (sourceClass) return sourceClass;
  if (type === "posting") return "posting";
  if (type === "search-snippet") return "pointer";
  return "primary";
}

export function scopeFor(source: Source, requested?: ClaimScope): ClaimScope {
  const sourceClass = sourceClassOf(source);
  if (sourceClass === "sibling" || sourceClass === "consumer") return "neighbor";
  if (sourceClass === "posting" || source.type === "posting") return "posting";
  return requested ?? "seat";
}

export function addSource(
  dossier: Dossier,
  input: { url: string; type: SourceType; title: string; text: string; retrievedAt?: string; sourceClass?: SourceClass },
): { ok: true; dossier: Dossier; source: Source } | { ok: false; error: string } {
  const url = input.url.trim();
  const text = collapse(input.text);
  if (!url || !text) return { ok: false, error: "A source needs a URL and extracted text." };
  const existing = dossier.sources.find((source) => source.url === url);
  if (existing) return { ok: true, dossier, source: existing };
  const source: Source = {
    id: nextId("s", dossier.sources.length),
    url,
    retrievedAt: input.retrievedAt ?? new Date().toISOString(),
    type: input.type,
    sourceClass: defaultClass(input.type, input.sourceClass),
    title: collapse(input.title) || url,
    text,
  };
  return { ok: true, dossier: { ...dossier, sources: [...dossier.sources, source] }, source };
}

function allowedContext(dossier: Dossier, extra: string): string {
  const { company, role, team } = dossier.seed;
  return `${company} ${role} ${team} ${extra}`;
}

export function addClaim(
  dossier: Dossier,
  input: {
    status: Claim["status"];
    seedItem: string;
    statement?: string;
    sourceId?: string;
    quote?: string;
    locator?: string;
    basedOn?: string[];
    scope?: ClaimScope;
  },
): { ok: true; dossier: Dossier; claim: Claim } | { ok: false; error: string } {
  const item = seedItem(dossier.seed, input.seedItem);
  if (!item) {
    return { ok: false, error: `Seed item "${input.seedItem}" is not on this posting.` };
  }

  if (input.status === "unknown") {
    const claim: Claim = {
      id: nextId("c", dossier.claims.length),
      status: "unknown",
      statement: `No fetched page covers "${item}".`,
      seedItem: item,
      sourceId: "",
      quote: "",
      locator: "",
      basedOn: [],
      scope: "seat",
    };
    return { ok: true, dossier: { ...dossier, claims: [...dossier.claims, claim] }, claim };
  }

  if (input.status === "observed") {
    const source = dossier.sources.find((candidate) => candidate.id === input.sourceId);
    if (!source) return { ok: false, error: "Observed claims need a source id from a fetched page or a stored snippet." };
    const sourceClass = sourceClassOf(source);
    if (sourceClass === "pointer" || sourceClass === "reject" || source.type === "search-snippet") {
      return { ok: false, error: "A pointer, a reject, or a search snippet cannot support a quote. Follow an official URL, or drop the page." };
    }
    if ((sourceClass === "sibling" || sourceClass === "consumer") && input.scope === "seat") {
      return { ok: false, error: "A sibling or consumer page cannot be stored as this seat. Use scope neighbor." };
    }
    if ((sourceClass === "posting" || source.type === "posting") && input.scope === "seat") {
      return { ok: false, error: "A job posting is a wish. Store it as scope posting, not as what the team does." };
    }
    const quote = collapse(input.quote ?? "");
    if (!containsQuote(source.text, quote)) {
      return { ok: false, error: "The quote is not a contiguous passage in that source, or it is shorter than 12 characters." };
    }
    if (source.type !== "search-snippet" && !mentionsCompany(source.url, source.text, dossier.seed.company)) {
      return { ok: false, error: "That source does not mention the company, so it cannot support a claim." };
    }
    const statement = collapse(input.statement ?? "");
    if (!statement) return { ok: false, error: "An observed claim needs a statement." };
    const stranger = uncoveredWord(statement, allowedContext(dossier, `${item} ${quote}`));
    if (stranger) {
      return { ok: false, error: `The statement uses "${stranger}", which is not in the quote or the seed.` };
    }
    const claim: Claim = {
      id: nextId("c", dossier.claims.length),
      status: "observed",
      statement,
      seedItem: item,
      sourceId: source.id,
      quote,
      locator: collapse(input.locator ?? ""),
      basedOn: [],
      scope: scopeFor(source, input.scope),
    };
    return { ok: true, dossier: { ...dossier, claims: [...dossier.claims, claim] }, claim };
  }

  const basedOn = input.basedOn ?? [];
  const cited = basedOn
    .map((id) => dossier.claims.find((claim) => claim.id === id))
    .filter((claim): claim is Claim => claim?.status === "observed");
  if (cited.length < 2) {
    return { ok: false, error: "An inferred claim has to cite at least two observed claim ids." };
  }
  const statement = collapse(input.statement ?? "");
  if (!statement) return { ok: false, error: "An inferred claim needs a statement." };
  const allowed = cited.map((claim) => `${claim.statement} ${claim.quote}`).join(" ");
  const stranger = uncoveredWord(statement, allowedContext(dossier, `${item} ${allowed}`));
  if (stranger) {
    return { ok: false, error: `The inference uses "${stranger}", which is not in the cited claims or the seed.` };
  }
  const citedScopes = cited.map((claim) => claim.scope ?? "seat");
  if (input.scope === "seat" && citedScopes.some((scope) => scope !== "seat")) {
    return { ok: false, error: "An inference about this seat can only cite seat claims." };
  }
  const claim: Claim = {
    id: nextId("c", dossier.claims.length),
    status: "inferred",
    statement,
    seedItem: item,
    sourceId: "",
    quote: "",
    locator: "",
    basedOn: cited.map((itemClaim) => itemClaim.id),
    scope: input.scope ?? "seat",
  };
  return { ok: true, dossier: { ...dossier, claims: [...dossier.claims, claim] }, claim };
}

export function addPerson(
  dossier: Dossier,
  input: {
    name: string;
    affiliation: string;
    topic: string;
    sourceId?: string;
    snippet?: { url: string; title: string; text: string };
  },
  now = new Date().toISOString(),
): { ok: true; dossier: Dossier; person: Person } | { ok: false; error: string } {
  const name = collapse(input.name);
  const affiliation = collapse(input.affiliation);
  const topic = collapse(input.topic);
  if (!name || !affiliation || !topic) {
    return { ok: false, error: "A person needs a name, an affiliation, and a topic." };
  }

  let working = dossier;
  let source: Source | undefined;
  let origin: PersonOrigin = "page";
  let url = "";

  if (input.snippet) {
    const saved = addSource(working, {
      url: input.snippet.url,
      type: "search-snippet",
      title: input.snippet.title,
      text: input.snippet.text,
      retrievedAt: now,
    });
    if (!saved.ok) return saved;
    working = saved.dossier;
    source = saved.source;
    origin = "search-snippet";
    url = saved.source.url;
  } else if (input.sourceId) {
    source = working.sources.find((candidate) => candidate.id === input.sourceId);
    url = source?.url ?? "";
  }

  if (!source) return { ok: false, error: "A person has to come from a source id or a search snippet." };
  const haystack = `${source.title} ${source.text}`;
  if (!collapse(haystack).toLowerCase().includes(name.toLowerCase())) {
    return { ok: false, error: "The name does not appear in that source." };
  }
  if (!collapse(haystack).toLowerCase().includes(affiliation.toLowerCase())) {
    return { ok: false, error: "The affiliation does not appear in that source." };
  }
  if (origin === "search-snippet" && !mentionsCompany(source.url, haystack, dossier.seed.company)) {
    return { ok: false, error: "The snippet does not mention the company." };
  }
  if (source.type !== "search-snippet" && !mentionsCompany(source.url, source.text, dossier.seed.company)) {
    return { ok: false, error: "That page does not mention the company." };
  }
  const topicInSource = collapse(haystack).toLowerCase().includes(topic.toLowerCase());
  const topicOnSeed = seedItem(dossier.seed, topic) !== null;
  if (!topicInSource && !topicOnSeed) {
    return { ok: false, error: "The topic does not appear in that source or on the seed." };
  }

  const person: Person = {
    id: nextId("p", working.people.length),
    name,
    affiliation,
    topic,
    url,
    origin,
    sourceId: source.id,
  };
  return { ok: true, dossier: { ...working, people: [...working.people, person] }, person };
}

const TRANSCRIPT_CHARS = 5000;

export function absorptionGaps(dossier: Dossier): string[] {
  const gaps: string[] = [];
  const talks = dossier.sources.filter((source) => source.type === "talk");
  const transcript = talks.some((source) => source.text.length >= TRANSCRIPT_CHARS || /transcript/i.test(source.title));
  if (talks.length > 0 && !transcript) {
    gaps.push("INCOMPLETE: a talk was stored and its transcript was not.");
  }
  const postings = dossier.sources.filter((source) => source.type === "posting" || sourceClassOf(source) === "posting");
  const siblings = dossier.sources.filter((source) => sourceClassOf(source) === "sibling");
  if (dossier.seed.team && postings.length + siblings.length < 2) {
    gaps.push("No second posting under this org string was stored. Sibling teams are an absence, not this seat.");
  }
  return gaps;
}

export function renderBrief(dossier: Dossier): string {
  const { seed } = dossier;
  const gaps = absorptionGaps(dossier);
  const lines: string[] = [
    `# Dossier: ${seed.company} — ${seed.role}`,
    `Team: ${seed.team || "not named"}`,
    `Run: ${dossier.committedAt || dossier.createdAt}`,
    `Sources: ${dossier.sources.length} · Claims: ${dossier.claims.length} · People: ${dossier.people.length} · Queries: ${dossier.queries} · Pages: ${dossier.pages}`,
    "",
    "## Absorption",
    gaps.length === 0 ? "Required slots that this run can check are stored." : gaps.map((gap) => `- ${gap}`).join("\n"),
    "",
    "## How to write the brief",
    "The reader is a new engineer. Explain the business once, then the system, in short sentences.",
    "A posting claim is the requisition. A neighbor claim names the other team and keeps that team's numbers.",
    "If Absorption says INCOMPLETE, say a talk was stored without its transcript. Do not invent the missing page.",
    "",
    "## Glossary",
  ];

  const glossary = dossier.claims.filter((claim) => claim.status === "observed" && seed.domainTerms.includes(claim.seedItem));
  lines.push(glossary.length === 0 ? "No domain-term claims." : "");
  for (const claim of glossary) {
    lines.push(`- ${claim.seedItem}: ${claim.statement} (${claim.id})`);
  }

  lines.push("", "## Stack");
  for (const item of coverageItems(seed)) {
    lines.push(`### ${item}`);
    const related = dossier.claims.filter((claim) => claim.seedItem === item);
    if (related.length === 0) lines.push("- missing");
    for (const claim of related) {
      lines.push(`- ${claim.id} ${claim.status} ${claim.scope ?? "seat"}: ${claim.statement}`);
      if (claim.quote) lines.push(`  quote: ${claim.quote}`);
      const source = dossier.sources.find((candidate) => candidate.id === claim.sourceId);
      if (source) lines.push(`  source: ${source.url}`);
      if (claim.basedOn.length > 0) lines.push(`  based on: ${claim.basedOn.join(", ")}`);
    }
  }

  lines.push("", "## Public systems");
  const observed = dossier.claims.filter((claim) => claim.status === "observed");
  lines.push(observed.length === 0 ? "No observed claims." : "");
  for (const claim of observed) {
    const source = dossier.sources.find((candidate) => candidate.id === claim.sourceId);
    lines.push(`- ${claim.id} ${claim.scope ?? "seat"}: ${claim.statement}`);
    if (source) lines.push(`  source: ${source.url}`);
  }

  lines.push("", "## Recent writing");
  const writing = dossier.sources.filter((source) => source.type === "docs" || source.type === "talk" || source.type === "paper");
  lines.push(writing.length === 0 ? "No dated public writing stored." : "");
  for (const source of writing) {
    lines.push(`- ${source.title} (${source.retrievedAt}) ${source.url}`);
  }

  lines.push("", "## People");
  lines.push(dossier.people.length === 0 ? "No public people stored." : "");
  for (const person of dossier.people) {
    lines.push(`- ${person.id}: ${person.name}, ${person.affiliation}, topic ${person.topic}, ${person.origin}, ${person.url}`);
  }

  lines.push("", "## Reading list");
  const ranked = [...dossier.sources].sort((left, right) => {
    const count = (source: Source) => dossier.claims.filter((claim) => claim.sourceId === source.id).length;
    return count(right) - count(left);
  });
  lines.push(ranked.length === 0 ? "No sources stored." : "");
  for (const source of ranked) {
    const count = dossier.claims.filter((claim) => claim.sourceId === source.id).length;
    lines.push(`- ${source.title} (${count} claims) ${source.url}`);
  }

  lines.push("", "## Inferences");
  const inferred = dossier.claims.filter((claim) => claim.status === "inferred");
  lines.push(inferred.length === 0 ? "No inferences." : "");
  for (const claim of inferred) {
    lines.push(`- ${claim.id}: ${claim.statement} (based on ${claim.basedOn.join(", ")})`);
  }

  lines.push("", "## Unknowns");
  const unknowns = dossier.claims.filter((claim) => claim.status === "unknown");
  lines.push(unknowns.length === 0 ? "No unknowns." : "");
  for (const claim of unknowns) {
    lines.push(`- ${claim.id}: ${claim.statement}`);
  }

  return lines.filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n");
}

export function commitDossier(
  dossier: Dossier,
  now = new Date().toISOString(),
): { ok: true; dossier: Dossier } | { ok: false; failures: string[] } {
  const failures: string[] = [];
  if (dossier.seed.company.length < 2) failures.push("Company is missing.");
  if (dossier.seed.role.length < 2) failures.push("Role is missing.");
  if (dossier.queries > MAX_QUERIES) failures.push(`Queries exceed ${MAX_QUERIES}.`);
  if (dossier.pages > MAX_PAGES) failures.push(`Pages exceed ${MAX_PAGES}.`);

  for (const source of dossier.sources) {
    if (!source.url || !source.retrievedAt || !source.text) {
      failures.push(`Source ${source.id} is missing a URL, a retrieval time, or text.`);
    }
  }

  for (const claim of dossier.claims) {
    if (claim.status === "unknown") {
      if (claim.quote || claim.sourceId) failures.push(`Unknown claim ${claim.id} has a quote or a source.`);
      continue;
    }
    if (claim.status === "inferred") {
      const cited = claim.basedOn.filter((id) => dossier.claims.some((item) => item.id === id && item.status === "observed"));
      if (cited.length < 2) failures.push(`Inferred claim ${claim.id} does not cite two observed claims.`);
      continue;
    }
    const source = dossier.sources.find((item) => item.id === claim.sourceId);
    if (!source) {
      failures.push(`Observed claim ${claim.id} has no source.`);
      continue;
    }
    if (!containsQuote(source.text, claim.quote)) {
      failures.push(`Observed claim ${claim.id} quote is not in its source.`);
    }
    if (!source.url || !source.retrievedAt) {
      failures.push(`Observed claim ${claim.id} source has no URL or date.`);
    }
  }

  for (const item of coverageGaps(dossier)) {
    failures.push(`No claim covers "${item}".`);
  }

  if (failures.length > 0) return { ok: false, failures };

  const committed: Dossier = { ...dossier, status: "committed", committedAt: now, brief: "" };
  committed.brief = renderBrief(committed);
  return { ok: true, dossier: committed };
}

export function selectForQuestion(dossier: Dossier, question: string): {
  covered: boolean;
  claims: Array<Pick<Claim, "id" | "status" | "statement" | "seedItem" | "quote"> & { url: string }>;
  people: Array<Pick<Person, "id" | "name" | "affiliation" | "topic" | "url" | "origin">>;
} {
  const rankedClaims = dossier.claims
    .map((claim) => ({
      claim,
      score: overlapScore(question, claim.statement, claim.seedItem, claim.quote),
    }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, MAX_ANSWER_CLAIMS);

  const rankedPeople = dossier.people
    .map((person) => ({
      person,
      score: overlapScore(question, person.name, person.affiliation, person.topic),
    }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 4);

  return {
    covered: rankedClaims.length > 0 || rankedPeople.length > 0,
    claims: rankedClaims.map(({ claim }) => ({
      id: claim.id,
      status: claim.status,
      statement: claim.statement,
      seedItem: claim.seedItem,
      quote: claim.quote,
      url: dossier.sources.find((source) => source.id === claim.sourceId)?.url ?? "",
    })),
    people: rankedPeople.map(({ person }) => ({
      id: person.id,
      name: person.name,
      affiliation: person.affiliation,
      topic: person.topic,
      url: person.url,
      origin: person.origin,
    })),
  };
}
