/*
 * FinalWhistle — demo sportsbook data
 * ------------------------------------
 * Every team, league, fixture and price in this file is FICTIONAL and
 * simulated. Nothing here reflects real events, real odds or real markets.
 */
window.FW_DATA = {
  startingBalance: 1000,
  minStake: 10,
  accaBoostMinLegs: 3,
  accaBoostRate: 0.10,
  settleDelayMs: 12000,

  sports: [
    { id: "football", name: "Football" },
    { id: "basketball", name: "Basketball" },
    { id: "tennis", name: "Tennis" },
    { id: "hockey", name: "Ice Hockey" },
    { id: "esports", name: "Esports" },
    { id: "volleyball", name: "Volleyball" }
  ],

  matches: [
    /* ----------------------------- FOOTBALL ----------------------------- */
    {
      id: "fw-01",
      sport: "football",
      league: "Northbridge Premier League",
      home: { name: "Harbour City FC", short: "HCF", color: "#38bdf8" },
      away: { name: "Ironvale United", short: "IVU", color: "#fb7185" },
      status: "live",
      live: { minute: 63, score: [2, 1] },
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Harbour City FC to win", odds: 2.15 },
            { key: "draw", short: "X", label: "Draw", odds: 3.40 },
            { key: "away", short: "2", label: "Ironvale United to win", odds: 3.10 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 3.5",
          selections: [
            { key: "over", short: "Over 3.5", label: "Over 3.5 goals", odds: 2.05 },
            { key: "under", short: "Under 3.5", label: "Under 3.5 goals", odds: 1.72 }
          ]
        }
      ]
    },
    {
      id: "fw-02",
      sport: "football",
      league: "Northbridge Premier League",
      home: { name: "Ravenswood Rovers", short: "RAV", color: "#a78bfa" },
      away: { name: "Kingsport Athletic", short: "KSA", color: "#f59e0b" },
      status: "today",
      startLabel: "Today · 20:45",
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Ravenswood Rovers to win", odds: 2.40 },
            { key: "draw", short: "X", label: "Draw", odds: 3.25 },
            { key: "away", short: "2", label: "Kingsport Athletic to win", odds: 2.90 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 2.5",
          selections: [
            { key: "over", short: "Over 2.5", label: "Over 2.5 goals", odds: 1.90 },
            { key: "under", short: "Under 2.5", label: "Under 2.5 goals", odds: 1.90 }
          ]
        }
      ]
    },
    {
      id: "fw-03",
      sport: "football",
      league: "Northbridge Premier League",
      home: { name: "Silverlake Storm", short: "SLS", color: "#2dd4bf" },
      away: { name: "Redcliff Rangers", short: "RCR", color: "#f87171" },
      status: "upcoming",
      startLabel: "Sat · 18:30",
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Silverlake Storm to win", odds: 1.75 },
            { key: "draw", short: "X", label: "Draw", odds: 3.60 },
            { key: "away", short: "2", label: "Redcliff Rangers to win", odds: 4.40 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 2.5",
          selections: [
            { key: "over", short: "Over 2.5", label: "Over 2.5 goals", odds: 2.10 },
            { key: "under", short: "Under 2.5", label: "Under 2.5 goals", odds: 1.70 }
          ]
        }
      ]
    },
    {
      id: "fw-04",
      sport: "football",
      league: "Continental Cup",
      home: { name: "Aurora Athletic", short: "AUR", color: "#34d399" },
      away: { name: "Velloria FC", short: "VEL", color: "#60a5fa" },
      status: "live",
      live: { minute: 38, score: [1, 1] },
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Aurora Athletic to win", odds: 2.60 },
            { key: "draw", short: "X", label: "Draw", odds: 3.10 },
            { key: "away", short: "2", label: "Velloria FC to win", odds: 2.75 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 2.5",
          selections: [
            { key: "over", short: "Over 2.5", label: "Over 2.5 goals", odds: 2.20 },
            { key: "under", short: "Under 2.5", label: "Under 2.5 goals", odds: 1.62 }
          ]
        }
      ]
    },
    {
      id: "fw-05",
      sport: "football",
      league: "Continental Cup",
      home: { name: "Monteverde Calcio", short: "MON", color: "#f472b6" },
      away: { name: "Ostmark 04", short: "OST", color: "#facc15" },
      status: "today",
      startLabel: "Today · 22:00",
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Monteverde Calcio to win", odds: 3.05 },
            { key: "draw", short: "X", label: "Draw", odds: 3.30 },
            { key: "away", short: "2", label: "Ostmark 04 to win", odds: 2.25 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 2.5",
          selections: [
            { key: "over", short: "Over 2.5", label: "Over 2.5 goals", odds: 2.00 },
            { key: "under", short: "Under 2.5", label: "Under 2.5 goals", odds: 1.80 }
          ]
        }
      ]
    },
    {
      id: "fw-06",
      sport: "football",
      league: "Coastal Championship",
      home: { name: "Port Meridian", short: "PTM", color: "#22d3ee" },
      away: { name: "Saltmarsh Town", short: "SLT", color: "#fb923c" },
      status: "today",
      startLabel: "Today · 19:00",
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Port Meridian to win", odds: 2.05 },
            { key: "draw", short: "X", label: "Draw", odds: 3.35 },
            { key: "away", short: "2", label: "Saltmarsh Town to win", odds: 3.55 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 2.5",
          selections: [
            { key: "over", short: "Over 2.5", label: "Over 2.5 goals", odds: 1.95 },
            { key: "under", short: "Under 2.5", label: "Under 2.5 goals", odds: 1.85 }
          ]
        }
      ]
    },
    {
      id: "fw-07",
      sport: "football",
      league: "Coastal Championship",
      home: { name: "Ashgrove Albion", short: "ASH", color: "#a3e635" },
      away: { name: "Fenwick Wanderers", short: "FEN", color: "#c084fc" },
      status: "upcoming",
      startLabel: "Sun · 15:00",
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Ashgrove Albion to win", odds: 2.30 },
            { key: "draw", short: "X", label: "Draw", odds: 3.20 },
            { key: "away", short: "2", label: "Fenwick Wanderers to win", odds: 3.05 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 2.5",
          selections: [
            { key: "over", short: "Over 2.5", label: "Over 2.5 goals", odds: 2.05 },
            { key: "under", short: "Under 2.5", label: "Under 2.5 goals", odds: 1.75 }
          ]
        }
      ]
    },
    {
      id: "fw-08",
      sport: "football",
      league: "Highland League",
      home: { name: "Lochcarron Thistle", short: "LOH", color: "#818cf8" },
      away: { name: "Glenmoor Harriers", short: "GLE", color: "#fdba74" },
      status: "today",
      startLabel: "Today · 17:30",
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Lochcarron Thistle to win", odds: 2.85 },
            { key: "draw", short: "X", label: "Draw", odds: 3.50 },
            { key: "away", short: "2", label: "Glenmoor Harriers to win", odds: 2.30 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 3.5",
          selections: [
            { key: "over", short: "Over 3.5", label: "Over 3.5 goals", odds: 2.25 },
            { key: "under", short: "Under 3.5", label: "Under 3.5 goals", odds: 1.60 }
          ]
        }
      ]
    },

    /* ---------------------------- BASKETBALL ---------------------------- */
    {
      id: "fw-09",
      sport: "basketball",
      league: "Metro Basketball League",
      home: { name: "Northgate Nets", short: "NGN", color: "#38bdf8" },
      away: { name: "Ironwood Wolves", short: "IRW", color: "#fb7185" },
      status: "live",
      live: { period: 3, clockSec: 252, score: [68, 64] },
      markets: [
        {
          id: "winner",
          label: "Moneyline",
          selections: [
            { key: "home", short: "1", label: "Northgate Nets to win", odds: 1.62 },
            { key: "away", short: "2", label: "Ironwood Wolves to win", odds: 2.30 }
          ]
        },
        {
          id: "totals",
          label: "Total points 218.5",
          selections: [
            { key: "over", short: "Over 218.5", label: "Over 218.5 points", odds: 1.90 },
            { key: "under", short: "Under 218.5", label: "Under 218.5 points", odds: 1.90 }
          ]
        }
      ]
    },
    {
      id: "fw-10",
      sport: "basketball",
      league: "Metro Basketball League",
      home: { name: "Harbour Heat", short: "HBH", color: "#f59e0b" },
      away: { name: "Capital Comets", short: "CAP", color: "#a78bfa" },
      status: "today",
      startLabel: "Today · 21:00",
      markets: [
        {
          id: "winner",
          label: "Moneyline",
          selections: [
            { key: "home", short: "1", label: "Harbour Heat to win", odds: 2.10 },
            { key: "away", short: "2", label: "Capital Comets to win", odds: 1.75 }
          ]
        },
        {
          id: "totals",
          label: "Total points 224.5",
          selections: [
            { key: "over", short: "Over 224.5", label: "Over 224.5 points", odds: 1.85 },
            { key: "under", short: "Under 224.5", label: "Under 224.5 points", odds: 1.95 }
          ]
        }
      ]
    },
    {
      id: "fw-11",
      sport: "basketball",
      league: "Continental Basketball Cup",
      home: { name: "Aurora Allstars", short: "AAS", color: "#34d399" },
      away: { name: "Velloria Vipers", short: "VVP", color: "#60a5fa" },
      status: "upcoming",
      startLabel: "Sat · 19:15",
      markets: [
        {
          id: "winner",
          label: "Moneyline",
          selections: [
            { key: "home", short: "1", label: "Aurora Allstars to win", odds: 1.48 },
            { key: "away", short: "2", label: "Velloria Vipers to win", odds: 2.70 }
          ]
        },
        {
          id: "totals",
          label: "Total points 211.5",
          selections: [
            { key: "over", short: "Over 211.5", label: "Over 211.5 points", odds: 1.90 },
            { key: "under", short: "Under 211.5", label: "Under 211.5 points", odds: 1.90 }
          ]
        }
      ]
    },

    /* ------------------------------ TENNIS ------------------------------ */
    {
      id: "fw-12",
      sport: "tennis",
      league: "Meridian Open",
      home: { name: "L. Marchetti", short: "MAR", color: "#2dd4bf" },
      away: { name: "D. Okonkwo", short: "OKO", color: "#f87171" },
      status: "live",
      live: { score: [1, 1], games: [4, 3] },
      markets: [
        {
          id: "winner",
          label: "Match winner",
          selections: [
            { key: "home", short: "1", label: "L. Marchetti to win", odds: 1.55 },
            { key: "away", short: "2", label: "D. Okonkwo to win", odds: 2.45 }
          ]
        },
        {
          id: "totals",
          label: "Total games 22.5",
          selections: [
            { key: "over", short: "Over 22.5", label: "Over 22.5 games", odds: 1.85 },
            { key: "under", short: "Under 22.5", label: "Under 22.5 games", odds: 1.95 }
          ]
        }
      ]
    },
    {
      id: "fw-13",
      sport: "tennis",
      league: "Meridian Open",
      home: { name: "S. Kuzmina", short: "KUZ", color: "#f472b6" },
      away: { name: "A. Petrescu", short: "PET", color: "#facc15" },
      status: "today",
      startLabel: "Today · 16:00",
      markets: [
        {
          id: "winner",
          label: "Match winner",
          selections: [
            { key: "home", short: "1", label: "S. Kuzmina to win", odds: 2.20 },
            { key: "away", short: "2", label: "A. Petrescu to win", odds: 1.68 }
          ]
        },
        {
          id: "totals",
          label: "Total games 21.5",
          selections: [
            { key: "over", short: "Over 21.5", label: "Over 21.5 games", odds: 1.90 },
            { key: "under", short: "Under 21.5", label: "Under 21.5 games", odds: 1.90 }
          ]
        }
      ]
    },
    {
      id: "fw-14",
      sport: "tennis",
      league: "Meridian Open",
      home: { name: "T. Halvorsen", short: "HAL", color: "#22d3ee" },
      away: { name: "M. Adeyemi", short: "ADE", color: "#fb923c" },
      status: "upcoming",
      startLabel: "Sun · 13:00",
      markets: [
        {
          id: "winner",
          label: "Match winner",
          selections: [
            { key: "home", short: "1", label: "T. Halvorsen to win", odds: 1.80 },
            { key: "away", short: "2", label: "M. Adeyemi to win", odds: 2.00 }
          ]
        },
        {
          id: "totals",
          label: "Total games 23.5",
          selections: [
            { key: "over", short: "Over 23.5", label: "Over 23.5 games", odds: 1.95 },
            { key: "under", short: "Under 23.5", label: "Under 23.5 games", odds: 1.85 }
          ]
        }
      ]
    },

    /* ---------------------------- ICE HOCKEY ---------------------------- */
    {
      id: "fw-15",
      sport: "hockey",
      league: "Boreal Ice League",
      home: { name: "Frostholm Falcons", short: "FRO", color: "#38bdf8" },
      away: { name: "Karelia Bears", short: "KAR", color: "#fb7185" },
      status: "live",
      live: { minute: 46, score: [2, 2] },
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Frostholm Falcons to win", odds: 2.05 },
            { key: "draw", short: "X", label: "Draw", odds: 3.90 },
            { key: "away", short: "2", label: "Karelia Bears to win", odds: 2.95 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 5.5",
          selections: [
            { key: "over", short: "Over 5.5", label: "Over 5.5 goals", odds: 1.95 },
            { key: "under", short: "Under 5.5", label: "Under 5.5 goals", odds: 1.85 }
          ]
        }
      ]
    },
    {
      id: "fw-16",
      sport: "hockey",
      league: "Boreal Ice League",
      home: { name: "Nordkap Whalers", short: "NOR", color: "#a78bfa" },
      away: { name: "Taiga Titans", short: "TAI", color: "#f59e0b" },
      status: "today",
      startLabel: "Today · 20:00",
      markets: [
        {
          id: "result",
          label: "Match result",
          selections: [
            { key: "home", short: "1", label: "Nordkap Whalers to win", odds: 1.70 },
            { key: "draw", short: "X", label: "Draw", odds: 4.20 },
            { key: "away", short: "2", label: "Taiga Titans to win", odds: 4.10 }
          ]
        },
        {
          id: "totals",
          label: "Total goals 5.5",
          selections: [
            { key: "over", short: "Over 5.5", label: "Over 5.5 goals", odds: 2.05 },
            { key: "under", short: "Under 5.5", label: "Under 5.5 goals", odds: 1.78 }
          ]
        }
      ]
    },

    /* ------------------------------ ESPORTS ----------------------------- */
    {
      id: "fw-17",
      sport: "esports",
      league: "Challenger Circuit",
      home: { name: "Nova Esports", short: "NOV", color: "#c084fc" },
      away: { name: "Pixel Phantoms", short: "PIX", color: "#22d3ee" },
      status: "today",
      startLabel: "Today · 18:00",
      markets: [
        {
          id: "winner",
          label: "Match winner",
          selections: [
            { key: "home", short: "1", label: "Nova Esports to win", odds: 1.90 },
            { key: "away", short: "2", label: "Pixel Phantoms to win", odds: 1.90 }
          ]
        },
        {
          id: "totals",
          label: "Total maps 2.5",
          selections: [
            { key: "over", short: "Over 2.5", label: "Over 2.5 maps", odds: 2.10 },
            { key: "under", short: "Under 2.5", label: "Under 2.5 maps", odds: 1.72 }
          ]
        }
      ]
    },

    /* ----------------------------- VOLLEYBALL --------------------------- */
    {
      id: "fw-18",
      sport: "volleyball",
      league: "Euro Volley League",
      home: { name: "Vistula Spikers", short: "VIS", color: "#f87171" },
      away: { name: "Adriatic Aces", short: "ADR", color: "#34d399" },
      status: "upcoming",
      startLabel: "Sat · 17:00",
      markets: [
        {
          id: "winner",
          label: "Match winner",
          selections: [
            { key: "home", short: "1", label: "Vistula Spikers to win", odds: 1.65 },
            { key: "away", short: "2", label: "Adriatic Aces to win", odds: 2.20 }
          ]
        },
        {
          id: "totals",
          label: "Total points 174.5",
          selections: [
            { key: "over", short: "Over 174.5", label: "Over 174.5 points", odds: 1.88 },
            { key: "under", short: "Under 174.5", label: "Under 174.5 points", odds: 1.92 }
          ]
        }
      ]
    }
  ]
};
