/*
 * FinalWhistle — play-money sportsbook demo
 * Vanilla JS. No dependencies, no network calls. State persists in localStorage.
 */
(function () {
  "use strict";

  var DATA = window.FW_DATA;
  if (!DATA) return;

  var STORAGE_KEY = "finalwhistle_demo_v1";
  var MIN_STAKE = DATA.minStake;
  var START_BALANCE = DATA.startingBalance;
  var BOOST_MIN = DATA.accaBoostMinLegs;
  var BOOST_RATE = DATA.accaBoostRate;
  var SETTLE_DELAY = DATA.settleDelayMs;
  var MOBILE_BP = 1119;
  var MAX_BETS_KEPT = 60;

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function icon(name) {
    return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }
  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }
  function fmtOdds(n) {
    return (Math.round(Number(n) * 100) / 100).toFixed(2);
  }
  function fmtCr(n) {
    var v = round2(n);
    return v.toLocaleString("en-US", {
      minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
      maximumFractionDigits: 2
    });
  }
  function rand() {
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] / 4294967296;
    }
    return Math.random();
  }
  function parseStake(raw) {
    if (raw === null || raw === undefined) return null;
    var str = String(raw).trim();
    if (str === "") return null;
    var v = Number(str);
    return Number.isFinite(v) && v > 0 ? round2(v) : null;
  }
  function mmss(totalSec) {
    var s = Math.max(0, Math.round(totalSec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }
  function formatTime(ts) {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (err) {
      return "";
    }
  }
  function makeId() {
    idSeq += 1;
    return Date.now().toString(36) + "-" + idSeq.toString(36) + "-" + Math.floor(rand() * 46656).toString(36);
  }
  function isMobile() {
    return window.innerWidth <= MOBILE_BP;
  }

  /* ------------------------------------------------------------------ */
  /* Static lookup maps                                                  */
  /* ------------------------------------------------------------------ */
  var matchesById = {};
  var selectionBySelId = {};

  function selIdFor(matchId, marketId, key) {
    return matchId + "|" + marketId + "|" + key;
  }

  DATA.matches.forEach(function (m) {
    matchesById[m.id] = m;
    m.markets.forEach(function (mk) {
      mk.selections.forEach(function (sel) {
        selectionBySelId[selIdFor(m.id, mk.id, sel.key)] = { match: m, market: mk, selection: sel };
      });
    });
  });

  /* ------------------------------------------------------------------ */
  /* Mutable runtime state                                               */
  /* ------------------------------------------------------------------ */
  var liveState = {};
  var oddsMap = {};
  var state = defaultState();
  var ui = { sport: "all", status: "all", query: "", betsTab: "open", sheetOpen: false };
  var tickCount = 0;
  var idSeq = 0;

  function defaultState() {
    return {
      balance: START_BALANCE,
      bets: [],
      stats: { staked: 0, returned: 0, won: 0, lost: 0 },
      slip: [],
      slipMode: "singles",
      accaStake: null
    };
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        balance: state.balance,
        bets: state.bets,
        stats: state.stats
      }));
    } catch (err) {
      /* Storage can be unavailable (private mode / file://) — demo still works in memory. */
    }
  }

  function load() {
    var base = defaultState();
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object") return base;

      var balance = Number(data.balance);
      if (Number.isFinite(balance) && balance >= 0) base.balance = round2(balance);

      if (Array.isArray(data.bets)) {
        base.bets = data.bets.filter(function (b) {
          return b && typeof b === "object" &&
            typeof b.id === "string" &&
            Array.isArray(b.legs) && b.legs.length > 0 &&
            Number.isFinite(Number(b.stake)) &&
            Number.isFinite(Number(b.settleAt)) &&
            Number.isFinite(Number(b.potentialReturn)) &&
            (b.status === "open" || b.status === "won" || b.status === "lost");
        }).slice(0, MAX_BETS_KEPT);
      }

      var st = data.stats || {};
      base.stats = {
        staked: Number.isFinite(Number(st.staked)) ? Math.max(0, round2(st.staked)) : 0,
        returned: Number.isFinite(Number(st.returned)) ? Math.max(0, round2(st.returned)) : 0,
        won: Number.isFinite(Number(st.won)) ? Math.max(0, Math.floor(st.won)) : 0,
        lost: Number.isFinite(Number(st.lost)) ? Math.max(0, Math.floor(st.lost)) : 0
      };
    } catch (err) {
      return base;
    }
    return base;
  }

  function initLiveState() {
    liveState = {};
    DATA.matches.forEach(function (m) {
      if (m.status !== "live" || !m.live) return;
      var st = {};
      Object.keys(m.live).forEach(function (k) { st[k] = m.live[k]; });
      if (Array.isArray(m.live.score)) st.score = m.live.score.slice();
      if (Array.isArray(m.live.games)) st.games = m.live.games.slice();
      st.done = false;
      liveState[m.id] = st;
    });
  }

  function initOddsMap() {
    oddsMap = {};
    DATA.matches.forEach(function (m) {
      m.markets.forEach(function (mk) {
        mk.selections.forEach(function (sel) {
          oddsMap[selIdFor(m.id, mk.id, sel.key)] = sel.odds;
        });
      });
    });
  }

  function currentOdds(matchId, marketId, key) {
    var id = selIdFor(matchId, marketId, key);
    return Number.isFinite(oddsMap[id]) ? oddsMap[id] : 0;
  }

  function liveScore(m) {
    var st = liveState[m.id];
    return st && Array.isArray(st.score) ? st.score : [0, 0];
  }

  function liveClockText(m) {
    var st = liveState[m.id];
    if (!st) return "";
    if (m.sport === "football") return st.minute >= 90 ? "90+'" : st.minute + "'";
    if (m.sport === "hockey") return st.minute >= 60 ? "60'" : st.minute + "'";
    if (m.sport === "basketball") return "Q" + st.period + " " + mmss(st.clockSec);
    if (m.sport === "tennis") {
      if (st.done) return "Finished";
      var setNo = st.score[0] + st.score[1] + 1;
      return "Set " + setNo + " · " + st.games[0] + "–" + st.games[1];
    }
    return "Live";
  }

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */
  function toast(message, tone) {
    var wrap = $("#toasts");
    if (!wrap) return;
    tone = tone || "info";
    var el = document.createElement("div");
    el.className = "toast toast--" + tone;
    var ico = tone === "win" ? "check" : tone === "lose" ? "close" : "bolt";
    el.innerHTML = icon(ico) + "<span>" + esc(message) + "</span>";
    wrap.appendChild(el);
    while (wrap.children.length > 4) wrap.removeChild(wrap.firstElementChild);
    window.setTimeout(function () {
      el.classList.add("is-hiding");
      window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
    }, 4400);
  }

  /* ------------------------------------------------------------------ */
  /* Board rendering                                                     */
  /* ------------------------------------------------------------------ */
  function renderSportTabs() {
    var wrap = $("#sportTabs");
    if (!wrap) return;
    var items = [{ id: "all", name: "All sports", icon: "sparkles" }].concat(
      DATA.sports.map(function (s) { return { id: s.id, name: s.name, icon: s.id }; })
    );
    wrap.innerHTML = items.map(function (it) {
      var on = ui.sport === it.id;
      return '<button class="sport-tab' + (on ? " is-active" : "") + '" type="button" data-sport="' + esc(it.id) +
        '" aria-pressed="' + (on ? "true" : "false") + '">' + icon(it.icon) + "<span>" + esc(it.name) + "</span></button>";
    }).join("");
  }

  function syncToolbar() {
    $$(".sport-tab").forEach(function (btn) {
      var on = btn.getAttribute("data-sport") === ui.sport;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $$("#statusChips .chip").forEach(function (btn) {
      var on = btn.getAttribute("data-status") === ui.status;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var clear = $("#searchClear");
    if (clear) clear.hidden = ui.query === "";
  }

  function getFilteredMatches() {
    var q = ui.query.trim().toLowerCase();
    return DATA.matches.filter(function (m) {
      if (ui.sport !== "all" && m.sport !== ui.sport) return false;
      if (ui.status !== "all" && m.status !== ui.status) return false;
      if (q) {
        var hay = (m.home.name + " " + m.away.name + " " + m.league + " " + m.sport).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function matchCardHTML(m, index) {
    var isLive = m.status === "live";
    var score = liveScore(m);
    var selected = {};
    state.slip.forEach(function (l) { selected[l.selId] = true; });

    var statusHTML = isLive
      ? '<span class="status-pill status-live"><span class="pulse-dot"></span>LIVE <span data-live-clock="' + esc(m.id) + '">' + esc(liveClockText(m)) + "</span></span>"
      : '<span class="status-pill status-time">' + esc(m.startLabel || "Scheduled") + "</span>";

    function teamRow(team, side, i) {
      return '<div class="team-row">' +
        '<span class="team-badge" style="--tc:' + esc(team.color) + '">' + esc(team.short) + "</span>" +
        '<span class="team-name">' + esc(team.name) + "</span>" +
        (isLive ? '<span class="team-score" data-live-score="' + esc(m.id) + '" data-side="' + side + '">' + score[i] + "</span>" : "") +
        "</div>";
    }

    var marketsHTML = m.markets.map(function (mk) {
      var cols = mk.selections.length;
      var btns = mk.selections.map(function (sel) {
        var selId = selIdFor(m.id, mk.id, sel.key);
        var on = !!selected[selId];
        var odds = currentOdds(m.id, mk.id, sel.key);
        var label = sel.label + " — " + m.home.name + " vs " + m.away.name + ", odds " + fmtOdds(odds);
        return '<button class="odds-btn' + (on ? " is-selected" : "") + '" type="button" data-odds-btn="' + esc(selId) +
          '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + esc(label) + '">' +
          '<span class="o-label">' + esc(sel.short) + '</span><span class="o-price">' + fmtOdds(odds) + "</span></button>";
      }).join("");
      return '<div class="market"><div class="market-label">' + esc(mk.label) + '</div><div class="odds-row" style="--cols:' + cols + '">' + btns + "</div></div>";
    }).join("");

    return '<article class="match-card' + (isLive ? " is-live" : "") + '" data-match="' + esc(m.id) + '" style="--delay:' + Math.min(index * 35, 210) + 'ms">' +
      '<header class="mc-meta">' +
      '<svg class="icon mc-sport" aria-hidden="true"><use href="#i-' + esc(m.sport) + '"></use></svg>' +
      '<span class="mc-league">' + esc(m.league) + "</span>" + statusHTML +
      "</header>" +
      '<div class="mc-teams">' + teamRow(m.home, "home", 0) + teamRow(m.away, "away", 1) + "</div>" +
      '<div class="mc-markets">' + marketsHTML + "</div>" +
      "</article>";
  }

  function renderBoard() {
    var list = getFilteredMatches();
    var grid = $("#matchGrid");
    if (!grid) return;
    grid.innerHTML = list.map(function (m, i) { return matchCardHTML(m, i); }).join("");
    grid.hidden = list.length === 0;
    var empty = $("#boardEmpty");
    if (empty) empty.hidden = list.length > 0;
    var count = $("#boardCount");
    if (count) {
      count.textContent = list.length === DATA.matches.length
        ? list.length + " fixtures · fictional & simulated"
        : list.length + " of " + DATA.matches.length + " fixtures";
    }
    syncToolbar();
  }

  function syncBoardSelectionStates() {
    var selected = {};
    state.slip.forEach(function (l) { selected[l.selId] = true; });
    $$("[data-odds-btn]").forEach(function (btn) {
      var on = !!selected[btn.getAttribute("data-odds-btn")];
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  /* ------------------------------------------------------------------ */
  /* Ticker                                                              */
  /* ------------------------------------------------------------------ */
  function buildTicker() {
    var track = $("#tickerTrack");
    if (!track) return;
    var live = DATA.matches.filter(function (m) { return m.status === "live"; });
    var others = DATA.matches.filter(function (m) { return m.status !== "live"; }).slice(0, 7);
    var items = [];

    live.forEach(function (m) {
      var sc = liveScore(m);
      items.push(
        '<span class="ticker-item"><span class="t-live"><span class="pulse-dot"></span>LIVE</span>' +
        "<b>" + esc(m.home.name) + '</b><span class="t-score" data-ticker-score="' + esc(m.id) + '">' + sc[0] + "–" + sc[1] + "</span>" +
        "<b>" + esc(m.away.name) + '</b><span class="t-clock" data-ticker-clock="' + esc(m.id) + '">' + esc(liveClockText(m)) + "</span></span>"
      );
    });
    others.forEach(function (m) {
      var mk = m.markets[0];
      var sel = mk.selections[0];
      items.push(
        '<span class="ticker-item"><span class="t-time">' + esc(m.startLabel || "Upcoming") + "</span>" +
        "<b>" + esc(m.home.name) + '</b><span class="t-vs">vs</span><b>' + esc(m.away.name) + "</b>" +
        '<span class="t-odds">' + esc(sel.short) + " " + fmtOdds(currentOdds(m.id, mk.id, sel.key)) + "</span></span>"
      );
    });

    var html = items.join("");
    track.innerHTML = html + html; /* duplicated for a seamless -50% loop */
  }

  /* ------------------------------------------------------------------ */
  /* Bet slip                                                            */
  /* ------------------------------------------------------------------ */
  function snapshotLeg(leg) {
    return {
      matchId: leg.matchId,
      matchLabel: leg.matchLabel,
      marketLabel: leg.marketLabel,
      pickLabel: leg.pickLabel,
      short: leg.short,
      odds: leg.odds,
      result: null
    };
  }

  function hideSlipError() {
    var el = $("#slipError");
    if (el) {
      el.hidden = true;
      el.textContent = "";
    }
    $$(".stake-box.has-error").forEach(function (b) { b.classList.remove("has-error"); });
  }

  function showSlipError(message) {
    var el = $("#slipError");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
  }

  function toggleSelection(selId) {
    var info = selectionBySelId[selId];
    if (!info) return;
    var match = info.match;
    var market = info.market;
    var selection = info.selection;

    var existingIdx = -1;
    for (var i = 0; i < state.slip.length; i++) {
      if (state.slip[i].selId === selId) { existingIdx = i; break; }
    }

    if (existingIdx !== -1) {
      state.slip.splice(existingIdx, 1);
      if (state.slip.length < 2) state.slipMode = "singles";
      hideSlipError();
      renderSlip();
      syncBoardSelectionStates();
      return;
    }

    var sameMatchIdx = -1;
    for (var j = 0; j < state.slip.length; j++) {
      if (state.slip[j].matchId === match.id) { sameMatchIdx = j; break; }
    }

    var leg = {
      selId: selId,
      matchId: match.id,
      marketId: market.id,
      selectionKey: selection.key,
      sport: match.sport,
      league: match.league,
      matchLabel: match.home.name + " vs " + match.away.name,
      marketLabel: market.label,
      pickLabel: selection.label,
      short: selection.short,
      odds: currentOdds(match.id, market.id, selection.key),
      stake: null
    };

    if (sameMatchIdx !== -1) {
      leg.stake = state.slip[sameMatchIdx].stake;
      state.slip[sameMatchIdx] = leg;
    } else {
      var prevCount = state.slip.length;
      state.slip.push(leg);
      if (prevCount === 1) state.slipMode = "acca"; /* second leg arrives → accumulator by default */
    }
    if (state.slip.length < 2) state.slipMode = "singles";

    hideSlipError();
    renderSlip();
    syncBoardSelectionStates();
    pulseMobileBar();
  }

  function removeLeg(index) {
    if (index < 0 || index >= state.slip.length) return;
    state.slip.splice(index, 1);
    if (state.slip.length < 2) state.slipMode = "singles";
    hideSlipError();
    renderSlip();
    syncBoardSelectionStates();
  }

  function clearSlip() {
    state.slip = [];
    state.accaStake = null;
    state.slipMode = "singles";
    var accaInput = $("#accaStake");
    if (accaInput) accaInput.value = "";
    hideSlipError();
    renderSlip();
    syncBoardSelectionStates();
  }

  function calcTotals() {
    var legs = state.slip;
    var isAcca = state.slipMode === "acca" && legs.length >= 2;

    if (isAcca) {
      var combined = 1;
      legs.forEach(function (l) { combined *= l.odds; });
      combined = round2(combined);
      var stake = state.accaStake != null ? state.accaStake : 0;
      var base = round2(stake * combined);
      var profit = Math.max(0, base - stake);
      var boost = legs.length >= BOOST_MIN ? round2(profit * BOOST_RATE) : 0;
      return {
        isAcca: true,
        count: legs.length,
        combined: combined,
        totalStake: round2(stake),
        totalReturn: round2(base + boost),
        boost: boost
      };
    }

    var totalStake = 0;
    var totalReturn = 0;
    legs.forEach(function (l) {
      var s = l.stake != null ? l.stake : 0;
      totalStake += s;
      totalReturn += round2(s * l.odds);
    });
    return {
      isAcca: false,
      count: legs.length,
      combined: null,
      totalStake: round2(totalStake),
      totalReturn: round2(totalReturn),
      boost: 0
    };
  }

  function renderSlipTotals() {
    var t = calcTotals();

    var sumOddsRow = $("#sumOddsRow");
    var sumBoostRow = $("#sumBoostRow");
    if (sumOddsRow) sumOddsRow.hidden = !t.isAcca;
    if (sumBoostRow) sumBoostRow.hidden = !t.isAcca || t.boost <= 0;
    if (t.isAcca) {
      var so = $("#sumOdds");
      if (so) so.textContent = fmtOdds(t.combined);
      var sb = $("#sumBoost");
      if (sb) sb.textContent = "+ cr " + fmtCr(t.boost);
    }
    var ss = $("#sumStake");
    if (ss) ss.textContent = "cr " + fmtCr(t.totalStake);
    var sr = $("#sumReturn");
    if (sr) sr.textContent = "cr " + fmtCr(t.totalReturn);

    var placeBtn = $("#placeBetBtn");
    if (placeBtn) {
      if (t.count === 0) placeBtn.textContent = "Place bet";
      else if (t.isAcca) placeBtn.textContent = "Place " + t.count + "-leg accumulator";
      else if (t.count === 1) placeBtn.textContent = "Place single";
      else placeBtn.textContent = "Place " + t.count + " singles";
    }

    var mbCount = $("#mbCount");
    var mbTitle = $("#mbTitle");
    var mbSub = $("#mbSub");
    if (mbCount) mbCount.textContent = String(t.count);
    if (mbTitle) {
      mbTitle.textContent = t.count === 0
        ? "Bet slip"
        : "Bet slip · " + t.count + (t.isAcca ? (t.count === 1 ? " leg" : " legs") : (t.count === 1 ? " single" : " singles"));
    }
    if (mbSub) {
      mbSub.textContent = t.count === 0
        ? "Tap odds to add picks"
        : (t.isAcca ? "Odds " + fmtOdds(t.combined) + " · " : "") + "Return cr " + fmtCr(t.totalReturn);
    }
    return t;
  }

  function renderSlip() {
    var legs = state.slip;
    if (legs.length < 2) state.slipMode = "singles";
    var isAcca = state.slipMode === "acca" && legs.length >= 2;

    var countEl = $("#slipCount");
    if (countEl) countEl.textContent = String(legs.length);
    var emptyEl = $("#slipEmpty");
    if (emptyEl) emptyEl.hidden = legs.length > 0;
    var footerEl = $("#slipFooter");
    if (footerEl) footerEl.hidden = legs.length === 0;

    var tabs = $("#slipModeTabs");
    if (tabs) {
      tabs.hidden = legs.length < 2;
      $$(".slip-tab", tabs).forEach(function (btn) {
        var on = btn.getAttribute("data-mode") === state.slipMode;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.textContent = btn.getAttribute("data-mode") === "acca" ? "Accumulator (" + legs.length + ")" : "Singles";
      });
    }

    var legsWrap = $("#slipLegs");
    if (legsWrap) {
      legsWrap.innerHTML = legs.map(function (leg, i) {
        var perLegStake = !isAcca;
        var stakeBox = perLegStake
          ? '<div class="leg-stake">' +
              '<label for="legStake' + i + '">Stake</label>' +
              '<div class="stake-box" data-stake-box="leg-' + i + '">' +
                '<span class="cur">cr</span>' +
                '<input id="legStake' + i + '" type="number" inputmode="decimal" min="10" step="any" placeholder="0" value="' +
                (leg.stake != null ? esc(leg.stake) : "") + '" data-leg-stake="' + i + '" autocomplete="off" aria-label="Stake for ' + esc(leg.pickLabel) + '">' +
              "</div>" +
            "</div>"
          : "";
        return '<li class="slip-leg" data-sel-id="' + esc(leg.selId) + '">' +
          '<div class="sl-top">' +
            '<div class="sl-info">' +
              '<div class="sl-match" title="' + esc(leg.league + " · " + leg.matchLabel) + '">' + esc(leg.matchLabel) + "</div>" +
              '<div class="sl-pick">' + esc(leg.pickLabel) + "</div>" +
            "</div>" +
            '<span class="sl-odds">' + fmtOdds(leg.odds) + "</span>" +
            '<button class="sl-remove" type="button" data-remove-leg="' + i + '" aria-label="Remove ' + esc(leg.pickLabel) + ' from slip">' + icon("close") + "</button>" +
          "</div>" +
          stakeBox +
          "</li>";
      }).join("");
    }

    var accaField = $("#accaStakeField");
    if (accaField) accaField.hidden = !isAcca;
    var accaInput = $("#accaStake");
    if (accaInput) {
      var desired = state.accaStake != null ? String(state.accaStake) : "";
      if (accaInput.value !== desired) accaInput.value = desired;
    }

    var note = $("#slipBoostNote");
    var noteText = $("#slipBoostText");
    if (note && noteText) {
      if (isAcca) {
        note.hidden = false;
        noteText.textContent = legs.length >= BOOST_MIN
          ? "Acca boost unlocked: +" + Math.round(BOOST_RATE * 100) + "% extra profit on this " + legs.length + "-leg accumulator."
          : "Add " + (BOOST_MIN - legs.length) + " more " + (BOOST_MIN - legs.length === 1 ? "leg" : "legs") + " to unlock the +" + Math.round(BOOST_RATE * 100) + "% acca boost.";
      } else {
        note.hidden = true;
      }
    }

    renderSlipTotals();
  }

  function pulseMobileBar() {
    var bar = $("#mobileSlipBar");
    if (!bar) return;
    bar.classList.remove("bump");
    void bar.offsetWidth;
    bar.classList.add("bump");
  }

  function bumpBalanceChip() {
    var chip = $("#balanceChip");
    if (!chip) return;
    chip.classList.remove("bump");
    void chip.offsetWidth;
    chip.classList.add("bump");
  }

  /* ------------------------------------------------------------------ */
  /* Placing bets                                                        */
  /* ------------------------------------------------------------------ */
  function trimBets() {
    if (state.bets.length > MAX_BETS_KEPT) state.bets.length = MAX_BETS_KEPT;
  }

  function placeBet() {
    var legs = state.slip;
    if (!legs.length) return;
    hideSlipError();
    var t = calcTotals();
    var now = Date.now();

    if (t.isAcca) {
      var input = $("#accaStake");
      var box = $("#accaStakeBox");
      var stake = state.accaStake;
      if (!stake) {
        if (box) box.classList.add("has-error");
        showSlipError("Enter a stake to place your accumulator.");
        if (input) input.focus();
        return;
      }
      if (stake < MIN_STAKE) {
        if (box) box.classList.add("has-error");
        showSlipError("Minimum stake is cr " + fmtCr(MIN_STAKE) + ".");
        if (input) input.focus();
        return;
      }
      if (stake > state.balance) {
        if (box) box.classList.add("has-error");
        showSlipError(state.balance < MIN_STAKE
          ? "Not enough demo credits for the minimum stake. Reset your demo to top up."
          : "That is more than your demo balance (cr " + fmtCr(state.balance) + ").");
        if (input) input.focus();
        return;
      }

      var accaBet = {
        id: makeId(),
        type: "acca",
        placedAt: now,
        settleAt: now + SETTLE_DELAY,
        stake: round2(stake),
        odds: t.combined,
        combinedOdds: t.combined,
        boost: t.boost,
        potentialReturn: t.totalReturn,
        legs: legs.map(snapshotLeg),
        status: "open",
        returned: 0
      };
      state.balance = round2(state.balance - accaBet.stake);
      state.stats.staked = round2(state.stats.staked + accaBet.stake);
      state.bets.unshift(accaBet);
      trimBets();
      save();

      resetSlipSession();
      ui.betsTab = "open";
      renderWallet();
      renderBets();
      bumpBalanceChip();
      toast(t.count + "-leg accumulator placed · potential return cr " + fmtCr(accaBet.potentialReturn), "info");
      return;
    }

    /* Singles: every leg needs its own valid stake */
    var firstBad = -1;
    var problem = "";
    for (var i = 0; i < legs.length; i++) {
      var s = legs[i].stake;
      if (!s) {
        firstBad = i;
        problem = "Add a stake to every single on your slip.";
        break;
      }
      if (s < MIN_STAKE) {
        firstBad = i;
        problem = "Minimum stake per single is cr " + fmtCr(MIN_STAKE) + ".";
        break;
      }
    }
    if (problem) {
      if (firstBad !== -1) {
        var badBox = document.querySelector('[data-stake-box="leg-' + firstBad + '"]');
        if (badBox) {
          badBox.classList.add("has-error");
          var badInput = badBox.querySelector("input");
          if (badInput) badInput.focus();
        }
      }
      showSlipError(problem);
      return;
    }

    var total = 0;
    legs.forEach(function (l) { total += l.stake; });
    total = round2(total);

    if (total > state.balance) {
      showSlipError(state.balance < MIN_STAKE
        ? "Not enough demo credits for the minimum stake. Reset your demo to top up."
        : "Total stake cr " + fmtCr(total) + " is more than your demo balance (cr " + fmtCr(state.balance) + ").");
      return;
    }

    var newBets = legs.map(function (leg) {
      return {
        id: makeId(),
        type: "single",
        placedAt: now,
        settleAt: now + SETTLE_DELAY,
        stake: round2(leg.stake),
        odds: leg.odds,
        combinedOdds: leg.odds,
        boost: 0,
        potentialReturn: round2(leg.stake * leg.odds),
        legs: [snapshotLeg(leg)],
        status: "open",
        returned: 0
      };
    });

    newBets.slice().reverse().forEach(function (b) { state.bets.unshift(b); });
    state.balance = round2(state.balance - total);
    state.stats.staked = round2(state.stats.staked + total);
    trimBets();
    save();

    resetSlipSession();
    ui.betsTab = "open";
    renderWallet();
    renderBets();
    bumpBalanceChip();
    toast(newBets.length + " single" + (newBets.length === 1 ? "" : "s") + " placed · total stake cr " + fmtCr(total), "info");
  }

  function resetSlipSession() {
    state.slip = [];
    state.accaStake = null;
    state.slipMode = "singles";
    var accaInput = $("#accaStake");
    if (accaInput) accaInput.value = "";
    hideSlipError();
    closeSlip();
    syncBoardSelectionStates();
    renderSlip();
  }

  /* ------------------------------------------------------------------ */
  /* Settlement simulation                                               */
  /* ------------------------------------------------------------------ */
  function settleBet(bet, now) {
    var results = bet.legs.map(function (leg) {
      var odds = Number(leg.odds) || 2;
      var p = Math.min(0.92, Math.max(0.04, (1 / odds) * 0.9));
      return rand() < p ? "won" : "lost";
    });
    bet.legs.forEach(function (leg, i) { leg.result = results[i]; });

    if (bet.type === "acca" || bet.legs.length > 1) {
      bet.status = results.every(function (r) { return r === "won"; }) ? "won" : "lost";
    } else {
      bet.status = results[0];
    }
    bet.returned = bet.status === "won" ? round2(bet.potentialReturn) : 0;
    bet.settledAt = now;

    state.balance = round2(state.balance + bet.returned);
    state.stats.returned = round2(state.stats.returned + bet.returned);
    state.stats[bet.status === "won" ? "won" : "lost"] += 1;
  }

  function settleDueBets(announce) {
    var now = Date.now();
    var due = state.bets.filter(function (b) {
      return b.status === "open" && Number(b.settleAt) <= now;
    });
    if (!due.length) return false;

    due.forEach(function (b) { settleBet(b, now); });
    save();

    if (announce) {
      renderWallet();
      renderBets();
      bumpBalanceChip();
      due.slice(0, 3).forEach(function (b) {
        if (b.status === "won") {
          toast((b.type === "acca" ? "Accumulator landed" : "Bet won") + " — cr " + fmtCr(b.returned) + " returned to your demo balance.", "win");
        } else {
          toast((b.type === "acca" ? "Accumulator" : "Single") + " settled — this one didn't land. Stake cr " + fmtCr(b.stake) + ".", "lose");
        }
      });
      if (due.length > 3) {
        toast("And " + (due.length - 3) + " more bet" + (due.length - 3 === 1 ? "" : "s") + " settled — check My bets.", "info");
      }
    }
    return true;
  }

  function updateCountdowns() {
    var now = Date.now();
    $$("[data-settle-count]").forEach(function (el) {
      var id = el.getAttribute("data-settle-count");
      var bet = null;
      for (var i = 0; i < state.bets.length; i++) {
        if (state.bets[i].id === id) { bet = state.bets[i]; break; }
      }
      if (!bet || bet.status !== "open") return;
      var secs = Math.max(0, Math.ceil((Number(bet.settleAt) - now) / 1000));
      el.textContent = "Open · " + secs + "s";
    });
  }

  /* ------------------------------------------------------------------ */
  /* Live match simulation                                               */
  /* ------------------------------------------------------------------ */
  function simulateLive() {
    var any = false;
    DATA.matches.forEach(function (m) {
      if (m.status !== "live") return;
      var st = liveState[m.id];
      if (!st) return;
      any = true;

      if (m.sport === "football" || m.sport === "hockey") {
        var maxMin = m.sport === "football" ? 90 : 60;
        if (st.minute < maxMin) st.minute += 1;
        var goalChance = m.sport === "football" ? 0.055 : 0.035;
        if (rand() < goalChance) {
          st.score[rand() < 0.5 ? 0 : 1] += 1;
        }
      } else if (m.sport === "basketball") {
        if (st.clockSec > 0) {
          st.clockSec = Math.max(0, st.clockSec - 22);
          if (rand() < 0.72) {
            st.score[rand() < 0.5 ? 0 : 1] += rand() < 0.35 ? 3 : 2;
          }
          if (st.clockSec === 0 && st.period < 4) {
            st.period += 1;
            st.clockSec = 600;
          }
        }
      } else if (m.sport === "tennis") {
        if (!st.done) {
          var side = rand() < 0.5 ? 0 : 1;
          st.games[side] += 1;
          var g = st.games;
          if (Math.max(g[0], g[1]) >= 6 && Math.abs(g[0] - g[1]) >= 2) {
            var setWinner = g[0] > g[1] ? 0 : 1;
            st.score[setWinner] += 1;
            st.games = [0, 0];
            if (st.score[setWinner] >= 2) st.done = true;
          }
        }
      }
    });
    if (any) updateLiveDom();
  }

  function updateLiveDom() {
    DATA.matches.forEach(function (m) {
      if (m.status !== "live") return;
      var st = liveState[m.id];
      if (!st) return;
      var sc = st.score;

      $$('[data-live-score="' + m.id + '"]').forEach(function (el) {
        el.textContent = String(sc[el.getAttribute("data-side") === "home" ? 0 : 1]);
      });
      $$('[data-live-clock="' + m.id + '"]').forEach(function (el) {
        el.textContent = liveClockText(m);
      });
      $$('[data-ticker-score="' + m.id + '"]').forEach(function (el) {
        el.textContent = sc[0] + "–" + sc[1];
      });
      $$('[data-ticker-clock="' + m.id + '"]').forEach(function (el) {
        el.textContent = liveClockText(m);
      });
    });

    /* Mirror the feature live match in the hero illustration */
    var hero = matchesById["fw-01"] || DATA.matches.filter(function (m) { return m.status === "live"; })[0];
    if (hero && liveState[hero.id]) {
      var hs = liveState[hero.id];
      var hh = $("#heroHome");
      var ha = $("#heroAway");
      var hc = $("#heroClock");
      if (hh) hh.textContent = String(hs.score[0]);
      if (ha) ha.textContent = String(hs.score[1]);
      if (hc) hc.textContent = liveClockText(hero);
    }
  }

  function driftOdds() {
    DATA.matches.forEach(function (m) {
      if (m.status !== "live") return;
      m.markets.forEach(function (mk) {
        mk.selections.forEach(function (sel) {
          if (rand() < 0.35) return;
          var id = selIdFor(m.id, mk.id, sel.key);
          var cur = oddsMap[id];
          if (!Number.isFinite(cur)) return;
          var dir = rand() < 0.5 ? -1 : 1;
          var step = 0.03 + rand() * 0.11;
          var next = Math.round(Math.min(14, Math.max(1.05, cur + dir * step)) * 100) / 100;
          if (next === cur) return;
          oddsMap[id] = next;

          var btn = document.querySelector('[data-odds-btn="' + id + '"]');
          if (!btn) return;
          var price = btn.querySelector(".o-price");
          if (price) {
            price.textContent = fmtOdds(next);
            price.classList.remove("flash-up", "flash-down");
            void price.offsetWidth;
            price.classList.add(dir > 0 ? "flash-up" : "flash-down");
          }
          var info = selectionBySelId[id];
          if (info) {
            btn.setAttribute("aria-label", info.selection.label + " — " + info.match.home.name + " vs " + info.match.away.name + ", odds " + fmtOdds(next));
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Wallet & bet history                                                */
  /* ------------------------------------------------------------------ */
  function renderWallet() {
    var balText = fmtCr(state.balance);
    var hb = $("#headerBalance");
    if (hb) hb.textContent = balText;
    var wb = $("#walletBalance");
    if (wb) wb.textContent = balText;
    var chip = $("#balanceChip");
    if (chip) chip.title = "Demo balance: " + balText + " play-money credits";

    var sStaked = $("#statStaked");
    if (sStaked) sStaked.textContent = "cr " + fmtCr(state.stats.staked);
    var sReturned = $("#statReturned");
    if (sReturned) sReturned.textContent = "cr " + fmtCr(state.stats.returned);
    var sRecord = $("#statRecord");
    if (sRecord) sRecord.textContent = state.stats.won + "W · " + state.stats.lost + "L";
  }

  function betStatusHTML(bet, now) {
    if (bet.status === "open") {
      var secs = Math.max(0, Math.ceil((Number(bet.settleAt) - now) / 1000));
      return '<span class="bet-status st-open" data-settle-count="' + esc(bet.id) + '">Open · ' + secs + "s</span>";
    }
    if (bet.status === "won") return '<span class="bet-status st-won">' + icon("check") + " Won</span>";
    return '<span class="bet-status st-lost">' + icon("close") + " Lost</span>";
  }

  function betCardHTML(bet, now) {
    var isAcca = bet.type === "acca";
    var typeLabel = isAcca ? bet.legs.length + "-leg acca" : "Single";

    var rows = bet.legs.map(function (leg) {
      var markClass = "bl-mark--open";
      var mark = "•";
      if (leg.result === "won") { markClass = "bl-mark--won"; mark = "✓"; }
      else if (leg.result === "lost") { markClass = "bl-mark--lost"; mark = "✗"; }
      return '<li class="bl-row">' +
        '<span class="bl-mark ' + markClass + '" aria-hidden="true">' + mark + "</span>" +
        '<span class="bl-pick"><b>' + esc(leg.pickLabel) + "</b><small>" + esc(leg.matchLabel) + " · " + esc(leg.marketLabel) + "</small></span>" +
        '<span class="bl-odds">' + fmtOdds(leg.odds) + "</span>" +
        "</li>";
    }).join("");

    var foot = [];
    foot.push("<span>Stake <b>cr " + fmtCr(bet.stake) + "</b></span>");
    foot.push("<span>" + (isAcca ? "Combined odds" : "Odds") + " <b>" + fmtOdds(bet.odds) + "</b></span>");
    if (Number(bet.boost) > 0) foot.push("<span>Acca boost <b>+ cr " + fmtCr(bet.boost) + "</b></span>");
    if (bet.status === "open") {
      foot.push("<span>To return <b>cr " + fmtCr(bet.potentialReturn) + "</b></span>");
    } else if (bet.status === "won") {
      foot.push('<span>Returned <b class="won-amount">cr ' + fmtCr(bet.returned) + "</b></span>");
    } else {
      foot.push('<span>Returned <b class="lost-amount">cr 0</b></span>');
    }

    return '<article class="bet-card' + (bet.status === "won" ? " is-settled-won" : "") + '" data-bet="' + esc(bet.id) + '">' +
      '<div class="bet-top">' +
        '<span class="bet-type ' + (isAcca ? "bet-type--acca" : "bet-type--single") + '">' + typeLabel + "</span>" +
        '<span class="bet-when">Placed ' + esc(formatTime(bet.placedAt)) + "</span>" +
        betStatusHTML(bet, now) +
      "</div>" +
      '<ul class="bet-legs">' + rows + "</ul>" +
      '<div class="bet-foot">' + foot.join("") + "</div>" +
      "</article>";
  }

  function renderBets() {
    var now = Date.now();
    var open = state.bets.filter(function (b) { return b.status === "open"; });
    var settled = state.bets.filter(function (b) { return b.status !== "open"; }).sort(function (a, b) {
      return (b.settledAt || b.placedAt) - (a.settledAt || a.placedAt);
    });

    var oc = $("#openCount");
    if (oc) oc.textContent = String(open.length);
    var sc = $("#settledCount");
    if (sc) sc.textContent = String(settled.length);

    $$("#betsTabs .seg-btn").forEach(function (btn) {
      var on = btn.getAttribute("data-bets-tab") === ui.betsTab;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    var wrap = $("#betsList");
    if (!wrap) return;
    var list = ui.betsTab === "open" ? open : settled;

    if (!list.length) {
      wrap.innerHTML = ui.betsTab === "open"
        ? '<div class="empty-state">' + icon("ticket") +
            '<strong class="empty-title">No open bets</strong>' +
            '<p class="empty-text">Your slip has not been placed yet (or everything has already settled). Head to the board and place your first demo bet.</p>' +
            '<a class="btn btn-ghost btn-sm" href="#sports">Go to the board</a></div>'
        : '<div class="empty-state">' + icon("shield") +
            '<strong class="empty-title">Nothing settled yet</strong>' +
            '<p class="empty-text">Bets are simulated and settle about ' + Math.round(SETTLE_DELAY / 1000) + ' seconds after you place them. Results and returns will appear here.</p></div>';
      return;
    }

    wrap.innerHTML = list.map(function (b) { return betCardHTML(b, now); }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Mobile slip sheet                                                   */
  /* ------------------------------------------------------------------ */
  function openSlip() {
    if (!isMobile()) return;
    var slip = $("#betslip");
    var overlay = $("#sheetOverlay");
    if (!slip) return;
    slip.classList.add("is-open");
    if (overlay) overlay.hidden = false;
    document.body.classList.add("no-scroll");
    ui.sheetOpen = true;
  }

  function closeSlip() {
    var slip = $("#betslip");
    if (!slip) return;
    slip.classList.remove("is-open");
    var overlay = $("#sheetOverlay");
    if (overlay) overlay.hidden = true;
    document.body.classList.remove("no-scroll");
    ui.sheetOpen = false;
  }

  /* ------------------------------------------------------------------ */
  /* Surprise picks                                                      */
  /* ------------------------------------------------------------------ */
  function addSurprisePicks(count) {
    var pool = Object.keys(selectionBySelId).filter(function (id) {
      var matchId = selectionBySelId[id].match.id;
      return !state.slip.some(function (l) { return l.matchId === matchId; });
    });
    if (!pool.length) {
      toast("Your slip already covers every fixture — remove a leg to add more.", "info");
      return;
    }
    /* Fisher–Yates shuffle using the demo RNG */
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    var target = count == null ? 3 : count;
    var added = 0;
    var pickedMatches = {};
    for (var k = 0; k < pool.length && added < target; k++) {
      var info = selectionBySelId[pool[k]];
      if (pickedMatches[info.match.id]) continue;
      pickedMatches[info.match.id] = true;
      var m = info.match;
      state.slip.push({
        selId: pool[k],
        matchId: m.id,
        marketId: info.market.id,
        selectionKey: info.selection.key,
        sport: m.sport,
        league: m.league,
        matchLabel: m.home.name + " vs " + m.away.name,
        marketLabel: info.market.label,
        pickLabel: info.selection.label,
        short: info.selection.short,
        odds: currentOdds(m.id, info.market.id, info.selection.key),
        stake: null
      });
      added += 1;
    }
    if (!added) return;

    if (state.slip.length >= 2) state.slipMode = "acca";
    else state.slipMode = "singles";

    hideSlipError();
    renderSlip();
    syncBoardSelectionStates();
    pulseMobileBar();

    if (isMobile()) openSlip();
    else {
      var sports = $("#sports");
      if (sports) sports.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    toast(added + " pick" + (added === 1 ? "" : "s") + " added to your slip.", "info");
  }

  /* ------------------------------------------------------------------ */
  /* Reset demo                                                          */
  /* ------------------------------------------------------------------ */
  function resetDemo() {
    var ok = window.confirm("Reset your demo? This clears your balance, bets and slip, and puts cr 1,000 back in your wallet.");
    if (!ok) return;
    state = defaultState();
    ui.betsTab = "open";
    hideSlipError();
    var accaInput = $("#accaStake");
    if (accaInput) accaInput.value = "";
    save();
    closeSlip();
    renderSlip();
    syncBoardSelectionStates();
    renderWallet();
    renderBets();
    bumpBalanceChip();
    toast("Demo reset — cr 1,000 ready to play. Fresh start!", "info");
  }

  /* ------------------------------------------------------------------ */
  /* Timers                                                              */
  /* ------------------------------------------------------------------ */
  function tick() {
    tickCount += 1;
    settleDueBets(true);
    updateCountdowns();
    if (tickCount % 5 === 0) simulateLive();
    if (tickCount % 12 === 0) driftOdds();
  }

  /* ------------------------------------------------------------------ */
  /* Navigation helpers                                                  */
  /* ------------------------------------------------------------------ */
  function closeMobileNav() {
    var nav = $("#mainNav");
    var toggle = $("#navToggle");
    if (!nav || !toggle) return;
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
  }

  function initScrollSpy() {
    if (!("IntersectionObserver" in window)) return;
    var links = $$(".main-nav .nav-link");
    var sections = links.map(function (a) {
      var id = a.getAttribute("href").slice(1);
      return document.getElementById(id);
    }).filter(Boolean);
    if (!sections.length) return;

    var visible = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      var activeId = null;
      sections.forEach(function (sec) { if (visible[sec.id]) activeId = sec.id; });
      links.forEach(function (a) {
        var on = activeId !== null && a.getAttribute("href") === "#" + activeId;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });

    sections.forEach(function (sec) { observer.observe(sec); });
  }

  /* ------------------------------------------------------------------ */
  /* Event wiring                                                        */
  /* ------------------------------------------------------------------ */
  function bindEvents() {
    /* Sport tabs */
    var sportTabs = $("#sportTabs");
    if (sportTabs) {
      sportTabs.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-sport]");
        if (!btn) return;
        ui.sport = btn.getAttribute("data-sport");
        renderBoard();
      });
    }

    /* Status chips */
    var statusChips = $("#statusChips");
    if (statusChips) {
      statusChips.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-status]");
        if (!btn) return;
        ui.status = btn.getAttribute("data-status");
        renderBoard();
      });
    }

    /* Search */
    var searchInput = $("#searchInput");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        ui.query = searchInput.value || "";
        renderBoard();
      });
    }
    var searchClear = $("#searchClear");
    if (searchClear) {
      searchClear.addEventListener("click", function () {
        ui.query = "";
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        renderBoard();
      });
    }
    var boardReset = $("#boardReset");
    if (boardReset) {
      boardReset.addEventListener("click", function () {
        ui.sport = "all";
        ui.status = "all";
        ui.query = "";
        if (searchInput) searchInput.value = "";
        renderBoard();
      });
    }

    /* Odds buttons (event delegation) */
    var grid = $("#matchGrid");
    if (grid) {
      grid.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-odds-btn]");
        if (!btn) return;
        toggleSelection(btn.getAttribute("data-odds-btn"));
      });
    }

    /* Slip legs: remove + per-leg stakes */
    var slipLegs = $("#slipLegs");
    if (slipLegs) {
      slipLegs.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-remove-leg]");
        if (!btn) return;
        removeLeg(Number(btn.getAttribute("data-remove-leg")));
      });
      slipLegs.addEventListener("input", function (e) {
        var input = e.target.closest("[data-leg-stake]");
        if (!input) return;
        var idx = Number(input.getAttribute("data-leg-stake"));
        if (state.slip[idx]) state.slip[idx].stake = parseStake(input.value);
        hideSlipError();
        renderSlipTotals();
      });
    }

    /* Singles / accumulator toggle */
    var modeTabs = $("#slipModeTabs");
    if (modeTabs) {
      modeTabs.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-mode]");
        if (!btn) return;
        var mode = btn.getAttribute("data-mode");
        if (mode !== "acca" && mode !== "singles") return;
        if (mode === "acca" && state.slip.length < 2) return;
        state.slipMode = mode;
        hideSlipError();
        renderSlip();
      });
    }

    /* Accumulator stake */
    var accaInput = $("#accaStake");
    if (accaInput) {
      accaInput.addEventListener("input", function () {
        state.accaStake = parseStake(accaInput.value);
        hideSlipError();
        renderSlipTotals();
      });
    }
    var quickWrap = document.querySelector(".quick-stakes");
    if (quickWrap) {
      quickWrap.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-add]");
        if (!btn) return;
        var action = btn.getAttribute("data-add");
        var cur = state.accaStake != null ? state.accaStake : 0;
        var next;
        if (action === "max") next = state.balance > 0 ? Math.floor(state.balance * 100) / 100 : null;
        else next = round2(cur + Number(action));
        state.accaStake = next;
        if (accaInput) accaInput.value = next != null ? String(next) : "";
        hideSlipError();
        renderSlipTotals();
      });
    }

    /* Place / clear */
    var placeBtn = $("#placeBetBtn");
    if (placeBtn) placeBtn.addEventListener("click", placeBet);
    var clearBtn = $("#clearSlipBtn");
    if (clearBtn) clearBtn.addEventListener("click", clearSlip);

    /* Sheet controls */
    var slipClose = $("#slipClose");
    if (slipClose) slipClose.addEventListener("click", closeSlip);
    var overlay = $("#sheetOverlay");
    if (overlay) overlay.addEventListener("click", closeSlip);
    var mobileBar = $("#mobileSlipBar");
    if (mobileBar) mobileBar.addEventListener("click", openSlip);

    /* Bets history tabs */
    var betsTabs = $("#betsTabs");
    if (betsTabs) {
      betsTabs.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-bets-tab]");
        if (!btn) return;
        ui.betsTab = btn.getAttribute("data-bets-tab") === "settled" ? "settled" : "open";
        renderBets();
      });
    }

    /* Global data-action buttons (surprise, reset) */
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-action]");
      if (!btn) return;
      var action = btn.getAttribute("data-action");
      if (action === "surprise") addSurprisePicks(null);
      else if (action === "surprise-acca") addSurprisePicks(3);
      else if (action === "reset-demo") resetDemo();
    });

    /* Mobile nav */
    var navToggle = $("#navToggle");
    var mainNav = $("#mainNav");
    if (navToggle && mainNav) {
      navToggle.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = mainNav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", open ? "true" : "false");
        navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      });
      mainNav.addEventListener("click", function (e) {
        if (e.target.closest("a")) closeMobileNav();
      });
      document.addEventListener("click", function (e) {
        if (!mainNav.classList.contains("is-open")) return;
        if (e.target.closest("#mainNav") || e.target.closest("#navToggle")) return;
        closeMobileNav();
      });
    }

    /* Keyboard */
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (ui.sheetOpen) closeSlip();
      closeMobileNav();
    });

    /* Resize: drop the mobile sheet if we grow to desktop */
    window.addEventListener("resize", function () {
      if (!isMobile() && ui.sheetOpen) closeSlip();
    });

    /* Catch up on settlement when returning to the tab */
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) return;
      settleDueBets(true);
      updateCountdowns();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  function init() {
    state = load();
    initLiveState();
    initOddsMap();
    settleDueBets(false); /* resolve anything that fell due while away, silently */

    renderSportTabs();
    renderBoard();
    renderSlip();
    renderWallet();
    renderBets();
    buildTicker();

    var f = $("#statFixtures");
    if (f) f.textContent = String(DATA.matches.length);
    var s = $("#statSports");
    if (s) s.textContent = String(DATA.sports.length);

    bindEvents();
    initScrollSpy();
    updateCountdowns();
    window.setInterval(tick, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
