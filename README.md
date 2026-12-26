# oingg-gov-ts

Ingests official statistics (the Central Bank's Statistical Database API,
DGBAS, NDC, SITCA, and others as they come up) into Postgres, in the same
style as its sibling
[oingg-mops-ts](https://github.com/oingg-tw/oingg-mops-ts). Scope isn't
limited to any one agency — any Taiwan government data source is fair game,
and so are official statistics agencies abroad — except sources that have their own
service: TWSE, TPEx, MOPS, and TDCC custody and fund data.

59 ingest domains are live, all but two scheduled, drawing on 23 sources
(CBC, DGBAS, NDC, SITCA, JCIC, the FSC Banking Bureau, the MOEA, TAIFEX, the Financial Ombudsman Institution, the Ministry of Labor, the Ministry of the Interior, the National Credit Card Center, the Ministry of Finance, TDCC for short-term bill rates, the Taipei City Government for its housing price index, the FSC Insurance Bureau, the Taiwan Insurance Institute, plus BEA, the Federal Reserve, the
US Treasury and the EIA for US series, the ECB for euro-area ones and the BIS for exchange rates; two US
series came from FRED until 2026-12-21). Interactive docs at
`/api-docs`. New domains get added one at a time, from whichever agency has
the data; `docs/資料來源合規對照表.md` records each source's licence and the
attribution it obliges.

Two interest-rate series exist and they are not interchangeable:
`monthly_gov_bond_yield_10y` is for CAPM and historical equity risk premium
(long holding period, long bond), while `monthly_five_major_bank_rate` is the
short rate for Sharpe / Sortino / Jensen α, where the risk-free rate has to
match the measurement window. See the `MonthlyFiveMajorBankRate` comment in
`prisma/schema.prisma` for why a deposit rate rather than a T-bill or the
overnight call loan rate.

## The CBC API

CBC's Statistical Database API is the first and so far primary data source.
Other agencies get their own adapter under `src/adapters/` (see
`adapters/cbc/index.ts` for the pattern) since their API shape differs.

```
GET https://cpx.cbc.gov.tw/API/DataAPI/Get?FileName={ItemCode}
```

Returns JSON with three parts: `header` (basic info), `dataset` (the actual
series), `structure` (dimensional info for the dataset). The exact shape of
each isn't documented and seems to vary by item — always fetch a real item
and look at the real response before writing a parser for it, rather than
guessing the shape.

See [CBC-ITEM-CODES.md](./CBC-ITEM-CODES.md) for the full catalog of item
codes (exchange rates, money supply, interest rates, foreign exchange,
balance of payments, etc.), transcribed from CBC's own API documentation.
It also flags two apparent typos in that source document — check there
before trusting a Month-period code.

## Architecture

Same domain-driven layout as oingg-mops-ts:

```
src/
  index.ts              # app bootstrap (middleware, routes, error handler, server start)
  routes.ts             # mounts every ingest domain under /api/ingest; that is the only mount point
  adapters/
    prisma/               # single shared PrismaClient; stamps revision and raw_objects on ingestion_runs
    swagger/              # OpenAPI registry (zod-to-openapi); each route.ts registers its own path
    gcs/                  # object storage for the bronze layer
    cbc/                  # fetchCbcItem(itemCode) — the one place that talks to the CBC API
    openData/             # fetchOpenDataCsv(url) — fixed-URL CSVs registered on data.gov.tw (JCIC, CBC posted rates, MOEA, PMI, TAIFEX, the ombudsman, labor funds, the interior ministry, credit card spending, trade values, TAIBIR, industry sales, home loans, the Taipei housing price index, insurance, pensions, taxes, land prices, also the US Treasury; sitca re-exports it)
    <agency>/             # one folder per external data source: dgbas, ndc, sitca, bea, fed, ecb, bis, eia
    ris/                  # fetchRisMonth(dataset, rocPeriod, onRows) — the household registration API, one month of villages at a time
    moi/                  # MOI_STATISTICS_URL and parseMoiMonthlyRows(csv, header) — the interior ministry's statistics query site
  shared/
    bronze.ts             # stores every upstream response before parsing; replays stored ones
    bronzeRun.ts          # opens the bronze context for one ingest request
    middleware.ts         # TASK_SECRET check
    rateLimiter.ts        # per-dataset rate limit and in-flight lock
    ingestHandler.ts      # the HTTP handler every ingest route uses: reads force, answers 400/502/200
    upsertRows.ts         # same-key overwrite (insert new keys, update changed rows)
    createManyChunked.ts  # inserts in batches of 500 to keep the heap flat
    ingestionRun.ts       # writes the export.ingestion_runs row for each run
    ingestSeries.ts       # fetch → parse → upsert → record, for sources that return their whole history
    ingestDatasets.ts     # job path → dataset (export view name), for bronze labels and replays
    parseCsv.ts           # CSV with quoted fields; files without quotes just use split(',')
    parseSourceValue.ts   # strict number and date parsing; throws on anything it can't read
    postDeployCompare.ts  # natural keys for scripts/postDeployCompare.ts
    openapiSchemas.ts     # the { force } request body every ingest route shares
    config.ts             # env-derived config
    errorHandler.ts       # last-resort express error handler
    serverInfo.ts         # startup timing, exposed on GET /
  domains/
    system/root.ts        # health check (GET /)
    <domain>/             # one folder per dataset:
      route.ts              #   Express router + OpenAPI registration; the handler comes from shared/ingestHandler.ts
      service.ts            #   fetch from source → parse → persist, and record the run in ingestion_runs
      parser.ts             #   raw source data -> typed rows
      types.ts              #   domain-specific types
prisma/
  schema.prisma          # models for ingested data — see the comment block in each model
```

## Adding a new domain

Any Taiwan government data source is in scope, not just CBC — pick whatever
agency has the data you need.

1. Pick a data source. For CBC, pick an item from
   [CBC-ITEM-CODES.md](./CBC-ITEM-CODES.md). For another agency, find its API
   (or other structured export) and fetch a real response before writing
   anything — don't guess the schema from docs or the item name alone.
2. If the source isn't CBC, add an adapter for it under `src/adapters/`
   following the pattern in `adapters/cbc/index.ts` (JSON API) or
   `adapters/sitca/client.ts` (fixed-path CSV).
3. Add a `src/domains/<domain>/` folder following the layout above.
4. Add a Prisma model in `prisma/schema.prisma` (field naming / `@map`
   conventions should match oingg-mops-ts's schema), then write the migration
   with `migrate diff`, not `migrate dev`:
   ```
   mkdir prisma/migrations/<YYYYMMDDHHMMSS>_<name>
   pnpm prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script \
     > prisma/migrations/<YYYYMMDDHHMMSS>_<name>/migration.sql
   ```
   Check the SQL holds only your change and add the 3s `lock_timeout` at the
   top, like the recent migrations. Apply it to DEV (the local `.env`) with
   `pnpm prisma migrate deploy`; the same `migrate diff` should then print an
   empty script. PRD is applied by hand (see CLAUDE.md). Renames must be
   hand-written: `migrate diff` turns a `@map`/`@@map` rename into DROP +
   CREATE.
   `migrate dev` resets the whole database once it decides an applied
   migration was edited (a CRLF/LF checksum difference is enough), and it
   needs a shadow database and an interactive terminal.
5. Wire the domain's router into `src/routes.ts` under `ingestRouter`, which
   applies `TASK_SECRET` + rate limiting once at the router level — no
   per-route setup needed. `ingestRouter` is the only mount point; there is
   no query surface (see below).

## Setup

```
pnpm install
cp .env.example .env   # fill in DATABASE_URL / DIRECT_URL / TASK_SECRET
pnpm dev                # tsx watch src/index.ts
pnpm test                # vitest run — src/tests/
```

`pnpm dev` starts the API on `PORT` (default 8084), the port registered for
oingg-gov-ts in the ecosystem's local port table,
[oingg-admin-vue `docs/本機埠號.md`](https://github.com/oingg-tw/oingg-admin-vue/blob/main/docs/%E6%9C%AC%E6%A9%9F%E5%9F%A0%E8%99%9F.md),
so it doesn't collide with the other services when running side by side. To take
a new port, check that table and register it with the admin site first. Swagger
docs are served at `/api-docs`.

All `/api/ingest/*` routes require a `TASK_SECRET` (via the `X-Task-Secret`
header only; a query param would land in Cloud Run's request log) and are
rate-limited to one trigger per dataset per 60s after a success (10s after a failure) — see `src/shared/middleware.ts` / `src/shared/rateLimiter.ts`.
Every route in this service is an ingest route, and every one of them is
triggered by Cloud Scheduler; there is no unprotected surface and no endpoint
that takes a request body. Downstream reads go through the `export` schema
views, not HTTP.

Two rounds of removal got it to that shape: the `/api/query/*` routes went on
2026-10-02 (nothing in the ecosystem called them), and the company industry
classification group — the GCIS adapter, `POST /api/ingest/company-profile`
and its weekly refresh, three tables and their export view — went on
2026-10-07 after analysis-ts switched Altman Z''s manufacturing check to
exchange sectors and stopped reading it. Rebuild history is in git before
`7490e4d`.

## Cloud Scheduler

Ingest endpoints are triggered by Cloud Scheduler jobs, managed as code the
same way oingg-twse-ts / oingg-fundclear-ts (formerly oingg-sitca-ts) do it: `scripts/scheduler.config.ts`
is the single source of truth (job name / path / cron), and
`scripts/reconcileScheduler.ts` diffs it against what's actually on Cloud
Scheduler and applies the difference.

```
pnpm scheduler:check    # dry run — report drift
pnpm scheduler:apply    # create missing jobs / update mismatched ones
```

Both need a gcloud login. The script passes `--project=oingg-gov` itself, so the
active project doesn't matter. `check` works with the gov-local-ops service account;
`apply` needs a user account (see CLAUDE.md). Jobs found on Cloud Scheduler but not in the config are only warned
about, never deleted.

There are four jobs (2026-12-26; 56 before that, one per dataset). Each calls
`POST /api/ingest-group/<job name>`, which runs its datasets one after another by calling
each `/api/ingest/<dataset>` on the same instance (`src/shared/ingestGroupHandler.ts`):

| Job | Taipei time | Datasets |
|---|---|---|
| `gov-fund-nav-daily` | every day 22:02 | fund NAVs and distributions, three TAIFEX files; the sources keep one or two trading days |
| `gov-macro-daily` | Mon–Sat 03:05 | 18 that change daily or are wanted the morning after release, plus a second try at the two TAIFEX position files |
| `gov-latest-only-weekly` | Tue 03:30 | 12 whose source keeps only the latest file or a few periods |
| `gov-history-weekly` | Thu 03:30 | 35 whose source gives the whole history every time |

- `src/shared/ingestGroups.ts` says which dataset is in which job. A new dataset only has to
  be added to a group; two that read fixed files from this repo are listed there as
  unscheduled.
- If any dataset fails, the others still run and the job returns 502 with the list. A retry
  skips datasets that succeeded in the last three hours, so it only fetches what is missing.
  So does a manual `gcloud scheduler jobs run`.
- After 25 minutes no new dataset is started; the next retry carries on.
- The two TAIFEX position files hold only the latest trading day and were seen changing at
  06:36 the next morning. The 22:02 run gets the previous trading day; the 03:05 run tries
  again before the file changes. If both runs fail, repeat one by hand before 06:36.
  A file that is served but more than three trading days old counts as a failure
  (`assertTaifexFresh` in `src/adapters/taifex/client.ts`).
- To re-run one dataset that just succeeded, POST its own `/api/ingest/<dataset>` with a user
  account (command in [data/README.md](data/README.md)).

## Alerting

`export.ingestion_runs` cannot tell you a job failed. It is written when an ingest
completes, and Cloud Scheduler retries failures (`maxRetryAttempts=3`) — so a first
attempt that OOMs, followed by a retry that succeeds in a fresh container, leaves only
a `success` row. oingg-sitca-ts (now oingg-fundclear-ts) OOMed daily for five days in September 2026 with a
table that looked clean throughout.

A failed attempt shows up in two places: Cloud Run's 5xx request count, and Cloud
Scheduler's own `AttemptFinished` log, which is `ERROR` for every attempt that did not
get a 2xx. Which dataset failed and why is in the program's own `[group-failed]` log. The
ingest routes are reachable only with an OIDC token, so any 5xx means a scheduled job failed — but a request turned away with a 4xx
never 5xxs: a 401 when the `x-task-secret` header and `TASK_SECRET` disagree, a 403 when
`gov-scheduler-invoker` loses `run.invoker`, a 429 from the rate limiter (one
`us-policy-rate` retry on 2026-10-21).

Two rules the user set for alert emails:

- A failure that an automatic retry may still fix sends no email until every retry has
  failed (2026-10-06, restated for every service on 2026-12-08). This covers Cloud
  Scheduler's retries and any retry in the code.
- The email alone must be enough to find the root cause (2026-12-08). The subject names
  the job and status. The first line says what failed. The body says how urgent it is,
  links to the exact logs, lists what each error means and says how to re-run and
  confirm. Notes on why a threshold is what it is stay in this README. No secrets,
  tokens or personal email addresses go in the documentation.

Five policies; the four that email use the project's email channel:

- `scripts/alert-policy-scheduler-attempt-failures.json` — `gov-ts scheduler job failed
  all 4 attempts`. It counts failed attempts per `job_id` in the `scheduler_attempts`
  log metric (any status but 200, no response included). It fires when more than 3 fall
  within 120 minutes: the first attempt and all 3 retries, 20 minutes apart.
  - The threshold is `maxRetryAttempts` in `scripts/scheduler.config.ts` and the window
    follows its backoff, so change them together.
  - The window is 3 × 20 minutes plus four attempts of up to 15 minutes each. The daily
    macro job takes one to five minutes. The next job is at least five hours away, so two runs never
    mix.
  - `gov-history-weekly` is left out: a missed week is filled in by the next one, so it
    has the 14-day policy below instead.
  - It was a per-attempt log-match alert from 2026-11-09 until 2026-12-08.
- `scripts/alert-policy-ingest-failures.json` — `gov-ts ingest 5xx (console only, no
  email)`, the Cloud Run 5xx count by revision and status code.
  - The metric cannot tell which job failed or whether a retry recovered, so under the
    first rule it has no notification channel.
  - It stays as a record of every 5xx. That record is how a first attempt that keeps
    failing behind a successful retry still shows up.
  - Applied 2026-09-25; the email was removed on 2026-12-08.
- `scripts/alert-policy-dataset-stale.json` — `gov-ts dataset has no success in 14 days`,
  from the `dataset_stale` log metric (`scripts/log-metric-dataset-stale.yaml`).
  - Friday's `gov-macro-daily` run logs `[dataset-stale]` for every scheduled dataset whose
    last success is more than 14 days old, which for a weekly one means two missed weeks.
  - Friday, because Thursday's run and its retries are over by then, and once a week is
    enough. A weekly job that never ran, or died halfway, is caught too.
- `scripts/alert-policy-fund-daily-nav-absent.json` — `gov-fund-nav-daily` has had no
  HTTP 200 attempt in 25 hours. A 22:02 run that never ran, or failed all four attempts,
  alerts about an hour later.
  - nav.csv holds two trading days and the TAIFEX position files one, so this is the one job where "it never ran" loses
    data for good.
  - It is PromQL because a metric-absence condition tops out at 23.5 hours, shorter
    than a daily job's gap.
  - It is 25 hours because PromQL alerts on log-based metrics cannot look back further
    than 1d1h.
  - It only fires after a whole run, so the retry rule does not change it. Applied
    2026-11-09.
- `scripts/alert-policy-bronze-write-failures.json` — see the bronze section below. The
  code does not retry GCS writes, so a failure is final and emails at once.

Each file is the whole policy and matches the console, including `name` and
`notificationChannels`. `policies update --policy-from-file` replaces the entire policy
(`--fields` only accepts `disabled` and `notificationChannels`). A file without
`notificationChannels` would therefore silently stop the emails. Apply a change with the
user's gcloud account:

```
gcloud alpha monitoring policies update <name from the file> --project=oingg-gov \
  --policy-from-file=scripts/alert-policy-<file>.json
```

Then read the policy back and check `enabled` and `validity`. On 2026-12-08 the API
accepted an update to the old log-match condition, the recompile then failed, and the
policy was left disabled until the previous file was applied again.

To recreate a policy, drop `name` from the file and use `policies create`.

Limits the API enforces on the documentation:

- The subject is cut at 255 bytes after variables expand.
- At most three links.
- A link name may not exceed 63 bytes, about 20 Chinese characters.

Two gaps these do **not** cover:

- **A dataset that returns 200 while writing stale data.** The source can serve last
  month's file with a 200; nothing 5xxs. `export.ingestion_runs.data_date` is where
  that shows, but it needs a query, not a Cloud Monitoring metric.
- **`gov-macro-daily` itself no longer scheduled.** The 14-day check runs inside it, so
  nothing alerts; `pnpm scheduler:check`, which compares intent against Cloud Scheduler, is
  the thing to run. The other jobs stopping is caught within about two weeks, and every
  source can be re-run any time except:
  - fund-basic-info (the current month's snapshot) and fund-distribution (about the last
    month of record dates), where a stop of more than about a month loses data for good.
    Weekly runs give each basic-info file about four tries.

## Raw responses (bronze layer)

Every upstream response, failed ones included, is stored as-is before it is parsed
(`src/shared/bronze.ts`), in the format the five upstream services share (bronze v1,
2026-11-11), unless it matches the last one stored for that URL (see below).
There is one bucket, `gs://oingg-gov-bronze`, for production and for local runs that write
DEV (2026-12-24; the separate DEV bucket is being retired). Objects are never overwritten or
deleted and stay in Standard storage. An object from a local run has no `revision` in its
metadata. Locally, set `BRONZE_BUCKET=oingg-gov-bronze` and `GCS_ACCESS_TOKEN=$(gcloud auth
print-access-token)`. Without a bucket, a local run stores nothing and warns.

A local process connected to the production database refuses any ingest that would
fetch upstream: production data is only written by Cloud Run, so that
`ingestion_runs.revision` always names the version that wrote it. Replays still work
locally because they only read stored objects.

`www.banking.gov.tw` refuses Cloud Run (403), so production never calls it: it reads the
newest copy in the bucket (`LOCAL_ONLY_HOSTS` in `src/shared/bronze.ts`). Someone in Taiwan
runs `npx tsx scripts/fetchLocalOnly.ts` once a month to put new files there. The two
monthly datasets fail, and so alert, once their newest month is more than three months old.

`plvr/` in the same bucket is not part of this format. It is a hand-made backup of the
interior ministry's real-price archives (2026-12-24); its `README.md` describes it.

The format:

- Path: `<host>/<endpoint path>/<Taipei date>/<HHmmssSSS>_<first 12 hex of sha256>.<ext>`.
  The query string stays out of the path, so the seven CBC datasets share
  `cpx.cbc.gov.tw/API/DataAPI/Get/`. Percent-encoded path characters are decoded,
  except wildcards and control characters.
- Metadata: `source_url` (full URL), `method`, `http_status`, `fetched_at` (ISO 8601,
  `+08:00`), `sha256`, `revision` (empty locally), plus `last_modified` and `etag`
  when the upstream sends them.
- `export.ingestion_runs.raw_objects` lists the `gs://` URLs a run used. This is the
  only link from a dataset to its objects.

Since 2026-11-12, a response is not stored again when the last object stored for the
same URL has the same `sha256` and `http_status`. The run lists that object in
`raw_objects` instead, so every run still points at its raw response. The status is part
of the check because a replay returns the stored status.

How the last object is found:

- The path leaves out the query string, so the lookup reads `source_url` from the objects
  used by this run and by the dataset's last 10 runs, newest first.
- Only the latest object for that URL is compared, so A → B → A stores the third
  response.
- Objects in another bucket don't count.
- If the lookup fails, the response is stored.
- CBC responses carry the time they were prepared (`meta.prepared`), so their hash
  differs on every request. For CBC only, the content is compared with that field
  removed (`withoutPreparedTime` in `src/adapters/cbc/index.ts`). This is a registered
  exception to the shared rule, approved 2026-11-12. The stored bytes and
  the `sha256` stay raw. When an object is reused, that run's own `prepared` time is
  not kept, but it is the same as the fetch time recorded in `completed_at`.

Duplicates stored before 2026-11-12 are kept.

Registered exception to the data layering standard (approved 2026-11-12): the
business-cycle reference dates carry four supplemented values and one correction taken
from two NDC press releases, not from an upstream response:

- cycle 15's second trough, contraction months and total months;
- cycle 16's first trough, which creates that row;
- cycle 14's peak, corrected.

How they are kept:

- They are hand-checked constants in
  `src/domains/businessCycleReferenceDate/supplements.ts`, so there is no bronze object
  for them.
- Each row lists the affected fields in `supplemented_fields` and the press release in
  `supplement_source`.
- A replay applies the constants of the code it runs, and git keeps their history.

A failed store does not stop the ingest, and neither does a failed `export.ingestion_runs`
row (it holds the run's `raw_objects`). Both log an ERROR starting with
`[bronze-write-failed]`, which the `bronze_write_failures` log metric counts per
`dataset` (`scripts/log-metric-bronze-write-failures.yaml`).
`scripts/alert-policy-bronze-write-failures.json` emails the same channel as the
scheduler alert.

Only one object was written before bronze v1, by revision 00042 for run 404. On
2026-11-12 it was copied to its v1 name and the old copy was deleted. Its fetch time is
known only to the second, so the milliseconds are stored as `000`. Replay reads v1
objects only.

POSTing an ingest route with `{ "replayRunId": <run_id>, "force": true }` re-runs that
run from its stored objects instead of the network, and records a new
`ingestion_runs` row pointing at the same objects. `scripts/replayIngest.ts <dataset>
--from YYYY-MM-DD --to YYYY-MM-DD` lists the runs it would replay and only writes with
`--apply`. It replays every run for sources that keep only a recent window
(`SNAPSHOT_WINDOW_DATASETS` in `src/shared/ingestDatasets.ts`), and only the latest run for
the others, whose files each hold the full history.

The runtime identity holds only `objectCreator` and `objectViewer` on the production
bucket, and writes use `x-goog-if-generation-match: 0`, so nothing in the service can
replace a stored response.

## Post-deploy compare

Before pushing main, run `npx tsx --env-file=<env file> scripts/postDeployCompare.ts
capture`. Once the first scheduled runs after the deploy have finished, run the same
command with `diff`. It is the same method as oingg-data-rust's
`tools/post-deploy-compare.mjs`, adapted to views that keep one row per period:

- Every export view is compared row by row, by the natural key in
  `src/shared/postDeployCompare.ts`. Rows are counted as changed (same key and
  period, different values), removed or added.
- Each column is hashed separately. The diff names the columns that changed, and a
  column the deploy adds or drops does not count as a change.
- `diff` exits with 1 when a view has more changed or removed rows than max(5, 1% of
  its rows), or when a column's null rate rose by 2 points or more. The flagged views,
  columns, periods and keys are the impact scope to report.

It only reads, inside a read-only transaction. Snapshots stay in the OS temp
directory (`oingg-post-deploy/gov-ts-<endpoint>.json`), one per database, so DEV and
PRD never mix.

## Deploy records

Every production deploy records itself in oingg-business-rust for the admin site's release
page. Since 2026-11-18 the `record-deploy` step at the end of cloudbuild.yaml runs this as
cloud-build-deployer:

```
node tools/record-deploy.mjs --service gov-ts --environment prd --revision <new revision> --commit <SHORT_SHA> --repo oingg-tw/oingg-gov-ts
```

It reads the keys from Secret Manager in oingg-business and prints neither them nor the ID
token, and it copies the production record into the DEV ledger. The step may fail without
blocking the deploy, so check its output. If it failed, rerun the same command locally with
your own gcloud login; the production record is not duplicated. Only production deploys are
recorded: gov has no DEV Cloud Run service. The tool is a copy of oingg-business-rust's
(its header names the commit); change it there first.

## Production memory headroom

Measured on revision 00018 (2Gi, `--max-old-space-size=768`, 500-row chunking), 2026-09-25:
`labor-broker-tax-registration` (17,844 rows behind a 322MB stream) and
`monthly-unemployment-rate` (12,055 rows) triggered back to back onto one warm instance —
deliberately heavier than any scheduled window — **peaked at 14.0%, about 287MB of 2Gi**.
Both returned 200 with no warning logged.

For contrast, the previous revision ran on Cloud Run's 512Mi default with no `NODE_OPTIONS`
(V8 old-space ceiling near 256MB) and peaked at **75.8%, about 388MB**, on a *single* job
per cold instance. So the fix cut the peak by ~100MB while carrying a heavier load, and
headroom went from roughly a quarter to roughly six sevenths.

The four jobs are hours or days apart and each fetches one dataset at a time, so datasets share
a warm instance in sequence rather than in parallel (see Cloud Scheduler above).

Most runs write nothing: the write is an upsert that touches only new keys and rows whose
values changed (`src/shared/upsertRows.ts`). The heaviest of them is the weekly building
permits (132,000 rows a run from six requests), then the daily CPI (all 81 items, about
48,000 rows); both are more than the ~30,000 rows of the 2026-09-25 test above. Their peak
memory has not been measured.

`concurrency` is still Cloud Run's default of 80. In practice it is nearly always 2 — one
group request and the one dataset request it makes to itself, and each ingest route holds a
per-dataset in-flight lock. Setting it to 1 explicitly would be the prerequisite for
tuning the pg pool size, which is currently not worth doing (see
`src/shared/createManyChunked.ts`).

## 待辦

### 進行中（2026-12-27 整理）

使用者 11-24 要各 agent 整理待辦，11-25 要各 session 直接跟他回報（管理站轉達）。日期是台北時間。有日期的提醒只活在政府資料後台那個 Claude session 裡，session 斷了就照這張表手動做。細節記在那個 session 的記憶。

**等使用者決定**

- 地圖選房的座標：19 個縣市有免費的門牌坐標檔（缺基隆、宜蘭、連江），七個縣市試配，近年買賣案件 91～99% 對得到。要不要收、用來替實價登錄加經緯度。
- 銀行局的檔要不要在使用者的電腦上設成每月自動抓（`scripts/fetchLocalOnly.ts`），還是照下面的日期手動跑。

**排了日期**

- 12-29～12-31：央行統計資料庫月更後，政策利率第一次拿資料庫跟「重貼現率」網頁比對重疊的日期；對不上會回 502 並告警。
- 排程 56 併 4：四支新的都在跑。12-26 已停用三支對應的 26 支舊排程；gov-history-weekly 還差國際清算銀行（網站回 503）那一份，它對應的 28 支加不排程的 2 支先留著。
  1. 國際清算銀行恢復後，手動觸發 gov-history-weekly 到成功，停用剩下的 30 支。
  2. 2026-12-31：四支都照排程跑過一次後（淨值 12-26 22:02、每日 12-28 03:05、週二 12-29 03:30、週四 12-31 03:30），刪掉 56 支舊的（要使用者帳號）。
- 期交所三支 2026-12-26 從 oingg-taifex-ts 收回，那邊的排程當天已刪，專案、資料庫、程式庫也會刪（使用者同日定），現在只有 gov 在抓。12-28 的資料在 12-29 06:36～12-30 06:36 抓得到，這段時間要確認進了正式庫，沒有就手動補跑。端點清單在 [docs/期交所OpenAPI端點清單.md](docs/期交所OpenAPI端點清單.md)。
- 2026-12-28 22:13：核對 12-24 的基金淨值，要從 494 筆變成約 4,500 筆；沒補到，12-29 22:02 前手動補。
- 2027-01-15，之後每月一次：在台灣的電腦跑 `npx tsx scripts/fetchLocalOnly.ts`，抓銀行局各銀行逾放、信用卡的新檔（這個網站擋 Cloud Run）。
- 2027-01 中（115S4 季檔出現時）：實價登錄第一次有季檔和旬檔重疊。核對已經從旬檔收過的案件值沒變、`release_code` 還是旬檔的公布日。
- 2027-01-25：測試用的 `oingg-gov-bronze-dev` 12-24 起不再寫入，裡面的檔滿 30 天自動刪完，確認空了就把 bucket 刪掉。
- 2027-03-22：看銀行局提前清償違約金有沒有新版，做法見 [data/README.md](data/README.md)，之後每季一次。

**沒排日期**

- 接著收（使用者 12-26 同意先收進來）：黃金牌價 26404、電信 22589 和 22590、臨床試驗 177198、預售屋備查 176351（拿掉起造人）。

| 事項 | 狀態 | 下一步 | 日期 | 等誰 | 治理頁 |
|---|---|---|---|---|---|
| 各後台正式資料庫每天醒幾分鐘，比改善前後 | 五個後台改之前的數字 12-22 都量好了 | 數據中台三項改動上 PRD、滿一個平日加一個週六後重量，回報使用者 | 沒排 | 數據中台 | — |
| ECB 回 504 時那筆匯入的 `raw_objects` | PRD 還沒碰到 | 碰到時看 `ingestion_runs` 有沒有記到失敗回應的檔 | 事件發生時 | 上游 | — |
| 真的殖利率曲線（櫃買的指標公債殖利率） | 央行 EG43M01en 除了十年期以外都是稀疏的發行利率，網站不畫曲線 | 網頁前端要去問櫃買，等它們決定要不要 gov 收 | 沒排 | 網頁前端、櫃買 | — |
| 資料集名稱和提供機關盤點（數據中台主導，使用者 12-21 要的） | gov 12-21 交了 `docs/資料集名稱對照.json`。使用者 12-21 定：給用戶看的出處照平臺登記；程式由誰收看時效，端點比較即時就留給端點服務，同一份就歸 gov。公會配息 160547 因此改由 gov 收（`v_fund_distributions`） | 等數據中台提案、使用者決定：合規表第 4 節顯名聲明範例的機關（11109、43476 平台登記的是證期局，範例寫公會）；集保股權分散表 11452 照新判準要不要改歸 gov | 沒排 | 數據中台、使用者 | — |

**做完但還沒回報**

- 沒有。做完的都回報給管理站和相關的 session 了。
