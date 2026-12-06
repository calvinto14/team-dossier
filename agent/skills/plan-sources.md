---
description: Use when the seed is saved and public sources still need to be searched or fetched.
---

Spend queries in this order. Stop a group when it has produced claims or it has nothing that names the company.

1. Company site. Engineering blog, docs, changelog, status page, sitemap. Query shape: company, or company plus team, plus one seed term, with a site: limit once you know the domain.
2. Other job postings from the same company. Prefer the same team.
3. The public code host. Query the company's own org, such as org:riotgames, plus one seed term. Read READMEs, docs, dependency manifests, and public design notes. Skip a repo that is not in that org unless the company site links to it. Skip a personal repo that only calls the company's public API. Skip repos that do not match a seed term.
4. People snippets. Query company plus one seed term. The people source group appends site:linkedin.com/in. Keep the title, URL, and snippet. Do not fetch those URLs. Call add_person with the snippet fields when the name and affiliation are in the snippet and the company is named.
5. Talks whose speaker is named, on that page, as an employee of the company, and whose title matches a seed term. A secondhand recap, an attendee blog, or an unofficial notes site is not a source, even when it describes a real company talk. Open the company page or the conference page that names the speaker.
6. Papers only when the posting is a research or platform role. Use the public HTML abstract. Skip paywalled full text.

Each search_public call is one query, maximum 12. Each fetch_public call is one page, maximum 25. Open a result only when the title or snippet ties it to this company. Pass type as docs, repo, posting, talk, paper, or other.

fetch_public returns a preview. Call read_source when the quote you need is past that preview. A page that does not mention the company cannot support a claim. LinkedIn hosts are rejected.

Stop searching when the budgets are spent, or when three fetches in a row add no claims and every technology and responsibility is already covered or marked unknown.
