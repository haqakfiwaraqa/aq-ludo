/* عالقهوة — شدّ الحبل (نسخة الأونو بقواعدنا: نفس اللون أو نفس الرقم، وأوراق خاصة) */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;
  var U = window.Tug = {};

  var COLORS = ['red', 'green', 'yellow', 'blue'];
  var COLOR_NAMES = ['أحمر', 'أخضر', 'أصفر', 'أزرق'];
  var KINDS = [
    { k: 'skip', label: 'تخطّي', short: '⦸' },
    { k: 'rev', label: 'عكس', short: '⇄' },
    { k: 'draw2', label: 'اسحب ٢', short: '+٢' }
  ];
  U.COLORS = COLORS; U.COLOR_NAMES = COLOR_NAMES;

  function freshDeck() {
    var d = [];
    COLORS.forEach(function (c, ci) {
      d.push({ c: ci, n: 0 });
      for (var n = 1; n <= 9; n++) { d.push({ c: ci, n: n }); d.push({ c: ci, n: n }); }
      KINDS.forEach(function (kd) {
        d.push({ c: ci, kind: kd.k });
        d.push({ c: ci, kind: kd.k });
      });
    });
    for (var w = 0; w < 4; w++) { d.push({ c: null, kind: 'wild' }); d.push({ c: null, kind: 'wild4' }); }
    return d;
  }
  function shuffle(a, rng) {
    rng = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  U.createGame = function (players, opts) {
    opts = opts || {};
    var st = {
      game: 'tug',
      players: players.map(function (p) {
        return { name: p.name, avatar: p.avatar, gender: p.gender, hand: [] };
      }),
      deck: [], pile: [], color: 0, dir: 1, turn: 0,
      phase: 'play', round: 1, winner: null, mustColor: false, log: [], lastAction: null
    };
    var d = shuffle(freshDeck(), opts.rng);
    st.players.forEach(function (p) { p.hand = d.splice(0, 7); });
    // أول ورقة: رقم عادي
    var first = d.shift();
    while (first.kind) { d.push(first); first = d.shift(); }
    st.pile = [first];
    st.color = first.c;
    st.deck = d;
    st.turn = opts.dealer != null ? (opts.dealer + 1) % st.players.length : 0;
    return st;
  };

  U.top = function (st) { return st.pile[st.pile.length - 1]; };

  U.playable = function (st, card) {
    if (!card) return false;
    var top = U.top(st);
    if (!top) return true;
    if (card.kind === 'wild' || card.kind === 'wild4') return true;
    if (card.c === st.color) return true;
    if (card.kind && top.kind === card.kind) return true;
    if (!card.kind && !top.kind && card.n === top.n) return true;
    return false;
  };

  function refill(st) {
    if (st.deck.length) return;
    var top = st.pile.pop();
    st.deck = shuffle(st.pile.slice(), Math.random);
    st.pile = [top];
  }

  function drawCards(st, pi, n) {
    for (var i = 0; i < n; i++) {
      refill(st);
      if (!st.deck.length) break;
      st.players[pi].hand.push(st.deck.pop());
    }
  }
  U.drawCards = drawCards;

  U.playCard = function (st, ci, chosenColor) {
    if (st.phase !== 'play') return null;
    var p = st.players[st.turn];
    var card = p.hand[ci];
    if (!card || !U.playable(st, card)) return null;
    p.hand.splice(ci, 1);
    st.pile.push(card);
    st.lastAction = { player: st.turn, card: card };

    if (card.kind === 'wild' || card.kind === 'wild4') {
      st.color = chosenColor != null ? chosenColor : 0;
    } else {
      st.color = card.c;
    }

    var n = st.players.length;
    if (!p.hand.length) { st.winner = st.turn; st.phase = 'over'; return { type: 'win', player: st.turn }; }

    if (card.kind === 'rev') {
      st.dir = -st.dir;
      st.turn = ((st.turn + st.dir) % n + n) % n;
    } else if (card.kind === 'skip') {
      st.turn = ((st.turn + st.dir) % n + n) % n;
      st.turn = ((st.turn + st.dir) % n + n) % n;
    } else if (card.kind === 'draw2') {
      var victim = ((st.turn + st.dir) % n + n) % n;
      drawCards(st, victim, 2);
      st.turn = ((victim + st.dir) % n + n) % n;
    } else if (card.kind === 'wild4') {
      var victim2 = ((st.turn + st.dir) % n + n) % n;
      drawCards(st, victim2, 4);
      st.turn = ((victim2 + st.dir) % n + n) % n;
    } else {
      st.turn = ((st.turn + st.dir) % n + n) % n;
    }
    return { type: 'play', player: st.lastAction.player, card: card };
  };

  U.drawTurn = function (st) {
    if (st.phase !== 'play') return null;
    drawCards(st, st.turn, 1);
    var p = st.players[st.turn];
    var canPlay = p.hand.some(function (c) { return U.playable(st, c); });
    if (!canPlay) {
      st.turn = ((st.turn + st.dir) % st.players.length + st.players.length) % st.players.length;
      return { type: 'draw', played: false };
    }
    return { type: 'draw', played: true };
  };

  U.newRound = function (st, rng) {
    var fresh = U.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: rng });
    fresh.round = st.round + 1;
    Object.keys(fresh).forEach(function (k) { st[k] = fresh[k]; });
    return st;
  };

  /* ================= العرض ================= */
  function cardEl(c, cls, attrs) {
    var col = c.c == null ? 'wild' : COLORS[c.c];
    var label = c.kind ? (c.kind === 'wild' ? 'بدّل اللون' : c.kind === 'wild4' ? 'اسحب ٤' : (KINDS.filter(function (k) { return k.k === c.kind; })[0] || {}).label || '')
      : String(c.n);
    var big = c.kind ? (c.kind === 'wild' || c.kind === 'wild4' ? '★' : (KINDS.filter(function (k) { return k.k === c.kind; })[0] || {}).short || '') : String(c.n);
    return '<div class="uc ' + col + ' ' + (cls || '') + '" ' + (attrs || '') + '>' +
      '<span class="ul">' + label + '</span><span class="ub">' + big + '</span></div>';
  }

  U.view = function () {
    var st = S.game;
    if (!st) return AQ.viewHome();
    var cur = st.players[st.turn];
    var top = U.top(st);

    var chips = st.players.map(function (p, i) {
      return '<div class="bp ' + (i === st.turn ? 'on' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[COLORS[i]] + ',' + CD[COLORS[i]] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + '</div>' +
        '<div class="sc">' + AQ.ar(p.hand.length) + ' ورقة</div></div>';
    }).join('');

    var hand = cur.hand.map(function (c, i) {
      if (!c) return '<div class="cc back"><span class="cb"></span></div>';
      var ok = U.playable(st, c);
      return cardEl(c, (ok ? 'playable' : 'dim') + (S.pick === i ? ' picked' : ''), 'data-ucard="' + i + '"');
    }).join('');

    var colorPicker = S.pick != null
      ? '<div class="winwrap"><div class="win-card small"><h2>اختار اللون</h2>' +
        '<div class="colorpick">' + COLORS.map(function (c, i) {
          return '<button class="cpick ' + c + '" data-act="u-color" data-color="' + i + '"></button>';
        }).join('') + '</div></div></div>'
      : '';

    var hint = st.phase === 'over' ? 'خلصت اللعبة'
      : (cur.hand.some(function (c) { return U.playable(st, c); }) ? 'العب ورقة من نفس اللون أو نفس الرقم' : 'مفيش ورقة تنفع — اسحب');

    return '<div class="screen bscreen cardscreen">' +
      '<div class="bhead">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div class="roundtag">جولة ' + AQ.ar(st.round) + ' · ' + AQ.esc(COLOR_NAMES[st.color]) + ' · ' + (st.dir > 0 ? 'مع عقارب الساعة' : 'عكس') + '</div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" style="padding:5px 10px 5px 7px"><span class="coin" style="width:18px;height:18px;font-size:9px">£</span><b style="font-size:12px">' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="bplayers">' + chips + '</div>' +
      '<div class="table cards-table">' +
        '<div class="tcup c-tl">' + AQ.cupSVG('coffee') + '</div>' +
        '<div class="tcup c-br">' + AQ.cupSVG('tea') + '</div>' +
        '<div class="ctabletop"><div class="trumpbadge"><span class="cdot ' + COLORS[st.color] + '"></span> اللون: ' + COLOR_NAMES[st.color] + '</div>' +
          '<div class="tscore"><div class="ts"><span class="tlbl">الشدّة</span><b>' + AQ.ar(st.deck.length) + '</b></div></div></div>' +
        '<div class="trickwrap">' +
          '<div class="piles" style="gap:26px">' +
            '<div class="pile" data-act="u-draw"><div class="pilestack">' + cardEl({ c: null, kind: 'wild' }, 'mini') + '</div><span class="pilecount">اسحب</span></div>' +
            '<div class="pile"><div class="pilestack">' + cardEl(top, 'on-table') + '</div><span class="pilecount">' + 'على الترابيزة</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="ctablefoot"><span class="rchip">' + hint + '</span></div>' +
      '</div>' +
      '<div class="handbar">' +
        '<div class="hlabel">ورق ' + AQ.esc(cur.name) + ' <span>' + AQ.ar(cur.hand.length) + '</span></div>' +
        '<div class="chand">' + hand + '</div>' +
      '</div>' +
      '<div class="rules-strip" style="margin-top:8px"><span class="rchip">تخطّي · عكس · اسحب ٢ · بدّل اللون · اسحب ٤</span></div>' +
      '<div class="toast"></div>' +
      (S.shuffling ? AQ.shuffleOverlay('cards', 32, 'بنعكش الكوتشينة…') : '') +
      colorPicker +
      (st.phase === 'over' ? U.winMarkup() : '') +
    '</div>';
  };

  U.winMarkup = function () {
    var st = S.game, w = st.players[st.winner];
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,#f7d47a,#a4761a)">🏆</div>' +
      '<h2>' + AQ.esc(w.name) + (w.gender === 'f' ? ' شدّت الحبل وكسبت!' : ' شدّ الحبل وكسب!') + '</h2>' +
      '<p>خلص ورق كله الأول</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="u-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  U.start = function () {
    S.activeGame = 'tug';
    S.mode = 'local';
    S.pick = null; S.pickColor = null;
    S.game = U.createGame(S.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng });
    S.win = null;
    S.view = 'board';
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(U._shufT);
    U._shufT = setTimeout(function () { S.shuffling = false; AQ.render(); AQ.sfx('ui'); }, 1700);
  };

  U.onCard = function (i, color) {
    var st = S.game;
    if (!st || st.phase !== 'play') return;
    var c = st.players[st.turn].hand[i];
    if (!c) return;
    if (!U.playable(st, c)) { AQ.toast('الورقة دي مش من اللون ولا الرقم'); return; }
    if (color != null) { finish(i, color); return; }
    if (c.kind === 'wild' || c.kind === 'wild4') { S.pick = i; S.pickColor = null; AQ.render(); return; }
    finish(i, null);
  };

  U.chooseColor = function (ci) {
    if (S.pick == null) return;
    finish(S.pick, ci);
  };

  function finish(i, color) {
    var st = S.game;
    S.pick = null; S.pickColor = null;
    var r = U.playCard(st, i, color);
    if (!r) { AQ.render(); return; }
    AQ.sfx(r.type === 'win' ? 'win' : 'step');
    AQ.render();
    if (r.type === 'win') { S.win = { winner: st.players[st.winner] }; AQ.render(); }
    else if (r.card.kind === 'draw2' || r.card.kind === 'wild4') AQ.toast('اسحب!');
    else if (r.card.kind === 'skip') AQ.toast('تخطّي الدور');
    else if (r.card.kind === 'rev') AQ.toast('عكس الاتجاه');
  }

  U.doDraw = function () {
    var st = S.game;
    if (!st || st.phase !== 'play') return;
    var r = U.drawTurn(st);
    if (!r) return;
    AQ.sfx('step');
    AQ.render();
    if (r.played) AQ.toast('سحبت ورقة تنفع — العبها');
    else AQ.toast('سحبت — الدور عدّى');
  };

  U.again = function () { S.win = null; U.start(); };
})();
