---
description: Use when the seed is saved and public sources still need to be searched or fetched.
---

Spend queries by slot. Reserve four of the twelve for sibling postings, the talk transcript, the speaker's name, and the official page that speaker links. The oldest engineering post runs only after those four are stored or have failed.

1. Other postings that share the org string, on the company site, before any tool from the wish list. A second team under the same org is a sibling. A game or business team that says it uses the platform is a consumer.
2. The public code host, only after a primary page has named a system. Query the company's own org, org:<company>, plus that name. Read READMEs and docs. Skip a repo that is not in that org unless the company site links to it. Skip a personal repo that only calls the company's public API.
3. People snippets. A snippet may yield an official URL to fetch. Do not fetch LinkedIn, and do not quote a snippet. Call add_person with the snippet fields when the name and affiliation are in the snippet and the company is named.
4. Talks whose speaker is named, on that page, as an employee of the company, and whose title matches the team words (ingest, platform, ownership), not a tool that appears only on the requisition. A session page is a pointer. Search that title plus transcript and store the long page as primary. A sentence that says the other scope is not today's topic becomes the next query. Then search the speaker's full name. A post of theirs may only yield an official URL on the company site, the conference site, or a cloud provider. Fetch that URL. A recap, a vendor page, or an unofficial notes site is sourceClass reject. Open the company page or the conference page that names the speaker. A system name is queried only after a primary page has said it.
5. Papers only when the posting is a research or platform role. Use the public HTML abstract. Skip paywalled full text.
6. When the posting is a regulated business, search the legal entity, not the brand nickname. Order-handling policies, best-execution methodologies, Rule 605 and 606 reports, and exchange or FINRA settlements are primary pages. They describe system behavior the careers site never writes. A settlement about one desk stays on that desk.
7. Read the other engineering postings for components: feeds, gateways, books, engines, controls. Keep each component on the team that posted it. This is the architecture when no blog exists.
8. A vendor engineering write-up that names the company's system is that vendor's account. Store it as consumer or pointer, quote only what it says the company runs, and label it as the vendor's page.

Each search_public call is one query, maximum 12. Each fetch_public call is one page, maximum 25. Open a result only when the title or snippet ties it to this company. Pass type as docs, repo, posting, talk, paper, or other.

fetch_public returns a preview. Call read_source when the quote you need is past that preview. A page that does not mention the company cannot support a claim. LinkedIn hosts are rejected.

Stop searching when the budgets are spent, or when three fetches in a row add no claims and every technology and responsibility is already covered or marked unknown.
