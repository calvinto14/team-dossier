# team-dossier

An eve agent you point at any company and any job description. It returns a cited public brief for that role.

It hunts the company site, sibling engineering postings, talks and their transcripts, and, for a regulated firm, order-handling policies and exchange settlements. Claims stay in a ledger. A quote has to appear on the stored page. A technology named only on the requisition stays a wish. A settlement about one desk stays on that desk.

The brief is for a new engineer on the team. Short sentences. The business first, then the system. A talk without its transcript is marked incomplete. No script for what to say.

## Run

```bash
npm run fixtures
eve eval
eve dev
```

`eve dev` needs an AI Gateway login. The fixture eval checks the ledger gates without calling a model.

## Sample

`samples/riot/` is the worked Riot Games brief: `dossier.json` and `riot-first-day.canvas.tsx`. Live hunts stay in `data/` and are not saved with the project. To open the brief beside chat on another machine, copy `riot-first-day.canvas.tsx` into that workspace's `canvases` folder.
