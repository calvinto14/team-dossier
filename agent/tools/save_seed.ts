import { defineTool } from "eve/tools";
import { z } from "zod";
import { coverageGaps, createDraft } from "../lib/ledger.ts";
import { loadDossier, saveDossier } from "../lib/store.ts";

export default defineTool({
  description: "Save the parsed job description as the dossier seed. Call this once before searching.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
    team: z.string().optional(),
    responsibilities: z.array(z.string().min(1)).min(1),
    technologies: z.array(z.string().min(1)).min(1),
    domainTerms: z.array(z.string()).optional(),
    restart: z.boolean().optional(),
  }),
  execute(input) {
    const existing = loadDossier(input.company, input.role);
    if (existing?.status === "committed" && !input.restart) {
      return {
        ok: true,
        alreadyCommitted: true,
        slug: existing.slug,
        brief: existing.brief,
      };
    }
    const dossier = createDraft(input);
    saveDossier(dossier);
    return {
      ok: true,
      alreadyCommitted: false,
      slug: dossier.slug,
      company: dossier.seed.company,
      role: dossier.seed.role,
      gaps: coverageGaps(dossier),
    };
  },
});
