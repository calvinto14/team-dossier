---
description: Use when a job description arrives and the dossier seed has not been saved yet.
---

Read the posting and drop boilerplate such as "fast-paced" and "cross-functional".

Call save_seed with:

- company and role, using the names the posting uses
- team, when the posting names one, otherwise omit it
- responsibilities: the concrete duties, one string each
- technologies: languages, infrastructure, and data systems named in the posting
- domainTerms: product names and domain words a new teammate would need

The responsibilities and technologies lists each need at least one item. If the posting names no technology, use the concrete system or product it does name.

If save_seed returns alreadyCommitted, use that brief unless the user asked to start over. A restart passes restart true.
