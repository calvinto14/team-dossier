# JD Hunt

Interview prep that starts from a job description and hunts what is public about that team.

It reads the company site, the other engineering postings, talks and their transcripts, and, for a regulated firm, order-handling policies and exchange settlements. A quote has to appear on the stored page. A tool named only on the job post stays a wish. A fact about one desk stays on that desk. Two pages that disagree are both shown, with their dates.

The brief explains the business once, then the system, in short sentences. A term is explained the first time it appears. A talk stored without its transcript is marked incomplete. There is no script for what to say in an interview.

## Run

```bash
npm run fixtures
eve eval
eve dev
```

`eve dev` needs an AI Gateway login. The fixture check runs without a model.

Live hunts stay in `data/` and are not saved with the project. `samples/riot/` is an older worked example.
