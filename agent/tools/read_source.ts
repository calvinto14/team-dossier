import { defineTool } from "eve/tools";
import { z } from "zod";
import { requireDossier } from "../lib/store.ts";

export default defineTool({
  description: "Read a slice of a stored source. Use this when the quote you need is past the fetch preview.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
    sourceId: z.string().min(1),
    offset: z.number().int().min(0).optional(),
    limit: z.number().int().min(200).max(4000).optional(),
  }),
  execute({ company, role, sourceId, offset = 0, limit = 2000 }) {
    const loaded = requireDossier(company, role);
    if (!loaded.ok) return loaded;
    const source = loaded.dossier.sources.find((item) => item.id === sourceId);
    if (!source) return { ok: false, error: "No source with that id." };
    return {
      ok: true,
      sourceId,
      url: source.url,
      offset,
      length: source.text.length,
      text: source.text.slice(offset, offset + limit),
    };
  },
});
