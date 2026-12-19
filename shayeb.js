/* عالقهوة — كوتشينة: الشايب (٤٩ ورقة، الأزواج، اسحب من اللي قبلك، اللي يفضل معاه الشايب يخسر) */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;
  var SH = window.Shayeb = {};

  var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['♣', '♦', '♥', '♠'];
  var SUIT_NAMES = ['سباتي', 'ديناري', 'كبة', 'بستوني'];
  var SHAYEB_SUIT = 2;      // شايب الكبة هو اللي بيفضل بلا زوج
  SH.SUITS = SUITS;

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
  function sortHand(h) { h.sort(function (a, b) { if (a.s !== b.s) return a.s - b.s; return a.r - b.r; }); return h; }
  function isShayeb(c) { return c.r === 12 && c.s === SHAYEB_SUIT; }
  SH.isShayeb = isShayeb;

  SH.createGame = function (players, opts) {
    opts = opts || {};
    var st = {
      game: 'shayeb',
      players: players.map(function (p, i) {
        return { name: p.name, avatar: p.avatar, gender: p.gender, hand: [], out: false, place: null };
      }),
      totals: [0, 0, 0, 0],
      dealer: opts.dealer || 0,
      phase: 'draw', turn: 0, round: 1, target: 5,
      roundResult: null, winner: null, loser: null, lastDraw: null, log: [],
      outCount: 0, lastPairs: [0, 0, 0, 0]
    };
    dealRound(st, opts.rng);
    return st;
  };

  function dropPairs(st, pi) {
    var p = st.players[pi];
    var byRank = {};
    p.hand.forEach(function (c) { (byRank[c.r] = byRank[c.r] || []).push(c); });
    var removed = 0;
    Object.keys(byRank).forEach(function (r) {
      var list = byRank[r];
      while (list.length >= 2) {
        var a = list.pop(), b = list.pop();
        p.hand = p.hand.filter(function (c) { return c !== a && c !== b; });
        removed += 2;
      }
    });
    return removed;
  }

  function dealRound(st, rng) {
    var deck = shuffle(freshDeck(), rng).filter(function (c) { return !isShayeb(c) ? !(c.r === 12) : true; });
    // نشيل ٣ شياب ونسيب شايب الكبة
    deck = shuffle(freshDeck(), rng).filter(function (c) { return !(c.r === 12 && c.s !== SHAYEB_SUIT); });
    st.players.forEach(function (p) { p.hand = []; p.out = false; p.place = null; });
    var start = (st.dealer + 1) % 4;                 // اللي بعد الموزع بياخد ١٣
    for (var i = 0; i < deck.length; i++) {
      var pi = (start + i) % 4;
      st.players[pi].hand.push(deck[i]);
    }
    st.players.forEach(function (p, i) {
      sortHand(p.hand);
      st.lastPairs[i] = dropPairs(st, i);
      if (!p.hand.length) { p.out = true; st.outCount++; p.place = st.outCount; }
    });
    st.turn = start;
    st.phase = 'draw';
    st.roundResult = null;
    st.loser = null;
    advance(st);
  }

  function activePlayers(st) { return st.players.filter(function (p) { return !p.out; }); }

  /* اللي قبلك في الدور وما زال معاه ورق */
  SH.sourceOf = function (st, pi) {
    for (var k = 1; k <= 4; k++) {
      var j = (pi - k + 8) % 4;
      if (j === pi) break;
      if (!st.players[j].out && st.players[j].hand.length) return j;
    }
    return null;
  };

  function advance(st) {
    if (activePlayers(st).length <= 1) return endRound(st);
    var guard = 0;
    while (st.players[st.turn].out && guard++ < 8) st.turn = (st.turn + 1) % 4;
    if (SH.sourceOf(st, st.turn) == null) {
      // مفيش حد تسحب منه — الدور يعدي
      st.turn = (st.turn + 1) % 4;
    }
    st.phase = 'draw';
    return { type: 'turn', turn: st.turn };
  }

  SH.draw = function (st, idx) {
    if (st.phase !== 'draw') return null;
    var src = SH.sourceOf(st, st.turn);
    if (src == null) return null;
    var from = st.players[src];
    if (!from.hand.length) return null;
    if (idx == null || idx < 0 || idx >= from.hand.length) idx = Math.floor(Math.random() * from.hand.length);
    var card = from.hand.splice(idx, 1)[0];
    var me = st.players[st.turn];
    me.hand.push(card);
    sortHand(me.hand);
    st.lastDraw = { from: src, to: st.turn, card: card };

    // خروج اللي سحبت منه لو إيده فضيت
    if (!from.hand.length && !from.out) { from.out = true; st.outCount++; from.place = st.outCount; }

    // الأزواج بتنزل لوحدها
    var removed = dropPairs(st, st.turn);
    st.lastPairs[st.turn] = removed;
    if (!me.hand.length && !me.out) { me.out = true; st.outCount++; me.place = st.outCount; }

    if (activePlayers(st).length <= 1) return { type: 'round', closed: endRound(st) };

    st.turn = (st.turn + 1) % 4;
    advance(st);
    return { type: 'draw', card: card, from: src, pairs: removed };
  };

  function endRound(st) {
    var rest = activePlayers(st);
    var loser = rest.length ? rest[0] : null;
    var places = [];
    st.players.forEach(function (p, i) {
      if (p.out) places.push({ i: i, place: p.place });
    });
    if (loser) { loser.place = 4; }
    var add = [0, 0, 0, 0];
    var pts = [300, 150, 75, 25];
    st.players.forEach(function (p, i) {
      var place = p.place || 4;
      add[i] = pts[place - 1] || 25;
    });
    add.forEach(function (v, i) { st.totals[i] += v; });
    st.loser = loser ? st.players.indexOf(loser) : null;
    st.roundResult = { add: add, loser: st.loser, places: st.players.map(function (p) { return p.place; }) };
    st.phase = 'round-over';
    if (st.round >= st.target) {
      var best = 0;
      st.totals.forEach(function (v, i) { if (v > st.totals[best]) best = i; });
      st.winner = best;
      st.phase = 'over';
    }
    return st.roundResult;
  }
  SH.endRound = endRound;

  SH.newRound = function (st, rng) {
    var keep = { totals: st.totals.slice(), round: st.round + 1, dealer: (st.dealer + 1) % 4 };
    var fresh = SH.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: rng, dealer: keep.dealer });
    fresh.totals = keep.totals; fresh.round = keep.round;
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
  function backEl(cls, attrs) { return '<div class="cc back ' + (cls || '') + '" ' + (attrs || '') + '><span class="cb"></span></div>'; }

  SH.view = function () {
    var st = S.game;
    if (!st) return AQ.viewHome();
    var cur = st.players[st.turn];
    var src = SH.sourceOf(st, st.turn);

    var chips = st.players.map(function (p, i) {
      return '<div class="bp ' + (i === st.turn ? 'on' : '') + (p.out ? ' gone' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[['red', 'green', 'yellow', 'blue'][i]] + ',' + CD[['red', 'green', 'yellow', 'blue'][i]] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + (p.out ? ' <em>خرج</em>' : '') + '</div>' +
        '<div class="sc">' + (p.out ? 'المركز ' + AQ.ar(p.place) : AQ.ar(p.hand.length) + ' ورقة') + '</div></div>';
    }).join('');

    var srcHTML = '';
    if (src != null && st.phase === 'draw') {
      var sp = st.players[src];
      srcHTML = '<div class="srcrow"><div class="srclbl">اسحب ورقة من ' + AQ.esc(sp.name) + ' (مقلوبة)</div>' +
        '<div class="srchand">' + sp.hand.map(function (c, i) {
          if (!c) return '<div class="cc back" data-scard="' + i + '"><span class="cb"></span></div>';
          return backEl('drawable', 'data-scard="' + i + '"');
        }).join('') + '</div></div>';
    } else if (st.phase === 'draw') {
      srcHTML = '<div class="ctablehint">مفيش حد تسحب منه</div>';
    }

    var hand = cur.hand.map(function (c, i) { if (!c) return '<div class="cc back"><span class="cb"></span></div>'; return cardEl(c, isShayeb(c) ? 'shayeb' : ''); }).join('');

    var hint = st.phase === 'draw' ? 'اختار ورقة من إيد اللي قبلك' : 'الجولة خلصت';

    return '<div class="screen bscreen cardscreen">' +
      '<div class="bhead">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div class="roundtag">جولة ' + AQ.ar(st.round) + ' من ' + AQ.ar(st.target) + '</div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" style="padding:5px 10px 5px 7px"><span class="coin" style="width:18px;height:18px;font-size:9px">£</span><b style="font-size:12px">' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="bplayers">' + chips + '</div>' +
      '<div class="table cards-table">' +
        '<div class="tcup c-tl">' + AQ.cupSVG('tea') + '</div>' +
        '<div class="tcup c-br">' + AQ.cupSVG('coffee') + '</div>' +
        '<div class="ctabletop"><div class="trumpbadge">الشايب: شايب الكبة ♥K</div>' +
          '<div class="tscore"><div class="ts"><span class="tlbl">دور</span><b>' + AQ.esc(cur.name) + '</b></div></div></div>' +
        '<div class="trickwrap">' + srcHTML + '</div>' +
        '<div class="ctablefoot">' +
          '<span class="rchip">' + hint + '</span>' +
          (st.lastDraw ? '<span class="rchip">' + AQ.esc(st.players[st.lastDraw.to].name) + ' سحب من ' + AQ.esc(st.players[st.lastDraw.from].name) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="handbar">' +
        '<div class="hlabel">ورق ' + AQ.esc(cur.name) + ' <span>' + AQ.ar(cur.hand.length) + '</span></div>' +
        '<div class="chand">' + hand + '</div>' +
      '</div>' +
      '<div class="rules-strip" style="margin-top:8px">' +
        '<span class="rchip">الأزواج بتنزل لوحدها · اللي يفضل معاه الشايب يخسر</span>' +
      '</div>' +
      '<div class="toast"></div>' +
      (S.shuffling ? AQ.shuffleOverlay('cards', 32, 'بنعكش الكوتشينة…') : '') +
      (st.phase === 'round-over' && !S.win ? SH.roundMarkup() : '') +
      (st.phase === 'over' ? SH.winMarkup() : '') +
    '</div>';
  };

  SH.roundMarkup = function () {
    var st = S.game, r = st.roundResult;
    if (!r) return '';
    return '<div class="winwrap"><div class="win-card">' +
      '<h2>' + (r.loser != null ? AQ.esc(st.players[r.loser].name) + ' علق معاه الشايب!' : 'الجولة خلصت') + '</h2>' +
      '<p>الأول ٣٠٠ · التاني ١٥٠ · التالت ٧٥ · صاحب الشايب ٢٥</p>' +
      '<div class="rank">' + st.players.map(function (p, i) {
        return '<div class="rk"><span class="pos">' + AQ.ar(r.places[i] || 4) + '</span>' +
          '<b>' + AQ.esc(p.name) + '</b><small>+' + AQ.ar(r.add[i]) + ' · المجموع ' + AQ.ar(st.totals[i]) + '</small></div>';
      }).join('') + '</div>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="s-next">الجولة الجاية</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  SH.winMarkup = function () {
    var st = S.game, w = st.players[st.winner];
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,#f7d47a,#a4761a)">🏆</div>' +
      '<h2>' + AQ.esc(w.name) + (w.gender === 'f' ? ' كسبت الشايب!' : ' كسب الشايب!') + '</h2>' +
      '<p>أعلى مجموع: ' + AQ.ar(st.totals[st.winner]) + ' نقطة</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="s-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  SH.start = function () {
    S.activeGame = 'shayeb';
    S.mode = 'local';
    S.game = SH.createGame(S.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng });
    S.win = null;
    S.view = 'board';
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(SH._shufT);
    SH._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.sfx('ui'); }, 1700);
  };

  SH.onDraw = function (idx) {
    var st = S.game;
    if (!st || st.phase !== 'draw') return;
    var r = SH.draw(st, idx);
    if (!r) return;
    AQ.sfx('step');
    AQ.render();
    if (r.type === 'draw') {
      if (r.pairs) AQ.toast('زوج نزل!');
    } else if (r.type === 'round') {
      AQ.sfx(st.winner != null ? 'win' : 'cheer');
      if (st.winner != null) { S.win = { winner: st.players[st.winner] }; AQ.render(); }
    }
  };

  SH.nextRound = function () {
    var st = S.game;
    S.win = null;
    SH.newRound(st, S.rng);
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(SH._shufT);
    SH._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.toast('جولة ' + AQ.ar(st.round) + ' — يلا'); AQ.sfx('ui'); }, 1700);
  };

  SH.again = function () { S.win = null; SH.start(); };
})();
