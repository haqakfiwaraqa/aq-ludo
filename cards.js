/* عالقهوة — كوتشينة: بلوت (٤ لاعبين، فريقين، صن/حكم، ٨ أكلات، مشاريع، بلوت، لحد ١٥٢ نقطة) */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;
  var CB = window.Cards = {};

  /* ================= المحرك ================= */
  var RANKS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];      // ترتيب المشاريع والتسلسل
  var SUITS = ['♠', '♥', '♦', '♣'];
  var SUIT_NAMES = ['سباتي', 'كبة', 'ديناري', 'سرباس'];
  // قيمة الورقة: في الحكم نوع الحكم له ترتيبه وقيمه
  var VAL_TRUMP = { 'J': 20, '9': 14, 'A': 11, '10': 10, 'K': 4, 'Q': 3, '8': 0, '7': 0 };
  var VAL_PLAIN = { 'A': 11, '10': 10, 'K': 4, 'Q': 3, 'J': 2, '9': 0, '8': 0, '7': 0 };
  var ORD_TRUMP = { 'J': 8, '9': 7, 'A': 6, '10': 5, 'K': 4, 'Q': 3, '8': 2, '7': 1 };
  var ORD_PLAIN = { 'A': 8, '10': 7, 'K': 6, 'Q': 5, 'J': 4, '9': 3, '8': 2, '7': 1 };
  var SEQ_ORDER = { '7': 0, '8': 1, '9': 2, '10': 3, 'J': 4, 'Q': 5, 'K': 6, 'A': 7 };

  CB.SUITS = SUITS;
  CB.SUIT_NAMES = SUIT_NAMES;
  CB.rankOf = function (c) { return RANKS[c.r]; };
  CB.isRed = function (c) { return c.s === 1 || c.s === 2; };

  function freshDeck() {
    var d = [];
    for (var s = 0; s < 4; s++) for (var r = 0; r < 8; r++) d.push({ s: s, r: r });
    return d;
  }
  function shuffle(a, rng) {
    rng = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function valOf(c, trump) {
    var k = RANKS[c.r];
    if (trump != null && c.s === trump) return VAL_TRUMP[k];
    return VAL_PLAIN[k];
  }
  function ordOf(c, trump) {
    var k = RANKS[c.r];
    if (trump != null && c.s === trump) return ORD_TRUMP[k];
    return ORD_PLAIN[k];
  }
  CB.valOf = valOf;

  function sortHand(h, trump) {
    h.sort(function (a, b) {
      var at = (trump != null && a.s === trump) ? 1 : 0, bt = (trump != null && b.s === trump) ? 1 : 0;
      if (at !== bt) return bt - at;
      if (a.s !== b.s) return a.s - b.s;
      return ordOf(b, trump) - ordOf(a, trump);
    });
    return h;
  }

  /* --- المشاريع --- */
  function projectsOf(hand, trump) {
    var out = [];
    var bySuit = [[], [], [], []];
    hand.forEach(function (c) { bySuit[c.s].push(SEQ_ORDER[RANKS[c.r]]); });
    bySuit.forEach(function (arr, s) {
      if (!arr.length) return;
      arr.sort(function (a, b) { return a - b; });
      var run = [arr[0]];
      var flush = function (rn) {
        var n = rn.length;
        if (n >= 5) out.push({ kind: 'مية', suit: s, len: n, val: { hokm: 10, san: 20 } });
        else if (n === 4) out.push({ kind: 'خمسين', suit: s, len: n, val: { hokm: 5, san: 10 } });
        else if (n === 3) out.push({ kind: 'سرا', suit: s, len: n, val: { hokm: 2, san: 4 } });
      };
      for (var i = 1; i < arr.length; i++) {
        if (arr[i] === arr[i - 1] + 1) run.push(arr[i]);
        else { flush(run); run = [arr[i]]; }
      }
      flush(run);
    });
    // أربع من نفس الرتبة
    var byRank = {};
    hand.forEach(function (c) { byRank[c.r] = (byRank[c.r] || 0) + 1; });
    Object.keys(byRank).forEach(function (r) {
      if (byRank[r] !== 4) return;
      var name = RANKS[+r];
      if (name === 'A') out.push({ kind: 'أربعمية', rank: name, val: { hokm: 10, san: 40 } });
      else if (['K', 'Q', 'J', '10'].indexOf(name) >= 0) out.push({ kind: 'مية', rank: name, val: { hokm: 10, san: 20 } });
    });
    return out;
  }
  CB.projectsOf = projectsOf;

  /* ================= إنشاء الجولة ================= */
  CB.createGame = function (players, opts) {
    opts = opts || {};
    var st = {
      game: 'cards', variant: 'baloot',
      players: players.map(function (p, i) {
        return { name: p.name, avatar: p.avatar, gender: p.gender, team: i % 2, hand: [] };
      }),
      teams: [{ score: 0 }, { score: 0 }],
      dealer: opts.dealer || 0,
      phase: 'bid', contract: null, trump: null, buyer: null,
      bidTurn: 0, bidPasses: 0,
      share: null, stock: [],
      trick: [], leader: 0, turn: 0,
      tricksWon: [0, 0, 0, 0], points: [0, 0, 0, 0],
      projects: [[], [], [], []], bestProject: null,
      baloot: null, round: 1, target: 152,
      roundResult: null, winner: null, winTeam: null,
      log: [], lastTrick: null
    };
    deal(st, opts.rng);
    return st;
  };

  function deal(st, rng) {
    var deck = shuffle(freshDeck(), rng);
    st.players.forEach(function (p) { p.hand = []; });
    for (var i = 0; i < 20; i++) st.players[i % 4].hand.push(deck[i]);
    st.share = deck[20];                 // الشرية المكشوفة
    st.stock = deck.slice(21);           // ١١ ورقة باقية
    st.players.forEach(function (p) { sortHand(p.hand, null); });
    st.bidTurn = (st.dealer + 1) % 4;
    st.turn = st.bidTurn;
    st.leader = st.bidTurn;
  }

  /* --- المزاد: صن أو حكم --- */
  CB.bid = function (st, choice, suit) {
    if (st.phase !== 'bid') return null;
    var pi = st.bidTurn;
    if (choice === 'pass') {
      st.bidPasses++;
      st.log.push(st.players[pi].name + ' بس');
      if (st.bidPasses >= 4) { st.log.push('محدش اشترى — نوزّع تاني'); return { type: 'redeal' }; }
      st.bidTurn = (st.bidTurn + 1) % 4;
      return { type: 'pass', player: pi };
    }
    st.contract = (choice === 'san') ? 'san' : 'hokm';
    st.trump = st.contract === 'san' ? null : suit;
    st.buyer = pi;
    // التكميل: المشتري ياخد الشرية وورقتين، وكل واحد ٣
    st.players[pi].hand.push(st.share);
    for (var k = 0; k < 2; k++) st.players[pi].hand.push(st.stock.pop());
    st.players.forEach(function (p, i) {
      if (i === pi) return;
      for (var k2 = 0; k2 < 3; k2++) p.hand.push(st.stock.pop());
    });
    st.players.forEach(function (p) { sortHand(p.hand, st.trump); });
    st.phase = 'play';
    st.turn = st.buyer;
    st.leader = st.buyer;
    st.trick = [];
    // مشاريع + بلوت
    st.projects = st.players.map(function (p) { return projectsOf(p.hand, st.trump); });
    var best = null;
    st.projects.forEach(function (list, i) {
      list.forEach(function (pr) {
        var v = st.contract === 'san' ? pr.val.san : pr.val.hokm;
        if (!best || v > best.val) best = { player: i, team: st.players[i].team, val: v, kind: pr.kind };
      });
    });
    st.bestProject = best;
    st.baloot = null;
    if (st.contract === 'hokm') {
      st.players.forEach(function (p, i) {
        var hasK = p.hand.some(function (x) { return x.s === st.trump && RANKS[x.r] === 'K'; });
        var hasQ = p.hand.some(function (x) { return x.s === st.trump && RANKS[x.r] === 'Q'; });
        if (hasK && hasQ && st.baloot == null) st.baloot = i;
      });
    }
    st.log.push(st.players[pi].name + ' ' + (st.contract === 'san' ? 'صن' : 'حكم ' + SUITS[suit]));
    return { type: 'bid', player: pi, contract: st.contract, suit: st.trump, best: best, baloot: st.baloot };
  };

  /* --- اللعب --- */
  CB.legal = function (st, ci) {
    var p = st.players[st.turn], c = p.hand[ci];
    if (!c) return false;
    if (!st.trick.length) return true;
    var led = st.trick[0].c.s;
    if (c.s === led) return true;
    if (p.hand.some(function (x) { return x.s === led; })) return false;
    return true;
  };

  function trickWinner(st) {
    var led = st.trick[0].c.s;
    var best = st.trick[0];
    st.trick.forEach(function (t) {
      var tT = st.trump != null && t.c.s === st.trump;
      var bT = st.trump != null && best.c.s === st.trump;
      if (tT && !bT) { best = t; return; }
      if (tT && bT) { if (ordOf(t.c, st.trump) > ordOf(best.c, st.trump)) best = t; return; }
      if (!bT && t.c.s === led && best.c.s === led && ordOf(t.c, st.trump) > ordOf(best.c, st.trump)) best = t;
    });
    return best.p;
  }
  CB.trickWinner = trickWinner;

  CB.playCard = function (st, ci) {
    if (st.phase !== 'play') return null;
    if (!CB.legal(st, ci)) return null;
    var p = st.players[st.turn];
    var c = p.hand.splice(ci, 1)[0];
    st.trick.push({ p: st.turn, c: c });

    if (st.trick.length < 4) {
      st.turn = (st.turn + 1) % 4;
      return { type: 'card', player: st.trick[st.trick.length - 1].p, card: c };
    }

    var w = trickWinner(st);
    var pts = st.trick.reduce(function (s, t) { return s + valOf(t.c, st.trump); }, 0);
    st.points[w] += pts;
    st.tricksWon[w]++;
    st.lastTrick = { winner: w, pts: pts, cards: st.trick.slice() };
    st.trick = [];
    st.turn = w;
    st.leader = w;

    var done = st.players.every(function (pp) { return pp.hand.length === 0; });
    if (done) {
      // الأكلة الأخيرة +١٠
      st.points[w] += 10;
      st.lastTrick.pts += 10;
      return { type: 'round', winner: w, pts: pts, closed: endRound(st) };
    }
    return { type: 'trick', winner: w, pts: pts };
  };

  function teamPts(st, team) {
    return st.points.reduce(function (s, v, i) { return s + (i % 2 === team ? v : 0); }, 0);
  }
  CB.teamPts = teamPts;

  function roundGamePoints(raw, contract) {
    // تقريب للعشرة، والخمسة تنزل — بعدين قسمة (الصن بيتضاعف)
    var tens = Math.ceil(raw / 10 - 0.5);
    if (tens < 0) tens = 0;
    return contract === 'san' ? tens * 2 : tens;
  }

  function endRound(st) {
    var bt = st.players[st.buyer].team, ot = 1 - bt;
    var bp = teamPts(st, bt), op = teamPts(st, ot);
    var projTeam = st.bestProject ? st.bestProject.team : null;
    var projVal = st.bestProject ? st.bestProject.val : 0;
    var balootTeam = (st.baloot != null) ? st.players[st.baloot].team : null;
    var balootPts = (balootTeam != null) ? 2 : 0;

    // الشرط: المشتري يجيب أكتر من نص الأبناط
    var need = st.contract === 'san' ? 66 : 82;
    var buyerRaw = bp + (projTeam === bt ? projVal : 0) + (balootTeam === bt ? balootPts : 0);
    var oppRaw = op + (projTeam === ot ? projVal : 0) + (balootTeam === ot ? balootPts : 0);
    var ok = buyerRaw >= need;
    var maxPts = st.contract === 'san' ? 26 : 16;

    var add = [0, 0];
    if (ok) {
      add[bt] = roundGamePoints(buyerRaw, st.contract);
      add[ot] = roundGamePoints(oppRaw, st.contract);
    } else {
      add[ot] = maxPts;      // خسران: الخصم ياخد الجولة كلها
      add[bt] = 0;
    }
    st.teams[0].score += add[0];
    st.teams[1].score += add[1];

    st.roundResult = {
      buyer: st.buyer, contract: st.contract, ok: ok, need: need,
      bp: bp, op: op, buyerRaw: buyerRaw, oppRaw: oppRaw,
      projTeam: projTeam, projVal: projVal, projKind: st.bestProject ? st.bestProject.kind : null,
      baloot: st.baloot, balootTeam: balootTeam, balootPts: balootPts,
      add: add, tricks: st.tricksWon.slice()
    };
    st.phase = 'round-over';
    var w = st.teams[0].score >= st.target ? 0 : (st.teams[1].score >= st.target ? 1 : null);
    if (w != null) { st.winner = w; st.winTeam = w; st.phase = 'over'; }
    return st.roundResult;
  }
  CB.endRound = endRound;

  CB.newRound = function (st, rng) {
    var keep = { teams: [{ score: st.teams[0].score }, { score: st.teams[1].score }], round: st.round + 1, dealer: (st.dealer + 1) % 4 };
    var fresh = CB.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: rng, dealer: keep.dealer });
    fresh.teams = keep.teams; fresh.round = keep.round;
    Object.keys(fresh).forEach(function (k) { st[k] = fresh[k]; });
    return st;
  };

  /* ================= العرض ================= */
  function cardEl(c, cls, attrs) {
    var red = CB.isRed(c) ? ' red' : '';
    return '<div class="cc' + red + ' ' + (cls || '') + '" ' + (attrs || '') + '>' +
      '<span class="cr">' + RANKS[c.r] + '</span><span class="cs">' + SUITS[c.s] + '</span>' +
      '<span class="cbig">' + SUITS[c.s] + '</span></div>';
  }
  function backEl(cls) { return '<div class="cc back ' + (cls || '') + '"><span class="cb"></span></div>'; }

  function teamScoreHTML(st) {
    return '<div class="tscore">' +
      '<div class="ts ' + (st.buyer != null && st.players[st.buyer].team === 0 ? 'buying' : '') + '">' +
        '<span class="tlbl">إحنا</span><b>' + AQ.ar(st.teams[0].score) + '</b></div>' +
      '<div class="tsep">·</div>' +
      '<div class="ts ' + (st.buyer != null && st.players[st.buyer].team === 1 ? 'buying' : '') + '">' +
        '<span class="tlbl">هما</span><b>' + AQ.ar(st.teams[1].score) + '</b></div>' +
      '</div>';
  }

  CB.view = function () {
    var st = S.game;
    if (!st) return AQ.viewHome();
    var actor = st.phase === 'bid' ? st.bidTurn : st.turn;
    var cur = st.players[actor];

    var chips = st.players.map(function (p, i) {
      var isTurn = i === actor && (st.phase === 'bid' || st.phase === 'play');
      return '<div class="bp ' + (isTurn ? 'on' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[['red', 'green', 'yellow', 'blue'][i]] + ',' + CD[['red', 'green', 'yellow', 'blue'][i]] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + (i === st.buyer ? ' <em>مشتري</em>' : '') + '</div>' +
        '<div class="sc">' + AQ.ar(p.hand.length) + ' ورقة · ' + AQ.ar(st.points[i]) + ' نقطة</div></div>';
    }).join('');

    var trickHTML = '';
    if (st.trick.length) {
      trickHTML = st.trick.map(function (t) {
        var pl = st.players[t.p];
        return '<div class="tplay"><div class="tav">' + (pl.avatar ? '<img src="' + pl.avatar + '">' : AQ.esc(AQ.initial(pl.name))) + '</div>' +
          cardEl(t.c, 'on-table') + '</div>';
      }).join('');
    } else if (st.phase === 'bid') {
      trickHTML = '<div class="ctablehint">' + AQ.esc(cur.name) + ' بيفتح المزاد — صن ولا حكم؟</div>';
    } else if (st.phase === 'play') {
      trickHTML = '<div class="ctablehint">' + (st.lastTrick
        ? AQ.esc(st.players[st.lastTrick.winner].name) + ' خد اللفة (' + AQ.ar(st.lastTrick.pts) + ' نقطة)'
        : 'يلا نبدأ — ' + AQ.esc(st.players[st.leader].name) + ' يفتح') + '</div>';
    }

    var trumpBadge = st.contract == null
      ? '<div class="trumpbadge muted">لسه مفيش شراء</div>'
      : (st.contract === 'san'
        ? '<div class="trumpbadge"><span>★</span> صن — بلا حكم</div>'
        : '<div class="trumpbadge"><span class="' + (st.trump === 1 || st.trump === 2 ? 'red' : '') + '">' + SUITS[st.trump] + '</span> حكم ' + SUIT_NAMES[st.trump] + '</div>');

    var bidBar = '';
    if (st.phase === 'bid') {
      bidBar = '<div class="bidbar">' +
        '<div class="blbl">' + AQ.esc(cur.name) + (cur.gender === 'f' ? ' تختار' : ' يختار') + ' — ' +
          'الشرية ' + SUITS[st.share.s] + RANKS[st.share.r] + '</div>' +
        '<div class="bids">' + SUITS.map(function (s, i) {
          return '<button class="btn bidbtn" data-act="bid" data-choice="hokm" data-suit="' + i + '"><span class="' + (i === 1 || i === 2 ? 'red' : '') + '">' + s + '</span> حكم ' + SUIT_NAMES[i] + '</button>';
        }).join('') + '</div>' +
        '<div class="bidrow">' +
          '<button class="btn primary" data-act="bid" data-choice="san">صن — بلا حكم</button>' +
          '<button class="btn ghost" data-act="bid" data-choice="pass">بس</button>' +
        '</div>' +
      '</div>';
    }

    var mineC = (S.mode !== 'online') || (S.online && !S.online.spectator && actor === AQ.myIdx());
    var hand = mineC ? cur.hand.map(function (c, i) {
      var ok = st.phase === 'play' ? CB.legal(st, i) : true;
      var cls = st.phase === 'play' ? (ok ? 'playable' : 'dim') : 'static';
      return cardEl(c, cls, 'data-card="' + i + '"');
    }).join('') : cur.hand.map(function () { return backEl(''); }).join('');

    var hint = st.phase === 'bid' ? 'المزاد شغال — صن ولا حكم'
      : st.phase === 'play' ? (st.trick.length ? 'عليك تلعب من نفس اللون لو معاك' : 'اللي كسب اللفة يفتح اللي بعدها')
        : 'الجولة خلصت';

    var myProj = (st.projects[actor] || []).filter(function (p) {
      return st.bestProject && st.bestProject.player === actor && st.bestProject.kind === p.kind;
    });

    return '<div class="screen bscreen cardscreen">' +
      '<div class="bhead">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div class="roundtag">جولة ' + AQ.ar(st.round) + ' · لحد ' + AQ.ar(st.target) + ' نقطة</div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" style="padding:5px 10px 5px 7px"><span class="coin" style="width:18px;height:18px;font-size:9px">£</span><b style="font-size:12px">' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="bplayers">' + chips + '</div>' +
      '<div class="table cards-table">' +
        '<div class="tcup c-tl">' + AQ.cupSVG('coffee') + '</div>' +
        '<div class="tcup c-br">' + AQ.cupSVG('tea') + '</div>' +
        '<div class="ctabletop">' + trumpBadge + teamScoreHTML(st) + '</div>' +
        (st.phase === 'bid' && st.share ? '<div class="sharerow"><span class="dlbl">الشرية</span>' + cardEl(st.share, 'mini-share') + '</div>' : '') +
        '<div class="trickwrap">' + trickHTML + '</div>' +
        '<div class="ctablefoot">' +
          '<span class="rchip">لفة ' + AQ.ar(Math.min(8, st.tricksWon.reduce(function (a, b) { return a + b; }, 0) + 1)) + ' من ٨</span>' +
          (st.lastTrick ? '<span class="rchip">آخر لفة: ' + AQ.esc(st.players[st.lastTrick.winner].name) + ' (' + AQ.ar(st.lastTrick.pts) + ')</span>' : '') +
          (st.baloot != null ? '<span class="rchip gold">بلوت لـ' + AQ.esc(st.players[st.baloot].name) + '</span>' : '') +
          (myProj.length ? '<span class="rchip gold">' + AQ.esc(myProj[0].kind) + '</span>' : '') +
        '</div>' +
      '</div>' +
      bidBar +
      ((st.phase === 'play' || st.phase === 'bid') ? '<div class="handbar">' +
        '<div class="hlabel">ورق ' + AQ.esc(cur.name) + ' <span>' + AQ.ar(cur.hand.length) + '</span></div>' +
        '<div class="chand">' + hand + '</div>' +
      '</div>' : '') +
      '<div class="rules-strip" style="margin-top:8px">' +
        '<span class="rchip">' + hint + '</span>' +
        '<span class="rchip">A=١١ · ١٠=١٠ · K=٤ · Q=٣ · J=٢</span>' +
      '</div>' +
      '<div class="toast"></div>' +
      (S.shuffling ? AQ.shuffleOverlay('cards', 32, 'بنعكش الكوتشينة…') : '') +
      (st.phase === 'round-over' && !S.win ? CB.roundMarkup() : '') +
      (st.phase === 'over' ? CB.winMarkup() : '') +
    '</div>';
  };

  CB.roundMarkup = function () {
    var st = S.game, r = st.roundResult;
    if (!r) return '';
    var buyer = st.players[r.buyer];
    var rows = [0, 1].map(function (t) {
      var isB = t === buyer.team;
      return '<div class="rk"><span class="pos">' + (isB ? 'مشتري' : 'خصم') + '</span>' +
        '<b>' + (t === 0 ? 'إحنا' : 'هما') + '</b>' +
        '<small>أبناط ' + AQ.ar(isB ? r.bp : r.op) +
        (r.projTeam === t ? ' · ' + r.projKind + ' ' + AQ.ar(r.projVal) : '') +
        (r.balootTeam === t ? ' · بلوت ٢' : '') +
        ' · النقاط +' + AQ.ar(r.add[t]) + ' · المجموع ' + AQ.ar(st.teams[t].score) + '</small></div>';
    }).join('');
    return '<div class="winwrap"><div class="win-card">' +
      '<h2>' + (r.ok ? 'المشتري كسب الشرط' : 'خسران! الخصم خد الجولة') + '</h2>' +
      '<p>' + AQ.esc(buyer.name) + ' اشترى ' + (r.contract === 'san' ? 'صن' : 'حكم ' + SUIT_NAMES[st.trump]) +
      ' · محتاج ' + AQ.ar(r.need) + ' أبناط وجاب ' + AQ.ar(r.buyerRaw) + '</p>' +
      '<div class="rank">' + rows + '</div>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="cards-next">الجولة الجاية</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  CB.winMarkup = function () {
    var st = S.game;
    var t = st.winTeam;
    var names = st.players.filter(function (p) { return p.team === t; }).map(function (p) { return p.name; }).join(' و ');
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,#f7d47a,#a4761a)">🏆</div>' +
      '<h2>فريق ' + AQ.esc(names) + ' كسب القعدة!</h2>' +
      '<p>' + AQ.ar(st.teams[t].score) + ' نقطة مقابل ' + AQ.ar(st.teams[1 - t].score) + '</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="cards-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  CB.start = function () {
    S.activeGame = 'cards';
    S.mode = 'local';
    S.game = CB.createGame(S.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng });
    S.win = null;
    S.view = 'board';
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(CB._shufT);
    CB._shufT = setTimeout(function () {
      S.shuffling = false;
      AQ.render();
      AQ.sfx('ui');
    }, 1700);
  };

  CB.onCard = function (i) {
    var st = S.game;
    if (!st || st.phase !== 'play') return;
    if (!CB.legal(st, i)) { AQ.toast('لازم تلعب من نفس اللون'); return; }
    var res = CB.playCard(st, i);
    if (!res) return;
    AQ.sfx('step');
    AQ.render();
    if (res.type === 'trick') { /* اللفة باينة في الطاولة نفسها */ }
    if (res.type === 'round') {
      var r = st.roundResult;
      AQ.sfx(st.winner != null ? 'win' : 'cheer');
      if (st.winner != null) { S.win = { team: st.winTeam }; AQ.render(); return; }
      AQ.render();
      AQ.toast(r.ok ? 'المشتري كسب الشرط' : 'خسران!');
    }
  };

  CB.doBid = function (choice, suit) {
    var st = S.game;
    if (!st || st.phase !== 'bid') return;
    var res = CB.bid(st, choice, suit == null ? null : +suit);
    AQ.sfx('ui');
    if (!res) return;
    if (res.type === 'redeal') {
      var fresh = CB.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng, dealer: st.dealer });
      fresh.teams = st.teams; fresh.round = st.round;
      Object.keys(fresh).forEach(function (k) { st[k] = fresh[k]; });
      AQ.render();
      AQ.toast('محدش اشترى — توزيع جديد');
      return;
    }
    AQ.render();
    if (res.type === 'bid') {
      AQ.toast(AQ.esc(st.players[res.player].name) + ' ' + (res.contract === 'san' ? 'قال صن' : 'حكم ' + SUIT_NAMES[res.suit]));
      if (res.best) AQ.toast('مشروع ' + res.best.kind + ' لـ' + AQ.esc(st.players[res.best.player].name));
    }
  };

  CB.nextRound = function () {
    var st = S.game;
    S.win = null;
    CB.newRound(st, S.rng);
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(CB._shufT);
    CB._shufT = setTimeout(function () {
      S.shuffling = false;
      AQ.render();
      AQ.toast('جولة ' + AQ.ar(st.round) + ' — يلا');
      AQ.sfx('ui');
    }, 1700);
  };

  CB.again = function () { S.win = null; CB.start(); };
})();
