# team-dossier

An eve agent you point at any company and any job description. It returns a cited public brief for that role.

It hunts the company site, the company's own job posts, the company's code org, and talks whose speakers are named as employees. Claims stay in a ledger. A quote has to appear on the stored page. A technology or responsibility with no page becomes an unknown. Recaps, fan repos, and unaffiliated blogs do not count.

The brief opens with whether the public record is worth reading. Then it answers a new engineer: the mission, why the work matters, and the path from the moment the work exists to the moment a customer is done. A missing step stays on that path. A guess is labeled. The people table uses the title and date the page actually gives.

## Run

```bash
npm run fixtures
eve eval
eve dev
```

`eve dev` needs an AI Gateway login. The fixture eval checks the ledger gates without calling a model.

## Sample

`samples/riot/` is the worked Riot Games brief: `dossier.json` and `riot-first-day.canvas.tsx`. Live hunts stay in `data/` and are not saved with the project. To open the brief beside chat on another machine, copy `riot-first-day.canvas.tsx` into that workspace's `canvases` folder.
