export const MAX_QUERIES = 12;
export const MAX_PAGES = 25;
export const MAX_ANSWER_CLAIMS = 12;

export const SOURCE_TYPES = [
  "docs",
  "repo",
  "posting",
  "talk",
  "paper",
  "search-snippet",
  "other",
] as const;

export type SourceType = (typeof SOURCE_TYPES)[number];

export const SOURCE_CLASSES = ["primary", "sibling", "consumer", "pointer", "reject", "posting"] as const;

export type SourceClass = (typeof SOURCE_CLASSES)[number];

export const CLAIM_SCOPES = ["seat", "neighbor", "posting"] as const;

export type ClaimScope = (typeof CLAIM_SCOPES)[number];

export type Seed = {
  company: string;
  role: string;
  team: string;
  responsibilities: string[];
  technologies: string[];
  domainTerms: string[];
};

export type Source = {
  id: string;
  url: string;
  retrievedAt: string;
  type: SourceType;
  sourceClass: SourceClass;
  title: string;
  text: string;
};

export type ClaimStatus = "observed" | "inferred" | "unknown";

export type Claim = {
  id: string;
  status: ClaimStatus;
  statement: string;
  seedItem: string;
  sourceId: string;
  quote: string;
  locator: string;
  basedOn: string[];
  scope: ClaimScope;
};

export type PersonOrigin = "page" | "search-snippet";

export type Person = {
  id: string;
  name: string;
  affiliation: string;
  topic: string;
  url: string;
  origin: PersonOrigin;
  sourceId: string;
};

export type Dossier = {
  slug: string;
  status: "draft" | "committed";
  createdAt: string;
  committedAt: string;
  seed: Seed;
  queries: number;
  pages: number;
  sources: Source[];
  claims: Claim[];
  people: Person[];
  brief: string;
};

export type SearchHit = {
  title: string;
  url: string;
  snippet: string;
  fetchBlocked: boolean;
};
