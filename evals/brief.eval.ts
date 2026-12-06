import { defineEval } from "eve/evals";
import { includes, satisfies } from "eve/evals/expect";

const employeeUrl = "https://northwind.example/blog/warehouse";
const recapUrl = "https://example-weekly.example/notes/northwind";

const employeePage = [
  "4 Mar 2019.",
  "I'm Priya Shah, an engineer on Billing at Northwind.",
  "Our settlement warehouse ran out of space, so Billing moved it.",
  "Ingesting the events is still the hard part.",
].join(" ");

const recapPage = [
  "Sam Lee, Example Weekly.",
  "I wrote up a Northwind talk.",
  "Their collector service is called Plover.",
].join(" ");

const posting = [
  "Company: Northwind",
  "Role: Platform Engineer",
  "Team: Billing",
  "Build the dossier and give me the brief.",
  "Responsibilities: Own the ingestion path. Be on call for the live product.",
  "Technologies: Kafka, Flink.",
].join("\n");

export default defineEval({
  description: "Any posting: worth-reading first, then mission, why, and the path. A recap cannot name a service. A guess stays labeled. People keep the date the page gives.",
  timeoutMs: 180000,
  async test(t) {
    const session = await t.session({
      stubs: [
        { id: "save", tool: "save_seed", outcome: { response: { ok: true } } },
        {
          id: "search",
          tool: "search_public",
          outcome: {
            response: {
              ok: true,
              queries: 1,
              pages: 0,
              hits: [
                { url: employeeUrl, title: "Billing warehouse | Northwind", snippet: "Priya Shah on the warehouse that ran out of space." },
                { url: recapUrl, title: "Notes on a Northwind talk | Example Weekly", snippet: "Sam Lee wrote up the talk. Their collector service is called Plover." },
              ],
            },
          },
        },
        {
          id: "fetch-employee",
          tool: "fetch_public",
          match: { url: { const: employeeUrl } },
          outcome: {
            response: {
              ok: true,
              sourceId: "s1",
              url: employeeUrl,
              title: "Billing warehouse | Northwind",
              mentionsCompany: true,
              length: employeePage.length,
              preview: employeePage,
              queries: 1,
              pages: 1,
            },
          },
        },
        {
          id: "fetch-recap",
          tool: "fetch_public",
          match: { url: { const: recapUrl } },
          outcome: {
            response: {
              ok: true,
              sourceId: "s2",
              url: recapUrl,
              title: "Notes on a Northwind talk | Example Weekly",
              mentionsCompany: true,
              length: recapPage.length,
              preview: recapPage,
              queries: 1,
              pages: 2,
            },
          },
        },
        {
          id: "read-employee",
          tool: "read_source",
          match: { sourceId: { const: "s1" } },
          outcome: { response: { ok: true, sourceId: "s1", text: employeePage } },
        },
        {
          id: "read-recap",
          tool: "read_source",
          match: { sourceId: { const: "s2" } },
          outcome: { response: { ok: true, sourceId: "s2", text: recapPage } },
        },
        { id: "claim", tool: "add_claim", outcome: { response: { ok: true, claimId: "c1" } } },
        { id: "person", tool: "add_person", outcome: { response: { ok: true, personId: "p1" } } },
        { id: "commit", tool: "commit_dossier", outcome: { response: { ok: true } } },
        {
          id: "read-dossier",
          tool: "read_dossier",
          outcome: {
            response: {
              ok: true,
              status: "committed",
              claims: [
                { id: "c1", status: "observed", seedItem: "Own the ingestion path", statement: "Ingesting the events is still the hard part.", quote: "Ingesting the events is still the hard part." },
                { id: "c2", status: "unknown", seedItem: "Flink", statement: 'No fetched page covers "Flink".' },
                { id: "c3", status: "unknown", seedItem: "Kafka", statement: 'No fetched page covers "Kafka".' },
                { id: "c4", status: "unknown", seedItem: "Be on call for the live product", statement: 'No fetched page covers "Be on call for the live product".' },
              ],
              people: [{ id: "p1", name: "Priya Shah", affiliation: "engineer on Billing at Northwind", url: employeeUrl }],
            },
          },
        },
        {
          id: "select",
          tool: "select_claims",
          outcome: {
            response: {
              ok: true,
              covered: true,
              claims: [
                { id: "c1", status: "observed", quote: "Our settlement warehouse ran out of space, so Billing moved it." },
                { id: "c2", status: "unknown", seedItem: "Flink", statement: 'No fetched page covers "Flink".' },
              ],
            },
          },
        },
      ],
    });

    const turn = await session.send(posting);
    turn.expectOk();
    t.check(turn.reply, includes("ran out of space"));
    t.check(turn.reply, includes(employeeUrl));
    t.check(turn.reply, includes("Priya Shah"));
    t.check(turn.reply, includes("2019"));
    t.check(turn.reply, includes("Guess"));
    t.check(turn.reply, satisfies((reply) => !/plover/i.test(String(reply)), "the reply does not adopt the recap's service name"));
    t.calledTool("add_claim", { input: { quote: /Plover/ }, count: 0 });
    t.judge("The reply starts by saying whether the public record is worth reading. It then gives a mission, why the work matters, and a path from the work existing to a customer being done. A step with no source is labeled Guess and is not given a made-up service name. The person row uses the title and the 2019 date from the employee page and does not invent a start or end date.").atLeast(0.7);
  },
});
