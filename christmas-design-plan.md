# Christmas Season Design Plan

Ideas for giving the portfolio a festive look this season, drawn from holiday websites people have praised. Each idea is tied to a part of this site so it can be built without a redesign.

**Season window:** 1 December to 6 January. Everything below switches on and off automatically on those dates.

---

## 1. What the best festive websites do

| Site | What it does | What to borrow |
|---|---|---|
| **Google Santa Tracker / Santa's Village** | A new game or activity unlocks each day until 24 December, then it follows Santa live on the 24th. | Something that changes daily, so people come back. |
| **Telekom: Magic Advent Calendar** (Awwwards) | A new scene opens each day from 1 to 24 December and builds one story. | A small daily reveal, not a whole new page. |
| **The Vienna Christmas Tree** (Awwwards) | Visitors add one ornament to a shared tree each day. | Letting visitors add something that stays. |
| **Christmas Express** (Awwwards, 8.03/10) | Visitors write a greeting card and watch it travel to delivery. | A greeting the visitor makes and sends. |
| **Steer the Deer / Plume and the Forgotten Letter** (Awwwards) | Small WebGL games about Santa's sled and a lost letter. | A short 3D game. This site already runs Three.js and Spline. |
| **Born Digital's Holiday Spheres** (Awwwards) | A studio's 3D holiday card that shows off its skills. | A studio showing its craft through a festive piece. This is the closest match for a portfolio. |
| **J.Crew, Lands' End, Coca-Cola** (roundups) | They keep their own brand and add one festive scene, such as a ski lodge, red plaid or falling snow. | Keep the brand and add one festive layer. |

### Lessons from these sites

1. **Keep the brand.** Constant Contact and Bluehost both say to add a holiday accent and keep the brand colours. This site is near-black with violet and Instrument Serif, and all three should stay.
2. **Tell one small story** rather than only changing colours, for example snow falling on the hero or a countdown.
3. **Keep it minimal.** Restrained festive design looks classier and does not tire visitors.
4. **Change the words too.** Squarespace suggests festive calls to action, such as "Find the perfect gift" instead of "Shop now".
5. **Give people a reason to come back**, such as a daily reveal (the advent model).

---

## 2. Direction for this site: "Midnight Frost"

The site is already dark, cinematic and 3D, so the festive version is a **cold winter night**, not a red-and-green Santa theme. Think frost, warm lights in the dark, and slow snow.

### Palette: add to the current colours, keep the old ones

| Role | Colour | Where |
|---|---|---|
| Background | `#050505` (unchanged) | Everywhere |
| Primary | `#8b5cf6` violet (unchanged) | Buttons, links |
| Frost | `#dbeafe` → `#93c5fd` | Snow, glows, outline highlights |
| Warm light | `#fbbf24` / `#f59e0b` | Fairy lights, small sparkles, the countdown |
| Holly accent | `#b91c1c` (sparingly) | One ribbon or badge at most |
| Pine (optional) | `#14532d` | Ornament details only |

Rule of thumb: about 90% of the site stays as it is. Frost and warm light carry the festive feel, and red is a rare accent.

### Type
- Keep Inter, Archivo and Instrument Serif.
- Use **Caveat** (already imported) for handwritten notes such as "Merry Christmas — L." or the gift tags.

---

## 3. Ideas mapped to the site

Ranked by impact against effort. **Tier 1** is enough for a clearly festive site, and the other tiers are extras.

### Tier 1: quick wins (about 1 day)

1. **Snow on the hero** (`sections/Hero.jsx`)
   - A light canvas or CSS layer of slow snowflakes in frost blue, behind the hero text and in front of the background.
   - Cap the count (about 60 on desktop, 25 on mobile) and pause it when the hero is off screen (`hooks/useInView.js`).
   - Bluehost's advice applies here: snow over the main visual tells a story without a redesign.

2. **Festive loader wordmark** (`Loader.jsx`, `.loader-wordmark` in `index.css`)
   - Add a small Santa hat on the monogram, or turn the stars glyph into a snowflake.
   - Optionally use a frost shimmer on the name while loading.

3. **Seasonal tab titles** (`components/TabTitle.jsx`)
   - `NAME` becomes `"Lennox 🎄"`, or the hero title becomes `"Lennox | Happy Holidays"`.
   - Changing one constant gives a festive touch on every page.

4. **Holiday wording on calls to action**
   - Contact: "Let's build something for the new year".
   - Pricing: "Book a January start". Holiday-season clients are often planning for Q1, so this also helps sales.
   - A short ribbon above the navbar: "Taking new projects for January 2027 ✦".

5. **Frosted footer** (`components/SiteHalftoneFooter.jsx`)
   - Tint the halftone wordmark with a frost gradient and add a small pile of halftone snow along the bottom edge. The halftone style suits snow well.

### Tier 2: features that show the craft (2 to 4 days)

6. **3D model in a winter scene** (`components/SplineRobotCard.jsx`, `components/Computers.jsx`)
   - Put a Santa hat or scarf on the Spline robot, or swap in a winter version of the scene for the season.
   - Born Digital's Holiday Spheres shows a studio using a festive moment to show off 3D skills, which suits a 3D portfolio.

7. **Fairy lights along the navbar** (`components/SiteNavPill.jsx`)
   - A string of small warm-gold dots along the pill that glow gently one after another.

8. **Countdown to Christmas, then to New Year**
   - A small chip in the hero or navbar. It counts down to 25 December, then switches to "Happy New Year" with a reveal on 1 January.
   - `@number-flow/react` is already installed and suits animated digits.

9. **Greeting in the case-study cards** (`components/ProjectGrid.jsx`)
   - On hover, a card shows a small Caveat gift tag reading "Wrapped with care in 2026".

### Tier 3: a signature piece that brings people back (about 1 week)

10. **"12 Days of Work" advent calendar**
    - From the Telekom calendar and Santa's Village: one item unlocks each day from 13 to 24 December. Items are a project, a behind-the-scenes clip (the project videos are already there), a tip or a short article from `data/articles.js`.
    - Days unlock by date, and future days show a frosted, locked card.
    - This gives visitors a reason to return and something to share on social media.

11. **Interactive holiday card**
    - From Christmas Express and the Vienna Tree: a small 3D globe or tree using `canvas/Earth.jsx` or the cobe globe. Visitors click to place a light at their location, and other visitors' lights show too.
    - This needs storage, such as a small `api/` endpoint like `api/subscribe.js`. It is the most effort, and the most memorable.

12. **Newsletter hook** (the existing Kit newsletter)
    - "Get my 2027 web trends notes on New Year's Day." This puts the festive traffic to work.

---

## 4. How to build it

- **One switch:** add `src/lib/season.js` exporting `isFestive()`, which returns true from 1 December to 6 January, plus a `?festive=1` / `?festive=0` URL override for testing. Every festive component checks this, so nothing has to be removed in January.
- **Separate files:** put festive components in `src/components/festive/` and lazy-load them like the pages in `App.jsx`. Visitors outside the season then download none of the festive code.
- **CSS variables:** add `--frost`, `--warm-light` and `--holly` under a `.festive` class on `<html>`, so styles switch without changing each component.

## 5. Performance and accessibility

The latest commit worked on loader and 3D-model speed. Festive extras must not undo that.

- Snow and lights respect `prefers-reduced-motion`. Show still frost and lights instead, the way `.loader-logo` already handles this.
- No snow library. A plain canvas of fewer than 100 particles is enough, and it pauses when off screen or the tab is hidden.
- Load festive 3D and Spline extras after the main scene, never before.
- Keep text readable: frost blue on `#050505` passes contrast, and warm gold should only be used for decoration, not body text.
- Mobile: fewer particles, and no fairy-light animation below 768px if it causes stutter.

## 6. Suggested plan

| When | What |
|---|---|
| By 10 Dec | Tier 1 (snow, loader, tab title, wording, footer) plus the `isFestive()` switch |
| By 13 Dec | Advent calendar live, if Tier 3 is chosen |
| 15 to 20 Dec | Tier 2 extras (3D model, fairy lights, countdown) |
| 1 Jan | Countdown switches to New Year, newsletter goes out |
| 7 Jan | Season ends automatically. Nothing to remove. |

---

## Sources

- [Awwwards: Telekom Magic Advent Calendar](https://Www.Awwwards.com/sites/telekom-magic-advent-calendar)
- [Awwwards: Christmas Express](https://www.awwwards.com/sites/christmas-express)
- [Awwwards: Steer the Deer](https://www.awwwards.com/sites/steer-the-deer)
- [Awwwards: Plume and the Forgotten Letter](https://www.awwwards.com/sites/plume-and-the-forgotten-letter)
- [Awwwards: The Vienna Christmas Tree](https://www.awwwards.com/sites/the-vienna-christmas-tree)
- [Awwwards: Born Digital's Holiday Spheres](https://awwwards.com/sites/born-digitals-holiday-spheres)
- [Awwwards: Google Santa Tracker](https://www.awwwards.com/sites/google-santa-tracker-2)
- [Awwwards: One Last Christmas Glow](https://www.awwwards.com/sites/one-last-christmas-glow)
- [Google blog: Santa's Village](https://blog.google/innovation-and-ai/technology/families/santas-village-is-back-firing-on-all-candy-canes/)
- [Wegic: Christmas website design examples](https://wegic.ai/blog/christmas-website-design-examples)
- [HubSpot: Holiday homepage design examples](https://blog.hubspot.com/marketing/holiday-homepage-design-examples)
- [Bluehost: Christmas website design ideas](https://www.bluehost.com/blog/christmas-website-ideas/)
- [Squarespace: Quick holiday web design](https://pros.squarespace.com/blog/quick-holiday-web-design)
- [Speckyboy: Festive websites](https://speckyboy.com/festive-websites-christmas/)
