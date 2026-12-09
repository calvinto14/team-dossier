import { defineTool } from "eve/tools";
import { z } from "zod";
import { addClaim, coverageGaps } from "../lib/ledger.ts";
import { requireDossier, saveDossier } from "../lib/store.ts";

export default defineTool({
  description: "Append one claim. Observed claims need a quote from a stored source. A posting is scope posting. A sibling or consumer page is scope neighbor. A pointer, a reject, or a search snippet cannot support a quote. Unknown claims need only the seed item. Inferred claims cite observed claim ids.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
    status: z.enum(["observed", "inferred", "unknown"]),
    seedItem: z.string().min(1),
    statement: z.string().optional(),
    sourceId: z.string().optional(),
    quote: z.string().optional(),
    locator: z.string().optional(),
    basedOn: z.array(z.string()).optional(),
    scope: z.enum(["seat", "neighbor", "posting"]).optional(),
  }),
  execute(input) {
    const loaded = requireDossier(input.company, input.role);
    if (!loaded.ok) return loaded;
    const saved = addClaim(loaded.dossier, input);
    if (!saved.ok) return saved;
    saveDossier(saved.dossier);
    return {
      ok: true,
      claim: saved.claim,
      gaps: coverageGaps(saved.dossier),
    };
  },
});
