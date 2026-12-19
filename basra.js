/* عالقهوة — كوتشينة: باصرة (٤ لاعبين، صيد الورق من الترابيزة، ولد = كنس، حساب مصري) */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;
  var B = window.Basra = {};

  var RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  var SUITS = ['♣', '♦', '♥', '♠'];
  var SUIT_NAMES = ['سباتي', 'ديناري', 'كبة', 'بستوني'];
  B.SUITS = SUITS; B.SUIT_NAMES = SUIT_NAMES;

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
  function sortHand(h) { h.sort(function (a, b) { if (a.s !== b.s) return a.s - b.s; return b.r - a.r; }); return h; }
  function isJack(c) { return c.r === 10; }   // J

  B.createGame = function (players, opts) {
    opts = opts || {};
    var st = {
      game: 'basra',
      players: players.map(function (p, i) {
        return { name: p.name, avatar: p.avatar, gender: p.gender, hand: [], won: [], basras: 0 };
      }),
      scores: [0, 0, 0, 0],
      dealer: opts.dealer || 0,
      phase: 'play', turn: 0, table: [], stock: [],
      round: 1, target: 41, roundResult: null, winner: null,
      lastCapture: null, log: []
    };
    dealRound(st, opts.rng);
    return st;
  };

  function dealRound(st, rng) {
    var deck = shuffle(freshDeck(), rng);
    st.players.forEach(function (p) { p.hand = []; p.won = []; p.basras = 0; });
    var nP = st.players.length;
    for (var i = 0; i < 4 * nP; i++) st.players[i % nP].hand.push(deck[i]);
    st.players.forEach(function (p) { sortHand(p.hand); });
    // ٤ ورقات على الترابيزة — الولد مبيبدأش على الترابيزة
    st.table = [];
    var k = 4 * nP, skipped = [];
    for (; k < deck.length && st.table.length < 4; k++) {
      if (isJack(deck[k])) { skipped.push(deck[k]); continue; }
      st.table.push(deck[k]);
    }
    st.stock = deck.slice(k).concat(skipped);   // الأولاد اللي اتشالوا بيرجعوا للشدة
    st.turn = (st.dealer + 1) % st.players.length;
    st.lastCapture = null;
    st.phase = 'play';
  }

  function dealMore(st) {
    if (!st.stock.length) return false;
    st.players.forEach(function (p) {
      for (var i = 0; i < 4 && st.stock.length; i++) p.hand.push(st.stock.shift());
      sortHand(p.hand);
    });
    return true;
  }
  B.dealMore = dealMore;

  B.capturable = function (st, card) {
    if (!st.table.length) return [];
    if (isJack(card)) return st.table.slice();
    return st.table.filter(function (c) { return c.r === card.r; });
  };

  B.playCard = function (st, ci) {
    if (st.phase !== 'play') return null;
    var p = st.players[st.turn];
    var c = p.hand[ci];
    if (!c) return null;
    var taken = B.capturable(st, c);
    var res = { type: 'play', player: st.turn, card: c, taken: taken.length, basra: false };

    if (taken.length) {
      // باصرة: يلمّ الترابيزة كلها
      var swept = taken.length === st.table.length;
      st.table = st.table.filter(function (x) { return taken.indexOf(x) < 0; });
      p.won = p.won.concat(taken, [c]);
      p.hand.splice(ci, 1);
      if (swept && st.table.length === 0) { p.basras++; res.basra = true; }
      st.lastCapture = { player: st.turn, n: taken.length + 1, basra: res.basra };
      res.type = 'capture';
    } else {
      st.table.push(c);
      p.hand.splice(ci, 1);
    }

    // الدور اللي بعده — لو الترابيزة فاضية واللاعب اللي بعده مش هيلاقي حاجة يرميها عادي
    st.turn = (st.turn + 1) % st.players.length;
    var allEmpty = st.players.every(function (pp) { return pp.hand.length === 0; });
    if (allEmpty && dealMore(st)) {
      res.dealt = true;
      return res;
    }
    if (allEmpty) {
      // اللي في الترابيزة يروح لآخر واحد خد
      if (st.table.length && st.lastCapture) {
        st.players[st.lastCapture.player].won = st.players[st.lastCapture.player].won.concat(st.table);
        st.table = [];
      }
      res.closed = endRound(st);
      res.type = 'round';
    }
    return res;
  };

  function endRound(st) {
    var counts = st.players.map(function (p) { return p.won.length; });
    var best = 0;
    counts.forEach(function (n, i) { if (n > counts[best]) best = i; });
    var add = [0, 0, 0, 0];
    add[best] += 7;                                  // أكتر ورق
    st.players.forEach(function (p, i) {
      if (p.won.some(function (c) { return c.s === 1 && c.r === 5; })) add[i] += 3;   // ٧ ديناري
      if (p.won.some(function (c) { return c.s === 0 && c.r === 5; })) add[i] += 3;   // ٧ سباتي
      add[i] += p.basras;                                                             // كل باصرة نقطة
    });
    add.forEach(function (v, i) { st.scores[i] += v; });
    st.roundResult = { counts: counts, add: add, basras: st.players.map(function (p) { return p.basras; }), best: best };
    st.phase = 'round-over';
    var w = null;
    st.scores.forEach(function (v, i) { if (v >= st.target && (w == null || v > st.scores[w])) w = i; });
    if (w != null) { st.winner = w; st.phase = 'over'; }
    return st.roundResult;
  }
  B.endRound = endRound;

  B.newRound = function (st, rng) {
    var keep = { scores: st.scores.slice(), round: st.round + 1, dealer: (st.dealer + 1) % st.players.length };
    var fresh = B.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: rng, dealer: keep.dealer });
    fresh.scores = keep.scores; fresh.round = keep.round;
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

  B.view = function () {
    var st = S.game;
    if (!st) return AQ.viewHome();
    var cur = st.players[st.turn];

    var chips = st.players.map(function (p, i) {
      return '<div class="bp ' + (i === st.turn ? 'on' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[['red', 'green', 'yellow', 'blue'][i]] + ',' + CD[['red', 'green', 'yellow', 'blue'][i]] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + '</div>' +
        '<div class="sc">' + AQ.ar(p.won.length) + ' ورقة · ' + AQ.ar(st.scores[i]) + ' نقطة</div></div>';
    }).join('');

    var tableHTML = st.table.length
      ? st.table.map(function (c) { return cardEl(c, 'on-table'); }).join('')
      : '<div class="ctablehint">الترابيزة فاضية — اللي جاي يحط ورقة من غير صيد</div>';

    var hand = cur.hand.map(function (c, i) {
      if (!c) return '<div class="cc back"><span class="cb"></span></div>';
      var cap = B.capturable(st, c).length;
      var cls = cap ? 'playable' : '';
      return cardEl(c, cls, 'data-bcard="' + i + '"');
    }).join('');

    var last = st.lastCapture
      ? (st.lastCapture.basra ? 'باصرة! ' : '') + AQ.esc(st.players[st.lastCapture.player].name) + ' خد ' + AQ.ar(st.lastCapture.n)
      : null;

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
        '<div class="ctabletop"><div class="trumpbadge">باصرة · ' + AQ.ar(st.table.length) + ' ورقة على الترابيزة</div>' +
          '<div class="tscore"><div class="ts"><span class="tlbl">معاك</span><b>' + AQ.ar(cur.won.length) + '</b></div></div></div>' +
        '<div class="trickwrap">' + tableHTML + '</div>' +
        '<div class="ctablefoot">' +
          (last ? '<span class="rchip">' + last + '</span>' : '<span class="rchip">الولد بيلّم الترابيزة كلها</span>') +
          '<span class="rchip">ورق في الإيد: ' + AQ.ar(cur.hand.length) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="handbar">' +
        '<div class="hlabel">ورق ' + AQ.esc(cur.name) + ' <span>' + AQ.ar(cur.hand.length) + '</span></div>' +
        '<div class="chand">' + hand + '</div>' +
      '</div>' +
      '<div class="rules-strip" style="margin-top:8px">' +
        '<span class="rchip">دوس على ورقة تنزلها — اللي بنفس الرقم بيتصاد</span>' +
      '</div>' +
      '<div class="toast"></div>' +
      (S.shuffling ? AQ.shuffleOverlay('cards', 32, 'بنعكش الكوتشينة…') : '') +
      (st.phase === 'round-over' && !S.win ? B.roundMarkup() : '') +
      (st.phase === 'over' ? B.winMarkup() : '') +
    '</div>';
  };

  B.roundMarkup = function () {
    var st = S.game, r = st.roundResult;
    if (!r) return '';
    return '<div class="winwrap"><div class="win-card">' +
      '<h2>خلصت الجولة</h2>' +
      '<p>' + AQ.esc(st.players[r.best].name) + ' معاه أكتر ورق (' + AQ.ar(r.counts[r.best]) + ')</p>' +
      '<div class="rank">' + st.players.map(function (p, i) {
        return '<div class="rk"><span class="pos">' + AQ.ar(i + 1) + '</span>' +
          '<b>' + AQ.esc(p.name) + '</b><small>' + AQ.ar(r.counts[i]) + ' ورقة · باصرة ' + AQ.ar(r.basras[i]) +
          ' · +' + AQ.ar(r.add[i]) + ' · المجموع ' + AQ.ar(st.scores[i]) + '</small></div>';
      }).join('') + '</div>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="b-next">الجولة الجاية</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  B.winMarkup = function () {
    var st = S.game, w = st.players[st.winner];
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,#f7d47a,#a4761a)">🏆</div>' +
      '<h2>' + AQ.esc(w.name) + (w.gender === 'f' ? ' كسبت الباصرة!' : ' كسب الباصرة!') + '</h2>' +
      '<p>' + AQ.ar(st.scores[st.winner]) + ' نقطة</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="b-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  B.start = function () {
    S.activeGame = 'basra';
    S.mode = 'local';
    S.game = B.createGame(S.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng });
    S.win = null;
    S.view = 'board';
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(B._shufT);
    B._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.sfx('ui'); }, 1700);
  };

  B.onCard = function (i) {
    var st = S.game;
    if (!st || st.phase !== 'play') return;
    var res = B.playCard(st, i);
    if (!res) return;
    AQ.sfx(res.type === 'capture' ? 'capture' : 'step');
    AQ.render();
    if (res.basra) AQ.toast('باصرة! الترابيزة كلها ليك');
    else if (res.type === 'capture') AQ.toast('صاد ' + AQ.ar(res.taken) + ' ورقة');
    if (res.type === 'round') {
      AQ.sfx(st.winner != null ? 'win' : 'cheer');
      if (st.winner != null) { S.win = { winner: st.players[st.winner] }; AQ.render(); }
    }
  };

  B.nextRound = function () {
    var st = S.game;
    S.win = null;
    B.newRound(st, S.rng);
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(B._shufT);
    B._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.toast('جولة ' + AQ.ar(st.round) + ' — يلا'); AQ.sfx('ui'); }, 1700);
  };

  B.again = function () { S.win = null; B.start(); };
})();
