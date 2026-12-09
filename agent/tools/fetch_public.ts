import { defineTool } from "eve/tools";
import { z } from "zod";
import { addSource, beginPage } from "../lib/ledger.ts";
import { requireDossier, saveDossier } from "../lib/store.ts";
import { companyMentioned, fetchPublicPage } from "../lib/web.ts";

export default defineTool({
  description: "Fetch one public page, store its text, and count it against the 25-page budget. Does not open LinkedIn. Pass sourceClass: primary for this team, sibling for the same org and a different team, consumer for a team that uses the platform, pointer for a page whose only job is an official URL, reject for a vendor or a different product, posting for a requisition.",
  inputSchema: z.object({
    company: z.string().min(2),
    role: z.string().min(2),
    url: z.string().url(),
    type: z.enum(["docs", "repo", "posting", "talk", "paper", "other"]),
    sourceClass: z.enum(["primary", "sibling", "consumer", "pointer", "reject", "posting"]).optional(),
  }),
  async execute({ company, role, url, type, sourceClass }) {
    const loaded = requireDossier(company, role);
    if (!loaded.ok) return loaded;
    const started = beginPage(loaded.dossier);
    if (!started.ok) return { ...started, pages: loaded.dossier.pages };
    saveDossier(started.dossier);
    const page = await fetchPublicPage(url);
    if (!page.ok) return { ...page, queries: started.dossier.queries, pages: started.dossier.pages };
    const saved = addSource(started.dossier, {
      url: page.url,
      type,
      sourceClass,
      title: page.title,
      text: page.text,
    });
    if (!saved.ok) return saved;
    saveDossier(saved.dossier);
    return {
      ok: true,
      sourceId: saved.source.id,
      url: saved.source.url,
      title: saved.source.title,
      mentionsCompany: companyMentioned(saved.source.url, saved.source.text, loaded.dossier.seed.company),
      length: saved.source.text.length,
      preview: saved.source.text.slice(0, 2000),
      queries: saved.dossier.queries,
      pages: saved.dossier.pages,
    };
  },
});
