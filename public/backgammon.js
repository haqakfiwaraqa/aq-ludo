/* عالقهوة — طاولة (باكجامون): ٢٤ نقطة، ١٥ حجر، نرد مزدوج، بار، سحب، جامون */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;
  var B = window.Backgammon = {};

  function mk() { var a = []; for (var i = 0; i < 24; i++) a.push({ p: null, n: 0 }); return a; }

  B.createGame = function (players) {
    var pts = mk();
    // أبيض (اللاعب ١) بيتحرك من ٢٤ لـ١ — أسود من ١ لـ٢٤
    pts[23] = { p: 0, n: 2 }; pts[12] = { p: 0, n: 5 }; pts[7] = { p: 0, n: 3 }; pts[5] = { p: 0, n: 5 };
    pts[0] = { p: 1, n: 2 }; pts[11] = { p: 1, n: 5 }; pts[16] = { p: 1, n: 3 }; pts[18] = { p: 1, n: 5 };
    return {
      game: 'backgammon',
      players: players.slice(0, 2).map(function (p, i) {
        return { id: 'p' + i, name: p.name, avatar: p.avatar, gender: p.gender, color: i === 0 ? 'yellow' : 'blue' };
      }),
      points: pts,
      bar: [0, 0],
      off: [0, 0],
      dice: [], movesLeft: [], turn: 0, phase: 'roll',
      winner: null, result: null, log: [], sel: null, target: 1
    };
  };

  function inHome(st, pi, idx) {
    // بيت الأبيض ١-٦ (index 0..5)، بيت الأسود ١٩-٢٤ (index 18..23)
    return pi === 0 ? (idx >= 0 && idx <= 5) : (idx >= 18 && idx <= 23);
  }
  function allHome(st, pi) {
    if (st.bar[pi] > 0) return false;
    for (var i = 0; i < 24; i++) {
      if (st.points[i].p === pi && st.points[i].n > 0 && !inHome(st, pi, i)) return false;
    }
    return true;
  }
  function canLand(st, pi, idx) {
    var t = st.points[idx];
    return !t.n || t.p === pi || t.n === 1;
  }

  // حركات ممكنة لحجر واحد من نقطة معيّنة
  B.movesFrom = function (st, pi, idx) {
    var out = [], dices = {};
    st.movesLeft.forEach(function (d) { dices[d] = (dices[d] || 0) + 1; });
    Object.keys(dices).forEach(function (dk) {
      var d = +dk;
      var target = pi === 0 ? idx - d : idx + d;
      if (target >= 0 && target <= 23 && canLand(st, pi, target)) out.push({ to: target, die: d });
      else if (allHome(st, pi)) {
        // سحب
        var dist = pi === 0 ? idx + 1 : 24 - idx;
        if (d === dist) out.push({ to: -1, die: d });
        else if (d > dist) {
          var higher = false;
          for (var i = 0; i < 24; i++) {
            if (st.points[i].p === pi && st.points[i].n > 0) {
              var dd = pi === 0 ? i + 1 : 24 - i;
              if (dd > dist) higher = true;
            }
          }
          if (!higher) out.push({ to: -1, die: d });
        }
      }
    });
    return out;
  };

  B.barMoves = function (st, pi) {
    var out = [];
    st.movesLeft.forEach(function (d) {
      var target = pi === 0 ? 24 - d : d - 1;
      if (target >= 0 && target <= 23 && canLand(st, pi, target)) out.push({ to: target, die: d, fromBar: true });
    });
    return out;
  };

  B.hasMoves = function (st, pi) {
    if (st.bar[pi] > 0) return B.barMoves(st, pi).length > 0;
    for (var i = 0; i < 24; i++) if (st.points[i].p === pi && st.points[i].n > 0 && B.movesFrom(st, pi, i).length) return true;
    return false;
  };

  B.roll = function (st, rng) {
    rng = rng || Math.random;
    if (st.phase !== 'roll') return null;
    var d1 = 1 + Math.floor(rng() * 6), d2 = 1 + Math.floor(rng() * 6);
    st.dice = [d1, d2];
    st.movesLeft = (d1 === d2) ? [d1, d1, d1, d1] : [d1, d2];
    st.phase = 'move';
    st.sel = null;
    if (!B.hasMoves(st, st.turn)) {
      st.log.push(st.players[st.turn].name + ' مفيش حركة — الدور يروح');
      endTurn(st);
      return { value: st.dice, noMoves: true };
    }
    return { value: st.dice };
  };

  B.apply = function (st, from, to, die, fromBar) {
    var pi = st.turn;
    if (fromBar) {
      if (st.bar[pi] <= 0) return false;
      if (!canLand(st, pi, to)) return false;
      st.bar[pi]--;
    } else {
      if (st.points[from].p !== pi || st.points[from].n <= 0) return false;
      st.points[from].n--;
      if (st.points[from].n === 0) st.points[from].p = null;
    }
    if (to === -1) {
      st.off[pi]++;
    } else {
      var t = st.points[to];
      if (t.n === 1 && t.p !== pi) {
        t.n = 0; t.p = null;
        st.bar[1 - pi]++;
        st.log.push(st.players[pi].name + ' أكل حجر');
      }
      if (t.n === 0) { t.p = pi; t.n = 1; }
      else t.n++;
    }
    var k = st.movesLeft.indexOf(die);
    if (k >= 0) st.movesLeft.splice(k, 1);
    st.sel = null;
    if (st.off[pi] === 15) {
      st.winner = pi;
      st.phase = 'over';
      var loserOff = st.off[1 - pi];
      var loserHome = false;
      for (var i = 0; i < 24; i++) if (st.points[i].p === (1 - pi) && st.points[i].n > 0 && inHome(st, 1 - pi, i)) loserHome = true;
      st.result = { gammon: loserOff === 0, backgammon: loserOff === 0 && (st.bar[1 - pi] > 0 || loserHome) };
      return true;
    }
    if (!st.movesLeft.length || !B.hasMoves(st, pi)) endTurn(st);
    return true;
  };

  function endTurn(st) {
    st.turn = 1 - st.turn;
    st.dice = [];
    st.movesLeft = [];
    st.phase = 'roll';
    st.sel = null;
  }
  B.endTurn = endTurn;

  /* ================= العرض ================= */
  var PAD = 0.5, CW = 4.4, CH2 = 3.2, BW = 0.6;

  function checkerHTML(x, y, r, pi, st) {
    var pl = st.players[pi];
    return '<g class="ck" transform="translate(' + x + ',' + y + ')">' +
      '<circle r="' + r + '" fill="url(#ck-' + pi + ')" stroke="#fffdf5" stroke-width="0.06"/>' +
      '<circle r="' + (r * 0.62) + '" fill="#fffaf0" opacity=".92"/>' +
      (pl.avatar ? '<image href="' + pl.avatar + '" x="' + (-r * 0.62) + '" y="' + (-r * 0.62) + '" width="' + (r * 1.24) + '" height="' + (r * 1.24) + '" clip-path="url(#ckclip)" preserveAspectRatio="xMidYMid slice"/>'
        : '<text y="' + (r * 0.3) + '" text-anchor="middle" font-size="' + (r * 0.85) + '" font-weight="700" fill="' + CD[pl.color] + '">' + AQ.esc(AQ.initial(pl.name)) + '</text>') +
      '</g>';
  }

  B.view = function () {
    var st = S.game;
    if (!st) return AQ.viewHome();
    var cur = st.players[st.turn];
    var sel = st.sel;
    var legal = [];
    if (sel != null) legal = sel.fromBar ? B.barMoves(st, st.turn) : B.movesFrom(st, st.turn, sel.idx);

    var chips = st.players.map(function (p, i) {
      return '<div class="bp ' + (i === st.turn ? 'on' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[p.color] + ',' + CD[p.color] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + '</div>' +
        '<div class="sc">' + AQ.ar(15 - st.off[i]) + ' فاضل · ' + AQ.ar(st.off[i]) + ' برة</div></div>';
    }).join('');

    return '<div class="screen bscreen">' +
      '<div class="bhead">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div class="roundtag">طاولة · ' + (st.phase === 'move' ? 'اختار حجر' : 'ارمي النرد') + '</div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" style="padding:5px 10px 5px 7px"><span class="coin" style="width:18px;height:18px;font-size:9px">£</span><b style="font-size:12px">' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="bplayers">' + chips + '</div>' +
      '<div class="bgwrap">' + bgBoard(st, legal) + '</div>' +
      '<div class="dicebar" style="margin:10px 12px 0">' +
        '<div class="dicestage" style="width:76px;height:52px">' +
          '<div class="bgdice">' + (st.dice.length ? st.dice.map(function (d) { return '<span class="bgdie">' + dieSVG(d) + '</span>'; }).join('') : '<span class="bgdie empty">—</span>') + '</div>' +
        '</div>' +
        '<div class="diceinfo">' +
          '<div class="turnline"><span class="pdot" style="background:' + CH[cur.color] + '"></span><b>' + AQ.esc(cur.name) + '</b><span>— دورك</span></div>' +
          '<div class="dhint">' + (st.phase === 'move' ? ('فاضل ' + AQ.ar(st.movesLeft.length) + ' حركة') : 'دوس ارمي النرد') + '</div>' +
        '</div>' +
        '<button class="btn primary rollbtn" data-act="bg-roll" ' + (st.phase === 'roll' && (S.mode === 'local' || (S.online && st.turn === AQ.myIdx()) || (S.online && S.online.remote)) ? '' : 'disabled') + '>ارمي</button>' +
      '</div>' +
      '<div class="logbox" style="margin-top:auto;margin-bottom:8px"><div class="lt">آخر الحركات</div>' +
        ((st.log && st.log.length) ? st.log.slice(-3).reverse().map(function (l) {
          return '<div class="logline"><i style="background:#e3bb6c"></i>' + AQ.esc(l) + '</div>';
        }).join('') : '<div class="logline" style="color:#7f6d55">لسه مفيش أكل حجر ولا سحب</div>') +
      '</div>' +
      '<div class="toast"></div>' +
      (S.win ? B.winMarkup() : '') +
    '</div>';
  };

  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function dieSVG(v) {
    var on = PIPS[v] || [], out = '';
    for (var i = 0; i < 9; i++) out += on.indexOf(i) >= 0 ? '<i></i>' : '<span></span>';
    return '<div class="dgrid">' + out + '</div>';
  }

  function bgBoard(st, legal) {
    var W = 15, H = 11;
    var s = '<svg viewBox="0 0 ' + W + ' 13.6" class="bgsvg">';
    s += '<defs>';
    [0, 1].forEach(function (i) {
      s += '<radialGradient id="ck-' + i + '" cx="34%" cy="26%"><stop offset="0" stop-color="' + CL[st.players[i].color] + '"/><stop offset=".65" stop-color="' + CH[st.players[i].color] + '"/><stop offset="1" stop-color="' + CD[st.players[i].color] + '"/></radialGradient>';
    });
    s += '<linearGradient id="bgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d2a1a"/><stop offset="1" stop-color="#241708"/></linearGradient>';
    s += '<clipPath id="ckclip"><circle r="0.9"/></clipPath>';
    s += '</defs>';
    s += '<rect x="0" y="0" width="' + W + '" height="13.6" rx="0.55" fill="url(#bgg)" stroke="#6b4a2a" stroke-width="0.12"/>';
    // دُرج الحجر اللي برة (فوق للأسود وتحت للأبيض)
    s += '<rect x="0.35" y="0.3" width="' + (W - 0.7) + '" height="1.05" rx="0.3" fill="#1a1108" opacity=".75"/>';
    s += '<rect x="0.35" y="12.25" width="' + (W - 0.7) + '" height="1.05" rx="0.3" fill="#1a1108" opacity=".75"/>';
    s += '<text x="0.8" y="1.05" font-size="0.34" fill="#c9b491" font-family="Cairo,sans-serif">برة ' + AQ.ar(st.off[1]) + '</text>';
    s += '<text x="' + (W - 2.6) + '" y="13" font-size="0.34" fill="#c9b491" font-family="Cairo,sans-serif">برة ' + AQ.ar(st.off[0]) + '</text>';
    s += '<g transform="translate(0,1.3)">';
    // نصف اللوح + البار
    s += '<rect x="0.35" y="0.35" width="' + (W - 0.7) + '" height="' + (H - 0.7) + '" rx="0.35" fill="#2f2013" opacity=".55"/>';
    s += '<rect x="' + (W / 2 - 0.28) + '" y="0.35" width="0.56" height="' + (H - 0.7) + '" fill="#1c1209" stroke="#6b4a2a" stroke-width="0.08"/>';

    var idxW = 0.62;
    function pointX(i) {
      var col = i % 6, row = Math.floor(i / 6);
      if (row === 0) return 0.75 + col * 1.12;
      if (row === 1) return W / 2 + 0.45 + col * 1.12;
      if (row === 2) return W / 2 + 0.45 + col * 1.12;
      return 0.75 + col * 1.12;
    }
    // ترتيب النقاط: ١-٦ (يمين فوق) ... هنستخدم ترتيب بسيط: 1..12 فوق و13..24 تحت
    function ptX(i) { return (i < 12) ? (W - 0.95 - (i % 12) * 1.13) : (0.95 + ((i - 12) % 12) * 1.13); }
    function ptTop(i) { return i < 12; }

    for (var i = 0; i < 24; i++) {
      var x = ptX(i), top = ptTop(i);
      var isHome = (i < 6) || (i >= 18);
      var fill = (Math.floor((i % 12) / 2) % 2 === 0) ? '#e8dcc2' : '#8f5b33';
      if (isHome) fill = (fill === '#e8dcc2') ? '#e6d3ae' : '#7d4a28';
      var y0 = top ? 0.55 : H - 0.55;
      var y1 = top ? 3.1 : H - 3.1;
      s += '<path d="M' + (x - 0.5) + ' ' + y0 + ' L' + (x + 0.5) + ' ' + y0 + ' L' + x + ' ' + y1 + ' Z" fill="' + fill + '" opacity=".92" stroke="rgba(0,0,0,.25)" stroke-width="0.03"/>';
      // أرقام النقاط
      s += '<text x="' + x + '" y="' + (top ? 0.36 : H - 0.2) + '" text-anchor="middle" font-size="0.26" fill="#c9b491" font-family="Cairo,sans-serif">' + AQ.ar(i + 1) + '</text>';
    }

    // أهداف ممكنة
    if (legal && legal.length) {
      legal.forEach(function (m) {
        if (m.to === -1) return;
        var x = ptX(m.to), top = ptTop(m.to);
        s += '<circle cx="' + x + '" cy="' + (top ? 3.6 : H - 3.6) + '" r="0.3" fill="none" stroke="#ffe9a8" stroke-width="0.1" opacity=".9"/>';
      });
    }

    // الحجر
    for (var i2 = 0; i2 < 24; i2++) {
      var pt = st.points[i2];
      if (!pt.n) continue;
      var x2 = ptX(i2), top2 = ptTop(i2);
      for (var k = 0; k < pt.n; k++) {
        var cy = top2 ? (1.0 + k * 0.62) : (H - 1.0 - k * 0.62);
        var r = 0.3;
        var g = '<g class="ck' + (st.sel && st.sel.idx === i2 && st.sel.pi === pt.p ? ' sel' : '') + '" data-pt="' + i2 + '" transform="translate(' + x2 + ',' + cy + ')">' +
          '<circle r="' + r + '" fill="url(#ck-' + pt.p + ')" stroke="#fffdf5" stroke-width="0.05"/>' +
          '<circle r="' + (r * 0.55) + '" fill="#fffaf0" opacity=".9"/>' +
          (st.players[pt.p].avatar
            ? '<image href="' + st.players[pt.p].avatar + '" x="' + (-r * 0.55) + '" y="' + (-r * 0.55) + '" width="' + (r * 1.1) + '" height="' + (r * 1.1) + '" clip-path="url(#ckclip)" preserveAspectRatio="xMidYMid slice"/>'
            : '<text y="' + (r * 0.26) + '" text-anchor="middle" font-size="' + (r * 0.8) + '" font-weight="700" fill="' + CD[st.players[pt.p].color] + '">' + AQ.esc(AQ.initial(st.players[pt.p].name)) + '</text>') +
          '</g>';
        s += g;
      }
    }

    // البار
    [0, 1].forEach(function (pi) {
      for (var k = 0; k < st.bar[pi]; k++) {
        var cy = pi === 0 ? (H / 2 + 0.7 + k * 0.62) : (H / 2 - 0.7 - k * 0.62);
        s += '<g class="ck' + (st.sel && st.sel.fromBar && st.turn === pi ? ' sel' : '') + '" data-bar="' + pi + '" transform="translate(' + (W / 2) + ',' + cy + ')">' +
          '<circle r="0.28" fill="url(#ck-' + pi + ')" stroke="#fffdf5" stroke-width="0.05"/>' +
          '<circle r="0.15" fill="#fffaf0" opacity=".9"/></g>';
      }
    });

    // اللي برة
    s += '</g></svg>';
    return s;
  }
  B.bgBoard = bgBoard;

  B.winMarkup = function () {
    var st = S.game, w = st.players[st.winner], r = st.result || {};
    var kind = r.backgammon ? 'باك جامون — تلاتة!' : (r.gammon ? 'جامون — الضعف!' : 'كسب عادي');
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,' + CL[w.color] + ',' + CD[w.color] + ')">' +
      (w.avatar ? '<img src="' + w.avatar + '">' : AQ.esc(AQ.initial(w.name))) + '</div>' +
      '<h2>' + (w.gender === 'f' ? 'كسبت يا معلمة!' : 'كسب يا معلم!') + '</h2>' +
      '<p>' + AQ.esc(w.name) + ' — ' + kind + '</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="bg-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  B.start = function () {
    S.activeGame = 'backgammon';
    S.mode = 'local';
    S.game = B.createGame(S.players.map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; }));
    S.win = null;
    S.view = 'board';
    AQ.render();
    AQ.sfx('ui');
    AQ.toast('يلا بينا! ' + S.game.players[0].name + ' يرمي');
  };

  B.doRoll = function () {
    var st = S.game;
    if (!st || st.phase !== 'roll' || st.winner) return;
    if (!AQ.isMyTurn(st)) return;
    var r = B.roll(st, S.rng);
    AQ.sfx('dice');
    AQ.render();
    if (r && r.noMoves) AQ.toast('مفيش حركة بالنرد ده — الدور يروح');
  };

  B.onPoint = function (idx) {
    var st = S.game;
    if (!st || st.phase !== 'move' || st.winner) return;
    var pi = st.turn;
    if (S.mode === 'online' && !(S.online && S.online.remote) && pi !== AQ.myIdx()) return;
    if (st.sel) {
      var legal = st.sel.fromBar ? B.barMoves(st, pi) : B.movesFrom(st, pi, st.sel.idx);
      var mv = legal.filter(function (m) { return m.to === idx; })[0];
      if (mv) {
        B.apply(st, st.sel.idx, idx, mv.die, st.sel.fromBar);
        AQ.sfx('step');
        if (st.phase === 'over') { S.win = { winner: st.players[st.winner] }; AQ.sfx('win'); }
        AQ.render();
        return;
      }
    }
    // اختيار حجر
    if (st.points[idx] && st.points[idx].p === pi && st.points[idx].n > 0) {
      st.sel = { idx: idx, pi: pi };
      AQ.sfx('ui');
      AQ.render();
      var ms = B.movesFrom(st, pi, idx);
      if (!ms.length) AQ.toast('الحجر ده مفيش له حركة');
    } else {
      st.sel = null; AQ.render();
    }
  };

  B.onBar = function (pi) {
    var st = S.game;
    if (!st || st.phase !== 'move') return;
    if (st.turn !== pi || st.bar[pi] <= 0) return;
    st.sel = { fromBar: true, pi: pi };
    AQ.render();
    if (!B.barMoves(st, pi).length) AQ.toast('مفيش مكان تدخل فيه بالنرد ده');
  };

  B.again = function () { S.win = null; B.start(); };
})();
