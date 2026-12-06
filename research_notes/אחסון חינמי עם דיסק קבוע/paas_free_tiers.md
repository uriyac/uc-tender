# Free PaaS tiers with persistent disk for a small Node.js 22 + SQLite app (as of Dec 2026)

Method note: direct page fetches failed in this session. fly.io and docs.railway.com did not resolve (the session's network allowlist blocks them), so I did not fetch other provider pages either. Every finding below comes from **web-search result snippets** of the official pages, plus third-party pages marked "secondary". Before committing, re-check each item on the live pricing page. Search date: 2026-12-06.

## Fly.io: is there a Free plan for new accounts (Nov 23 2026 changelog)?

### Takeaway
Probably yes. Several search results quote a Fly.io changelog post, "Introducing the Free plan", dated 2026-11-23: $5 of usage every month, covering Machines, Postgres, Sprites, volumes, bandwidth and networking. Snippets of the pricing page and docs say a credit card is needed to get the $5/month; without a card you get only $1 of credit. Fly.io is the strongest $0 candidate for a SQLite volume that is always on, or that auto-stops while the volume persists. I could not read the changelog or pricing page myself, so the details are unverified.

### Cited Findings
- Changelog "Introducing the Free plan", 2026-11-23: $5 of usage every month, covering Machines, Postgres, Sprites, **volumes**, bandwidth and networking. Seen in search snippets only; fetching fly.io failed (DNS blocked in session) — [Fly.io changelog](https://fly.io/changelog/introducing-the-free-plan.md)
- A GitHub issue tracking pricing data says "Fly.io announced a Free plan with $5 of usage a month on November 23" and that 11 aggregator pages still wrongly say there is no free tier (secondary) — [agentdeals issue #3549](https://github.com/robhunter/agentdeals/issues/3549)
- Pricing-page snippet: **a credit card is required** for the $5/month; up to 3 Machines and 3 Sprites; 1 user. Docs snippet: **$1 credit with no card**, $5/month once a card is added — [Fly.io pricing](https://fly.io/pricing/); [Fly docs pricing](https://docs.fly.io/about/pricing)
- Aggregator snippet: $1 of credit with no card, or $5/month with a card, for the **personal organization only**, up to 3 machines plus one $4 Developer Postgres (secondary) — [agentdeals](https://agentdeals.dev/vendor/fly-io)
- One third-party summary says volumes can be **up to 5 GB** on Free (secondary, unverified) — same search set; see [agentdeals](https://agentdeals.dev/vendor/fly-io)
- When the $5 runs out, the account moves to Pay As You Go and keeps running. It is not hard-stopped. One snippet says this is the pricing page's wording (unverified) — [Fly.io pricing](https://fly.io/pricing/); [srvrlss.io](https://www.srvrlss.io/blog/fly-io-pay-as-you-go/)
- SnapDeploy (a competitor, so self-interested): "Not for the first $1 (7 days); yes for the $5 a month" — no card is needed for the $1, which lasts 7 days; a card is needed for the $5/month — [snapdeploy state of free hosting](https://snapdeploy.dev/state-of-free-hosting)
- shared-cpu-1x 256MB costs $0.0030/hr, about $2.19/month (agreed across sources) — [Fly.io pricing.md](https://fly.io/pricing.md)
- Volume price: third-party sites say $0.15/GB/month provisioned, billed even while the Machine is stopped. I could not confirm this on Fly's own page (unverified) — [deploymanage](https://deploymanage.com/blog/fly-io-pricing); [computesphere](https://computesphere.com/compare/fly-pricing)
- Earlier in 2026, before the change, new accounts got only a trial of 2 VM-hours or 7 days, whichever came first. The old free allowance (3 × 256MB machines plus 3 GB volumes) is legacy and applies only to grandfathered accounts — [convika](https://convika.com/compare/fly-io-free-tier/); [budgetforge](https://www.budgetforge.dev/tools/fly-io-pricing-2026-2)

### Inferences
- Cost estimate: a shared-cpu-1x Machine at 512MB plus a 1 GB volume should fit well inside $5/month even if always on. The 256MB tier is $2.19; I did not verify the 512MB price, but it is likely about $3–3.5. The volume adds about $0.15. **This is $0 out of pocket, but a credit card is required.**
- Fly volumes persist across restarts, redeploys and Machine auto-stop. Auto-stop/auto-start would cut usage further, with a cold start of a few seconds (not verified in this session).
- Nearest regions to Israel are Frankfurt (fra) and Amsterdam (ams). These are Fly regions I know from before; I did not re-verify them here.
- Usage above $5 is billed rather than blocked. Set a low-usage alert or keep the Machine small to avoid surprise charges.

### Gaps
- I could not read the exact changelog text: who is eligible (new accounts confirmed?), volume size cap, region restrictions, and commercial-use terms are all unverified.
- I found no statement on commercial use for the Free plan.

## Railway Free plan ($1/month): volume, size, sleep, enough for this app?

### Takeaway
Yes, the Free plan exists, needs no card, gives $1/month of usage, and allows **1 volume of 0.5 GB**. Services sleep after 5–10 minutes without outbound traffic. Sleeping services cost nothing, so $1 should cover a sleeping app with 1–3 pilot users, but not an app that is always on. The 0.5 GB volume is tight for "a few hundred MB" of uploads.

### Cited Findings
- Free plan: $0, no credit card, $1 of usage each billing cycle (no rollover). The $1 covers CPU, RAM, egress and volume storage, billed while the service is awake — [Railway docs: Free plan](https://docs.railway.com/pricing/free-plan)
- Free plan includes **1 volume of 0.5 GB** and 1 storage bucket of 10 GB — [Railway docs: Free plan](https://docs.railway.com/pricing/free-plan.md)
- Free services are serverless: they sleep after 5–10 minutes with no outbound traffic and wake on the next request — [Railway docs: Free plan](https://docs.railway.com/pricing/free-plan)
- New accounts get a 30-day trial first, with a one-time $5 grant and no sleep. After that the account drops to Free — [Railway docs: Free trial](https://docs.railway.com/pricing/free-trial)
- Per-service limits on Free: 0.5 GB RAM, 1 vCPU, 1 GB ephemeral storage, 0.5 GB volume storage, 1 replica — [Railway plans](https://docs.railway.com/reference/pricing/plans)
- Rates: RAM $10/GB/month; volume storage $0.15/GB/month. The pricing page now bills by the second — [Railway pricing docs](https://docs.railway.com/reference/pricing); [orb pricing atlas](https://www.withorb.com/pricing-atlas/railway)
- Regions include EU West, Amsterdam (europe-west4), according to a third-party page. Snippets say Railway caps free VMs per region and that some region features are restricted, so Free-plan access to Amsterdam is unverified — [srvrlss.io Railway](https://www.srvrlss.io/provider/railway/)
- Conflict: one DEV article and one SnapDeploy page describe Free as "$5/month". The official docs say $1 — [DEV](https://dev.to/flisk/free-docker-hosting-in-2026-10-options-and-the-catch-for-each-1j42); [Railway docs](https://docs.railway.com/pricing/free-plan)

### Inferences
- Always-on cost: 0.5 GB RAM costs about $5/month, five times the credit. Even a 150 MB Node process always on is about $1.5. **Always-on is not covered.**
- Sleeping cost: if the app is awake 2–3 hours a day, RAM costs roughly $0.25–0.40/month. The 0.5 GB volume costs about $0.075/month. **$1 is probably enough** (rough estimate; CPU cost not included).
- The volume persists while the service sleeps. Cold start time on wake was not stated in the sources; expect a few seconds (unverified).
- 0.5 GB has to hold both SQLite and the uploads. Put uploads in the free 10 GB bucket (S3-compatible) instead, which means changing the app's code.

### Gaps
- What happens when the $1 runs out mid-month? Presumably services stop until reset; not confirmed.
- I found no commercial-use restriction for Free; the terms of service were not checked.

## Other platforms: Northflank, Zeabur, Back4app, Hugging Face Spaces, Koyeb, Render, Sevalla, Adaptable, Glitch

### Takeaway
Of these, only Northflank's free Sandbox might give a persistent volume at $0, and that is unclear. Zeabur's free plan sleeps, and whether volumes are allowed on it is unconfirmed. Hugging Face persistent storage is paid ($5/month for 20 GB). Render and Koyeb free tiers have no persistent disks. Sevalla has no free app hosting. Back4app's free container is 256 MB with no confirmed persistence. Glitch is shut down. I found nothing on Adaptable.

### Cited Findings
**Northflank**
- Free Sandbox tier, no card required, "always-on free tier": 2 services, 2 jobs, 1 addon (the pricing page says "1 database"). The docs say it should not be used for production — [Northflank pricing](https://northflank.com/pricing?utm_category=agents); [docs: pricing on northflank](https://northflank.com/docs/v1/application/billing/pricing-on-northflank)
- Persistent disk costs about $0.11657/GiB/month; the Sandbox column reportedly shows it as not billed. Volumes start at **4 GB** minimum. No free storage cap is stated — [usagepricing](https://www.usagepricing.com/blueprint/northflank); [Northflank increase storage](https://northflank.com/docs/v1/application/scale/increase-storage)
- A third party says the card is verified at sign-up (conflicts with "no card needed") — [DEV](https://dev.to/flisk/free-docker-hosting-in-2026-10-options-and-the-catch-for-each-1j42)

**Zeabur**
- Free Plan: no card, for personal exploration and learning. Services sleep after inactivity and wake on the next request with a cold start of a few seconds. No SLA. For continuous running, Zeabur suggests the Dev plan at $5/month — [Zeabur Free Plan docs](https://zeabur.com/docs/en-US/pricing/free-plan); [pricing plans](https://zeabur.com/docs/pricing/pricing-plans)
- Volumes persist data across restarts, but a service with a volume loses zero-downtime restarts. Monthly credits on the Serverless/Free plan are "limited (varies by account status)" and cover persistent storage; services are suspended when credits run out — [Zeabur volumes](https://zeabur.com/docs/en-US/operations/data/volumes); [Zeabur free quota](https://zeabur.com/docs/subscription/free-quota)

**Back4app Containers**
- The free container needs no card and resets monthly. It is blocked if you exceed limits — [Back4app CaaS pricing](https://back4app.com/pricing/container-as-a-service)
- 256 MB RAM, 0.25 shared CPU, 100 GB transfer. Back4app's template notes say a free container lives 60 minutes per deploy; the "600 hours" figure is not on any official page (secondary, dated 26 Sep 2026) — [snapdeploy](https://snapdeploy.dev/state-of-free-hosting)

**Hugging Face Spaces**
- Free disk is 50 GB and **not persistent**. Persistent storage costs: Small 20 GB $5/month, Medium 150 GB $25/month, Large 1 TB $100/month, billed even when the Space is not running — [HF docs: storage](https://huggingface.co/docs/hub/spaces-storage)
- Free cpu-basic sleeps after 48 hours of inactivity — [HF manage spaces](https://huggingface.co/docs/huggingface_hub/guides/manage-spaces)
- A forum post claims free CPU Basic was quietly restricted around July 2026 (unverified) — [HF forum](https://discuss.huggingface.co/t/official-community-complaint-revert-free-cpu-basic-spaces-and-remove-anti-developer-sdk-restrictions/177703)

**Koyeb**
- One free instance per organization, in Frankfurt or Washington DC. It **cannot attach volumes** and scales to zero after 1 hour without traffic. Mistral AI acquired Koyeb in Feb 2026 — [Koyeb vs Render](https://www.koyeb.com/docs/compare/render-vs-koyeb); [freetier.co](https://freetier.co/articles/best-free-cloud-hosting-2026)

**Render**
- Free web services spin down after 15 minutes without traffic. The filesystem is ephemeral: a SQLite file and uploads are lost on every redeploy, restart or spin-down. You get 750 free instance-hours a month. Persistent disks are paid only — [Render docs: free](https://render.com/docs/free)

**Sevalla**
- Free tier covers static sites only. App hosting is pay-as-you-go from about $5/month, with $50 trial credits. Persistent storage costs $3/month per 10 GB — [Sevalla pricing](https://sevalla.com/pricing/); [klymentiev review](https://klymentiev.com/blog/sevalla-review)

**Glitch**
- Project hosting ended 2025-07-08 — [Glitch blog](https://blog.glitch.com/post/changes-are-coming-to-glitch/); [The Register](https://www.theregister.com/2025/05/23/glitch_app_hosting_gone)

### Inferences
- Northflank is worth a quick hands-on test: create a free project and try to attach a 4 GB volume. Regions were not researched; Northflank has EU regions, but I did not verify this here.
- Hugging Face Spaces at $0 means losing data. Also, a public Space is not suitable for private pilot data (inference).

### Gaps
- Adaptable.io: search returned nothing. Its status is unknown; it reportedly ceased operations before 2026, but that is unverified.
- Zeabur: whether a free-plan account can attach a volume, and how large, is not confirmed.
- Northflank: free Sandbox regions, sleep behaviour, and whether volumes are allowed on free projects are not confirmed.
- Commercial-use terms: I found no explicit ToS clauses for any provider. Northflank's "not for production" wording is the closest.

## Which of these would keep a SQLite file across restarts at $0?

### Takeaway
1. **Fly.io Free plan**: best fit if you accept giving a credit card. You get $5/month that includes volumes, enough for a 512MB Machine plus a 1 GB volume always on, in Frankfurt or Amsterdam. Unverified details remain because fly.io could not be fetched.
2. **Railway Free**: no card, keeps a 0.5 GB volume, sleeps after 5–10 minutes, and $1/month is enough only while the app sleeps. Use the 10 GB bucket for uploads.
3. **Northflank Sandbox**: possibly $0 with a ≥4 GB volume. Unconfirmed; test it.
4. **Zeabur Free**: sleeps, and volume availability is unconfirmed.
- Not viable at $0: Render, Koyeb, Hugging Face (persistent storage paid), Sevalla, Back4app (unconfirmed, 256 MB), Glitch (dead).

### Cited Findings
- See the sections above; the key sources are [Fly.io changelog](https://fly.io/changelog/introducing-the-free-plan.md), [Railway Free plan](https://docs.railway.com/pricing/free-plan), [Northflank pricing](https://northflank.com/pricing?utm_category=agents), and [Render free](https://render.com/docs/free).

### Inferences
- For 1–3 users in Israel: Fly in fra/ams, Railway in EU West Amsterdam (if the Free plan allows it), and Koyeb in Frankfurt (no volumes) are the closest regions.
- Whichever you choose, back up the SQLite file off the platform, for example a nightly copy to a bucket. Free tiers can change with little notice, as Fly.io's 2024 removal and 2026 return of its free tier shows.

### Gaps
- None of the RAM/cold-start numbers were measured. Cold starts on Railway and Fly are expected to take seconds, but this is unverified.
