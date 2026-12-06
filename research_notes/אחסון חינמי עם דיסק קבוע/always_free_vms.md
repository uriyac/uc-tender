# Always-Free VMs (VPS) for a small Node.js 22 + SQLite app, as of December 2026

Method note: Direct page fetching was blocked in this research session (docs.oracle.com, docs.cloud.google.com and infoq.com could not be resolved). Every finding below comes from search-engine result snippets of the cited pages, not from reading each full page. Numbers that appear only in third-party blogs are marked as such. Re-check the official pages before committing.

## 1. Oracle Cloud (OCI) Always Free: current A1 limits, AMD micro, idle reclamation, capacity, enforcement

### Takeaway
Oracle is still the most generous always-free VM, but in mid-2026 it halved the Ampere A1 allowance from 4 OCPU / 24 GB to 2 OCPU / 12 GB. Most reports date the cut to about June 15, 2026, with enforcement (auto-stop or disable of over-limit instances) from about August 18, 2026. The two AMD micro VMs, 200 GB of block storage and 10 TB/month of egress appear unchanged. The real risks are unexplained account terminations, idle reclamation and "out of host capacity" errors in your home region.

### Cited Findings
- **A1 cut:** Oracle reduced the Always Free Ampere A1 allowance from 4 OCPUs / 24 GB RAM to 2 OCPUs / 12 GB RAM. InfoQ (July 2026) reports this as done "quietly", with no public announcement and only a documentation update. — [InfoQ](https://www.infoq.com/news/2026/07/oracle-cloud-free-tier-limits/); [terminalbytes](https://terminalbytes.com/oracle-cloud-free-tier-changes-2026/); [daily.dev](https://daily.dev/posts/oracle-quietly-halves-free-tier-ampere-a1-compute-limits-with-no-public-announcement-ldgjrd9vs)
- **Effective date (sources disagree):** Most sources say June 15, 2026. agentdeals.dev says the change happened between June 5 and June 12 and was announced on July 21. — [agentdeals.dev](https://agentdeals.dev/vendor/oracle-cloud)
- **Enforcement:** From about August 18, 2026, Oracle began auto-stopping or disabling instances still above the new limit. Free-tier users were emailed to reduce over-limit resources by that date. — [bex.co](https://bex.co/blog/2026/09/26/oracle-always-free-cut-free-tier-k8s-vs-hetzner); [fullmetalbrackets](https://fullmetalbrackets.com/blog/oci-free-tier-breakdown)
- **Paid (PAYG) accounts, conflicting:** The docs reportedly say the reduced limits apply to "all tenancies". Some Oracle support agents told users by email that PAYG accounts are exempt. — [daily.dev](https://daily.dev/posts/oracle-quietly-halves-free-tier-ampere-a1-compute-limits-with-no-public-announcement-ldgjrd9vs)
- **Recreation risk:** Oracle warns that if an existing resource is terminated, it may not be possible to recreate it above the updated Always Free limit. — [InfoQ](https://www.infoq.com/news/2026/07/oracle-cloud-free-tier-limits/) (via search snippet)
- **Unchanged items:** The 2 AMD E2.1.Micro VMs and 200 GB of block storage appear unaffected by the cut. — [dev.to](https://dev.to/cash602cmd/how-to-check-if-your-oracle-cloud-a1-free-tier-instance-just-got-quietly-downgraded-2h6m)
- **AMD micro VMs:** Up to 2 VM.Standard.E2.1.Micro instances, each 1/8 OCPU and 1 GB RAM. — [Oracle Always Free Resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm); [developer.oracle.com/free](https://developer.oracle.com/free.html)
- **Storage:** 200 GB of Block Volume storage in total, shared between boot and block volumes, plus 5 volume backups. Older docs said 100 GB; 200 GB is the current figure. — [Oracle Always Free Resources](https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm)
- **Egress:** Outbound data transfer is free up to 10 TB per month. — [Oracle Cloud Free Tier](https://cloud.oracle.com/free)
- **Idle reclamation:** Oracle may reclaim idle Always Free compute instances. An instance counts as idle if, over 7 days, its 95th-percentile CPU utilization is below 20% (other conditions in the docs, such as network and memory, were cut off in the snippet). Users get a warning email and then the instance is stopped. A stopped instance can be restarted if the shape is available in the region. — [Oracle Always Free Resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm); [Oracle community thread](https://community.oracle.com/CustomerConnect/discussion/680560/oci-wants-to-reclaim-my-idle-always-free-instances-but-they-are-not-idle)
- **A1 over-limit after trial:** If a tenancy has more A1 provisioned than Always Free allows, all A1 instances are disabled and then deleted after 30 days unless the account is upgraded. — [Oracle Free Tier docs](https://docs.oracle.com/iaas/Content/FreeTier/freetier.htm)
- **Upgrading to PAYG:** Always Free resources stay free after upgrading; you are charged only above the limits. No source confirmed whether PAYG exempts an account from idle reclamation. — [Oracle Free Tier docs](https://docs.oracle.com/iaas/Content/FreeTier/freetier.htm)
- **Capacity:** "Out of host capacity" means a temporary shortage of Always Free shapes in your home region. The home region is chosen at signup and cannot be changed for Always Free resources. Oracle advises trying another availability domain or retrying later, and new capacity can take days. — [dev.to self-host guide](https://dev.to/sudosecurity/what-you-can-self-host-on-oracle-cloud-free-tier-2026-3gfd); [bestusavps Oracle review](https://bestusavps.com/reviews/oracle-cloud/)
- **Frankfurt (third-party claim):** One 2026 guide claims Frankfurt and Singapore usually provision within minutes, while US regions can stall for hours or days. — [space-node review](https://space-node.net/blog/oracle-vps-free-tier-review-2026)
- **Account terminations:** Oracle community forums have many 2026 reports of Always Free tenancies terminated without notice or reason. One user reports termination on November 13, 2026, and support refused to reactivate or explain. Causes are unverified. — [Oracle community 840035](https://community.oracle.com/CustomerConnect/discussion/840035/my-always-free-account-was-terminated-without-notice-or-reason); [839568](https://community.oracle.com/CustomerConnect/discussion/839568/account-terminated-without-warning); [forums.oracle.com](https://forums.oracle.com/ords/apexds/post/always-free-tier-account-suspended-without-clear-reason-3380)
- **Signups:** A 2026 article reports rejected signups and up to 1,500 failed launch attempts. Snippet only; details unverified. — [draft-publish](https://draft-publish.com/articles/is-oracle-clouds-free-tier-still-worth-it-in-2026--0c75b5b7)
- **Israel region:** Oracle has an Israel Central (Jerusalem) region, il-jerusalem-1, live since October 2021, with one availability domain. — [OCI release note](https://docs.oracle.com/iaas/releasenotes/changes/42075bb1-29a3-4ae2-96a1-588001665b3e)

### Inferences
- For one Node.js app with SQLite and 1-3 users, 2 OCPU / 12 GB A1 is far more than enough. Even one AMD micro (1 GB RAM) can run Node 22 if Docker is skipped or kept minimal.
- Very low traffic (1-3 pilot users) puts the VM at risk of the "<20% CPU" idle rule. Upgrading to PAYG is commonly said to protect against reclamation, but this is unverified. It also requires a valid card and brings the risk of charges if a non-free shape is picked by mistake.
- Because accounts can be terminated without explanation, the SQLite file must be backed up off-box regularly, for example to Object Storage or another provider.

### Gaps
- I could not read the official resourceref page in full to quote the exact current A1 wording and the full idle-reclamation criteria (CPU, network and memory thresholds).
- No official Oracle confirmation was found on whether PAYG accounts are exempt from the A1 cut or from idle reclamation.
- Not verified whether Ampere A1 Always Free capacity is offered in Jerusalem (il-jerusalem-1), or how its capacity compares with Frankfurt.
- Credit card requirement: Oracle signup is widely known to require a card for identity verification, but I found no 2026 source in this session confirming it. Mark as unverified.
- Public IP: Oracle's docs are commonly cited as including public IPv4 addresses for Always Free VMs, but no source here confirmed the count or price. Unverified.

## 2. Google Cloud free tier e2-micro: regions, external IP, disk

### Takeaway
Google gives a permanent always-free e2-micro: 2 shared vCPUs (from general knowledge, not confirmed here) with 1 GB RAM, plus 30 GB-months of standard persistent disk and 1 GB/month of egress from North America. It is available only in us-west1, us-central1 and us-east1, so nothing is free in Europe or near Israel. Google's official docs say there is no charge for the external IP in the free tier, though some third-party blogs disagree.

### Cited Findings
- **What is free:** One non-preemptible e2-micro VM per month in us-west1 (Oregon), us-central1 (Iowa) or us-east1 (South Carolina). It comes with 30 GB-months of standard persistent disk and 1 GB of data transfer from North America per month, excluding China and Australia destinations. — [Google Cloud free features](https://docs.cloud.google.com/free/docs/free-cloud-features.md.txt); [GCP compute getting started](https://cloud.google.com/free/docs/compute-getting-started)
- **How hours are counted:** The free allowance is counted in hours summed across all e2-micro instances in the eligible regions, so only one instance can run full-time. — same sources
- **External IP:** The official docs say free-tier e2-micro VMs are not charged for an external IP address. — [Google Cloud free features](https://docs.cloud.google.com/free/docs/free-cloud-features.md.txt)
- **Conflicting IP claims:** One third-party 2026 blog says a static IP draws from the $300 trial credit and an idle reserved static IP costs about $7.20/month. A 2025 blog says an unattached static IP costs $0.005/hour. — [bestusavps GCP](https://bestusavps.com/deals/google-cloud-free/); [sivaro.in](https://sivaro.in/articles/gcp-free-tier-limits-2025-what-you-actually-get-for-free/)
- **Surprise charges:** A forum user reports a small charge on an e2-micro despite free-tier usage. — [Google dev forum](https://discuss.google.dev/t/charged-95-for-compute-engine-e2-micro-despite-free-tier-usage/192936)
- **Trial credit:** New customers get a $300 credit, described as lasting 90 days, separate from the always-free tier. — [bestusavps GCP](https://bestusavps.com/deals/google-cloud-free/)
- **Specs (third-party):** e2-micro has 1 GB RAM and runs 744 hours/month free, forever. — [freevpslab](https://freevpslab.com/posts/google-cloud-e2-micro/); [aclclouds](https://aclclouds.com/en/blog/free-vps)

### Inferences
- The 1 GB/month egress allowance is enough for 1-3 pilot users of a light web app. Large file downloads could exceed it.
- US-only regions add roughly 130-180 ms latency from Israel (rough general knowledge, not measured). That is acceptable for a pilot form-based app.
- 1 GB RAM fits Node 22 + SQLite + Caddy, but adding swap is advisable. Docker is feasible but tight.
- Google's free tier has no documented idle-reclamation rule comparable to Oracle's, and no reports of mass terminations surfaced, which makes it more predictable.

### Gaps
- No 2026-dated official statement on external IPv4 charges for free-tier VMs. Google began charging for in-use external IPv4 in 2024, with the free tier excepted per the docs; I could not re-verify this for 2026.
- Credit card requirement: a billing account is generally required, but this was not confirmed in this session's sources.
- The e2-micro vCPU count (2 shared vCPUs) is from general knowledge, not a cited source.

## 3. AWS, Azure, IBM, Alibaba: are any free forever?

### Takeaway
No. AWS (for accounts created on or after July 15, 2025) and Azure offer time-limited free VMs or credits, not always-free VMs. IBM's Lite plans do not appear to include a free VM. Alibaba could not be verified.

### Cited Findings
- **AWS credits:** Since July 15, 2025, new customers get up to $200 in credits: $100 at signup plus up to $100 more for completing activities. — [AWS What's New, July 2025](https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan); [AWS News Blog](https://aws.amazon.com/pt/blogs/aws/aws-free-tier-update-new-customers-can-get-started-and-explore-aws-with-up-to-200-in-credits/)
- **AWS Free plan end and closure:** The Free plan ends after 6 months or when credits run out, whichever comes first, and cannot be extended. The account then closes automatically. You have 90 days to upgrade to a Paid plan and recover data; after that AWS permanently deletes the content. — [AWS Free Tier FAQs](https://aws.amazon.com/free/faqs/); [AWS Free Tier plans docs](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html); [AWS Free Tier Terms](https://aws.amazon.com/free/terms)
- **AWS credit expiry (conflicting):** One AWS page says credits expire 6 months after signup, another says 12 months, for example after upgrading to Paid. — [AWS Free Tier FAQs](https://aws.amazon.com/free/faqs/)
- **AWS eligible instance types:** For accounts created on or after July 15, 2025, free-tier-eligible types are t3.micro, t3.small, t4g.micro, t4g.small, c7i-flex.large and m7i-flex.large. Before that date they were t2.micro and t3.micro (the old 12-month, 750 h/month model). — [EC2 free tier usage docs](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-free-tier-usage.md)
- **Azure:** $200 credit valid for 30 days. Separately, 750 hours/month each of B1s, B2pts v2 (Arm) and B2ats v2 (AMD) burstable VMs for 12 months only, not always free. To keep free services after 30 days you must move to pay-as-you-go. Signup requires a phone number and a non-prepaid credit or debit card. The 750 VM hours cover compute only, not necessarily the managed disk or public IP. — [Azure free account FAQ](https://azure.microsoft.com/free/free-account-faq); [Azure free VMs](https://azure.microsoft.com/en-us/free/virtual-machines); [yangworks guide](https://yangworks.dev/guides/azure-free-account-vm); [bestusavps Azure](https://bestusavps.com/deals/azure-free-trial/)
- **IBM Cloud:** 40+ Lite-plan services are always free, but no Lite virtual server was confirmed. New accounts get a $200 credit for 30 days. Hyper Protect Virtual Server offers 1 vCPU free for 30 days only. — [IBM Cloud free](https://www.ibm.com/cloud/free); [IBM free FAQ](https://www.ibm.com/cloud/free/faq)
- **Industry consensus:** 2026 roundups agree that only Oracle Always Free and Google e2-micro are truly forever-free VPS options among the big clouds; AWS and Azure are credit or time-limited. — [freevpslab](https://freevpslab.com/posts/google-cloud-e2-micro/); [aclclouds](https://aclclouds.com/en/blog/free-vps); [klymentiev](https://klymentiev.com/blog/free-vps)

### Inferences
- AWS is a 6-month runway at most, and the account auto-closes. That makes it unsuitable as a "free forever" home for a pilot unless you are willing to pay afterward. A t4g.micro would cost a few dollars per month after that (estimate, unverified).
- Azure B1s gives 12 months free if you upgrade to PAYG within 30 days. A disk and public IP cost may still apply (unverified amounts). It does have EU regions, and an Israel Central region exists (general knowledge, unverified in this session).

### Gaps
- Alibaba Cloud: no current 2026 always-free ECS offer was found or verified in this session.
- No new always-free VPS offer from a major provider in 2026 was found. Roundups list only Oracle and Google.
- Exact Azure disk and public IP charges while on the free-VM allowance were not verified.

## 4. Most realistic option for 1-3 pilot users and setup effort for a non-technical founder

### Takeaway
For a European or near-Israel location at no cost, Oracle Always Free (an A1 VM at 1-2 OCPU / 6-12 GB in Frankfurt or another EU home region) is the only big-cloud option. It carries real account-termination, idle-reclamation and capacity risk, so it needs off-box SQLite backups. Google's e2-micro is the more predictable fallback but is US-only, with 1 GB RAM and 1 GB/month egress. In both cases expect about half a day to a day of guided work for a non-technical founder.

### Cited Findings
- Oracle A1 at 2 OCPU / 12 GB, 200 GB storage and 10 TB egress is the largest always-free VM in 2026. Google e2-micro, with 1 GB RAM in US regions only, is the only other forever-free VPS. — [freevpslab](https://freevpslab.com/posts/google-cloud-e2-micro/); [aclclouds](https://aclclouds.com/en/blog/free-vps)
- Oracle's home region is fixed at signup for Always Free resources, so it must be chosen well, for example Frankfurt. — [bestusavps Oracle review](https://bestusavps.com/reviews/oracle-cloud/)
- Oracle may reclaim idle instances (95th-percentile CPU below 20% over 7 days), which matters for a nearly idle pilot app. — [Oracle Always Free Resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm)

### Inferences
Rough setup steps and times below are my own estimates, not from sources.
1. Create the account and add a card for verification (Oracle may reject signups). Pick the EU home region carefully. 15-60 min.
2. Create the VM (Ubuntu on Arm A1 or the AMD micro; on Google, e2-micro in us-central1), upload an SSH key and open ports 80/443. On Oracle, ports must be opened in two places: the VCN security list in the console and the OS firewall (iptables). This is a common stumbling block. 30-90 min. On Oracle, "out of capacity" errors may force repeated retries over hours or days.
3. SSH in and install Node 22 (or Docker), then copy the app and set it up as a systemd service or Docker container. Keep the SQLite file on the boot or block volume. 1-2 hours.
4. Point a domain's DNS A record at the VM's public IP. Install Caddy for automatic HTTPS via Let's Encrypt. Caddy's config is a few lines (for example `example.com { reverse_proxy localhost:3000 }`). 30-60 min.
5. Set up a nightly SQLite backup (`sqlite3 .backup` copied to object storage or another location) plus basic uptime monitoring. 30-60 min.

Total: about 3-6 hours of focused work with a guide or AI assistant; longer if Oracle capacity errors occur. It is not realistic without any command-line comfort.

Risk ranking for a pilot (my judgement): Google e2-micro has the lowest policy risk but US latency and tight RAM. Oracle offers the best specs and an EU region but the highest account and reclamation risk. AWS and Azure are free only for 6 or 12 months.

### Gaps
- No source measured actual setup time for non-technical users.
- No verified data on whether Oracle idle reclamation has actually hit low-traffic web servers that answer occasional HTTP requests, as opposed to fully idle instances.
