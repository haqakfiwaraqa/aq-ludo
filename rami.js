/* عالقهوة — كوتشينة: رامي (٤ لاعبين، سحب ورمي، مجموعات وتسلسلات، حساب النقاط) */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;
  var R = window.Rami = {};

  var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['♣', '♦', '♥', '♠'];
  var SUIT_NAMES = ['سباتي', 'ديناري', 'كبة', 'بستوني'];
  var VAL = { 'A': 11, 'J': 10, 'Q': 10, 'K': 10 };
  R.SUITS = SUITS;

  function valOf(c) { var k = RANKS[c.r]; return VAL[k] != null ? VAL[k] : (+k); }
  R.valOf = valOf;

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

  R.createGame = function (players, opts) {
    opts = opts || {};
    var st = {
      game: 'rami',
      players: players.map(function (p, i) {
        return { name: p.name, avatar: p.avatar, gender: p.gender, hand: [], melds: [] };
      }),
      totals: [0, 0, 0, 0],
      dealer: opts.dealer || 0,
      phase: 'draw', turn: 0, stock: [], discard: [],
      round: 1, target: 101, roundResult: null, winner: null, log: [], reshuffles: 0
    };
    dealRound(st, opts.rng);
    return st;
  };

  function dealRound(st, rng) {
    var deck = shuffle(freshDeck(), rng);
    st.players.forEach(function (p) { p.hand = []; p.melds = []; });
    var nR = st.players.length;
    for (var i = 0; i < 7 * nR; i++) st.players[i % nR].hand.push(deck[i]);
    st.players.forEach(function (p) { sortHand(p.hand); });
    st.stock = deck.slice(7 * nR);
    st.discard = [st.stock.pop()];
    st.turn = (st.dealer + 1) % nR;
    st.phase = 'draw';
    st.roundResult = null;
  }

  /* --- التحقق من النزول --- */
  R.meldKind = function (cards) {
    if (cards.length < 3) return null;
    var sameRank = cards.every(function (c) { return c.r === cards[0].r; });
    if (sameRank) return 'مجموعة';
    var sameSuit = cards.every(function (c) { return c.s === cards[0].s; });
    if (!sameSuit) return null;
    var rs = cards.map(function (c) { return c.r; }).sort(function (a, b) { return a - b; });
    var run = true;
    for (var i = 1; i < rs.length; i++) if (rs[i] !== rs[i - 1] + 1) run = false;
    if (run) return 'تسلسل';
    // A-2-3 أو Q-K-A
    if (rs[0] === 0 && rs[1] === 1 && rs[2] === 2) return 'تسلسل';
    return null;
  };

  R.draw = function (st, fromDiscard) {
    if (st.phase !== 'draw') return null;
    if (fromDiscard) {
      if (!st.discard.length) return null;
      st.players[st.turn].hand.push(st.discard.pop());
    } else {
      if (!st.stock.length) {
        if (st.reshuffles >= 2 || st.discard.length < 2) {   // الشدّة خلصت خلاص — نقفل الجولة
          return { type: 'round', closed: endRound(st, null) };
        }
        var top = st.discard.pop();
        st.stock = shuffle(st.discard.slice(), Math.random);
        st.discard = [top];
        st.reshuffles++;
        if (!st.stock.length) return { type: 'round', closed: endRound(st, null) };
      }
      st.players[st.turn].hand.push(st.stock.pop());
    }
    sortHand(st.players[st.turn].hand);
    st.phase = 'discard';
    return { type: 'draw', fromDiscard: !!fromDiscard };
  };

  R.meldCards = function (st, idxs) {
    if (st.phase !== 'discard') return null;
    var p = st.players[st.turn];
    var cards = idxs.map(function (i) { return p.hand[i]; });
    var kind = R.meldKind(cards);
    if (!kind) return null;
    p.melds.push({ kind: kind, cards: cards.slice() });
    p.hand = p.hand.filter(function (c, i) { return idxs.indexOf(i) < 0; });
    if (!p.hand.length) return { type: 'meld', kind: kind, n: cards.length, out: endRound(st, st.turn) };
    return { type: 'meld', kind: kind, n: cards.length };
  };

  R.discardCard = function (st, ci) {
    if (st.phase !== 'discard') return null;
    var p = st.players[st.turn];
    var c = p.hand.splice(ci, 1)[0];
    if (!c) return null;
    st.discard.push(c);
    if (!p.hand.length) return { type: 'round', closed: endRound(st, st.turn) };
    var n2 = st.players.length;
    st.turn = (st.turn + 1) % n2;
    st.phase = 'draw';
    return { type: 'discard', player: (st.turn + n2 - 1) % n2 };
  };

  function endRound(st, winnerIdx) {
    var counts = st.players.map(function (p) {
      return p.hand.reduce(function (s, c) { return s + valOf(c); }, 0);
    });
    var add = counts.slice();
    if (winnerIdx != null) add[winnerIdx] = 0;
    add.forEach(function (v, i) { st.totals[i] += v; });
    st.roundResult = { winner: winnerIdx, counts: counts, add: add };
    st.phase = 'round-over';
    var over = st.totals.some(function (v) { return v >= st.target; });
    if (over) {
      var best = 0;
      st.totals.forEach(function (v, i) { if (v < st.totals[best]) best = i; });
      st.winner = best;
      st.phase = 'over';
    }
    return st.roundResult;
  }
  R.endRound = endRound;

  R.newRound = function (st, rng) {
    var keep = { totals: st.totals.slice(), round: st.round + 1, dealer: (st.dealer + 1) % st.players.length };
    var fresh = R.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: rng, dealer: keep.dealer });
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
  function backEl(cls) { return '<div class="cc back ' + (cls || '') + '"><span class="cb"></span></div>'; }

  R.view = function () {
    var st = S.game;
    if (!st) return AQ.viewHome();
    var cur = st.players[st.turn];
    var pick = S.pick || [];

    var chips = st.players.map(function (p, i) {
      return '<div class="bp ' + (i === st.turn ? 'on' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[['red', 'green', 'yellow', 'blue'][i]] + ',' + CD[['red', 'green', 'yellow', 'blue'][i]] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + '</div>' +
        '<div class="sc">' + AQ.ar(p.hand.length) + ' ورقة · ' + AQ.ar(st.totals[i]) + ' نقطة</div></div>';
    }).join('');

    var meldsHTML = st.players.map(function (p, i) {
      if (!p.melds.length) return '';
      return '<div class="meldrow"><span class="mlbl">' + AQ.esc(p.name) + '</span>' +
        p.melds.map(function (m) {
          return '<div class="meld">' + m.cards.map(function (c) { return cardEl(c, 'mini'); }).join('') + '</div>';
        }).join('') + '</div>';
    }).join('');

    var top = st.discard[st.discard.length - 1];
    var tableHTML = '<div class="piles">' +
      '<div class="pile" data-act="r-draw-stock"><div class="pilestack">' +
        (st.stock.length ? backEl('mini') + backEl('mini') + backEl('mini') : '<div class="pileempty">' + AQ.icon('grid', 14) + '</div>') +
      '</div><span class="pilecount">الشدّة: ' + AQ.ar(st.stock.length) + '</span></div>' +
      '<div class="pile" data-act="r-take"><div class="pilestack">' + (top ? cardEl(top, 'on-table') : '') + '</div>' +
      '<span class="pilecount">المرمي</span></div>' +
    '</div>' + (meldsHTML ? '<div class="melds">' + meldsHTML + '</div>' : '');

    var hand = cur.hand.map(function (c, i) {
      if (!c) return '<div class="cc back"><span class="cb"></span></div>';
      return cardEl(c, 'playable' + (pick.indexOf(i) >= 0 ? ' picked' : ''), 'data-rcard="' + i + '"');
    }).join('');

    var hint = st.phase === 'draw' ? 'اسحب من الشدّة أو خد المرمي'
      : (pick.length >= 3 ? 'دوس «نزّل» لو المجموعة صح، أو ارمي ورقة' : 'ارمي ورقة من إيدك (أو اختار ٣+ عشان تنزّل)');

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
        '<div class="ctabletop"><div class="trumpbadge">رامي · ' + (st.phase === 'draw' ? 'اسحب' : 'ارمي') + '</div>' +
          '<div class="tscore"><div class="ts"><span class="tlbl">إيدك</span><b>' + AQ.ar(cur.hand.length) + '</b></div></div></div>' +
        '<div class="trickwrap">' + tableHTML + '</div>' +
        '<div class="ctablefoot">' +
          '<span class="rchip">' + hint + '</span>' +
        '</div>' +
      '</div>' +
      (st.phase === 'discard' && pick.length >= 3 ? '<div class="bidbar"><button class="btn primary wide" data-act="r-meld">نزّل ' + AQ.ar(pick.length) + ' ورقات</button></div>' : '') +
      (st.phase === 'discard' && pick.length === 1 ? '<div class="bidbar"><button class="btn primary wide" data-act="r-discard">ارمي الورقة</button></div>' : '') +
      '<div class="handbar">' +
        '<div class="hlabel">ورق ' + AQ.esc(cur.name) + ' <span>' + AQ.ar(cur.hand.length) + '</span></div>' +
        '<div class="chand">' + hand + '</div>' +
      '</div>' +
      '<div class="rules-strip" style="margin-top:8px">' +
        '<span class="rchip">مجموعة: ٣ نفس الرقم · تسلسل: ٣ ورا بعض نفس النقش</span>' +
      '</div>' +
      '<div class="toast"></div>' +
      (S.shuffling ? AQ.shuffleOverlay('cards', 32, 'بنعكش الكوتشينة…') : '') +
      (st.phase === 'round-over' && !S.win ? R.roundMarkup() : '') +
      (st.phase === 'over' ? R.winMarkup() : '') +
    '</div>';
  };

  R.roundMarkup = function () {
    var st = S.game, r = st.roundResult;
    if (!r) return '';
    return '<div class="winwrap"><div class="win-card">' +
      '<h2>' + (r.winner != null ? AQ.esc(st.players[r.winner].name) + ' خلّص إيده!' : 'الشدّة خلصت — قفلنا الجولة') + '</h2>' +
      '<p>' + (r.winner != null ? 'النقاط اللي في إيد الباقي اتضافت عليهم' : 'كل واحد خد نقاط اللي في إيده') + '</p>' +
      '<div class="rank">' + st.players.map(function (p, i) {
        return '<div class="rk"><span class="pos">' + AQ.ar(i + 1) + '</span>' +
          '<b>' + AQ.esc(p.name) + '</b><small>في إيده ' + AQ.ar(r.counts[i]) + ' · المجموع ' + AQ.ar(st.totals[i]) + '</small></div>';
      }).join('') + '</div>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="r-next">الجولة الجاية</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  R.winMarkup = function () {
    var st = S.game, w = st.players[st.winner];
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,#f7d47a,#a4761a)">🏆</div>' +
      '<h2>' + AQ.esc(w.name) + (w.gender === 'f' ? ' كسبت الرامي!' : ' كسب الرامي!') + '</h2>' +
      '<p>أقل مجموع: ' + AQ.ar(st.totals[st.winner]) + ' نقطة</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="r-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  R.start = function () {
    S.activeGame = 'rami';
    S.mode = 'local';
    S.pick = [];
    S.game = R.createGame(S.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng });
    S.win = null;
    S.view = 'board';
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(R._shufT);
    R._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.sfx('ui'); }, 1700);
  };

  R.onCard = function (i) {
    var st = S.game;
    if (!st) return;
    if (st.phase !== 'discard') return;
    S.pick = S.pick || [];
    var at = S.pick.indexOf(i);
    if (at >= 0) S.pick.splice(at, 1);
    else S.pick.push(i);
    AQ.sfx('ui');
    AQ.render();
  };

  R.drawStock = function () {
    var st = S.game;
    if (!st || st.phase !== 'draw') return;
    var r = R.draw(st, false);
    if (!r) { AQ.toast('الشدّة فاضية'); return; }
    AQ.sfx('step');
    AQ.render();
    if (r.type === 'round') {
      AQ.sfx(st.winner != null ? 'win' : 'cheer');
      if (st.winner != null) { S.win = { winner: st.players[st.winner] }; AQ.render(); }
    }
  };

  R.takeDiscard = function () {
    var st = S.game;
    if (!st || st.phase !== 'draw') return;
    var r = R.draw(st, true);
    if (!r) return;
    AQ.sfx('step');
    AQ.render();
  };

  R.meld = function (picked) {
    var st = S.game;
    if (!st || st.phase !== 'discard') return;
    var r = R.meldCards(st, (picked || S.pick || []).slice());
    if (!r) { S.pick = []; AQ.render(); AQ.toast('دي مش مجموعة ولا تسلسل'); return; }
    S.pick = [];
    AQ.sfx('cheer');
    AQ.render();
    AQ.toast(r.kind + '! نزّلت ' + AQ.ar(r.n));
  };

  R.discard = function (i) {
    var st = S.game;
    if (!st || st.phase !== 'discard') return;
    S.pick = [];
    var r = R.discardCard(st, i);
    if (!r) return;
    AQ.sfx('step');
    AQ.render();
    if (r.type === 'round') {
      AQ.sfx(st.winner != null ? 'win' : 'cheer');
      if (st.winner != null) { S.win = { winner: st.players[st.winner] }; AQ.render(); }
    }
  };

  R.nextRound = function () {
    var st = S.game;
    S.win = null;
    S.pick = [];
    R.newRound(st, S.rng);
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(R._shufT);
    R._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.toast('جولة ' + AQ.ar(st.round) + ' — يلا'); AQ.sfx('ui'); }, 1700);
  };

  R.again = function () { S.win = null; S.pick = []; R.start(); };
})();
