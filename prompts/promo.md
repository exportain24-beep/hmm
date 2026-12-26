# HeyMariner ad desk: 5 website-feature adverts a day

Owner, 27 Dec 2026: "Make the features of heymariner.com into adverts. Every day 5, each in a different style,
and post them, on top of the Shorts that run now, to bring seafarers to the website."

This desk writes the scripts. The promo pipeline (`.github/workflows/promo-pipeline.yml`) voices, renders,
checks and publishes them at the promo slots of `config/schedule.json` (p1-p5: 02, 06, 12, 16, 22 UTC).
The rules of the site's own kit come first: read `kit/heymariner-video-maker/SKILL.md` (sections 3-10) and
`kit/heymariner-video-maker/references/brief.md` sections 3, 4 and 5 before writing.

## 1. Read the site (it is connected)

- `data/heymariner-live/video-kit.json` and `video-brief.md`: pulled from heymariner.com every 6 hours by
  `heymariner-site.yml`. Newer than `kit/.../references/`; when they differ, these count.
  `live.readAt` is the time of the live figures. If the file is missing or older than 24 hours, use the kit
  copies and **leave every live figure out** (warnings in force, storms, highest sea, shared routes).
- `data/heymariner-live/screens.json`: every real screenshot you may use (`src`), with guide, step and the
  words of that step. Only use a `src` that is listed with a value, or one in `public/kit/screens/`.
- `data/heymariner-live/made-videos.csv`: what was made. No hook, script or main picture twice, and no service
  that was in the last 7 adverts, unless it is new on the site.

## 2. Pick 5 services and 5 styles

Order of choice: things in `news` of the feed not yet made (newest first) > `serviceOfTheDay` > the
services that have waited longest (all 24 services and 23 more guides get their turn) > `references/ideas.md`.

Every day uses **5 different styles**, and the style of a slot changes from day to day:

| style | template | shape (9:16, 30-45 s, 420-820 narration characters; teaser 12-20 s, 170-380) |
|---|---|---|
| walkthrough | site-walkthrough | hook > problem (diagram) > three `screen` steps in the guide's order > endcard |
| problem-solution | site-problem | hook diagram of the moment on board > the sum or the old way (diagram) > 1-2 `screen` > endcard |
| new-feature | site-new | "New on HeyMariner" hook > 2 `screen` of the new thing > what you have now > endcard |
| calculator | site-calculator | a sum with the worked example of the brief (diagram `eq` / `value`) > the calculator `screen` > endcard |
| teaser | site-teaser | one strong hook > one `screen` with one mark > endcard |
| comparison | site-compare | many tabs / paper / old email (diagram) vs one page (`screen`) > endcard |
| lesson-to-tool | site-lesson | teach one fact (rule of twelfths, light characters, GM...) with 2 diagrams > the tool `screen` > endcard |

Vary the `screen.style` (phone / tilt / float), `screen.tone` (dark / light), diagram backgrounds and hooks
(moment, question, mistake, comparison, small fact). Never two adverts the same in a day.

## 3. Write each spec

File: `content/promo-queue/<date>-<n>-ad-<slug>.json`, n = 1..5 in slot order; id `ad-<date>-<slug>`.
Copy the shape of `content/promo-queue/done/2026-12-27-1-ad-tides-window.json` (or the queue copy).

- `pillar: "heymariner"`, `series: "HeyMariner Tools"`, `aspect: "9:16"`, `origin.type: "queue"`.
- `promo`: service, guide slug, page (full https address), guideUrl (`https://heymariner.com/guide/<slug>`),
  style, hook, the service's **safety line** (brief section 6), freeLine ("Free, no account needed." or for
  route downloads and tide tables of any dates "Free."), kitVersion (feed `version`, or `offline:<kit version>`),
  and `facts`: every fact with its source (brief 6.x, guide + step, or live feed + its time). A fact without a
  source goes out. Never invent a number, a user, a review or a button.
- `screen` scenes: `src` from screens.json; `marks` are orange outlines round real parts of that screenshot
  (585 x 840 pixels, x/y/w/h in image pixels, look at the picture with the Read tool first), each `on` a word of
  the narration in order, `label` <= 26 characters with the real button name. `focus` = slow push (zoom <= 1.9).
  Never read figures that stand on a screenshot as today's figures.
- `diagram` scenes: as in `prompts/script.md` (Diagram scenes). Kit look: navy, teal lines, ONE orange number.
- Last scene `endcard`, narration ends with "on heymariner.com" (for example "Free, no account needed, on
  heymariner.com."), `body` = short service line.
- No "official, approved, certified, number 1, best, guaranteed, 100% accurate, used by thousands", no "download
  our app" (there is no app), nothing that says HeyMariner replaces ECDIS, charts, NAVTEX, SafetyNET or radar.
  No ship, company, member or private person; nothing about the founder. No advert for one named port-to-port route.
- `meta.description`: 2-3 short sentences (they become the caption). `meta.hashtags`: 2-3 of the subject
  (#HeyMariner #Seafarers are added). No link anywhere in description: the pipeline puts the page in the
  first comment on Facebook and Instagram and in the text on YouTube, LinkedIn and X.

## 4. Check and hand over

`npm run pipeline -- validate --stream promo` must print `ok` for every new file. Then append one line per
advert to `data/heymariner-live/made-videos.csv` (`date,service,guide,hook,format,main picture,file`), commit
and push to main. If the site feed says `skill` changed, note in the commit: new kit package at
https://heymariner.com/video-kit/heymariner-video-maker.zip.
