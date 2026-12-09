import path from "node:path";
import { fileURLToPath } from "node:url";
import { addClaim, addPerson, addSource, beginPage, beginQuery, commitDossier, createDraft, selectForQuestion } from "./ledger.ts";
import { fetchableUrl, robotsAllows } from "./web.ts";
import type { Dossier, Source } from "./types.ts";

function northwind(): Dossier {
  return createDraft({
    company: "Northwind",
    role: "Platform Engineer",
    team: "Billing",
    responsibilities: ["Own the ingestion path"],
    technologies: ["Kafka", "Flink"],
    domainTerms: ["ledger"],
  });
}

function source(dossier: Dossier, url: string, type: Source["type"], title: string, text: string) {
  const saved = addSource(dossier, { url, type, title, text, retrievedAt: "2026-12-05T00:00:00.000Z" });
  if (!saved.ok) throw new Error(saved.error);
  return saved;
}

const engineering = "Northwind Billing moved settlement onto Kafka last spring. The ledger records each capture.";
const readme = "Northwind ingestion path is owned by the Billing platform. The service reads the ledger.";
const vendor = "Kafka is a distributed log used by many companies for streaming.";

export function runFixtures(): string[] {
  const failures: string[] = [];
  const check = (name: string, condition: boolean, detail: string) => {
    if (!condition) failures.push(`${name}: ${detail}`);
  };

  let covered = northwind();
  const blog = source(covered, "https://northwind.example/blog/settlement", "docs", "Settlement", engineering);
  covered = blog.dossier;
  const repo = source(covered, "https://github.com/northwind/ledger", "repo", "ledger", readme);
  covered = repo.dossier;
  const kafka = addClaim(covered, {
    status: "observed",
    seedItem: "Kafka",
    sourceId: blog.source.id,
    quote: "moved settlement onto Kafka",
    statement: "Northwind moved settlement onto Kafka",
  });
  check("covered", kafka.ok, kafka.ok ? "" : kafka.error);
  if (kafka.ok) covered = kafka.dossier;
  const owned = addClaim(covered, {
    status: "observed",
    seedItem: "Own the ingestion path",
    sourceId: repo.source.id,
    quote: "Northwind ingestion path is owned by the Billing platform",
    statement: "Northwind ingestion path is owned by the Billing platform",
  });
  check("covered", owned.ok, owned.ok ? "" : owned.error);
  if (owned.ok) covered = owned.dossier;
  const ledger = addClaim(covered, {
    status: "observed",
    seedItem: "ledger",
    sourceId: blog.source.id,
    quote: "The ledger records each capture",
    statement: "The ledger records each capture",
  });
  check("covered", ledger.ok, ledger.ok ? "" : ledger.error);
  if (ledger.ok) covered = ledger.dossier;
  const flink = addClaim(covered, { status: "unknown", seedItem: "Flink" });
  check("covered", flink.ok, flink.ok ? "" : flink.error);
  if (flink.ok) covered = flink.dossier;
  const committed = commitDossier(covered, "2026-12-05T00:00:00.000Z");
  check("covered", committed.ok, committed.ok ? "" : committed.failures.join(" "));
  if (committed.ok) {
    check("covered", committed.dossier.brief.includes("moved settlement onto Kafka"), "brief missed the Kafka claim");
    check("covered", committed.dossier.brief.includes('No fetched page covers "Flink"'), "brief missed the Flink unknown");
    check("covered", !committed.dossier.brief.includes("Nimbus"), "brief contains Nimbus");
    const selected = selectForQuestion(committed.dossier, "How does settlement use Kafka?");
    check("covered", selected.claims.some((claim) => claim.seedItem === "Kafka"), "question missed the Kafka claim");
    check("covered", selectForQuestion(committed.dossier, "What is the on-call rotation?").covered === false, "uncovered question returned records");
    const flinkQuestion = selectForQuestion(committed.dossier, "Does the team use Flink?");
    check("covered", flinkQuestion.claims.some((claim) => claim.status === "unknown" && claim.seedItem === "Flink"), "Flink question missed the unknown");
  }

  const vendorSource = source(northwind(), "https://vendor.example/kafka", "other", "Kafka guide", vendor);
  const leaked = addClaim(vendorSource.dossier, {
    status: "observed",
    seedItem: "Kafka",
    sourceId: vendorSource.source.id,
    quote: "Kafka is a distributed log",
    statement: "Kafka is a distributed log",
  });
  check("distractor", leaked.ok === false, "vendor page was accepted");

  let thin = northwind();
  for (const seedItem of ["Kafka", "Flink", "Own the ingestion path"]) {
    const unknown = addClaim(thin, { status: "unknown", seedItem });
    check("thin", unknown.ok, unknown.ok ? "" : unknown.error);
    if (unknown.ok) thin = unknown.dossier;
  }
  const thinCommit = commitDossier(thin, "2026-12-05T00:00:00.000Z");
  check("thin", thinCommit.ok, thinCommit.ok ? "" : thinCommit.failures.join(" "));
  if (thinCommit.ok) {
    check("thin", thinCommit.dossier.claims.every((claim) => claim.status === "unknown"), "thin dossier stored an observed claim");
  }

  const closedSource = source(northwind(), "https://northwind.example/blog/settlement", "docs", "Settlement", engineering);
  const observed = addClaim(closedSource.dossier, {
    status: "observed",
    seedItem: "Kafka",
    sourceId: closedSource.source.id,
    quote: "moved settlement onto Kafka",
    statement: "Northwind moved settlement onto Kafka",
  });
  check("closed", observed.ok, observed.ok ? "" : observed.error);
  if (observed.ok) {
    const second = addClaim(observed.dossier, {
      status: "observed",
      seedItem: "ledger",
      sourceId: closedSource.source.id,
      quote: "The ledger records each capture",
      statement: "The ledger records each capture",
    });
    check("closed", second.ok, second.ok ? "" : second.error);
    const single = addClaim(observed.dossier, {
      status: "inferred",
      seedItem: "Kafka",
      basedOn: [observed.claim.id],
      statement: "Northwind moved settlement onto Kafka",
    });
    check("closed", single.ok === false, "an inference with one citation was stored");
    if (second.ok) {
      const invented = addClaim(second.dossier, {
        status: "inferred",
        seedItem: "Kafka",
        basedOn: [observed.claim.id, second.claim.id],
        statement: "Northwind moved settlement onto Nimbus",
      });
      check("closed", invented.ok === false, "inference was allowed to introduce Nimbus");
    }
    const missing = addClaim(closedSource.dossier, {
      status: "observed",
      seedItem: "Kafka",
      sourceId: closedSource.source.id,
      quote: "Northwind deployed Nimbus last year",
      statement: "Northwind deployed Nimbus",
    });
    check("quote", missing.ok === false, "a quote missing from the page was stored");
  }

  let budget = northwind();
  for (let index = 0; index < 12; index += 1) {
    const step = beginQuery(budget);
    if (!step.ok) {
      check("budget", false, step.error);
      break;
    }
    budget = step.dossier;
  }
  check("budget", beginQuery(budget).ok === false, "query 13 was allowed");
  for (let index = 0; index < 25; index += 1) {
    const step = beginPage(budget);
    if (!step.ok) {
      check("budget", false, step.error);
      break;
    }
    budget = step.dossier;
  }
  check("budget", beginPage(budget).ok === false, "page 26 was allowed");

  check("linkedin", fetchableUrl("https://www.linkedin.com/in/someone").ok === false, "LinkedIn fetch was allowed");
  check("robots", robotsAllows("User-agent: *\nDisallow: /private\n", "/blog"), "a public path was blocked");
  check("robots", robotsAllows("User-agent: *\nDisallow: /private\n", "/private/team") === false, "a disallowed path was allowed");

  const snippet = addPerson(northwind(), {
    name: "Ada Lovelace",
    affiliation: "Engineer at Northwind",
    topic: "Kafka",
    snippet: {
      url: "https://www.linkedin.com/in/ada",
      title: "Ada Lovelace - Engineer at Northwind",
      text: "Ada Lovelace - Engineer at Northwind. Works on Kafka.",
    },
  });
  check("people", snippet.ok, snippet.ok ? "" : snippet.error);
  if (snippet.ok) check("people", snippet.person.origin === "search-snippet", "snippet person has the wrong origin");
  const strayTopic = addPerson(northwind(), {
    name: "Ada Lovelace",
    affiliation: "Engineer at Northwind",
    topic: "Nimbus",
    snippet: {
      url: "https://www.linkedin.com/in/ada",
      title: "Ada Lovelace - Engineer at Northwind",
      text: "Ada Lovelace - Engineer at Northwind. Works on Kafka.",
    },
  });
  check("people", strayTopic.ok === false, "a snippet person was stored with a topic the snippet does not contain");

  const postingText = "Northwind is hiring for Billing. Experience with Kafka is required on this requisition.";
  const posting = source(northwind(), "https://northwind.example/jobs/billing", "posting", "Billing role", postingText);
  const wish = addClaim(posting.dossier, {
    status: "observed",
    seedItem: "Kafka",
    sourceId: posting.source.id,
    quote: "Experience with Kafka is required",
    statement: "Experience with Kafka is required",
    scope: "seat",
  });
  check("posting", wish.ok === false, "a requisition was stored as what the team does");
  const wishStored = addClaim(posting.dossier, {
    status: "observed",
    seedItem: "Kafka",
    sourceId: posting.source.id,
    quote: "Experience with Kafka is required",
    statement: "Experience with Kafka is required",
  });
  check("posting", wishStored.ok && wishStored.claim.scope === "posting", wishStored.ok ? "posting claim was not scoped as a wish" : wishStored.error);

  const siblingText = "Northwind Valorant analytics uses Kafka for telemetry beside the Billing platform.";
  const siblingSaved = addSource(northwind(), {
    url: "https://northwind.example/jobs/valorant",
    type: "posting",
    sourceClass: "sibling",
    title: "Valorant data",
    text: siblingText,
    retrievedAt: "2026-12-05T00:00:00.000Z",
  });
  check("sibling", siblingSaved.ok, siblingSaved.ok ? "" : siblingSaved.error);
  if (siblingSaved.ok) {
    const stolen = addClaim(siblingSaved.dossier, {
      status: "observed",
      seedItem: "Kafka",
      sourceId: siblingSaved.source.id,
      quote: "Northwind Valorant analytics uses Kafka",
      statement: "Northwind Valorant analytics uses Kafka",
      scope: "seat",
    });
    check("sibling", stolen.ok === false, "a sibling page was stored as this seat");
  }

  const sessionText = "Northwind Billing will present Kafka at the summit. Session overview only.";
  const session = source(northwind(), "https://talks.example/northwind-kafka", "talk", "Kafka session", sessionText);
  let sessionDossier = session.dossier;
  for (const seedItem of ["Kafka", "Flink", "Own the ingestion path", "ledger"]) {
    const unknown = addClaim(sessionDossier, { status: "unknown", seedItem });
    if (!unknown.ok) {
      check("transcript", false, unknown.error);
      break;
    }
    sessionDossier = unknown.dossier;
  }
  const sessionCommit = commitDossier(sessionDossier, "2026-12-05T00:00:00.000Z");
  check("transcript", sessionCommit.ok === false || sessionCommit.ok, "session commit crashed");
  if (sessionCommit.ok) {
    check("transcript", sessionCommit.dossier.brief.includes("INCOMPLETE: a talk was stored and its transcript was not."), "a session blurb was treated as complete");
  } else {
    check("transcript", false, sessionCommit.failures.join(" "));
  }

  return failures;
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (entry && entry === fileURLToPath(import.meta.url)) {
  const failures = runFixtures();
  if (failures.length > 0) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  console.log("fixtures passed: covered, distractor, thin, closed, quote, budget, linkedin, people, posting, sibling, transcript");
}
