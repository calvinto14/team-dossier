import { defineEval } from "eve/evals";
import { equals } from "eve/evals/expect";
import { runFixtures } from "../agent/lib/run-fixtures.ts";

export default defineEval({
  description: "Canned hunts pass the ledger gates and reject uncited or off-company claims.",
  async test(t) {
    t.check(runFixtures(), equals([]));
  },
});
