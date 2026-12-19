/* عالقهوة — دومينو (٤ لاعبين، ٧ حجر لكل واحد، جولات ونقاط لحد ١٠٠) */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;

  /* ================= المحرك ================= */
  var D = window.Domino = {};

  function freshDeck() {
    var d = [];
    for (var a = 0; a <= 6; a++) for (var b = a; b <= 6; b++) d.push([a, b]);
    return d;
  }
  function shuffle(arr, rng) {
    rng = rng || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function pips(t) { return t[0] + t[1]; }
  function handPips(tiles) { return tiles.reduce(function (s, t) { return s + pips(t); }, 0); }

  D.createGame = function (players, opts) {
    opts = opts || {};
    var deck = shuffle(freshDeck(), opts.rng);
    var hands = [[], [], [], []];
    var per = Math.floor(28 / 4);          // ٧ حجر لكل واحد
    var n = Math.max(2, Math.min(4, players.length));
    for (var i = 0; i < per * n; i++) hands[i % n].push(deck[i]);
    var pile = deck.slice(per * n);        // الباقي كوم على الترابيزة
    hands.forEach(function (h) { h.sort(function (a, b) { return pips(b) - pips(a); }); });

    // البداية: صاحب ٦-٦، وإلا أعلى دوبل، وإلا أعلى حجر
    var start = 0, best = -1, bestKind = -1;
    hands.slice(0, Math.max(2, players.length)).forEach(function (h, pi) {
      h.forEach(function (t) {
        var kind = (t[0] === t[1]) ? (t[0] === 6 ? 3 : 2) : 1;
        var v = kind * 100 + pips(t);
        if (kind === 3) { start = pi; best = v; bestKind = 3; }
        else if (bestKind < 3 && v > best) { best = v; start = pi; bestKind = kind; }
      });
    });

    if (start >= players.length) start = 0;

    return {
      game: 'domino',
      players: players.map(function (p, i) {
        return {
          id: 'p' + i, name: p.name, avatar: p.avatar, gender: p.gender, color: ['red', 'green', 'yellow', 'blue'][i],
          tiles: hands[i]
        };
      }),
      chain: [], pile: pile, needDraw: false, turn: start, phase: 'play', passes: 0, round: 1,
      scores: [0, 0, 0, 0], winner: null, roundResult: null, log: [], lastPlay: null, target: 100
    };
  };

  D.ends = function (st) {
    if (!st.chain.length) return null;
    return { left: st.chain[0][0], right: st.chain[st.chain.length - 1][1] };
  };

  D.moves = function (st, pi) {
    var p = st.players[pi == null ? st.turn : pi];
    var ends = D.ends(st);
    var out = [];
    if (!ends) {
      p.tiles.forEach(function (t, i) { out.push({ i: i, side: 'right' }); });
      return out;
    }
    p.tiles.forEach(function (t, i) {
      if (t[0] === ends.left || t[1] === ends.left) out.push({ i: i, side: 'left' });
      if (t[0] === ends.right || t[1] === ends.right) out.push({ i: i, side: 'right' });
    });
    return out;
  };

  D.canPlay = function (st, pi) { return D.moves(st, pi).length > 0; };

  D.play = function (st, tileIdx, side) {
    var p = st.players[st.turn];
    var t = p.tiles[tileIdx];
    if (!t) return null;
    var ends = D.ends(st);
    var mv = { left: null, right: null };
    if (!ends) {
      st.chain.push([t[0], t[1]]);
      mv = { left: [t[0], t[1]], right: [t[0], t[1]] };
    } else {
      if (side === 'left') {
        var a = (t[0] === ends.left) ? [t[1], t[0]] : [t[0], t[1]];
        if (a[1] !== ends.left) return null;
        st.chain.unshift(a);
      } else {
        var b = (t[0] === ends.right) ? [t[0], t[1]] : [t[1], t[0]];
        if (b[0] !== ends.right) return null;
        st.chain.push(b);
      }
    }
    p.tiles.splice(tileIdx, 1);
    st.lastPlay = { player: st.turn, tile: t, side: side };
    st.passes = 0;

    if (!p.tiles.length) return endRound(st, st.turn, 'out');

    // الدور للي بعده
    st.turn = (st.turn + 1) % st.players.length;
    var adv = advance(st);
    if (adv && adv.blocked) return { type: 'round', winner: adv.winner, points: st.roundResult.points, how: 'blocked' };
    return { type: 'play', player: st.lastPlay.player, tile: t, side: side };
  };

  /* يدوّر على اللي عليه الدور: يسحب من الكوم لو معندوش، ويعدّي لو الكوم فاضي */
  function advance(st) {
    var n = st.players.length, guard = 0;
    st.needDraw = false;
    while (guard < n) {
      if (D.canPlay(st, st.turn)) return { ok: true };
      if (st.pile && st.pile.length) { st.needDraw = true; return { draw: true }; }
      st.passes++;
      st.log.push(st.players[st.turn].name + ' معندوش حجر والكوم فاضي — عدّى');
      st.turn = (st.turn + 1) % n;
      guard++;
    }
    var w = bestHand(st);
    endRound(st, w, 'blocked');
    return { blocked: true, winner: w };
  }
  D.advance = advance;

  /* سحب حجر من الكوم */
  D.draw = function (st) {
    if (!st.pile || !st.pile.length) return null;
    if (D.canPlay(st, st.turn)) return null;
    var t = st.pile.pop();
    st.players[st.turn].tiles.push(t);
    st.players[st.turn].tiles.sort(function (a, b) { return pips(b) - pips(a); });
    st.log.push(st.players[st.turn].name + ' سحب حجر من الكوم');
    if (D.canPlay(st, st.turn)) { st.needDraw = false; return { type: 'draw', tile: t, playable: true }; }
    if (st.pile.length) { st.needDraw = true; return { type: 'draw', tile: t, playable: false }; }
    // الكوم خلص — يعدّي
    st.needDraw = false;
    st.turn = (st.turn + 1) % st.players.length;
    var adv = advance(st);
    return { type: 'draw', tile: t, playable: false, adv: adv };
  };

  function bestHand(st) {
    var best = 0, bestP = 999;
    st.players.forEach(function (p, i) {
      var hp = handPips(p.tiles);
      if (hp < bestP) { bestP = hp; best = i; }
    });
    return best;
  }

  function endRound(st, winnerIdx, how) {
    var total = 0;
    st.players.forEach(function (p, i) { if (i !== winnerIdx) total += handPips(p.tiles); });
    st.scores[winnerIdx] += total;
    st.roundResult = {
      winner: winnerIdx, how: how, points: total,
      hands: st.players.map(function (p) { return handPips(p.tiles); })
    };
    st.phase = 'round-over';
    if (st.scores[winnerIdx] >= st.target) { st.winner = winnerIdx; st.phase = 'over'; }
    return { type: 'round', winner: winnerIdx, points: total, how: how };
  }
  D.endRound = endRound;

  D.newRound = function (st, rng) {
    var prevWinner = st.roundResult ? st.roundResult.winner : 0;
    var scores = st.scores.slice(), round = st.round + 1;
    var fresh = D.createGame(st.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: rng });
    fresh.scores = scores; fresh.round = round;
    fresh.turn = prevWinner;
    Object.keys(fresh).forEach(function (k) { st[k] = fresh[k]; });
    return st;
  };

  /* ================= العرض ================= */
  var PIP_LAYOUT = {
    0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
  };
  function halfHTML(v) {
    var on = PIP_LAYOUT[v] || [], out = '';
    for (var i = 0; i < 9; i++) out += on.indexOf(i) >= 0 ? '<i></i>' : '<span></span>';
    return '<div class="dh">' + out + '</div>';
  }
  function tileHTML(t, cls, attrs) {
    return '<div class="dt ' + (t[0] === t[1] ? 'dbl ' : '') + (cls || '') + '" ' + (attrs || '') + '>' +
      halfHTML(t[0]) + '<div class="dl"></div>' + halfHTML(t[1]) + '</div>';
  }
  function backHTML() { return '<div class="dt back"><div class="bk"></div></div>'; }

  function pileHTML(st) {
    var n = st.pile ? st.pile.length : 0;
    if (!n) return '<div class="pileempty">' + AQ.icon('grid', 16) + '</div>';
    var show = Math.min(4, n), out = '';
    for (var i = 0; i < show; i++) out += '<div class="dt back pst" style="--i:' + i + '"><div class="bk"></div></div>';
    return out;
  }

  D.view = function () {
    var st = S.game;
    if (!st) return AQ.viewHome();
    var cur = st.players[st.turn];
    var ends = D.ends(st);
    var mineTurn = (S.mode !== 'online') || (S.online && !S.online.spectator && st.turn === AQ.myIdx());
    var moves = (st.phase === 'play' && mineTurn) ? D.moves(st) : [];
    var playable = {};
    moves.forEach(function (m) { playable[m.i] = (playable[m.i] || 0) + 1; });

    var chips = st.players.map(function (p, i) {
      var isTurn = i === st.turn;
      return '<div class="bp ' + (isTurn ? 'on' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[p.color] + ',' + CD[p.color] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + '</div>' +
        '<div class="sc">' + AQ.ar(p.tiles.length) + ' حجر · ' + AQ.ar(st.scores[i]) + ' نقطة</div></div>';
    }).join('');

    var chainHTML = st.chain.length
      ? st.chain.map(function (t) { return tileHTML(t, 'on-chain'); }).join('')
      : '<div class="empty-chain">الطاولة فاضية — اللي معاه ٦-٦ يبدأ</div>';

    var mine = (S.mode === 'local') || (S.online && !S.online.spectator && st.turn === AQ.myIdx());
    var hand = mine ? st.players[st.turn].tiles.map(function (t, i) {
      var can = playable[i];
      return tileHTML(t, can ? 'playable' : 'dim', 'data-tile="' + i + '"');
    }).join('') : st.players[st.turn].tiles.map(function () { return backHTML(); }).join('');

    var myTurn = S.mode === 'local' || (S.online && st.turn === S.online.seat);
    var hint = st.phase !== 'play' ? 'خلصت الجولة' : (myTurn ? 'دوس على حجر ينفع تلعبه' : 'مستنيين دور ' + AQ.esc(cur.name));

    return '<div class="screen bscreen doscreen">' +
      '<div class="bhead">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div class="roundtag">جولة ' + AQ.ar(st.round) + ' · لحد ' + AQ.ar(st.target) + ' نقطة</div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" style="padding:5px 10px 5px 7px"><span class="coin" style="width:18px;height:18px;font-size:9px">£</span><b style="font-size:12px">' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="bplayers">' + chips + '</div>' +
      '<div class="table domino-table">' +
        '<div class="tcup c-tl">' + AQ.cupSVG('tea') + '</div>' +
        '<div class="tcup c-br">' + AQ.cupSVG('coffee') + '</div>' +
        '<div class="pilewrap">' +
          '<div class="pilestack">' + pileHTML(st) + '</div>' +
          '<div class="pilecount">' + (st.pile && st.pile.length ? 'الكوم: ' + AQ.ar(st.pile.length) + ' حجر' : 'الكوم فاضي') + '</div>' +
        '</div>' +
        '<div class="chainwrap"><div class="chain">' + chainHTML + '</div></div>' +
        (ends ? '<div class="ends"><span>طرف شمال ' + AQ.ar(ends.left) + '</span><span>طرف يمين ' + AQ.ar(ends.right) + '</span></div>' : '') +
      '</div>' +
      (st.needDraw && st.phase === 'play' ? '<div class="drawbar">' +
        '<div class="dbl">مفيش حجر ينفع تلعبه — اسحب من الكوم</div>' +
        '<button class="btn primary wide" data-act="draw">اسحب حجر (' + AQ.ar(st.pile.length) + ' فاضل)</button>' +
      '</div>' : '') +
      (D.sidePicker ? D.sidePicker() : '') +
      '<div class="handbar">' +
        '<div class="hlabel">حجر ' + AQ.esc(cur.name) + ' <span>' + AQ.ar(cur.tiles.length) + '</span></div>' +
        '<div class="hand">' + hand + '</div>' +
      '</div>' +
      '<div class="rules-strip" style="margin-top:8px">' +
        '<span class="rchip">' + (hint) + '</span>' +
        '<span class="rchip">أول واحد يخلّص ياخد مجموع اللي في إيد الباقي</span>' +
      '</div>' +
      '<div class="toast"></div>' +
      (S.shuffling ? AQ.shuffleOverlay('domino', 28, 'بنعكش الحجر…') : '') +
      (S.win ? D.winMarkup() : '') +
      (st.phase === 'round-over' && !S.win ? D.roundMarkup() : '') +
    '</div>';
  };

  D.roundMarkup = function () {
    var st = S.game, r = st.roundResult;
    if (!r) return '';
    var w = st.players[r.winner];
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,' + CL[w.color] + ',' + CD[w.color] + ')">' +
      (w.avatar ? '<img src="' + w.avatar + '">' : AQ.esc(AQ.initial(w.name))) + '</div>' +
      '<h2>' + (r.how === 'out' ? 'خلّص كل حجره!' : 'قفلنا الطاولة') + '</h2>' +
      '<p>' + AQ.esc(w.name) + ' خد ' + AQ.ar(r.points) + ' نقطة في الجولة دي</p>' +
      '<div class="rank">' + st.players.map(function (p, i) {
        return '<div class="rk"><span class="pos">' + AQ.ar(i + 1) + '</span>' +
          '<div class="av" style="background:linear-gradient(155deg,' + CL[p.color] + ',' + CD[p.color] + ')">' +
          (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
          '<b>' + AQ.esc(p.name) + '</b><small>' + AQ.ar(r.hands[i]) + ' نقطة في الإيد · ' + AQ.ar(st.scores[i]) + ' مجموع</small></div>';
      }).join('') + '</div>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="next-round">الجولة الجاية</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  D.winMarkup = function () {
    var st = S.game, w = st.players[st.winner];
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,' + CL[w.color] + ',' + CD[w.color] + ')">' +
      (w.avatar ? '<img src="' + w.avatar + '">' : AQ.esc(AQ.initial(w.name))) + '</div>' +
      '<h2>' + (w.gender === 'f' ? 'كسبت القعدة يا معلمة!' : 'كسب القعدة يا معلم!') + '</h2>' +
      '<p>' + AQ.esc(w.name) + ' وصل ' + AQ.ar(st.scores[st.winner]) + ' نقطة</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="domino-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  D.start = function () {
    S.activeGame = 'domino';
    S.mode = 'local';
    S.game = D.createGame(S.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }), { rng: S.rng });
    S.win = null;
    S.view = 'board';
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(D._shufT);
    D._shufT = setTimeout(function () {
      S.shuffling = false;
      AQ.render();
      var p0 = S.game.players[S.game.turn];
      AQ.toast('يلا بينا! ' + p0.name + (p0.gender === 'f' ? ' تبدأ' : ' يبدأ'));
      AQ.sfx('ui');
    }, 1700);
  };

  D.doDraw = function () {
    var st = S.game;
    if (!st || !st.needDraw) return;
    var r = D.draw(st);
    if (!r) return;
    AQ.sfx('step');
    AQ.render();
    if (r.playable) AQ.toast('سحبت ' + r.tile[0] + '-' + r.tile[1] + ' — العبها');
    else if (st.needDraw) AQ.toast('سحبت ' + r.tile[0] + '-' + r.tile[1] + ' — مش نافعة، اسحب تاني');
    else AQ.toast('سحبت ' + r.tile[0] + '-' + r.tile[1] + ' — الكوم خلص، الدور عدّى');
  };

  D.onTile = function (idx, side) {
    var st = S.game;
    if (!st || st.phase !== 'play' || S.busy) return;
    if (!AQ.isMyTurn(st)) return;
    var moves = D.moves(st).filter(function (m) { return m.i === idx; });
    if (!moves.length) return;
    if (side) { playNow(idx, side); return; }
    if (moves.length > 1) {
      // ينفع على الطرفين — يسأله هو
      S.pendingTile = idx;
      AQ.render();
      AQ.toast('الحجر ده ينفع في الطرفين — اختار');
      return;
    }
    // طرف واحد بس — اللعبة تحطه لوحدها
    playNow(idx, moves[0].side);
  };

  function playNow(idx, side) {
    var st = S.game;
    S.pendingTile = null;
    var res = D.play(st, idx, side);
    AQ.sfx('step');
    if (!res) return;
    if (res.type === 'round' || res.type === 'play') {
      var isRound = st.phase !== 'play';
      AQ.render();
      if (isRound) {
        AQ.sfx(st.winner != null ? 'win' : 'cheer');
        if (st.winner != null) { S.win = { winner: st.players[st.winner] }; AQ.render(); }
        return;
      }
      if (res.player != null) {
        var pl = st.players[res.player];
        if (st.lastPlay && st.lastPlay.tile && st.lastPlay.tile[0] === st.lastPlay.tile[1]) AQ.toast(AQ.say(AQ.PRAISE, pl.gender));
      }
    }
  }
  D.playNow = playNow;

  D.nextRound = function () {
    var st = S.game;
    S.win = null;
    D.newRound(st, S.rng);
    S.shuffling = true;
    AQ.render();
    AQ.sfx('shuffle');
    clearTimeout(D._shufT);
    D._shufT = setTimeout(function () {
      S.shuffling = false;
      AQ.render();
      AQ.toast('جولة ' + AQ.ar(st.round) + ' — يلا');
      AQ.sfx('ui');
    }, 1700);
  };

  D.again = function () { S.win = null; D.start(); };

  /* أزرار اختيار الطرف */
  D.sidePicker = function () {
    var st = S.game;
    if (S.pendingTile == null || !st) return '';
    var idx = S.pendingTile, t = st.players[st.turn].tiles[idx];
    if (!t) return '';
    var ends = D.ends(st);
    return '<div class="sidepick"><div class="spt">تحطّه فين؟</div>' +
      '<button class="btn primary" data-act="side" data-side="right">يمين (' + AQ.ar(ends.right) + ')</button>' +
      '<button class="btn primary" data-act="side" data-side="left">شمال (' + AQ.ar(ends.left) + ')</button>' +
      '<button class="btn ghost" data-act="side-cancel">إلغاء</button></div>';
  };
})();
