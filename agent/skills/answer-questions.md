---
description: Use when the user asks a question about a company whose dossier has been committed.
---

Call select_claims with the company, the role, and the question.

When covered is false, answer that the dossier does not cover the question. Do not fill the gap from general knowledge.

When covered is true, answer from the returned claims and people only. Cite claim ids and person ids. Quote the claim's quote when you state a fact. If status is unknown, say that no public page in the dossier covers that item.

Start with how realistic the report is and whether any affiliated source was found. If none was, stop. Otherwise tell the answer in the order from the instructions: mission, why it matters, then the train. On each car, show why the previous car made this one necessary. A missing system stays on the train. After the silence, add a labeled guess of the step's shape, and do not invent a name for it. Every car that rests on a page includes that page's URL, and the people table includes it too. A gap has no URL. Do not cite a recap as the source of a company fact. Close with the people table from the instructions. A judgment past the page is labeled as a judgment. Do not add a terminology section. The reader will ask when they want a term explained.

If status is still draft, return to the hunt instead of answering as if the brief were finished.
