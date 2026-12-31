# HeyMariner daily content engine: editorial and SEO rules

Every day a Claude scheduled task researches, writes and commits:

- **3 video specs** to `content/queue/` (one per video slot: 06, 12, 17 UTC)
- **2 photo-card specs** to `content/cards/queue/` (card slots: 04, 14 UTC)

GitHub Actions then renders, quality-checks and publishes them. Any slot with nothing in the queue falls back to the evergreen bank.

## Principle

> Don't just tell mariners what happened. Tell them what it means, why it matters, and what they should know.

NEWS -> VERIFY -> ANALYZE -> EXPLAIN -> VISUALIZE. Never copy a headline, never repost.

## Daily mix

**The 3 daily videos are 100% educational. No news video, ever.** The full syllabus is `docs/VIDEO-CURRICULUM-BN.md`.

| Slot (UTC) | Video stream | Topics (rotate, never repeat) |
|---|---|---|
| 1 (06) | DECK / NAVIGATION / SEAMANSHIP | ECDIS, radar/ARPA, AIS, GNSS, gyro, echo sounder, parallel indexing, passage planning (appraisal to monitoring, safety contour, UKC, XTD, wheel-over, abort point), COLREG Rules 1-19 one per video (rule -> situation -> vessel movement -> correct action), mooring, anchoring, berthing, pilotage, ship handling, cargo, ballast, tanker / bulk / container operations |
| 2 (12) | ENGINE / MACHINERY / ELECTRICAL / TECHNICAL | main engine systems, generators, boilers, purifiers, FWG, compressors, pumps, STP, OWS, incinerator, refrigeration, switchboard, emergency generator, insulation, batteries, automation, PLC, alarms, and troubleshooting videos (symptoms -> possible causes -> investigation -> corrective action -> safety) |
| 3 (17) | SAFETY / REGULATION / EQUIPMENT / PROFESSIONAL | SOLAS, MARPOL annexes, STCW, ISM, ISPS, MLC, enclosed space, permit to work, hot work, working aloft, LOTO, fire, emergencies ("what would you do?"), Know Your Equipment (what / how / why / what can go wrong / what to check), term of the day, cadet academy, career, green shipping, maritime technology |

Weekly rotation example: Mon ECDIS / main engine / SOLAS; Tue COLREG / purifier / enclosed space; Wed passage planning / boiler / MARPOL; Thu radar-ARPA / generator / ISM; Fri mooring / OWS / STCW; Sat cargo / automation / fire safety; Sun seamanship / troubleshooting / cadet academy. Next week the same categories with new topics.

**Difficulty level** on every video (`level` in the spec): L1 beginner (cadet, student), L2 basic professional (junior officer), L3 intermediate (experienced officer), L4 advanced (senior officer), L5 expert (Master / Chief Engineer). A topic may return at another level, never as the same video (ECDIS L1 "what is ECDIS?", L2 "safety contour", L3 "CATZOC and route planning", L4 "route-checking errors", L5 "ECDIS risk management").

**Photo cards** are real-time maritime insight only, in the style of marineinsight.com: what happened today and yesterday, incidents, casualties, new regulations, safety alerts, investigation findings, PSC. No educational knowledge cards (that is the videos' job). Size 1080 x 1350 (4:5) for Facebook, Instagram, LinkedIn and X.
Series names: ONE MINUTE MARINER, MARITIME TERM OF THE DAY, KNOW YOUR EQUIPMENT, ONE RULE MARINERS SHOULD KNOW, REGULATION WATCH, SAFETY INSIGHT, INCIDENT LESSON, COLREG CHALLENGE, CADET CORNER, ENGINE ROOM INSIGHT.

## Frameworks

- **Incident:** what happened, where, what is confirmed, why it matters, what mariners should learn. Only verified facts; never speculate about cause unless officially established (otherwise label it as analysis). No graphic detail.
- **Regulation:** what changed, who is affected, when it applies, what the ship must do, what the mariner should know. Exact instrument names only when verified (SOLAS, MARPOL, MEPC.xxx); never invent circular or resolution numbers.
- **Safety:** what happened, why, what would have prevented it, lesson for mariners.
- **Equipment:** what it does, what can go wrong, what the officer checks.
- **Term:** what it is, why it matters, where you see it.

## Sources

Prefer: IMO (imo.org media centre and hot topics), flag states and maritime authorities (USCG, MCA, AMSA, MPA Singapore), accident investigators (MAIB, NTSB, TSB, DMAIB), ReCAAP ISC, UKMTO, IMB, classification societies (DNV, LR, ABS, BV, ClassNK), P&I clubs, then established press (Lloyd's List, TradeWinds, Splash247, gCaptain, The Maritime Executive, SAFETY4SEA). A news spec needs the primary source or two independent outlets.

## Fact check

Set `factCheck.status` to `verified` only when every number, date, name, rule number and limit in the narration and on screen has been checked against a listed source. Anything else stays `unverified`: it is rendered for review but never published.

## Video spec rules

Follow `prompts/script.md` and `src/shared/types.ts` (ContentSpec). Aim for 40-50 s (580-720 characters of narration); longer only when a rule cannot be explained in less. Animation-led: short heading, item titles of 2-5 words, the explanation in the narration. Use 3D scenes where they explain (colreg3d, contour3d, zoc3d), radar/ukc diagrams, and set a fitting `motif` on every other scene. Every video must look different: see "Visual variety" in `prompts/script.md` (at least 4 different visuals per video, no motif on more than 2 scenes, max 40% overlap with any of the last 6 videos; `validate` rejects anything else). The renderer also gives every video its own camera move, framing and colour grade. Thumbnail text 3-7 words, complementing (not repeating) the title.

## Photo card rules (reference design, 13 Nov 2026)

Layout: full-bleed authentic incident photo, slanted yellow category badge top left, HeyMariner logo (transparent, white wordmark) on a curved navy panel top right, two-line uppercase headline (second line yellow = `headlineAccent`), location line with pin (`location`), two-line factual summary (`insight`), teal wave, platform handle row.

- `headline` max 48 characters; `headlineAccent` = its last words; `location` max 28 (e.g. "OFF SINGAPORE"); `insight` max 170: what happened + the key fact. Put the full verified incident data in `meta.description`.
- Photo: `image.url` = direct https link to an authentic photo of the real event that is public domain or licensed for reuse (government agencies such as the U.S. Coast Guard, NOAA, national coastguards and navies releasing to public domain; Wikimedia Commons with a free licence; official press-release images marked for media use). Never a photo carrying another outlet's logo or watermark, never remove a watermark, never a copyrighted news-agency photo. Give `credit` and `license`. GitHub Actions downloads it to `public/cards-media/` (temporary) and deletes it after posting. Every card must have a REAL photo (owner's rule, 13 Nov 2026); a card without one is never posted. Order of preference: (1) the real event photo released by a coast guard, navy or other government body, or an official handout for media use; (2) Wikimedia Commons photo of the event or the actual vessel with a free licence; (3) a real photo of the same kind of ship or operation from a free-licence library (Wikimedia Commons, Unsplash, Pexels), marked `representative: true`, which shows a small "Representative image" label. Always credit and licence (shown on the card). Prefer public domain and CC BY; a CC BY-SA photo makes the card itself CC BY-SA.
- Captions: Facebook and Instagram carry the headline, place/date, the full summary, why it matters, a question and exactly 5 hashtags, never a link. LinkedIn and X go through Buffer.

## Photo card rules (fields)

`CardSpec` in `src/shared/types.ts`. Headline max 60 characters with searchable topic words; subheadline max 48 (often a question: "What should mariners know?"); insight 1-2 lines, max 190; up to 3 points of max 34 characters; `meta.altText` describes the graphic for accessibility. No link in any card text.

## SEO rules (enforced in code: `src/pipeline/seo.ts`, `metadata.ts`)

- Facebook and Instagram: never a URL anywhere in captions or descriptions; `sanitizeSocialCaption` strips any that slip in.
- YouTube: SEO title with the topic first, structured description (summary, key points, who should watch, sources, CTA, website link), tags, 3-5 hashtags, playlist, category, custom thumbnail.
- Facebook: hook first line, context, insight, engagement question, 3-4 hashtags.
- Instagram: topic first line, short description, question, 8-10 topic hashtags.
- TikTok: short caption, 10+ relevant hashtags including #FYP #ForYou.
- LinkedIn: professional industry language, source, website allowed.
- X: one concise line with the key insight, 1-2 hashtags.
- Never keyword-stuff, never invent urgency, statistics, news or regulation changes.

## Topic backlog (IMO + ADMIRALTY + mariners' questions)
`data/topics/backlog.json` holds the video topics, each with a stream (deck / engine / safety), level, priority 0-100, tags and the IMO or ADMIRALTY page to start research from. Priority comes from tag weights: `psc` (top PSC deficiency areas: fire safety, life-saving appliances, safety of navigation, MLC, ISM), `exam` (recurring CoC oral questions), `new` (new or upcoming rules and technology), `critical` (life safety), `accident` (repeated accident lessons), `faq` (what mariners keep asking), `visual`.
- Daily video desk: `npx tsx src/pipeline/cli.ts topics-next` and take the highest-priority open topic of each stream (skip one only if it cannot be verified or would break visual variety, and say why). Mark it `"status": "used"`, `"usedBy": <spec id>`, `"usedAt": <date>`. A topic may come back only as a new topic entry at another level.
- Weekly topic scout: explores imo.org (Our Work, conventions, Media Centre, recent MSC/MEPC outcomes, entry-into-force dates) and admiralty.co.uk (charts, ENC/ECDIS, publications, MSI, S-100) plus mariners' recurring questions (PSC annual reports and CICs, MAIB/NTSB/TSIB lessons, CoC oral syllabi), adds new topics and re-scores open ones. `startFrom` is only where to begin: every fact is verified on the primary source before scripting.
- Rebuild/merge the seed list: `python3 tools/build-topic-backlog.py` (keeps status and topics the scout added).

## Core basics first (owner, 31 Dec 2026)

HeyMariner Shorts are mostly the common, basic, regularly needed things: COLREG lights, day shapes, sound signals
and the steering rules; IALA buoyage; bridge and engine-room watch duties; everyday deck work (anchoring, mooring,
draught, log book, position fixing) and engine-room work (purifier, boiler, pumps, cooling, generators, bilge/OWS);
routine safety (alarms, drills, extinguishers, lifejackets, PPE, permits, enclosed space).
`tools/core-syllabus.py` seeds these as backlog topics with the tag `core` (weight 40) and re-scores the backlog:
L4/L5 topics -15, niche news/amendments/rare cargoes -20. The desk makes at least 5 of every 6 Shorts from `core`
topics, one simple idea each, at L1-L2 depth, and at most 1 niche/news topic a day.
