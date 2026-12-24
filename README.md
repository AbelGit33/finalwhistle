# FinalWhistle — Play-Money Sportsbook Demo

A polished, fully static sportsbook-style demo built with plain **HTML, CSS and JavaScript**. It looks and feels like a modern betting interface — live-looking odds board, bet slip, singles and accumulators, a +10% acca boost, simulated settlement and a demo wallet — while being **100% play money**.

> **This is not a gambling site.** FinalWhistle is a fictional, educational/portfolio project. There are no accounts, no deposits, no withdrawals, no real teams, no real events and no real money. Credits have no value. 18+.

**Live demo:** https://abelgit33.github.io/finalwhistle/

---

## Features

- **Odds board** — 18 fictional fixtures across 6 sports (football, basketball, tennis, ice hockey, esports, volleyball), each with two markets and decimal odds.
- **Live simulation** — five live matches tick along with animated scores, clocks and gently drifting odds while the page is open.
- **Filtering & search** — filter by sport, by status (live / today / upcoming) and search by team or league.
- **Bet slip**
  - Tap any odds to add a pick; one pick per match (a new tap in the same match replaces the old one).
  - **Singles** with an individual stake per pick, or **Accumulator** with combined odds.
  - **+10% acca boost** automatically applied to the profit of 3+ leg accumulators.
  - Quick stake buttons (`+50`, `+100`, `+500`, `Max`) and full validation with helpful error messages.
  - Sticky sidebar on desktop, bottom sheet with a fixed trigger bar on mobile.
- **Demo wallet & bet history** — starting balance of cr 1,000, persisted in `localStorage`. Bets settle automatically about 12 seconds after placement; each leg is a weighted random draw based on its odds. Tracks total staked, total returned and win/loss record. One-click reset.
- **Promotions** — three working "demo perks" (starter balance, acca boost, random slip builder).
- **How it works + FAQ + responsible-play block** with links to real help organisations.
- **Original design system** — dark "night match" theme, lime/cyan accents, inline SVG icons and illustrations, favicon, and a custom 404 page. No external fonts, images, trackers or requests of any kind.
- **Accessible & responsive** — semantic landmarks, skip link, keyboard-operable controls, ARIA states, visible focus rings, `prefers-reduced-motion` support, layouts from 360 px phones to wide desktops.

---

## Preview locally

No build step and no dependencies. Either:

1. **Open `index.html` directly** in a modern browser, or
2. Serve the folder locally (recommended):

   ```bash
   npx serve .
   # or
   python -m http.server 8080
   ```

Then visit the printed URL (for example `http://localhost:3000`).

---

## Publish with GitHub Pages

This folder is a complete, self-contained site. Publish **only this folder** as its own repository — not a parent folder that contains anything private.

### First time (using GitHub CLI)

```bash
cd finalwhistle
git init -b main
git add .
git commit -m "FinalWhistle: play-money sportsbook demo"
gh repo create finalwhistle --public --source=. --push
```

### Or with a repository you create on github.com

```bash
cd finalwhistle
git init -b main
git add .
git commit -m "FinalWhistle: play-money sportsbook demo"
git remote add origin https://github.com/<your-username>/finalwhistle.git
git push -u origin main
```

### Turn on Pages

1. Open the repository on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose branch **`main`** and folder **`/ (root)`**, then **Save**.
4. Wait a minute or two. The site goes live at `https://<your-username>.github.io/finalwhistle/`.

The `.nojekyll` file is already included (so files/folders starting with `_` would be served verbatim) and `404.html` is picked up automatically.

> If you rename the repository, update the GitHub links in the footer of `index.html`.

---

## Project structure

```
finalwhistle/
├── index.html              # The single-page app (markup + inline SVG icon sprite)
├── 404.html                # Custom GitHub Pages 404
├── .nojekyll               # Tells GitHub Pages to skip Jekyll processing
├── .gitignore
├── LICENSE                 # MIT
├── README.md
└── assets/
    ├── css/
    │   └── styles.css      # Design tokens, layout, components, responsive rules
    ├── js/
    │   ├── data.js         # Fictional sports, fixtures, markets and odds
    │   └── app.js          # Rendering, bet slip, wallet, simulation, persistence
    └── img/
        └── favicon.svg     # Original corner-flag mark
```

---

## Customising it

### Teams, fixtures and odds — `assets/js/data.js`

Everything shown on the board is data-driven. Each match looks like this:

```js
{
  id: "fw-02",                              // unique id
  sport: "football",                        // must match an id in FW_DATA.sports
  league: "Northbridge Premier League",
  home: { name: "Ravenswood Rovers", short: "RAV", color: "#a78bfa" },
  away: { name: "Kingsport Athletic", short: "KSA", color: "#f59e0b" },
  status: "today",                          // "live" | "today" | "upcoming"
  startLabel: "Today · 20:45",              // shown for non-live matches
  markets: [
    {
      id: "result",
      label: "Match result",
      selections: [
        { key: "home", short: "1", label: "Ravenswood Rovers to win", odds: 2.40 },
        { key: "draw", short: "X", label: "Draw", odds: 3.25 },
        { key: "away", short: "2", label: "Kingsport Athletic to win", odds: 2.90 }
      ]
    }
    // add a second (or third) market the same way
  ]
}
```

Live matches additionally need a `live` block:

| Sport       | `live` fields                                     |
| ----------- | ------------------------------------------------- |
| `football`  | `{ minute: 63, score: [2, 1] }`                   |
| `hockey`    | `{ minute: 46, score: [2, 2] }`                   |
| `basketball`| `{ period: 3, clockSec: 252, score: [68, 64] }`   |
| `tennis`    | `{ score: [1, 1], games: [4, 3] }` (`score` = sets) |

Other knobs at the top of `data.js`:

| Setting             | Default | Meaning                                          |
| ------------------- | ------- | ------------------------------------------------ |
| `startingBalance`   | `1000`  | Demo credits on first visit / after reset        |
| `minStake`          | `10`    | Minimum stake per single or accumulator          |
| `accaBoostMinLegs`  | `3`     | Legs required to unlock the acca boost           |
| `accaBoostRate`     | `0.10`  | Boost applied to accumulator profit (+10%)       |
| `settleDelayMs`     | `12000` | Milliseconds until a placed bet is settled       |

> Keep the total implied probability of each market above 100% of fair value (i.e. sum of 1/odds > 1) if you want it to feel like a real book — the demo adds a 10% margin when simulating results.

### Look & feel — `assets/css/styles.css`

All colours, radii, shadows and the font stack are CSS custom properties at the top of the file under `:root`. Change `--lime`, `--cyan`, `--bg`, `--surface` etc. to re-skin the whole site. The hero feature match follows the first live fixture with `id: "fw-01"`.

### Branding

- **Name:** search for `FinalWhistle` in `index.html`, `404.html`, `README.md`.
- **Logo & icons:** the inline SVG sprite at the top of `index.html` plus `assets/img/favicon.svg`.
- **Colour:** `#070b16` in the `theme-color` meta tags.

---

## How the demo maths works

- **Decimal odds:** a winning cr 50 stake at odds 2.15 returns `50 × 2.15 = cr 107.50`.
- **Accumulator:** combined odds are the product of each leg's odds (rounded to 2 dp). With 3+ legs, the boost adds 10% of the profit: `return = stake × odds + 0.10 × (stake × odds − stake)`.
- **Settlement:** each leg wins with probability `min(0.92, max(0.04, 0.9 ÷ odds))`. The 0.9 factor mimics a bookmaker's margin; an accumulator only wins when every leg wins. Random draws use `crypto.getRandomValues` when available.
- **Settlement timing:** `settleDelayMs` after placement. Overdue bets are settled silently on the next page load, and late ones while you watch with a toast notification.
- **Persistence:** balance, bets and stats are saved under `localStorage["finalwhistle_demo_v1"]`. The slip itself is session-only. Reset clears everything.

---

## Browser support

Latest versions of Chrome, Edge, Firefox and Safari (desktop and mobile). Uses modern CSS such as `color-mix()`, `:focus-visible`, custom properties and `aspect-ratio`-free fluid layouts.

---

## Credits & license

Code, design, copy, SVG artwork and fictional data are original to this project — no third-party assets or libraries are used.

Released under the [MIT License](LICENSE).

---

## Disclaimer

FinalWhistle is a **fictional, play-money demo** created for learning and portfolio purposes. It is not a gambling operator, accepts no bets and processes no payments. It is not affiliated with, endorsed by or connected to any real bookmaker, casino, league, team or player. All names, fixtures, scores and odds are invented. If you gamble in real life, do so responsibly — see [BeGambleAware](https://www.begambleaware.org/) or [GamCare](https://www.gamcare.org.uk/).
