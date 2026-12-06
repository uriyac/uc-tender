# Free hosting workarounds without a paid persistent disk: (A) stateless host + external free data services, (B) home Windows PC + free tunnel — as of December 2026

Research notes. Research date: 2026-12-06.

Method caveat: direct page fetches to turso.tech, developers.cloudflare.com, ngrok.com and tailscale.com were blocked by this session's network policy. All findings below come from web-search result summaries of official pages (preferred) and third-party pages (marked). Numbers that appeared in only one secondary source, or that sources disagreed on, are flagged. Re-check the official pricing pages before acting on these numbers.

Project context, from reading the repo (`server/package.json`, `server/src/lib/wasmdb.js`, `server/src/data/store.js`, `server/src/routes/documents.js`, `server/src/routes/tenders.js`):
- The DB is one SQLite file (`app.sqlite` under `DATA_DIR` / `UCT_DATA_DIR`). It is opened through `node-sqlite3-wasm`, wrapped in a small **synchronous** better-sqlite3-style adapter (`prepare().run/get/all`, `exec`, `pragma`). `store.js` has about 30 `.prepare(` calls and 4 `.exec(` calls, all synchronous. WASM was chosen on purpose so no native module is needed (desktop/Electron packaging).
- Uploads come in through `multer.memoryStorage()` with a 50 MB per-file limit. They are written to local disk with `writeFileSync` and served back with `createReadStream`, in 2 route files (documents, tenders).

## (A) Free stateless host (Render free) + free external DB and object storage

### Takeaway
This works for free, but the free tiers come with conditions. Turso (SQLite-compatible; Supabase agreed in Oct 2026 to acquire it) and Neon are the most durable free databases. Supabase pauses after 1 week of inactivity, and Render's free Postgres is deleted after 30 days plus a 14-day grace period, so it is unusable. For files, Cloudflare R2 (10 GB) and Backblaze B2 (10 GB) are the main free options. Supabase Storage (1 GB, 50 MB max file) also works. The largest cost is code: moving this repo's synchronous SQLite layer to a network DB makes every data call async, unless Turso's better-sqlite3-compatible `libsql` package with an embedded replica works as hoped (not verified).

### Cited Findings

**The stateless host itself (Render free web service)**
- Render spins a free web service down after 15 minutes with no inbound traffic. It takes up to about a minute to wake on the next request. — [Render docs: Deploy for Free](https://render.com/docs/free); [Render FAQ](https://render.com/docs/faq)
- Free web services have an ephemeral filesystem: local files are lost on every redeploy, restart or spin-down, and free services cannot attach a persistent disk. — [Render docs: Deploy for Free](https://render.com/docs/free); [Render disks](https://render.com/docs/disks); [Render community thread on SQLite on free](https://community.render.com/t/is-a-sqlite-in-the-free-account-deleted-after-some-time/6960)
- There are 750 free instance hours per month, with no rollover, and spun-down services do not use hours. Third-party write-ups say the hours are shared across a workspace, and that all free services are suspended until the next month if the hours run out. Render may also restart a free service at any time. — [Render docs: Deploy for Free](https://render.com/docs/free); third-party [justinmckelvey.com](https://justinmckelvey.com/blog/is-render-free)

**Turso (libSQL, SQLite-compatible)**
- Supabase announced on 2026-10-02 that it is acquiring Turso, alongside a $150M raise. Turso's pricing page says Turso "is joining Supabase". Supabase says existing users will see no change, and Turso says it will stay open source and keep shipping. — [Supabase blog](https://supabase.com/blog/supabase-is-acquiring-turso); [SiliconANGLE](https://siliconangle.com/2026/10/02/database-startup-supabase-raises-150m-acquires-turso/); [Turso pricing](https://turso.tech/pricing)
- Turso's pricing page still lists a $0/month Free plan with "no credit card required". — [Turso pricing](https://turso.tech/pricing) (via search summary)
- Free plan limits: the most consistent 2026 figures are **100 databases, 5 GB total storage, 500M rows read/month, 10M rows written/month**, and 1 day of point-in-time restore. These come from third-party trackers (one verified in June 2026), not read directly from Turso's page. Older sources say 500 databases and 9 GB, which looks like an earlier free plan; one says storage went up from 5 GB to 9 GB. Treat the exact limits as **unverified**. — [agentdeals.dev](https://agentdeals.dev/vendor/turso); [costbench](https://costbench.com/software/database-as-service/turso/free-plan); older/conflicting: [DEV post (9 GB/500 DBs)](https://dev.to/0012303/turso-has-a-free-tier-run-sqlite-at-the-edge-with-9-gb-storage-and-500-databases-3bm7)
- When a free account exceeds its monthly quota, queries fail with a BLOCKED error until the account upgrades. Rows read are counted across all databases and locations. — [Turso docs help](https://docs.turso.tech/help/) (via search summary); [Turso rate limits (apis.io)](https://apis.io/rate-limits/turso/turso-rate-limits/)
- Inactivity archiving/pausing of free Turso databases in 2026: not found, so **unverified**.

**Cloudflare D1 (SQLite, but Workers-only)**
- Free plan: 10 databases, 500 MB max per database, 5 GB per account, 5M rows read/day and 100K rows written/day. Since 2026-09-01, queries fail once the daily limit is exceeded; limits reset at 00:00 UTC. — [D1 limits](https://developers.cloudflare.com/d1/platform/limits); [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/); [D1 free-tier enforcement changelog, 2026-09-01](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/)
- D1 is built to be used from Cloudflare Workers. Using it from an Express app on Render would mean going through Cloudflare's HTTP API, a much bigger change. This is my inference; I did not verify the D1 REST API's rate limits for this use.

**Neon (Postgres)**
- Free plan: 100 CU-hours of compute per project per month, compute that scales to zero after 5 minutes idle (suspended time does not use CU-hours), and 1 GB storage per project per Neon's current docs. Older Neon FAQ and third-party pages say 0.5 GB, so the current figure needs verifying. — [Neon vs Supabase free plan (Neon)](https://neon.com/guides/neon-vs-supabase-free-plan); [Neon FAQ free tier](https://neon.com/faqs/managed-postgres-databases-free-tier)
- Neon has no whole-project inactivity pause; compute just cold-starts. — [Neon guide](https://neon.com/guides/neon-vs-supabase-free-plan)
- Credit card requirement for Neon free: not confirmed in my results, so **unverified**.

**Supabase (Postgres + Storage)**
- Free plan: 500 MB database per project, 2 active projects, and **projects pause after 1 week of inactivity** (paused projects do not count toward the 2). — [Supabase pricing](https://supabase.com/pricing)
- Supabase Storage free: 1 GB, 50 MB max upload size. This matches the app's current 50 MB multer limit exactly. — [freetier.co object storage 2026](https://freetier.co/articles/free-object-storage-tiers-2026); [merginit comparison, Jun 2026](https://merginit.com/blog/17062026-free-object-storage-comparison)

**Render Postgres free**
- Free Postgres databases expire **30 days** after creation (90 days for ones created before 2024-05-20). After that there is a 14-day grace period to upgrade before the data is deleted. Limits: 1 GB storage, one free database per workspace, no backups, no connection pooling. — [Render changelog](https://render.com/changelog/free-postgresql-instances-now-expire-after-30-days-previously-90); [Render docs: Deploy for Free](https://render.com/docs/free)

**Koyeb Postgres**
- I could not confirm current Koyeb free Postgres limits. Koyeb's Jan 2026 blog post compares third-party free tiers but did not show its own free-tier terms in my results. — [Koyeb blog 2026](https://www.koyeb.com/blog/top-postgresql-database-free-tiers-in-2026)

**Object storage for uploads**
- Cloudflare R2 free tier: 10 GB-month of Standard storage per month (the free tier does not cover Infrequent Access). Third-party sources also cite 1M Class A and 10M Class B operations per month and free egress, but I could not open the official page to confirm those numbers. — [R2 pricing](https://developers.cloudflare.com/r2/pricing)
- R2 and credit cards conflict: the R2 product page says "no credit card required". But Cloudflare's billing policy says you need a valid payment method before "enabling subscriptions". R2 is enabled through a dashboard checkout, and a Sept-2025 Cloudflare status/community report says first-time R2 users without a payment method had to add one first. **Expect to need a card (or PayPal) to activate R2, even at $0.** — [R2 product page](https://cloudflare.com/product/r2); [Cloudflare billing policy](https://developers.cloudflare.com/billing/understand/billing-policy/); [R2 get started](https://developers.cloudflare.com/r2/get-started); [Community: Adding R2 stuck in a loop](https://community.cloudflare.com/t/adding-r2-stuck-in-a-loop/838291)
- Backblaze B2: the first 10 GB is free, and free egress is up to 3x average monthly stored data. An older InfoWorld article gives a different daily download allowance (1 GB or 2,500 downloads/day), which is likely outdated. Card requirement **unverified**. — [Backblaze B2 pricing](https://www.backblaze.com/cloud-storage/pricing); [Upstash B2 pricing explainer, Oct 2026](https://upstash.com/blog/backblaze-b2-pricing-explained-2026); older: [InfoWorld](https://www.infoworld.com/article/2985244/backblaze-dirt-cheap-cloud-storage.html)

**Code changes: SQLite file to Turso/libSQL**
- Path 1, `libsql` npm package: a better-sqlite3-compatible **synchronous** API (`prepare/get/all/run`), plus an optional promise API (`libsql/promise`). — [libsql-js README](https://github.com/tursodatabase/libsql-js/blob/main/README.md); [npm libsql](https://www.npmjs.com/libsql)
- Path 2, `@libsql/client`: an async-only SDK (`await client.execute(...)`). It supports an embedded replica (local `file:` URL plus `syncUrl`, Node only). Writes go to the cloud primary and are reflected back to the replica, with a `sync()` method and a `syncInterval` option. Requires Node 18+. — [Turso TS SDK reference](https://docs.turso.tech/sdk/ts/reference); [libsql-client-ts CHANGELOG](https://github.com/tursodatabase/libsql-client-ts/blob/main/CHANGELOG.md)
- Turso's current docs point new projects to newer packages: `@tursodatabase/database` (local/embedded) and `@tursodatabase/sync` (local plus cloud sync). — [Turso TS SDK reference](https://docs.turso.tech/sdk/ts/reference) (via search summary)

### Inferences
- **Code change estimate for this repo:**
  - Smallest change (if it works): swap `lib/wasmdb.js` to the sync `libsql` package with a remote/embedded-replica config, so `store.js` keeps its synchronous calls. But `libsql` is a **native** module, which reverses the project's deliberate WASM choice for Electron. That is fine on Render's Linux, but the desktop build would need two DB backends. I could not confirm whether the sync `libsql` API supports `syncUrl`/embedded replicas in its current version (**unverified**).
  - Robust option: `@libsql/client` (or Postgres via `pg`). This makes every one of the about 30 `prepare` call sites, every `store.js` function, and every route that calls them `async`/`await`. Transactions must be rewritten too. This is a moderate refactor (roughly a day or two for a developer, by my judgement; not sourced), plus testing.
  - Switching to Postgres (Neon/Supabase) adds SQL dialect changes on top of the async refactor (AUTOINCREMENT, `?` placeholders become `$1`, PRAGMAs, date functions). It is a larger change than Turso.
- **Uploads:** replace `writeFileSync`/`createReadStream` in `routes/documents.js` and `routes/tenders.js` with S3-compatible `PutObject`/`GetObject` (R2 and B2 both speak S3; Supabase has its own SDK). This is a small, contained change, because multer already buffers files in memory.
- **Reliability:** each part has a failure mode of its own: Render cold starts of about 1 minute; Turso's hard BLOCKED error when a quota is exceeded; Supabase's weekly inactivity pause, which a tender tool used sporadically could easily hit; and Render's free hour quota. Free tiers come with no SLA.
- **Privacy:** customer tender documents would sit with up to three US-based third parties (host, DB, object storage), each under its own terms. Uploaded files and DB contents would need a data-processing review. Data-region choice on the free plans was not verified.
- **Setup effort for a non-technical founder:** high. It needs 3 accounts, API keys/secrets in Render env vars, and bucket/CORS configuration, and the code changes need a developer.
- **Credit cards:** Render free web service and Turso: no card (Turso's claim is official). R2: likely needs a card to activate. Neon, B2 and Supabase card requirements were not verified in this pass.

### Gaps
- Exact current Turso free limits (5 GB/100 DBs vs 9 GB/500 DBs) and any inactivity archiving. The official page could not be fetched.
- Whether the Turso free plan changes after the Supabase acquisition closes. I found no statement either way beyond "no change for existing users".
- Koyeb free Postgres terms in 2026.
- Card requirements for Neon, Backblaze B2 and Supabase.
- Data-region options on free tiers (relevant to customer-document privacy).

## (B) Self-hosting on the founder's Windows PC + free tunnel

### Takeaway
The only free options that give a **stable URL without a warning page** are **Cloudflare named tunnels**, which need a domain on Cloudflare (about $10/year for the domain; the tunnel is $0), and **Tailscale Funnel**, which gives a fixed `*.ts.net` URL. Tailscale's free Personal plan is described as **non-commercial**, which matters for a business, and Funnel has unpublished bandwidth limits. ngrok's free plan gives one fixed `*.ngrok-free.app` domain but shows an **interstitial warning page** to browser visitors and caps bandwidth at **1 GB/month**. Cloudflare Quick Tunnels, Pinggy free and localtunnel all give random or temporary URLs. Option B needs almost no code change: the SQLite file and uploads stay on the PC. Its weak points are PC uptime, backups and home-network exposure.

### Cited Findings

**Cloudflare Quick Tunnel (trycloudflare.com)**
- No Cloudflare account or domain is needed. It gives a random `*.trycloudflare.com` URL, intended for testing/development only, with no SLA or uptime guarantee. — [Cloudflare docs: Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/); [TryCloudflare docs](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/)
- Limits: 200 in-flight requests (more return 429), and no Server-Sent Events. — same Cloudflare docs
- The URL changes each time the tunnel restarts. I am confident in this but it was not directly quoted in my results. — [flaviocopes guide](https://flaviocopes.com/cloudflare-quick-tunnels/)

**Cloudflare named (remotely-managed) tunnel**
- Requires a Cloudflare account and a domain (zone) on Cloudflare DNS (the Free plan is enough). Cloudflare recommends this, not Quick Tunnels, for production. — [Cloudflare Tunnel docs](https://developers.cloudflare.com/tunnel/get-started/); [tech-insider guide, Nov 2026](https://tech-insider.org/cloudflare-tunnel-setup-2026-homelab/)
- Cloudflare made Tunnel free for everyone. A third-party guide (checked against the plans page Nov 2026) says the Zero Trust Free plan is $0 for up to 50 users, with unlimited tunnels/bandwidth for HTTP(S), and "no credit card required". The card claim is **third-party only**. — [Cloudflare blog: Tunnel for everyone](https://blog.cloudflare.com/tunnel-for-everyone); [tech-insider guide](https://tech-insider.org/cloudflare-tunnel-setup-2026-homelab/)
- The domain itself costs money (Cloudflare Registrar sells at cost). The exact price of a .com in Dec 2026 is **unverified**; it is typically around $10/yr.
- `cloudflared` can be installed as a Windows service (`cloudflared service install <token>`) so it starts at boot. This is from my knowledge of the Cloudflare docs; the official page was not retrieved in this pass, so **unverified**.

**Tailscale Funnel**
- Funnel is available on all plans, including the free Personal plan, and is still labelled beta. Funnel traffic is subject to "non-configurable bandwidth limits", and no number is published. — [Tailscale Funnel docs](https://tailscale.com/docs/features/tailscale-funnel.md); [SSD Nodes on Funnel limits](https://www.ssdnodes.com/learn/tailscale-funnel-limits-and-ports)
- The URL is the device's fixed MagicDNS name, `https://<machine>.<tailnet>.ts.net`, and it is stable across restarts. No custom domains. Only ports 443, 8443 and 10000 can be used publicly. This comes from Tailscale docs as summarized by SSD Nodes; the port list is **partially verified**. — [SSD Nodes](https://www.ssdnodes.com/learn/tailscale-funnel-limits-and-ports); [Tailscale Funnel docs](https://tailscale.com/docs/features/tailscale-funnel.md)
- The Personal plan is free: up to 6 users, unlimited user devices. An aggregator says the Personal plan is **for non-commercial use only**, which would be a problem for a business. I could not confirm this against the official terms in this pass, so treat it as **unverified but important**. — [Tailscale pricing](https://tailscale.com/pricing?plan=personal); [lilachbullock.com](https://www.lilachbullock.com/is-tailscale-free/)
- Community reports: streaming over Funnel has been unreliable, and no bandwidth figure has been published. — [Tailscale forum](https://forum.tailscale.com/t/bandwidth-for-free-users/5242)
- No warning/interstitial page was reported for Funnel.
- Whether `tailscale funnel --bg` persists across reboots: not confirmed in my results, so **unverified**. My understanding is that the Funnel config is persisted by the tailscaled Windows service, but verify it.

**ngrok free**
- One automatically assigned dev domain (for example `name.ngrok-free.app`). It does not change across agent restarts, but you cannot choose the name. Up to 3 online endpoints. Custom or reserved domains require a paid plan. — [ngrok free plan limits](https://ngrok.com/docs/pricing-limits/free-plan-limits)
- **Interstitial warning page** in front of all HTML browser traffic on free. Clicking "Visit" sets a cookie that suppresses it for 7 days. It is skipped for API clients and for requests with the `ngrok-skip-browser-warning` header (which a normal visitor's browser will not send). Removing it requires any paid plan. — [ngrok free plan limits](https://ngrok.com/docs/pricing-limits/free-plan-limits); [ERR_NGROK_6024](https://ngrok.com/docs/errors/err_ngrok_6024.md)
- Bandwidth: 1 GB outgoing per month on free. — [ngrok free plan limits](https://ngrok.com/docs/pricing-limits/free-plan-limits)
- Card requirement for ngrok free: not confirmed in this pass, so **unverified** (historically no card).

**Pinggy free**
- Tunnels time out after 60 minutes, and a new tunnel gets a new random URL. Persistent subdomains need Pro. — [Pinggy help](https://pinggy.io/help/); [freetier.co](https://freetier.co/directory/products/pinggy)

**localtunnel**
- The URL lasts only while the local `lt` process runs, and the requested subdomain is not guaranteed. — [localtonet comparison](https://localtonet.com/vs/pinggy) (third-party)
- localtunnel's public server shows a "tunnel password"/reminder page to first-time visitors. I believe this is true but could **not verify** it in this pass.

**Running as a Windows background service (survives reboot)**
- **NSSM** runs any program as a Windows service and restarts it if it fails. — [NSSM (GitHub mirror)](https://github.com/AtiX/nssm)
- **node-windows** registers a Node script as a native Windows service (needs admin). — [npm node-windows](https://www.npmjs.com/package/node-windows)
- **PM2** has no built-in Windows startup support. `pm2-windows-service` has been unmaintained since 2018; its README points to `pm2-installer`, which uses node-windows. — [pm2-windows-service](https://npmjs.com/package/pm2-windows-service); [pm2-installer](https://github.com/jessety/pm2-installer)

### Inferences
- **Stable URL for free:**
  - Cloudflare named tunnel: yes, needs a domain (paid). No warning page.
  - Tailscale Funnel: yes, a fixed `*.ts.net` URL. No warning page reported. But the non-commercial clause is unverified.
  - ngrok: yes, one fixed random-ish domain, but **with a warning page** and a 1 GB/month cap. A 50 MB tender PDF upload/download would use that quickly.
  - Quick Tunnel, Pinggy and localtunnel: no (random or expiring URLs).
- **Best fit for a non-technical founder:** a Cloudflare named tunnel on a cheap domain. It is set up in the dashboard and installed as a service with one command. The Express app runs via NSSM or node-windows. Setup is moderate: about 1–2 hours with a guide. Windows sleep and auto-updates must be turned off, or "restart after updates" handled.
- **Code changes for option B:** essentially none. The SQLite file and the uploads folder stay local. At most: set `UCT_DATA_DIR`, bind to localhost, and make sure `trust proxy` / HTTPS cookie settings work behind the tunnel.
- **Reliability:** it is only as good as the PC, home power and ISP. Any reboot, Windows update, sleep or power cut means downtime. It also needs a **backup plan**: a disk failure would lose all customer data. The SQLite file and uploads could be copied to OneDrive or an external drive, but OneDrive syncing a live SQLite file risks corruption, so take snapshots instead.
- **Privacy:** data at rest stays on the founder's own disk, which is good for tender confidentiality. But the tunnel provider (Cloudflare, ngrok, Tailscale relays) terminates or relays TLS and could technically see the traffic. Cloudflare and ngrok terminate TLS at their edge; Tailscale Funnel's TLS terminates on the device per its design (from Tailscale docs knowledge, **unverified** in this pass). The founder's PC is also now exposed to the internet through the app, so app authentication must be solid. Physical theft of, or malware on, the PC also exposes customer documents: use BitLocker.
- **Credit card:** Cloudflare Tunnel free: reportedly no card (third-party). The domain purchase needs payment. Tailscale Personal and ngrok free: card requirement unverified, but historically no card.

### Gaps
- Official confirmation of Tailscale's Personal-plan "non-commercial" restriction, and of Funnel bandwidth numbers.
- Official Cloudflare `cloudflared service install` Windows steps, and whether the Zero Trust free signup asks for a card in Dec 2026.
- ngrok free card requirement, and whether the interstitial rules changed after mid-2026.
- localtunnel's visitor reminder page behaviour (not found in results).
- Whether `tailscale funnel --bg` persists across Windows reboots.
