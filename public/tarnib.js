/* عالقهوة — كوتشينة: طرنيب مصراوي (٤ لاعبين، فريقين، ٥٢ ورقة، ١٣ لمّة، مزايدة ٧-١٣، لحد ٣١ نقطة) */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;
  var T = window.Tarnib = {};

  /* ================= المحرك ================= */
  var RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']; // الأضعف → الأقوى
  var SUITS = ['♣', '♦', '♥', '♠'];                 // ترتيب المزايدة: سباتي < ديناري < كبة < بستوني
  var SUIT_NAMES = ['سباتي', 'ديناري', 'كبة', 'بستوني'];
  var BID_RANK = { 0: 0, 1: 1, 2: 2, 3: 3 };        // قوة النقش في المزايدة
  var SAN = 4;                                      // الصن أقوى من الكل
  T.SUITS = SUITS; T.SUIT_NAMES = SUIT_NAMES; T.SAN = SAN;

  function freshDeck() {
    var d = [];
    for (var s = 0; s < 4; s++) for (var r = 0; r < 13; r++) d.push({ s: s, r: r });
    return d;
  }
  function shuffle(a, rng) {
    rng = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function sortHand(h, trump) {
    h.sort(function (a, b) {
      var at = (trump != null && a.s === trump) ? 1 : 0, bt = (trump != null && b.s === trump) ? 1 : 0;
      if (at !== bt) return bt - at;
      if (a.s !== b.s) return a.s - b.s;
      return b.r - a.r;
    });
    return h;
  }
  function handPoints(h) {   // دقّاق: A=4 K=3 Q=2 J=1
    return h.reduce(function (s, c) { return s + (c.r === 12 ? 4 : c.r === 11 ? 3 : c.r === 10 ? 2 : c.r === 9 ? 1 : 0); }, 0);
  }
  T.handPoints = handPoints;

  T.createGame = function (players, opts) {
    opts = opts || {};
    var st = {
      game: 'tarnib',
      players: players.map(function (p, i) {
        return { name: p.name, avatar: p.avatar, gender: p.gender, team: i % 2, hand: [] };
      }),
      teams: [{ score: 0 }, { score: 0 }],
      dealer: opts.dealer || 0,
      phase: 'bid', bid: null, trump: null, declarer: null,
      bidTurn: 0, bidsMade: 0,
      trick: [], leader: 0, turn: 0,
      tricksWon: [0, 0, 0, 0],
      round: 1, target: 31, outOfCall: [false, false, false, false],
      roundResult: null, winner: null, winTeam: null, lastTrick: null, log: []
    };
    deal(st, opts.rng);
    return st;
  };

  function deal(st, rng) {
    var deck = shuffle(freshDeck(), rng);
    st.players.forEach(function (p, i) {
      p.hand = deck.slice(i * 13, i * 13 + 13);
      sortHand(p.hand, null);
      // خارج الطلب: ٩ ورقات أو أكتر من نقش واحد
      var counts = [0, 0, 0, 0];
      p.hand.forEach(function (c) { counts[c.s]++; });
      st.outOfCall[i] = counts.some(function (n) { return n >= 9; });
    });
    st.bidTurn = (st.dealer + 1) % 4;
    st.turn = st.bidTurn;
    st.leader = st.bidTurn;
  }

  /* أعلى طلب مسموح: الرقم نفسه بنقش أقوى، أو رقم أعلى */
  T.canBid = function (st, num, suit) {
    if (num < 7 || num > 13) return false;
    if (!st.bid) return true;
    if (num > st.bid.num) return true;
    if (num === st.bid.num && suit > st.bid.suit) return true;
    return false;
  };

  T.bid = function (st, num, suit) {
    if (st.phase !== 'bid') return null;
    var pi = st.bidTurn;
    if (num == null) {                       // باص
      st.log.push(st.players[pi].name + ' باص');
      st.bidTurn = nextBidder(st, pi);
      if (st.bidTurn == null) {
        if (!st.bid) { st.log.push('محدش طلب — توزيع تاني'); return { type: 'redeal' }; }
        return startPlay(st);
      }
      if (st.bid && st.bidTurn === st.bid.player) return startPlay(st);
      return { type: 'pass', player: pi };
    }
    if (!T.canBid(st, num, suit)) return null;
    st.bid = { player: pi, num: num, suit: suit };
    st.log.push(st.players[pi].name + ' طلب ' + num + ' ' + (suit === SAN ? 'صن' : SUIT_NAMES[suit]));
    st.bidTurn = nextBidder(st, pi);
    if (st.bidTurn == null || st.bidTurn === pi) return startPlay(st);
    return { type: 'bid', player: pi, num: num, suit: suit };
  };

  function nextBidder(st, from) {
    for (var k = 1; k <= 4; k++) {
      var i = (from + k) % 4;
      if (i === from) return from;
      if (st.outOfCall[i]) continue;
      return i;
    }
    return from;
  }

  function startPlay(st) {
    st.trump = st.bid.suit === SAN ? null : st.bid.suit;
    st.declarer = st.bid.player;
    st.phase = 'play';
    st.turn = st.declarer;
    st.leader = st.declarer;
    st.trick = [];
    st.players.forEach(function (p) { sortHand(p.hand, st.trump); });
    return { type: 'play', declarer: st.declarer };
  }

  T.legal = function (st, ci) {
    var p = st.players[st.turn], c = p.hand[ci];
    if (!c) return false;
    if (!st.trick.length) return true;
    var led = st.trick[0].c.s;
    if (c.s === led) return true;
    return !p.hand.some(function (x) { return x.s === led; });
  };

  function trickWinner(st) {
    var led = st.trick[0].c.s, best = st.trick[0];
    st.trick.forEach(function (t) {
      var tT = st.trump != null && t.c.s === st.trump;
      var bT = st.trump != null && best.c.s === st.trump;
      if (tT && !bT) { best = t; return; }
      if (tT && bT) { if (t.c.r > best.c.r) best = t; return; }
      if (!bT && t.c.s === led && best.c.s === led && t.c.r > best.c.r) best = t;
    });
    return best.p;
  }
  T.trickWinner = trickWinner;

  T.playCard = function (st, ci) {
    if (st.phase !== 'play') return null;
    if (!T.legal(st, ci)) return null;
    var p = st.players[st.turn];
    var c = p.hand.splice(ci, 1)[0];
    st.trick.push({ p: st.turn, c: c });
    if (st.trick.length < 4) {
      st.turn = (st.turn + 1) % 4;
      return { type: 'card', player: st.trick[st.trick.length - 1].p };
    }
    var w = trickWinner(st);
    st.tricksWon[w]++;
    st.lastTrick = { winner: w, cards: st.trick.slice() };
    st.trick = [];
    st.turn = w;
    st.leader = w;
    var done = st.players.every(function (pp) { return pp.hand.length === 0; });
    if (done) return { type: 'round', winner: w, closed: endRound(st) };
    return { type: 'trick', winner: w };
  };

  function teamTricks(st, team) {
    return st.tricksWon.reduce(function (s, v, i) { return s + (i % 2 === team ? v : 0); }, 0);
  }
  T.teamTricks = teamTricks;

  function endRound(st) {
    var dt = st.players[st.declarer].team, ot = 1 - dt;
    var made = teamTricks(st, dt), opp = teamTricks(st, ot);
    var bidNum = st.bid.num;
    var ok = made >= bidNum;
    var add = [0, 0];
    if (ok) {
      add[dt] = (bidNum === 13) ? 26 : (made === 13 ? 16 : made);
    } else {
      add[dt] = -(bidNum === 13 ? 16 : bidNum);
      add[ot] = opp;
    }
    st.teams[0].score += add[0];
    st.teams[1].score += add[1];
    st.roundResult = {
      declarer: st.declarer, bid: bidNum, trump: st.bid.suit, ok: ok,
      made: made, opp: opp, add: add
    };
    st.phase = 'round-over';
    var w = st.teams[0].score >= st.target ? 0 : (st.teams[1].score >= st.target ? 1 : null);
    if (w != null) { st.winner = w; st.winTeam = w; st.phase = 'over'; }
    return st.roundResult;
  }
  T.endRound = endRound;

  T.newRound = function (st, rng) {
    var keep = { teams: [{ score: st.teams[0].score }, { score: st.teams[1].score }], round: st.round + 1, dealer: (st.dealer + 1) % 4 };
    var fresh = T.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: rng, dealer: keep.dealer });
    fresh.teams = keep.teams; fresh.round = keep.round;
    Object.keys(fresh).forEach(function (k) { st[k] = fresh[k]; });
    return st;
  };

  /* ================= العرض ================= */
  function cardEl(c, cls, attrs) {
    var red = (c.s === 1 || c.s === 2) ? ' red' : '';
    return '<div class="cc' + red + ' ' + (cls || '') + '" ' + (attrs || '') + '>' +
      '<span class="cr">' + RANKS[c.r] + '</span><span class="cs">' + SUITS[c.s] + '</span>' +
      '<span class="cbig">' + SUITS[c.s] + '</span></div>';
  }

  function teamScoreHTML(st) {
    var dt = st.declarer != null ? st.players[st.declarer].team : null;
    return '<div class="tscore">' +
      '<div class="ts ' + (dt === 0 ? 'buying' : '') + '"><span class="tlbl">إحنا</span><b>' + AQ.ar(st.teams[0].score) + '</b></div>' +
      '<div class="tsep">·</div>' +
      '<div class="ts ' + (dt === 1 ? 'buying' : '') + '"><span class="tlbl">هما</span><b>' + AQ.ar(st.teams[1].score) + '</b></div>' +
      '</div>';
  }

  T.view = function () {
    var st = S.game;
    if (!st) return AQ.viewHome();
    var actor = st.phase === 'bid' ? st.bidTurn : st.turn;
    var cur = st.players[actor];

    var chips = st.players.map(function (p, i) {
      var isTurn = i === actor && (st.phase === 'bid' || st.phase === 'play');
      return '<div class="bp ' + (isTurn ? 'on' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[['red', 'green', 'yellow', 'blue'][i]] + ',' + CD[['red', 'green', 'yellow', 'blue'][i]] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + (i === st.declarer ? ' <em>طالب</em>' : '') + '</div>' +
        '<div class="sc">' + AQ.ar(p.hand.length) + ' ورقة · ' + AQ.ar(st.tricksWon[i]) + ' لمة</div></div>';
    }).join('');

    var trickHTML = '';
    if (st.trick.length) {
      trickHTML = st.trick.map(function (t) {
        var pl = st.players[t.p];
        return '<div class="tplay"><div class="tav">' + (pl.avatar ? '<img src="' + pl.avatar + '">' : AQ.esc(AQ.initial(pl.name))) + '</div>' +
          cardEl(t.c, 'on-table') + '</div>';
      }).join('');
    } else if (st.phase === 'bid') {
      trickHTML = '<div class="ctablehint">' + AQ.esc(cur.name) + ' بيطلب — كام لمة وعلى أنهي نقش؟</div>';
    } else if (st.phase === 'play') {
      trickHTML = '<div class="ctablehint">' + (st.lastTrick
        ? AQ.esc(st.players[st.lastTrick.winner].name) + ' خد اللمة'
        : 'يلا نبدأ — ' + AQ.esc(st.players[st.leader].name) + ' يفتح') + '</div>';
    }

    var badge = st.bid == null
      ? '<div class="trumpbadge muted">لسه مفيش طلب</div>'
      : (st.bid.suit === SAN
        ? '<div class="trumpbadge"><span>★</span> صن — بلا حكم</div>'
        : '<div class="trumpbadge"><span class="' + (st.bid.suit === 1 || st.bid.suit === 2 ? 'red' : '') + '">' + SUITS[st.bid.suit] + '</span> حكم ' + SUIT_NAMES[st.bid.suit] + ' · ' + AQ.ar(st.bid.num) + ' لمة</div>');

    var bidBar = '';
    if (st.phase === 'bid') {
      var nums = [7, 8, 9, 10, 11, 12, 13];
      bidBar = '<div class="bidbar">' +
        '<div class="blbl">' + AQ.esc(cur.name) + ' بيطلب' +
          (st.bid ? ' — أعلى طلب دلوقتي ' + AQ.ar(st.bid.num) + ' ' + (st.bid.suit === SAN ? 'صن' : SUIT_NAMES[st.bid.suit]) : '') + '</div>' +
        '<div class="numrow">' + nums.map(function (n) {
          return '<button class="numchip ' + (S.bidNum === n ? 'on' : '') + '" data-act="t-num" data-num="' + n + '">' + AQ.ar(n) + '</button>';
        }).join('') + '</div>' +
        '<div class="bids">' + SUITS.map(function (s, i) {
          return '<button class="btn bidbtn" data-act="t-bid" data-suit="' + i + '"><span class="' + (i === 1 || i === 2 ? 'red' : '') + '">' + s + '</span> ' + SUIT_NAMES[i] + '</button>';
        }).join('') + '</div>' +
        '<div class="bidrow">' +
          '<button class="btn primary" data-act="t-bid" data-suit="' + SAN + '">صن — بلا حكم</button>' +
          '<button class="btn ghost" data-act="t-pass">باص</button>' +
        '</div>' +
      '</div>';
    }

    var hand = cur.hand.map(function (c, i) {
      if (!c) return '<div class="cc back"><span class="cb"></span></div>';
      var ok = st.phase === 'play' ? T.legal(st, i) : true;
      var cls = st.phase === 'play' ? (ok ? 'playable' : 'dim') : 'static';
      return cardEl(c, cls, 'data-tcard="' + i + '"');
    }).join('');

    var hint = st.phase === 'bid' ? 'اختار الرقم والنقش — أو باص'
      : st.phase === 'play' ? (st.trick.length ? 'لو معاك من النقش العبي بيه' : 'اللي كسب اللمة يفتح اللي بعدها')
        : 'الجولة خلصت';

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
        '<div class="tcup c-tl">' + AQ.cupSVG('tea') + '</div>' +
        '<div class="tcup c-br">' + AQ.cupSVG('coffee') + '</div>' +
        '<div class="ctabletop">' + badge + teamScoreHTML(st) + '</div>' +
        '<div class="trickwrap">' + trickHTML + '</div>' +
        '<div class="ctablefoot">' +
          '<span class="rchip">لمة ' + AQ.ar(Math.min(13, st.tricksWon.reduce(function (a, b) { return a + b; }, 0) + 1)) + ' من ١٣</span>' +
          (st.lastTrick ? '<span class="rchip">آخر لمة: ' + AQ.esc(st.players[st.lastTrick.winner].name) + '</span>' : '') +
          (st.outOfCall[actor] && st.phase === 'bid' ? '<span class="rchip gold">خارج الطلب</span>' : '') +
        '</div>' +
      '</div>' +
      bidBar +
      ((st.phase === 'play' || st.phase === 'bid') ? '<div class="handbar">' +
        '<div class="hlabel">ورق ' + AQ.esc(cur.name) + ' <span>' + AQ.ar(cur.hand.length) + '</span></div>' +
        '<div class="chand">' + hand + '</div>' +
      '</div>' : '') +
      '<div class="rules-strip" style="margin-top:8px">' +
        '<span class="rchip">' + hint + '</span>' +
        '<span class="rchip">A أعلى ورقة · الحكم بيغلب</span>' +
      '</div>' +
      '<div class="toast"></div>' +
      (S.shuffling ? AQ.shuffleOverlay('cards', 32, 'بنعكش الكوتشينة…') : '') +
      (st.phase === 'round-over' && !S.win ? T.roundMarkup() : '') +
      (st.phase === 'over' ? T.winMarkup() : '') +
    '</div>';
  };

  T.roundMarkup = function () {
    var st = S.game, r = st.roundResult;
    if (!r) return '';
    var d = st.players[r.declarer];
    return '<div class="winwrap"><div class="win-card">' +
      '<h2>' + (r.ok ? 'الطلب نجح' : 'الطلب فشل — خصم') + '</h2>' +
      '<p>' + AQ.esc(d.name) + ' طلب ' + AQ.ar(r.bid) + ' ' + (r.trump === SAN ? 'صن' : SUIT_NAMES[r.trump]) +
        ' · فريقهم خد ' + AQ.ar(r.made) + ' لمة والخصم ' + AQ.ar(r.opp) + '</p>' +
      '<div class="rank">' + [0, 1].map(function (t) {
        return '<div class="rk"><span class="pos">' + (t === d.team ? 'طالب' : 'خصم') + '</span>' +
          '<b>' + (t === 0 ? 'إحنا' : 'هما') + '</b><small>النقاط +' + AQ.ar(r.add[t]) + ' · المجموع ' + AQ.ar(st.teams[t].score) + '</small></div>';
      }).join('') + '</div>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="t-next">الجولة الجاية</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  T.winMarkup = function () {
    var st = S.game, t = st.winTeam;
    var names = st.players.filter(function (p) { return p.team === t; }).map(function (p) { return p.name; }).join(' و ');
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,#f7d47a,#a4761a)">🏆</div>' +
      '<h2>فريق ' + AQ.esc(names) + ' كسب القعدة!</h2>' +
      '<p>' + AQ.ar(st.teams[t].score) + ' نقطة مقابل ' + AQ.ar(st.teams[1 - t].score) + '</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="t-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  T.start = function () {
    S.activeGame = 'tarnib';
    S.mode = 'local';
    S.bidNum = 7;
    S.game = T.createGame(S.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng });
    S.win = null;
    S.view = 'board';
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(T._shufT);
    T._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.sfx('ui'); }, 1700);
  };

  T.onCard = function (i) {
    var st = S.game;
    if (!st || st.phase !== 'play') return;
    if (!T.legal(st, i)) { AQ.toast('لازم تلعب من النقش لو معاك'); return; }
    var res = T.playCard(st, i);
    if (!res) return;
    AQ.sfx('step');
    AQ.render();
    if (res.type === 'round') {
      AQ.sfx(st.winner != null ? 'win' : 'cheer');
      if (st.winner != null) { S.win = { team: st.winTeam }; AQ.render(); return; }
      AQ.render();
      AQ.toast(st.roundResult.ok ? 'الطلب نجح' : 'الطلب فشل');
    } else if (res.type === 'trick') {
      if (st.tricksWon[res.winner] % 3 === 0) AQ.toast(AQ.say(AQ.PRAISE, st.players[res.winner].gender));
    }
  };

  T.setNum = function (n) { S.bidNum = n; AQ.sfx('ui'); AQ.render(); };

  T.doBid = function (suit) {
    var st = S.game;
    if (!st || st.phase !== 'bid') return;
    var num = S.bidNum || 7;
    if (!T.canBid(st, num, +suit)) { AQ.toast('الطلب لازم يبقى أعلى من اللي قبله'); return; }
    var res = T.bid(st, num, +suit);
    AQ.sfx('ui');
    if (!res) return;
    if (res.type === 'redeal') {
      var fresh = T.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng, dealer: st.dealer });
      fresh.teams = st.teams; fresh.round = st.round;
      Object.keys(fresh).forEach(function (k) { st[k] = fresh[k]; });
      AQ.render();
      AQ.toast('محدش طلب — توزيع جديد');
      return;
    }
    AQ.render();
    if (res.type === 'bid') AQ.toast(AQ.esc(st.players[res.player].name) + ' طلب ' + AQ.ar(res.num) + ' ' + (res.suit === SAN ? 'صن' : SUIT_NAMES[res.suit]));
    if (res.type === 'play') AQ.toast('يلا نلعب — ' + AQ.esc(st.players[st.declarer].name) + ' يفتح');
  };

  T.doPass = function () {
    var st = S.game;
    if (!st || st.phase !== 'bid') return;
    var res = T.bid(st, null);
    AQ.sfx('ui');
    if (!res) return;
    if (res.type === 'redeal') {
      var fresh = T.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng, dealer: st.dealer });
      fresh.teams = st.teams; fresh.round = st.round;
      Object.keys(fresh).forEach(function (k) { st[k] = fresh[k]; });
      AQ.render();
      AQ.toast('محدش طلب — توزيع جديد');
      return;
    }
    AQ.render();
    if (res.type === 'play') AQ.toast('يلا نلعب — ' + AQ.esc(st.players[st.declarer].name) + ' يفتح');
  };

  T.nextRound = function () {
    var st = S.game;
    S.win = null;
    T.newRound(st, S.rng);
    S.bidNum = 7;
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(T._shufT);
    T._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.toast('جولة ' + AQ.ar(st.round) + ' — يلا'); AQ.sfx('ui'); }, 1700);
  };

  T.again = function () { S.win = null; T.start(); };
})();
