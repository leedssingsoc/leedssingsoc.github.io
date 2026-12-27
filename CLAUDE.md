# Leeds Singaporean Society website — notes for Claude

Live site: https://leedssingsoc.github.io/ (repo `leedssingsoc/leedssingsoc.github.io`, moved from waveriderjc-max/leeds-singsoc-site on 26 Oct 2026; GitHub Pages, branch `main`, root).
Preview copy: https://claude.ai/artifact/TYZwBmyD5YBBXcyMdyZzgR (keep in sync when practical).

**Always make Jarryl's requested changes live (his rule, 26 Oct 2026):** after testing, push to `main` so the
public site updates; don't leave them only on a side branch.

Everything is in `index.html`; images, videos and logos sit next to it.

## Adding an event
- Easiest: add an object to the JSON in `<script type="application/json" id="extra-events">`
  (fields: title, date YYYY-MM-DD, time, venue, price, desc, link, linkLabel, poster). The page
  sorts it into "Coming up" by date, adds a countdown and moves it to "Already happened" afterwards.
- Or hand-write a `<article class="card feature" data-until="YYYY-MM-DD">` card (soonest first) plus a
  hidden `<div class="row" data-after="YYYY-MM-DD" hidden>` row for the past list, like the existing ones.
- Save posters as JPG (max ~900px wide) next to index.html.
- Ticket links close by themselves (Jarryl, 26 Oct 2026): each card's ticket/sign-up buttons
  (`.ctas-left`) become "Ticket sales have closed." when the event starts. When Jarryl says sales
  closed early, add `data-closed` to that card (or `"closed": true` in the JSON event).
- Sign-ups that close BEFORE the event (e.g. the form closes on a set date): add `data-closes="YYYY-MM-DDTHH:MM:SSZ"` (UTC;
  UK winter time = UTC, summer = UTC+1) to the card; the buttons switch to the closed notice at that moment. Optional
  `data-closed-text="Sign-ups have closed."` for free events.
- Event card layout (Jarryl, 5 Nov 2026), modelled on the Paintball card so it never feels overwhelming:
  chips (date + countdown), title, ONE or two short sentences, then just three facts: When, Where, Price.
  Everything else (programme/timings, line-up, ticket tiers, dress code, meeting point, what's included)
  goes in a collapsed `<details class="more">` with a short summary like "Plan for the day", using
  `<ul|ol class="prog">` rows of `<li><b>label</b> text</li>`. Then the button with one short tiny line.
  JSON events: `"details": [["14:00", "Meet at ..."], ...]` and optional `"detailsTitle"`.
- "Where" is always `<dd class="venue"><b>Venue name</b><span class="addr">street, postcode</span><a class="dir" ...>Directions →</a></dd>`
  (Google Maps search link). JSON events: `"venue"` plus optional `"address"`; the directions link is added automatically.
- Every future event gets a live countdown (Jarryl, 5 Nov 2026): a chip with `data-cd="YYYY-MM-DD"` (and
  `data-time` if known). JSON events get one automatically.
- For things that OPEN on a date (applications, sign-ups) rather than happen on it, add `data-keep-open` to the
  card and `data-done="Applications open"` to the chip (JSON: `"keepOpen": true, "liveText": "..."`): it counts
  down ("Opens in …"), then shows the done text, and the buttons stay usable until `data-until`.
- NTU Management Associate Programme card (`#ntu-map`): counts down to 1 Jan 2027 (NTU said only "January 2027";
  move `data-cd` if they give an exact date), stays up until 28 Feb 2027 (Jarryl, unless NTU states a closing date). When NTU publishes the application link,
  add an "Apply now" button, keeping the interest form and programme website buttons.

## Quiet cancellations (President's rule, 19 Nov 2026; order set by Jarryl, 23 Nov 2026)
If an event is cancelled (e.g. low sign-ups), we DON'T announce it publicly. Always in this order:
1. Tell the committee.
2. Tell the people who signed up, in that event's WhatsApp group chat (apologetic, few emojis).
3. Close the link: the sign-up form (treasurer) AND the website card: `python tools/remove_event.py <card id>`
   (dry run), then `--apply`, test, push to main. That removes the card and its "Already happened" row, with no
   "cancelled" notice anywhere.
4. Delete the Instagram post.
5. Delete the WhatsApp announcement.
Only remove an event when Jarryl says it's cancelled. Used for the York trip (`york-xmas`, 28 Nov), removed 23 Nov 2026.

## Other societies' event details (Jarryl, 21 Nov 2026)
For events run by another society (e.g. BCSoc's Single's Night), use ONLY the details and wording that society has
published (their poster, stories, form or message): game names, line-ups, timings, sticker meanings. Never make up or
reword game lists or rules, and never design "official-looking" graphics for their event without saying they're ours.

## Joint-SingSoc events (Jarryl, 19 Nov 2026)
SSSMUK Paintball 2026 (14 Nov, Manchester) was organised by Manchester Singapore Students' Society (@manchestersingsoc)
with these societies taking part: University of Birmingham Singapore Society (@uobsingsoc), University of Nottingham
Singapore Society (@uonsingaporesoc), Sheffield Singapore Society (@sheffieldsingaporesociety), Leeds (@leedssingsoc) and
Liverpool Singapore Society (@liverpoolsgsoc). Name them when writing about joint-SingSoc events.
A Leeds Christmas (Sat 5 Dec 2026, card `#leeds-christmas`): Sheffield (@sheffieldsingaporesociety), Leeds, York
(@uoy.singsoc) and Durham (@dusingsoc) SingSocs, supported by Singapore Global Network (@singaporeglobalnetwork).

## Promo videos (Jarryl, 6 Nov 2026)
Every event promo video gets the same treatment as the Monsta Obsession one:
- Keep it on the event card (inside `<details class="more">`), AND add it to the Gallery as its own album,
  "<Event name>" + `<span class="hand">d Mon</span>`, in date order with the other albums. Never remove a promo
  video when its event ends.
- Gallery markup: `<figure class="vid"><video src="..." poster="..." style="aspect-ratio:W/H" data-autoplay muted loop
  playsinline controls preload="none" aria-label="..."></video></figure>` (loads only when scrolled to, plays muted,
  pauses off screen). Portrait phone videos add class `tall` (`<figure class="vid tall">`) so they stay narrow.
- Before publishing, check the frames (ffmpeg scene detection + a frame strip) for clips borrowed from other people:
  TikTok/Instagram watermarks, other accounts' memes or videos. Cut those parts out of the site's copy (video and
  sound, re-encode with libx264/aac and +faststart), check the join frame by frame, and make sure the poster image
  is our own footage. Tell Jarryl what was cut. The original on Instagram is never touched.
  Exception (Jarryl, 6 Nov 2026): the Monsta Obsession Halloween promo (`monsta-video.mp4`) stays UNCUT, meme clip
  included. Don't cut it again.
  Also uncut (Jarryl, 13 Nov 2026): the Laser Tag promo (`lasertag-video.mp4`, Leeds Myanmar Society's reel) keeps its
  opening "F1 Videographer Speed" meme clip.
- NEVER publish a video without passing `python tools/check_video.py <video>` (after a cut:
  `python tools/check_video.py <new> <original> --cut START END`). It must print "OK: safe to publish".
  It catches the bug from 6 Nov 2026 (phone videos have a variable frame rate; cutting with
  `setpts=N/FRAME_RATE/TB` made the picture run fast and freeze while the sound carried on).
  Cut ONLY with trim/atrim + concat, which keeps the real timestamps:
  `ffmpeg -i in.mp4 -filter_complex "[0:v]trim=0:A,setpts=PTS-STARTPTS[v1];[0:v]trim=start=B,setpts=PTS-STARTPTS[v2];
  [0:a]atrim=0:A,asetpts=PTS-STARTPTS[a1];[0:a]atrim=start=B,asetpts=PTS-STARTPTS[a2];[v1][a1][v2][a2]concat=n=2:v=1:a=1[v][a]"
  -map "[v]" -map "[a]" -c:v libx264 -crf 24 -pix_fmt yuv420p -r 30 -movflags +faststart -c:a aac -b:a 128k out.mp4`
  Then play it on the LIVE site in Playwright (currentTime advances at real speed) once GitHub Pages has deployed.
  Phone videos often have uneven frame gaps (e.g. 33/67 ms alternating), which stutters on screen; the checker flags
  it, and the fix is `-vf setpts=N/<fps>/TB -r <fps>` (fps = frames ÷ duration). All three gallery videos were evened
  out to 20 fps on 6 Nov 2026.
  Only ONE video on the whole page ever plays at a time (Jarryl, 6 Nov 2026): the gallery plays the one most in view,
  and a document-level 'play' listener pauses every other <video> (gallery, event-card promos, anything added later)
  whenever one starts; if several start together the first wins. Background tabs pause all videos. Keep that script:
  several videos decoding at once made them lag on phones. New videos need no extra code for this.
- Video captions (Jarryl, 6 Nov 2026): NEVER draw on top of the footage. Put the lines in a `.vtt` file and add
  `<track kind="metadata" src="x.vtt">` inside the <video>; wrap the gallery figure in `<div class="vidrow">` (card
  promos in `<span class="capwrap">`). The script lists the lines BESIDE the video (below on phones) and highlights
  the current one as it plays. Only use facts Jarryl gave; edit the .vtt to change wording.
  Promo captions are HYPE and push ticket sales (Jarryl, 6 Nov 2026): short punchy lines, an emoji each, ending on a
  buy-now line. Past events' videos end by pointing to the NEXT Monsta night. Captions that name a price
  (`monsta-xmas-captions.vtt` line 4, `monsta-xmas-captions-2.vtt` line 3, and the "vid-cap" line under Noah's gallery video) or the next event (`monsta-obsession-captions.vtt`)
  must be updated whenever a release sells out or a new Monsta night is added, same as the card's tiers.
  Live countdown in a caption (Jarryl, 6 Nov 2026): write `{countdown:<event card id>|⏳ Only %s to go ...|<line once it
  has started>}` in the .vtt; it shows the same live countdown as that card's chip (minus seconds) and swaps to the
  second line at the start time. Every upcoming event's promo should end on one.
- CAPTIONS MUST EXPIRE BY THEMSELVES (Jarryl, 22 Dec 2026: "do that for all future events so I don't have to keep reminding").
  Never hard-code a ticket push, price, "tonight", "sign up" or "next event" line. In every new promo's .vtt use:
  `{countdown:<card id>|⏳ Only %s to go ...|<line while it's on>}`: afterwards it turns into "Missed it? Follow @leedssingsoc for
  the next one 🎟" (optional 4th part = own wording), and
  `{event:<card id>|<line while on sale>|<line afterwards, or empty>}` for prices, releases and sign-up lines.
  Under a video: `<p class="vid-cap hand" data-event="<card id>" data-over="<afterwards>">...</p>`. States come from the event
  card's date/time (`eventState` in the script). This replaces the older "swap by hand" notes above.
- A "Get tickets →" link outside the event card (e.g. under a gallery video) needs `data-tickets-for="<card id>"`;
  it disappears automatically when that event's ticket sales close (at the start) and stays gone afterwards.

## Ticket forms and prices (Jarryl, 27 Oct 2026)
Ticket forms (e.g. Monsta nights) are Google Forms made and managed by the treasurer (Yadira), not Jarryl.
The website only links to the form's share link (`forms.gle/...` or `.../viewform`, never `/edit`) and shows
the prices. Bank details, sort codes, account numbers and phone numbers stay in the form, never on the site.
- When Jarryl says "update the prices" (or sends a new form): run `python tools/read_form.py <share link>`
  (set `SSL_CERT_FILE=/root/.ccr/ca-bundle.crt` in the cloud). It prints every section and question of ANY
  form layout, then each line with a £ price or "sold out" and which section it sits in. It hides bank and
  phone details. Don't assume the old Halloween template: forms change.
- Put the prices on the event as `"tiers"`: `[{"name": "Early bird", "soldOut": true},
  {"name": "Second advance", "price": "£18 members · £20 non-members"}, ...]`, in the form's own stage names
  and order, plus `"priceNote": "Prices go up nearer the event. The ticket form always has the latest price."`
  (Hand-written cards: same idea in their Price/Tickets row.)
- If the form is unclear (a price with no stage name, members/non-members not marked, prices only in an image,
  two prices that disagree, or a branch you can't tell apart), DON'T guess: show Jarryl the lines the reader
  printed and ask. Use only prices the form states; never work them out or invent a stage.
- If the reader says the form is closed, add `"closed": true` (or `data-closed`) so the button shows
  "Ticket sales have closed."
- After updating, tell Jarryl in one line what changed (old → new) so he can check it against the form.
- Monsta nights (Jarryl, 6 Nov 2026): SingSoc MEMBER price = Monsta Leeds' advertised price minus £2; non-member
  price = Monsta's price, unless Jarryl says otherwise. Show both on every release ("£8 members · £10 non-members").
  Door price stays Monsta's (sold at the venue). Jarryl says when each release sells out / the next one starts:
  then add class "gone" (crossed out + "Sold out") to that tier, move `class="now"` + `<span>Now selling</span>`
  to the next one, and update the card's Price row ("Now £X members · £Y non-members"). Don't move releases on
  your own guess.
- SPEED for quick updates (Jarryl, 7 Nov 2026): price/release moves and small text changes are ONE edit + push, then
  reply to Jarryl straight away (what changed, old → new). No screenshots or local test runs for these. GitHub Pages
  can take 1–8 min to publish; don't make him wait for it. Check the live page once in the background afterwards and
  only follow up if it's wrong.

## Homepage photos
- The taped photos at the top change every day (UK date). They're picked from the `WIDE`
  (landscape, big print, plus a third print `#print-c` on laptops that fills the column under the other two)
  and `TALL` (portrait, small print) lists in the script. Phones show only the first two. When new gallery
  photos are added, add them to the matching list with a short handwritten-style caption.

## House style
- Colours come from the logo: teal ink #0E2A2F, Singapore red #D9343E. Keep it human, not "AI-looking".
- Sponsor cards: logo tile, name, "Type · Street", deal in red, conditions in one standard set of words
  (Cash only · Up to 4 people · Student ID needed · Mon–Thu · Until Mon YYYY), then "Directions →"
  and "Website →" (or "Instagram →" if there is no website; check the link is the Leeds branch).
- Plain, friendly wording. Don't invent numbers, prices or names.
- Singaporean touches stay SUBTLE (Jarryl, 5 Nov 2026): Peranakan-tile washi tape (`var(--peranakan)`, one pattern
  reused for all tape and the footer strip), the dated LEEDS ✈ SINGAPORE postmark on the big hero photo, and a
  little Singlish in small print ("Paiseh to ask?", "Copied lah!", "fuelled by kopi"). Don't pile on more flags,
  Merlions or slang; one light touch per area.
- Don't publish the Maki & Ramen members' e-voucher image (members only).
- Committee "driver line-up" reel (`#reel`, Jarryl, 9 Nov 2026), modelled on the F1 intro TikTok: the script builds one
  slide per `.team .member` (photo, name, role, course), so adding/changing a committee member updates it automatically.
  2.6s per person, whip-blur transitions, plays only on screen, tap for next; fades only with reduced motion.
  The reel uses sticker-free photos (`committee-reel-<name>.jpg`, full original resolution, from Jarryl's PDF 9 Nov
  2026) via `data-reel` on each card's <img>, framed with `data-reel-pos` (object-position). The cards keep their
  stickered photos. Never shrink the reel photos; new committee: ask for the original photo without stickers.
- Motion package (Jarryl, 9 Nov 2026), all skipped with reduced motion:
  - Loading screen `#intro` (once per session, tap to skip): skyline rises in slices, red speed band + "LEEDS × SINGAPORE"
    slam, then a Changi-style split-flap departure board (same tiles as the homepage clocks) shuffles and lands on
    LEEDS ✈ SINGAPORE, then fades into the page (Jarryl, 26 Nov 2026; replaced the full-screen Singapore flag).
  - Clock spin (`clockSpin`): after the intro, once the clocks are fully on screen, both split-flap clocks race ~12 h in
    2.6 s and land on the real time, then tick normally.
  - Section transitions (`html.fx`, `.rise`, `.seen`): 3D fly-in per section (perspective, rotateX, overshoot), cards one
    after another, red-and-white kerb under each h2, and a "sector" banner (red speed band + huge outlined section name
    that settles as a faint watermark). Section names in the `names` map in the script.
- NO WhatsApp group links anywhere on the site (Jarryl, 8 Nov 2026: the public link brought in spam faster than the
  committee could remove it). Point people to Instagram (@leedssingsoc) instead.

## UX layer (Jarryl, 26 Nov 2026)
A script just before the GoatCounter tag builds these from the normal markup, so keep writing albums, events, past rows,
committee cards and sponsors the usual way:
- Gallery: each `.album` becomes a cover tile (first photo, or the video poster; title, date, count, "Viral" if it has
  `.viral`). Tapping opens the album in a full-screen `<dialog class="sheet">` with Newer/Older buttons. Albums are matched
  to "See the photos" links in Already happened by date (`.when` text = album date).
- In-page links (#events etc.) use `jumpTo`, which re-corrects for ~2.5 s while photos load (sticky menu offset 72px).
- Phones: bottom bar "Next event · countdown" + Join (hidden while the hero buttons or #join are on screen).
- Hero: "Next up" card under the buttons (soonest visible card without data-keep-open).
- Every event card (not data-keep-open) gets "📅 Add to calendar" (Google link + .ics), times from data-time / the When row.
- Already happened: newest 3, rest behind "See all".
- Committee: quote and fun facts behind "More about <name>".
- Sponsors: filter chips Food / Drinks / Nightlife, assigned from each sponsor's name and type line.

## Design pass (Jarryl, 22 Dec 2026; all 3 batches approved)
Done with the skills in `.claude/skills/` (see its README). Keep these when editing:
- NO small uppercase labels above headings; headings stand alone.
- Icons are drawn, not emoji: `<svg class="ic"><use href="#i-NAME"/></svg>`, symbols at the top of <body> (bowl, cup, moon, list,
  map, chat, stool, cal). Emoji stay fine in captions, the quiz and Singlish-ify.
- Page weight: after adding an album or a past-event row run `python tools/make_covers.py` (small copies in covers/). Past rows use
  `src="covers/sm-<poster>"`. An album can set its own cover with `data-cover="file.jpg"`. Images need `loading="lazy"` + width/height;
  past event cards carry `hidden`. Hero prints have a blank src that the daily script fills. Reel photos load only near the screen.
- "Next social" line (`#nosocial`) shows by itself when no SingSoc event is listed, and hides when one is added.
- Small red text uses var(--red-ink); hover effects go inside `@media (hover:hover) and (pointer:fine)`; pop-ups close in .16s.
- Partners are one per line on phones (logo beside the deal).

## 2026 look (Jarryl, 25 Dec 2026, from two TikToks on 2026 design trends)
CSS block "2026 look" at the end of <style>. To undo it all, revert that one commit.
- Gallery covers are shown WHOLE with the name UNDERNEATH: never cropped, never covered by a caption or badge (Jarryl, 25 Dec 2026, after
  posters were cut in square tiles). `layout()` in the album script fills each row exactly, for any number of albums. Write albums as usual.
- NO BLURRY PICTURES, NOTHING CUT OFF (Jarryl, 25 Dec 2026: "make it not blurry at all, ensure this does not happen for the future"):
  - After adding or changing ANY album ALWAYS run `python tools/make_covers.py`. It measures the real detail in each cover (an AI-enlarged
    photo or a video still has many pixels but little detail) and stores it in `#cover-info`; `layout()` then keeps soft covers small.
    If it prints "SOFT COVER", pick a sharper photo from the album with `data-cover` and ask Jarryl for the original file.
  - Video-only albums: use the event poster as cover, not a video still. Never AI-upscale a photo to use it big. `python tools/sharpness.py photo.jpg` checks any picture.
  - Ask for photos as original files (AirDrop, Drive, email), not WhatsApp/Instagram screenshots. Big text must fit whole on every screen.
- Liquid glass ONLY where something passes underneath: the menu, the phone bottom bar. Not on plain cards.
- Giant type = the join headline "Come makan with us." across the column on laptops, whole. The extra "SINGSOC" word was removed (Jarryl, 25 Dec 2026: out of place, too big, cut off).
- Soft 3D: the three game pictures are drawn SVGs (laksa bowl, "lah!" bubbles, stool with tissue packet). New game = same drawing style.
- Partner "Directions" (list and map pop-up) opens the 3D trip in `flythere.js` (Jarryl, 25 Dec 2026, from a Google Maps style TikTok). Works from ANYWHERE in
  the world: device location, the Union, the station, or a typed town/postcode/airport, with an optional leaving date. It offers walk, taxi/drive, bus, train,
  coach, ferry and flight with time and price, then flies the trip on a 3D map/globe. Loaded only on tap. After editing it raise `?v=` in index.html.
  - Voice: each turn spoken with metres and street ("In 130 metres, turn left onto ..."), Voice on/off button. "Start walking with voice" follows the phone live and re-routes.
  - Bus/train/coach times are REAL timetables (Transitous). Prices are ESTIMATES (`fare`, `taxi`, `flightFare`, `BOATS`; sources in the comments, checked 25 Dec 2026):
    always say so on screen and re-check the figures about twice a year. Flights/ferries show the quickest possible time. Trip.com has no free price feed and blocks
    automated reading, so we link to its live results for the route and date (Google Flights as backup). Never show a made-up "live" price.
  - Free, no keys, light use only: MapLibre (cdnjs), OpenFreeMap, FOSSGIS, Transitous (needs flythere.js open source = MIT line at its top, non-commercial, under
    720 trip searches a day, attribution kept), postcodes.io, `airports.json` (OurAirports). Any of them down = Google Maps link still works. Never store or log anyone's location.
  - EVERY OPERATOR (Jarryl, 25 Dec 2026): each way lists the next departures with operator, times and price (3 or 4 first, "Show more", then "Later trains/coaches/buses").
    `slowDirect` in the timetable search is what keeps slower operators (e.g. Northern) in the list. Airlines come from `air.json` (3,683 airports, direct, one change or
    a feeder flight), rebuilt with `python tools/make_air.py`; foot-passenger ferries are the `BOATS` list. Ferries that only take cars stay out. Countries with no open
    timetables show the road trip and name the main local operators (`LOCAL` in make_air.py). A trip uses about 1 to 37 timetable searches against the 720 a day limit.
  - Positions come from GEO, so a new sponsor needs its coordinates there.
- Monsta pins on the partners map (Jarryl, 25 Dec 2026) come from the Monsta EVENT CARDS: next night = main red pin, or the latest one when they're all over; earlier
  venues get grey dated pins. A Monsta card at a new venue needs that venue's coordinates in `SPOTS` (keyed by the bold venue name). Keep past Monsta cards.
- Tapping an album tile grows it into the album, closing shrinks it back (`grow()`, View Transitions; plain open/close in older browsers,
  with reduced motion or when the tile is off screen). No more page-wide effects: the site has enough motion.
- Phone bar shows only a full-width Join when no event is listed.

## Polish and legal layer (Jarryl, 27 Dec 2026, from five TikToks on UI details, UX laws and website law)
`polish.css` + `polish.js` (raise `?v=` in index.html after editing) and `privacy.html`. Keep these true:
- NOTHING loads from Google Fonts, cdnjs or other CDNs: fonts are in `fonts/`, map code and the GoatCounter script in `vendor/`. Any new library or font
  goes in there too, with its licence file. New outside service = add it to the table in `privacy.html` and change its "Last updated" date.
- No cookie banner, because there are no cookies and no tracking. Adding ANY cookie, advert, pixel, session replay or embedded Instagram/YouTube player
  changes that: ask Jarryl first. New things saved in the browser must be listed in `privacy.html`.
- Photo removal requests: take the photo down from the album, `thumbs/`, `covers/` and the hero lists, then push. No reason needed.
- Never add fake reviews, made-up numbers, hidden fees or pre-ticked boxes. Every image needs alt text; small red text uses --red-ink.
- Search (Ctrl/Cmd K, "/" or the menu-bar button) reads events, albums, partners, games and FAQ from the page, so nothing extra to do for new ones.
- Pop-ups: `showModal()` is wrapped, so every <dialog> gets phone-back closing, and those with .sheet-top/.qz-top get swipe-down. Toasts with Undo: `toast()`.
- Join steps are ticked by the visitor and not saved. Game sounds are made live and OFF by default.
- Directions show placeholder rows while loading and reuse the same trip for 3 minutes.
- `make_covers.py` also stores each cover's average colour, shown until the photo loads (a flat colour, never a blur).

## Play section (Jarryl, 26 Nov 2026)
`#play` (between Gallery and Committee, "Play" in the menu) holds little games as tiles. Live: "Which hawker dish are you?"
quiz (`dialog#quiz`, script before GoatCounter): 5 questions, 10 dishes (scores per answer in `Q`, results in `D`; ties random,
keep every dish reachable and roughly balanced), result links to the next event and "Share to your story" makes a 1080x1920 PNG
(Web Share on phones, download elsewhere). Counts quiz-open / quiz-result-<dish> / quiz-share-<dish> in GoatCounter. "Singlish-ify"
and "Chope a seat" are live too (see Batch 2). Nothing is stored or sent.

## Batch 2 features (Jarryl, 26 Nov 2026)
Script just before GoatCounter (after the quiz). All built from normal markup:
- Night mode and the phone dark-mode colours were REMOVED (Jarryl, 27 Nov 2026: "it looks bad, it should be the bright colours").
  The site is always the bright light theme, on every device and at any time. Don't add dark themes back.
- Community board / flight buddies (ideas 8–9): Jarryl decided not to do them (26 Nov 2026).
- Event flyers: tapping an event poster (or "⤢ Flyer" chip on cards with the two-poster slideshow) opens a full-screen
  flyer with a split-flap countdown, the facts and the card's buttons.
- Moving photo wall "From the camera roll" under the gallery covers, using thumbs/<name>.jpg (340px tall). When adding
  gallery photos, also make a thumbnail in thumbs/.
- Play tiles: Singlish-ify (grammar-based: zero copula, got, alr, or not/issit/meh, ONE mood particle; DIALECT list adds Hokkien/
  Cantonese/Teochew/Malay/Tamil words, ORIGIN shows each word's source under the result; no vulgar words; copy + story card). Translator-app layout (Jarryl,
  27 Nov 2026): English ⇄ Singlish panes with swap (reverse uses english()/BACK), clear, listen, copy, share. Dialect words in
  the output carry a subtitle (<ruby>) with the written form from SCRIPT (Han characters / Tamil script, only well-attested
  ones) and the English meaning. and Chope a seat (30 s game, best score kept in
  this browser). Both share the quiz dialog style and story-card maker.
- Singlish-ify LEX list (27 Nov 2026): everyday English -> Singlish usage (tq, borrow me, open the light, spoil, pancit, comot, cher, towkay, ponteng, mug...)
  runs right after HOKKIEN, before the copula drop. Topic-first questions ("this one how much ah?", "the event what time ah?"). Statements now get a
  particle by default (requests ah, "i ..." leh, else lah). Test sentences in a scratch run before publishing; the 8 voiced examples must still match VOICES.
  LEX2 (27 Nov 2026): more Singlish-English (reach, wait ah, me also, ya lor, dun liddat, no mood, what happen, go gym). Dialect words go in ONLY
  where they fit the context (Jarryl: no cap, just the right word in the right place): e.g. no 'wa ai' for 'I want', 'food' stays food (makan = eat),
  lepak only for hang out/chill out, kiasi only for 'so scared'/coward, tolong only as a plea on its own, agak agak only for 'just estimate'.
- Partners: List/Map switch; map loads Leaflet (cdnjs) + OpenStreetMap tiles only when opened. Pin positions in GEO
  (keyed by logo file name). New sponsor = add its coordinates to GEO.

## Singlish-ify real voices (Jarryl, 26 Nov 2026)
Committee voice recordings live in voice/lineN.mp3 (trim silence, loudnorm to -16 LUFS, mono 64k MP3 so iPhones play
them). List them in VOICES in the Singlish-ify script: { text: exact Singlish output, file, by: name or '' }. The 🔊 button
plays the recording when the translation matches, otherwise the device voice. Shows "🎙 Real voice · voiced by <name>"
Jarryl wants the voices ANONYMOUS (26 Nov 2026): keep by: '' so it only says "🎙 Real voice". All recordings are his
voice; future example lines get a recording from him. All 8 "Try one" lines recorded 26 Nov 2026; several outputs are fixed in EXACT
(Jarryl's own wording) so they match the recordings. Changing an example = re-record it.

## Collab logos + multi-page flyers (Jarryl, 27 Nov 2026)
- Collab cards: `data-hosts="file=Name=link|file=Name=link"` (link = their Instagram, or website e.g. SGN; logo AND name are clickable) (and optional `data-support=...`) on the <article> builds a "Hosted by /
  Supported by" strip of overlapping round logos above the facts. Logos live in soc/ (240px PNG, circular); Leeds = logo-sq.png.
  Optional `data-with=...` = participating societies (label "With"). Monsta nights (Jarryl, 27 Nov 2026): hosts are ALWAYS
  Monsta Leeds + BCSoc; Leeds SingSoc goes in data-with (we're a participant, not a host).
  No logo yet: `~XY=Name` shows a teal initials badge.
- Flyers show ALL pages: the poster, any `.posters` slideshow images, plus `data-pages="a.jpg|b.jpg"` on the card
  (arrows, dots, swipe, arrow keys). When Jarryl sends extra pages of an event (itinerary, menu...), add them there.

## Daily site check (since 26 Oct 2026)
A claude.ai scheduled task, `leedssingsoc-site-check`, runs every day at 08:36 UK time. It checks the live site
(new commits, broken images/links, page errors on desktop and phone, out-of-date events or sponsor deals, and
since 5 Nov 2026 ticket prices vs each event's Google Form via tools/read_form.py; forms that need sign-in are
listed as "🔒 check by hand" with the site's prices, never guessed) and
sends Jarryl ONE Telegram message a day, even when all is fine, from the website bot "SingSoc Website Check"
(@LeedsSingSocSiteBot, env var SITE_BOT_TOKEN; chat id from SITE_CHAT_ID or TELEGRAM_CHAT_ID). The day's message
is pinned; a re-run the same day edits it instead of sending another. It never uses TELEGRAM_BOT_TOKEN (the
job-search bot). It is REPORT-ONLY: Jarryl is the only one who changes the website, so the check never edits,
commits or pushes. It just tells him what to fix.
If a run crashes, the check retries failed steps and still sends the message (marking "❓ couldn't check").
A watchdog task, `leedssingsoc-site-watchdog` (09:21 daily), checks today's pinned message exists; if not, it
posts a ⏳ placeholder and runs the full check itself (and recreates the task if it was deleted, when it can). Backup of the prompt:
`routines/site-check-cloud.md` in the private repo waveriderjc-max/jobsearch.

## Visitor stats (since 27 Oct 2026)
GoatCounter (no cookies, so no cookie banner needed): https://leedssingsoc.goatcounter.com . The script block
at the end of `index.html` counts page views and sends events named `tap-…` (buttons/links, e.g.
`tap-membership-<section>`, `tap-whatsapp-<section>`, `tap-directions-<sponsor>`, `tap-ticket-<event>`),
`open-faq-…`/`open-more-…` (details opened), `play-video-…` and `see-<section>` (section scrolled into view).
Keep it when editing the page; new buttons are tracked automatically. Counts only, never who someone is.
The daily site check reads the stats with env var GOATCOUNTER_TOKEN (read-only API token).
