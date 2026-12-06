import { defineTool } from "eve/tools";
import { z } from "zod";
import { selectForQuestion } from "../lib/ledger.ts";
import { requireDossier } from "../lib/store.ts";

export default defineTool({
  description: "Rank claims and people for one question. Answer only from this result. When covered is false, the dossier does not cover the question.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
    question: z.string().min(3),
  }),
  execute({ company, role, question }) {
    const loaded = requireDossier(company, role);
    if (!loaded.ok) return loaded;
    return {
      ok: true,
      status: loaded.dossier.status,
      ...selectForQuestion(loaded.dossier, question),
    };
  },
});
