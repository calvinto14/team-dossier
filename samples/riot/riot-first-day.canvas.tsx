import { Callout, H1, H2, Link, Row, Stack, Table, Text, useHostTheme } from "cursor/canvas";

const MALONEY = "https://www.riotgames.com/en/news/moving-mountains-data-aws";
const GARCIA = "https://answers.databricks.com/leveling-up-data-engineering-at-riot-we-rolled-out-dbt-transformed-developer-exp-PTEzoacIDXs";
const SERVERLESS = "https://www.databricks.com/dataaisummit/session/embracing-serverless-sql-riot-games";
const ZHANG = "https://www.getdbt.com/dbt-summit/speakers/jessica-zhang";

type Car = {
  n: string;
  name: string;
  job: string;
  source: string;
  href?: string;
  gap?: boolean;
};

const CARS: Car[] = [
  {
    n: "0",
    name: "The warehouse fills up",
    job: "From the game’s launch in 2009 through Sean Maloney’s 2015 post, Insights Tech held 26 petabytes of how players touch the game and the sites, for every Riot team. He names balance and bot detection as the uses. In 2011 the warehouse in Riot’s own datacenter ran out of space, so a new match could no longer be kept and those two uses went stale together. He names the pain as ingesting and storing. He never names the product they moved off. Guess: it was simply the on-prem cluster they had been filling, and the move was forced by disk.",
    source: "Sean Maloney, Insights Tech, 15 Dec 2015",
    href: MALONEY,
  },
  {
    n: "1",
    name: "Gap: who catches the event",
    job: "Moving the warehouse did not make events arrive. Maloney says getting the data in and keeping it is the hard part, which means something has to stand between a game server and that warehouse or the 26 petabytes never builds up. No Riot page names that service. Guess: it is a collector beside the game servers. A warehouse cannot see a match on its own. The name stays blank.",
    source: "Same 2015 post",
    href: MALONEY,
    gap: true,
  },
  {
    n: "2",
    name: "Hive asks, EMR bursts",
    job: "They moved the whole warehouse from the datacenter into AWS, which solved the disk and left the shared warehouse as the place every analyst question ran. They asked those questions with Hive, hit pitfalls, and the post does not say which ones. When one question was too big, they rented EMR and then let those computers go. That is the handoff: room on AWS, and a separate pile of computers so one large question does not sit on everyone else’s. Guess: the pitfalls were slow, brittle jobs on a warehouse this size. He does not say that.",
    source: "Sean Maloney, 15 Dec 2015",
    href: MALONEY,
  },
  {
    n: "3",
    name: "Gap: 2015 to 2021",
    job: "The next Riot speaker starts from a platform already running in 2021. Nothing public tells the years between Hive and that platform. Guess: Hive plus a rented cluster stopped being enough once more teams needed their own jobs, and a notebook was the way to write a job without operating the cluster. That is the bridge. It is not a source, and it is not a product name.",
    source: "Unpublished",
    gap: true,
  },
  {
    n: "4",
    name: "Notebooks already on Databricks",
    job: "Marco Garcia says that since 2021 the platform was Airflow, Databricks, and PySpark notebooks, with over 130 contributors. Databricks is already the host here. The jobs were flexible and one-off, so the same freedom that let many teams ship a job made a pile nobody else could safely test or change. Analysts and developers were the people stuck. He does not say the notebooks were machine-learning factories.",
    source: "Marco Garcia, Staff Software Engineer, Developer Experience and Automation",
    href: GARCIA,
  },
  {
    n: "5",
    name: "dbt writes the job, Airflow still starts it",
    job: "They migrated those transforms into dbt so the job was SQL, saved and tested like code, and an analyst who knew SQL did not have to write the notebook. dbt did not rewrite every notebook by itself. Airflow had been starting the Spark jobs since 2021. His team hung dbt on that same clock and generated the schedules, so an analyst did not write Python just to launch a model. The talk summary says Databricks compute spend went down, and SQL let the transform leave a Spark cluster. Guess: more people could now launch work, which is what made one shared cluster the next bottleneck.",
    source: "Marco Garcia, same talk",
    href: GARCIA,
  },
  {
    n: "6",
    name: "The shared cluster splits",
    job: "Dmitry Osypchuk and Ken (Xu Chu) Lin describe years of one sprawling shared Databricks cluster, without solid governance, lineage, or a bill per team. A small central platform team rebuilt it around Unity Catalog and serverless SQL warehouses. A question got its own computers, then they shut off, so one team’s run stopped taxing the others, and the platform could see who changed a table and who spent the money. The session page says analytics got faster for hundreds of users, and cost fell without giving up speed. The link from the dbt rollout to this squeeze is a judgment. The shared cluster and the missing lineage are the page’s own words.",
    source: "Dmitry Osypchuk and Ken (Xu Chu) Lin",
    href: SERVERLESS,
  },
  {
    n: "7",
    name: "A Riot team uses the answer",
    job: "The warehouse, the tested job, and the isolated computers exist so another Riot team can decide how to serve players while the game is live. Maloney’s rule still holds: the data is in the decision, and the data does not make the decision.",
    source: "Sean Maloney, 15 Dec 2015",
    href: MALONEY,
  },
];

function Train() {
  const theme = useHostTheme();
  return (
    <Stack gap={0}>
      {CARS.map((car, index) => (
        <Row key={car.n} gap={12} align="stretch">
          <Stack gap={0} style={{ width: 28, alignItems: "center" }}>
            <div
              style={{
                width: 10,
                height: 10,
                marginTop: 6,
                borderRadius: 5,
                background: car.gap ? theme.text.tertiary : theme.accent.primary,
                border: car.gap ? `1px solid ${theme.stroke.primary}` : "none",
              }}
            />
            {index < CARS.length - 1 && (
              <div style={{ width: 1, flex: 1, background: theme.stroke.primary }} />
            )}
          </Stack>
          <Stack gap={4} style={{ paddingBottom: 18, flex: 1, minWidth: 0 }}>
            <Text weight="semibold">
              {car.n}. {car.name}
            </Text>
            <Text tone="secondary">{car.job}</Text>
            <Text tone="tertiary" size="small">
              {car.source}
              {car.href ? <> · <Link href={car.href}>source</Link></> : null}
            </Text>
          </Stack>
        </Row>
      ))}
    </Stack>
  );
}

export default function RiotFirstDay() {
  return (
    <Stack gap={20}>
      <Stack gap={8}>
        <H1>Core Integrations and Architecture</H1>
        <Text tone="secondary">Senior Software Engineer, Riot Games.</Text>
      </Stack>

      <Callout tone="info" title="Worth reading">
        Riot’s own 2015 engineering post, plus two Databricks talks whose speakers are named as Riot employees, is enough to tell the platform path. It is not enough to name this team, the service that catches events, or when these people joined or left.
      </Callout>

      <Stack gap={6}>
        <H2>Mission</H2>
        <Text>
          Keep one shared path working for every other Riot team: player data gets in, stays trustworthy, and can be used while the games are live. The posting’s work is the platform itself, ingest, the warehouses, real-time use, privacy, and the machine-learning pipelines other people run. A title team such as Teamfight Tactics owns one game’s data. This job is the path those teams share. No public page uses this team name.
        </Text>
      </Stack>

      <Stack gap={6}>
        <H2>Why it matters</H2>
        <Text>
          When the path fails, every team fails with it. In 2011 the datacenter warehouse ran out of space, and balance and bot detection were stuck behind the same wall. The notebook years meant a one-off job could answer a question and almost nobody else could safely change it. The shared Databricks cluster meant one heavy question sat on the computers everyone else needed, with no lineage and no bill per team. Judgment: this team exists so one team’s work does not break the others, and so player data does not leak on the way through.
        </Text>
      </Stack>

      <Stack gap={8}>
        <H2>How it works</H2>
        <Text tone="secondary">A hollow step has no name in the sources. The guess under it is the shape that would connect the cars, not a fact.</Text>
        <Train />
      </Stack>

      <Stack gap={8}>
        <H2>People on this path</H2>
        <Text tone="secondary">Titles are as the page writes them. Dates are the post or the year they mention. Blank means the page never gives a start or end.</Text>
        <Table
          headers={["Name", "Title on the page", "Date the page gives", "Where they sit in the path", "Page"]}
          rows={[
            [
              "Sean Maloney",
              "Insights Tech",
              "15 Dec 2015",
              "The full datacenter warehouse, the move to AWS, Hive, and EMR",
              <Link href={MALONEY}>source</Link>,
            ],
            [
              "Marco Garcia",
              "Staff Software Engineer, Riot Games. Developer Experience and Automation",
              "Describes a platform running since 2021. Talk date not on the page.",
              "Notebooks, then dbt hung on the Airflow they already had",
              <Link href={GARCIA}>source</Link>,
            ],
            [
              "Dmitry Osypchuk",
              "Software Engineer, on the Riot serverless SQL session",
              "Not on the page",
              "The shared cluster, then serverless SQL warehouses",
              <Link href={SERVERLESS}>source</Link>,
            ],
            [
              "Ken (Xu Chu) Lin",
              "Manager, Software Engineering, Riot Games",
              "Not on the page",
              "Same session as Osypchuk",
              <Link href={SERVERLESS}>source</Link>,
            ],
            [
              "Jessica Zhang",
              "Senior Data Engineer, Riot Games",
              "Not on the page",
              "Describes autonomous data platforms. No car places that work in the sequence.",
              <Link href={ZHANG}>source</Link>,
            ],
          ]}
        />
      </Stack>
    </Stack>
  );
}
