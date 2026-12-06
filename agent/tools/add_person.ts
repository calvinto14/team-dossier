import { defineTool } from "eve/tools";
import { z } from "zod";
import { addPerson } from "../lib/ledger.ts";
import { requireDossier, saveDossier } from "../lib/store.ts";

export default defineTool({
  description: "Record a person named on a stored page, or from a LinkedIn search snippet. Do not fetch LinkedIn URLs.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
    name: z.string().min(2),
    affiliation: z.string().min(2),
    topic: z.string().min(2),
    sourceId: z.string().optional(),
    snippetUrl: z.string().url().optional(),
    snippetTitle: z.string().optional(),
    snippetText: z.string().optional(),
  }),
  execute(input) {
    const loaded = requireDossier(input.company, input.role);
    if (!loaded.ok) return loaded;
    const snippet = input.snippetUrl && input.snippetText
      ? { url: input.snippetUrl, title: input.snippetTitle ?? input.name, text: input.snippetText }
      : undefined;
    const saved = addPerson(loaded.dossier, {
      name: input.name,
      affiliation: input.affiliation,
      topic: input.topic,
      sourceId: input.sourceId,
      snippet,
    });
    if (!saved.ok) return saved;
    saveDossier(saved.dossier);
    return { ok: true, person: saved.person };
  },
});
