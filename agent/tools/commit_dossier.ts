import { defineTool } from "eve/tools";
import { z } from "zod";
import { commitDossier } from "../lib/ledger.ts";
import { requireDossier, saveDossier } from "../lib/store.ts";

export default defineTool({
  description: "Run the dossier gates and, only when they pass, render the brief. This is the only way to finish a hunt.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
  }),
  execute({ company, role }) {
    const loaded = requireDossier(company, role);
    if (!loaded.ok) return loaded;
    if (loaded.dossier.status === "committed") {
      return { ok: true, alreadyCommitted: true, brief: loaded.dossier.brief };
    }
    const committed = commitDossier(loaded.dossier);
    if (!committed.ok) return { ok: false, failures: committed.failures };
    saveDossier(committed.dossier);
    return { ok: true, alreadyCommitted: false, brief: committed.dossier.brief };
  },
});
