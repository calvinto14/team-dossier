import { defineTool } from "eve/tools";
import { z } from "zod";
import { beginQuery } from "../lib/ledger.ts";
import { requireDossier, saveDossier } from "../lib/store.ts";
import { searchPublic } from "../lib/web.ts";

export default defineTool({
  description: "Run one public search query and count it against the 12-query budget. People results are snippets only.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
    query: z.string().min(3),
    sourceGroup: z.enum(["site", "postings", "code", "people", "talks", "papers"]),
  }),
  async execute({ company, role, query, sourceGroup }) {
    const loaded = requireDossier(company, role);
    if (!loaded.ok) return loaded;
    const started = beginQuery(loaded.dossier);
    if (!started.ok) return { ...started, queries: loaded.dossier.queries };
    saveDossier(started.dossier);
    const result = await searchPublic(query, sourceGroup);
    if (!result.ok) return { ...result, queries: started.dossier.queries, pages: started.dossier.pages };
    return {
      ok: true,
      queries: started.dossier.queries,
      pages: started.dossier.pages,
      hits: result.hits,
    };
  },
});
