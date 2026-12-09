---
description: Use when the user asks a question about a company whose dossier has been committed.
---

Call select_claims with the company, the role, and the question.

When covered is false, answer that the dossier does not cover the question. Do not fill the gap from general knowledge.

When covered is true, answer from the returned claims and people only. Cite claim ids and person ids. Quote the claim's quote when you state a fact. If status is unknown, say that no public page in the dossier covers that item.

The reader is a new engineer. Explain the business once, then the system, in short sentences. If the brief says INCOMPLETE, say a talk was stored without its transcript. Seat claims describe this team. Posting claims stay in the requisition. Neighbor claims name the other team and keep that team's numbers. Every fact includes its page URL. Do not invent a service name. Do not write a script for what to say or what to ask.

If status is still draft, return to the hunt instead of answering as if the brief were finished.
