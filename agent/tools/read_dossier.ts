import { defineTool } from "eve/tools";
import { z } from "zod";
import { coverageGaps } from "../lib/ledger.ts";
import { requireDossier } from "../lib/store.ts";

export default defineTool({
  description: "Read the dossier index: seed, claims, people, source list, and the brief when the dossier is committed. Source text stays out of this result.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
  }),
  execute({ company, role }) {
    const loaded = requireDossier(company, role);
    if (!loaded.ok) return loaded;
    const dossier = loaded.dossier;
    return {
      ok: true,
      status: dossier.status,
      slug: dossier.slug,
      seed: dossier.seed,
      queries: dossier.queries,
      pages: dossier.pages,
      gaps: coverageGaps(dossier),
      claims: dossier.claims,
      people: dossier.people,
      sources: dossier.sources.map((source) => ({
        id: source.id,
        url: source.url,
        title: source.title,
        type: source.type,
        retrievedAt: source.retrievedAt,
      })),
      brief: dossier.status === "committed" ? dossier.brief : "",
    };
  },
});
