---
description: Use when stored pages need to become claims and people, and when it is time to commit the dossier.
---

Write claims from stored sources.

- One fact per add_claim call.
- Observed: seedItem, sourceId, scope, a quote of at least a short sentence copied from the page, and a statement. The statement may use words from the quote plus the company, role, team, and seed item. It may not add a system the quote does not name. scope is posting for a requisition, neighbor for a sibling or consumer, and seat only for a primary page about this team.
- Before add_claim, the page has to show the author or speaker works at the company, or the page is the company's own site or the company's own code org. If the only copy of a service name is a recap by someone else, do not add that name. Leave the car as a gap.
- The quote also has to be about this posting's work. A true sentence about a different product at the same company is not a claim for this seed.
- Unknown: status unknown and the seedItem only. Call this for every technology and responsibility that no page covers.
- Inferred: a statement and basedOn with at least one observed claim id. Use this only when two observed claims support the same conclusion. The statement may not introduce a word the cited claims do not contain.

People from a fetched page use add_person with sourceId. The name and affiliation must appear on that page. People from a search snippet use snippetUrl, snippetTitle, and snippetText instead, and are stored as search-snippet records.

Call read_dossier to see remaining gaps. When the gaps list is empty, or the budgets are spent and every remaining gap has an unknown claim, call commit_dossier.

If commit_dossier returns failures, fix those records and call it again. Do not write a brief yourself. The brief in an ok result is the dossier.
