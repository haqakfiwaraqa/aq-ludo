/* عالقهوة — الطاولة: رسم البورد، الحجر، النرد، الحركة، الفوز، الغرفة الأونلاين. */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S, E = window.LudoEngine, K = window.SoundKit, NS = AQ.NS;
  var app = document.getElementById('app');
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;

  /* ================= البورد ================= */
  function baseRects() {
    return { red: [0.34, 0.34], green: [8.36, 0.34], yellow: [8.36, 8.36], blue: [0.34, 8.36] };
  }

  function boardSVG() {
    var s = '<svg id="board" viewBox="0 0 15 15" xmlns="http://www.w3.org/2000/svg">';
    s += '<defs>';
    E.COLORS.forEach(function (c) {
      s += '<linearGradient id="bs-' + c + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + CL[c] + '"/><stop offset="1" stop-color="' + CD[c] + '"/></linearGradient>';
      s += '<linearGradient id="hc-' + c + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + CL[c] + '"/><stop offset="1" stop-color="' + CH[c] + '"/></linearGradient>';
      s += '<radialGradient id="tk-' + c + '" cx="34%" cy="26%"><stop offset="0" stop-color="' + CL[c] + '"/><stop offset=".65" stop-color="' + CH[c] + '"/><stop offset="1" stop-color="' + CD[c] + '"/></radialGradient>';
    });
    s += '<linearGradient id="woodg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5a33"/><stop offset=".5" stop-color="#6b4225"/><stop offset="1" stop-color="#4a2c18"/></linearGradient>';
    s += '</defs>';

    s += '<rect x="0" y="0" width="15" height="15" rx=".45" fill="url(#woodg)"/>';
    s += '<rect x=".2" y=".2" width="14.6" height="14.6" rx=".32" fill="#f7efdb"/>';
    s += '<rect x=".2" y=".2" width="14.6" height="14.6" rx=".32" fill="none" stroke="#d9c9a3" stroke-width=".035"/>';

    var br = baseRects();
    E.COLORS.forEach(function (c) {
      var p = br[c];
      s += '<rect x="' + p[0] + '" y="' + p[1] + '" width="5.3" height="5.3" rx=".42" fill="url(#bs-' + c + ')" stroke="rgba(0,0,0,.18)" stroke-width=".03"/>';
      s += '<rect x="' + (p[0] + .95) + '" y="' + (p[1] + .95) + '" width="3.4" height="3.4" rx=".34" fill="#fbf6e8" stroke="rgba(0,0,0,.12)" stroke-width=".025"/>';
      E.BASE_SLOTS[c].forEach(function (sl) {
        s += '<circle cx="' + (sl[0] + .5) + '" cy="' + (sl[1] + .5) + '" r=".42" fill="' + CH[c] + '" opacity=".13"/>';
        s += '<circle cx="' + (sl[0] + .5) + '" cy="' + (sl[1] + .5) + '" r=".42" fill="none" stroke="' + CH[c] + '" stroke-opacity=".3" stroke-width=".025" stroke-dasharray=".1 .08"/>';
      });
    });

    for (var i = 0; i < E.PATH.length; i++) {
      var cell = E.PATH[i], x = cell[0], y = cell[1];
      var fill = '#fdf9ee', stroke = 'rgba(120,100,70,.35)';
      var owner = E.START.indexOf(i);
      if (owner >= 0) fill = 'url(#hc-' + E.COLORS[owner] + ')';
      s += '<rect x="' + (x + .03) + '" y="' + (y + .03) + '" width=".94" height=".94" rx=".12" fill="' + fill + '" stroke="' + stroke + '" stroke-width=".028"/>';
      if (owner >= 0) {
        var dirs = { red: 'M.22 0 L-.12 .2 L-.12 -.2 Z', green: 'M0 .22 L.2 -.12 L-.2 -.12 Z', yellow: 'M-.22 0 L.12 -.2 L.12 .2 Z', blue: 'M0 -.22 L.2 .12 L-.2 .12 Z' };
        s += '<g transform="translate(' + (x + .5) + ',' + (y + .5) + ')"><path d="' + dirs[E.COLORS[owner]] + '" fill="#fffaf0" opacity=".85"/></g>';
      } else if (E.isSafe(i)) {
        s += '<g transform="translate(' + (x + .5) + ',' + (y + .5) + ')" opacity=".5"><path d="M0 -.26 L.07 -.08 L.26 -.08 L.11 .04 L.17 .23 L0 .12 L-.17 .23 L-.11 .04 L-.26 -.08 L-.07 -.08 Z" fill="#c8ab6a"/></g>';
      }
    }

    E.COLORS.forEach(function (c) {
      E.HOME_COL[c].forEach(function (h) {
        s += '<rect x="' + (h[0] + .03) + '" y="' + (h[1] + .03) + '" width=".94" height=".94" rx=".12" fill="url(#hc-' + c + ')" stroke="rgba(120,100,70,.3)" stroke-width=".028"/>';
      });
    });

    s += '<rect x="6" y="6" width="3" height="3" fill="#fdf9ee" stroke="rgba(120,100,70,.35)" stroke-width=".03"/>';
    s += '<path d="M6 6 L6 9 L7.5 7.5 Z" fill="' + CH.red + '"/>';
    s += '<path d="M6 6 L9 6 L7.5 7.5 Z" fill="' + CH.green + '"/>';
    s += '<path d="M9 6 L9 9 L7.5 7.5 Z" fill="' + CH.yellow + '"/>';
    s += '<path d="M6 9 L9 9 L7.5 7.5 Z" fill="' + CH.blue + '"/>';
    s += '<circle cx="7.5" cy="7.5" r=".34" fill="#2a1c10" opacity=".92"/>';
    s += '<circle cx="7.5" cy="7.5" r=".26" fill="url(#bs-yellow)"/>';
    s += '<g transform="translate(7.5 7.5)" opacity=".9"><path d="M-.13 -.02 h.26 v.08 a.13 .13 0 0 1 -.13 .13 a.13 .13 0 0 1 -.13 -.13 z M.13 .02 h.05 a.06 .06 0 0 1 0 .12 h-.05 M-.16 .22 h.32" stroke="#3a2410" stroke-width=".035" fill="none" stroke-linecap="round"/></g>';

    s += '<g id="tokens"></g>';
    s += '</svg>';
    return s;
  }

  /* ================= الحجر ================= */
  function tokenPositions() {
    var groups = {}, out = {};
    var st = S.game;
    st.players.forEach(function (p) {
      p.tokens.forEach(function (t) {
        var xy = E.tokenXY(p.color, t);
        var key = (t.pos === -1) ? 'b-' + t.id : (t.pos === E.HOME_POS ? 'h-' + p.color : xy[0].toFixed(2) + ':' + xy[1].toFixed(2));
        (groups[key] = groups[key] || []).push({ p: p, t: t, xy: xy });
      });
    });
    Object.keys(groups).forEach(function (k) {
      var arr = groups[k];
      arr.forEach(function (o, i) {
        var dx = 0, dy = 0;
        if (arr.length > 1) {
          if (o.t.pos === E.HOME_POS) { dx = (i - (arr.length - 1) / 2) * 0.22; }
          else { var a = (i / arr.length) * Math.PI * 2; dx = Math.cos(a) * 0.14; dy = Math.sin(a) * 0.14; }
        }
        out[o.t.id] = [o.xy[0] + dx, o.xy[1] + dy];
      });
    });
    return out;
  }

  function tokensMarkup() {
    var pos = tokenPositions();
    var st = S.game, moves = {};
    (st.moves || []).forEach(function (m) { moves[m.tokenId] = 1; });
    var out = '';
    st.players.forEach(function (p) {
      p.tokens.forEach(function (t) {
        var xy = pos[t.id];
        var movable = moves[t.id] ? ' movable' : '';
        out += '<g class="tk' + movable + '" data-tk="' + t.id + '" style="transform:translate(' + xy[0] + 'px,' + xy[1] + 'px)">' +
          '<circle class="ring" r=".44" fill="none" stroke="#ffe9a8" stroke-width=".06"/>' +
          '<ellipse cx="0" cy=".27" rx=".24" ry=".08" fill="#000" opacity=".3"/>' +
          '<circle r=".35" fill="url(#tk-' + p.color + ')" stroke="#fffdf5" stroke-width=".055"/>' +
          '<circle r=".35" fill="none" stroke="rgba(0,0,0,.22)" stroke-width=".02"/>' +
          '<circle r=".235" fill="#fffaf0" opacity=".96"/>' +
          (p.avatar
            ? '<image href="' + p.avatar + '" x="-.235" y="-.235" width=".47" height=".47" clip-path="url(#clip-' + t.id + ')" preserveAspectRatio="xMidYMid slice"/>'
            : '<text y=".1" text-anchor="middle" font-family="Cairo,sans-serif" font-size=".3" font-weight="700" fill="' + CD[p.color] + '">' + AQ.esc(AQ.initial(p.name)) + '</text>') +
          '</g>';
      });
    });
    return out;
  }

  function clipsMarkup() {
    if (!S.game) return '';
    var s = '<defs>';
    S.game.players.forEach(function (p) {
      p.tokens.forEach(function (t) {
        s += '<clipPath id="clip-' + t.id + '"><circle r=".235"/></clipPath>';
      });
    });
    return s + '</defs>';
  }

  function setXY(tkId, xy) {
    var el = document.querySelector('.tk[data-tk="' + tkId + '"]');
    if (el) el.style.transform = 'translate(' + xy[0] + 'px,' + xy[1] + 'px)';
  }

  /* ================= الشاشة ================= */
  AQ.viewBoard = function () {
    if ((S.activeGame || 'ludo') === 'domino' && window.Domino) return window.Domino.view();
    if ((S.activeGame || 'ludo') === 'backgammon' && window.Backgammon) return window.Backgammon.view();
    if ((S.activeGame || 'ludo') === 'cards' && window.Cards) return window.Cards.view();
    if ((S.activeGame || 'ludo') === 'tarnib' && window.Tarnib) return window.Tarnib.view();
    if ((S.activeGame || 'ludo') === 'basra' && window.Basra) return window.Basra.view();
    if ((S.activeGame || 'ludo') === 'rami' && window.Rami) return window.Rami.view();
    if ((S.activeGame || 'ludo') === 'shayeb' && window.Shayeb) return window.Shayeb.view();
    if ((S.activeGame || 'ludo') === 'tug' && window.Tug) return window.Tug.view();
    if ((S.activeGame || 'ludo') === 'chess' && window.Chess) return window.Chess.view();
    var st = S.game;
    if (!st) return AQ.viewHome();
    var cur = st.players[st.turn];
    var chips = st.players.map(function (p, i) {
      var home = p.tokens.filter(function (t) { return t.pos === E.HOME_POS; }).length;
      return '<div class="bp ' + (i === st.turn ? 'on' : '') + '">' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[p.color] + ',' + CD[p.color] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<div class="nm">' + AQ.esc(p.name) + '</div>' +
        '<div class="sc">في البيت ' + AQ.ar(home) + '</div></div>';
    }).join('');

    var diceVal = st.dice || 1;
    var myTurn = S.mode === 'local' || (S.online && st.turn === myIdx()) || (S.online && S.online.remote);
    var canRoll = st.phase === 'roll' && !S.busy && myTurn;
    var hint = st.phase === 'move'
      ? 'اختار الحجر اللي عايز تحرّكه'
      : (myTurn ? 'دوس على النرد وارمي' : 'مستنيين دور ' + AQ.esc(cur.name));

    return '<div class="screen bscreen">' +
      '<div class="bhead">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" style="padding:5px 10px 5px 7px"><span class="coin" style="width:18px;height:18px;font-size:9px">£</span><b style="font-size:12px">' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="bplayers">' + chips + '</div>' +
      '<div class="table">' + cupSVG() + '<div class="boardwrap">' + boardSVG() + '</div></div>' +
      '<div class="dicebar">' +
        '<div class="dicestage"><div class="tray"></div>' + diceHTML(diceVal) + '</div>' +
        '<div class="diceinfo">' +
          '<div class="turnline"><span class="pdot" style="background:' + CH[cur.color] + '"></span><b>' + AQ.esc(cur.name) + '</b><span>— دورك</span></div>' +
          '<div class="dhint">' + hint + '</div>' +
        '</div>' +
        '<button class="btn primary rollbtn" data-act="roll" ' + (canRoll ? '' : 'disabled') + '>' + AQ.icon('dice', 18) + ' ارمي</button>' +
      '</div>' +
      '<div class="rules-strip">' +
        '<span class="rchip">٤ حجر لكل لاعب</span>' +
        '<span class="rchip">٦ يطلّع الحجر</span>' +
        '<span class="rchip">اللي يكمّل بيته يكسب</span>' +
      '</div>' +
      '<div class="logbox"><div class="lt">آخر الحركات</div>' + logHTML() + '</div>' +
      '<div class="bfoot">' +
        '<button class="btn ghost" data-act="rules">القواعد</button>' +
        '<button class="btn ghost" data-act="sound">الصوت</button>' +
      '</div>' +
      '<div class="toast"></div>' +
      (S.win ? winMarkup() : '') +
    '</div>';
  };

  function cupSVG() {
    return '<svg class="cup" viewBox="0 0 100 100">' +
      '<ellipse cx="52" cy="82" rx="34" ry="8" fill="#000" opacity=".35"/>' +
      '<ellipse cx="52" cy="74" rx="32" ry="10" fill="#f2e8d4"/>' +
      '<ellipse cx="52" cy="72" rx="26" ry="7.5" fill="#e2d6bd"/>' +
      '<path d="M32 46 h40 l-4 22 a16 16 0 0 1 -32 0 z" fill="#fbf5e6"/>' +
      '<ellipse cx="52" cy="46" rx="20" ry="6.5" fill="#fbf5e6"/>' +
      '<ellipse cx="52" cy="46" rx="16.5" ry="5" fill="#6b3a1a"/>' +
      '<ellipse cx="52" cy="45.4" rx="14" ry="3.6" fill="#8a4f22"/>' +
      '<path d="M72 50 a9 9 0 0 1 0 16" fill="none" stroke="#fbf5e6" stroke-width="3.4"/>' +
      '<path d="M44 34 q4 -8 0 -14 M54 32 q5 -9 0 -15" stroke="#fff" stroke-opacity=".22" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '</svg>';
  }

  function diceHTML(v) {
    var ROT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
    var r = ROT[v] || [0, 0];
    var faces = [['f1', 1], ['f2', 2], ['f3', 3], ['f4', 4], ['f5', 5], ['f6', 6]];
    var html = '<div class="dice" id="dice" style="transform:rotateX(' + (720 + r[0]) + 'deg) rotateY(' + (1080 + r[1]) + 'deg)">';
    faces.forEach(function (f) {
      html += '<div class="face ' + f[0] + '">' + pips(f[1]) + '</div>';
    });
    return html + '</div>';
  }
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function pips(v) {
    var on = PIPS[v] || [];
    var s = '';
    for (var i = 0; i < 9; i++) s += on.indexOf(i) >= 0 ? '<span class="pip"></span>' : '<span></span>';
    return s;
  }

  function spinDice(value) {
    var el = document.getElementById('dice');
    if (!el) return;
    var ROT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
    var r = ROT[value] || [0, 0];
    el.style.transition = 'transform .62s cubic-bezier(.2,.9,.25,1)';
    el.style.transform = 'rotateX(' + (720 + r[0]) + 'deg) rotateY(' + (1080 + r[1]) + 'deg)';
  }

  /* ================= الفوز ================= */
  function winMarkup() {
    var w = S.win;
    if (!w) return '';
    var rows = w.order.map(function (p, i) {
      var home = p.tokens.filter(function (t) { return t.pos === E.HOME_POS; }).length;
      return '<div class="rk"><span class="pos">' + AQ.ar(i + 1) + '</span>' +
        '<div class="av" style="background:linear-gradient(155deg,' + CL[p.color] + ',' + CD[p.color] + ')">' +
        (p.avatar ? '<img src="' + p.avatar + '">' : AQ.esc(AQ.initial(p.name))) + '</div>' +
        '<b>' + AQ.esc(p.name) + '</b><small>' + AQ.ar(home) + ' من ٤</small></div>';
    }).join('');
    var conf = '';
    var cols = ['#e3bb6c', '#d9443a', '#27965a', '#2f6cc9', '#f7d47a'];
    for (var i = 0; i < 26; i++) {
      conf += '<span class="cf" style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[i % 5] +
        ';animation-duration:' + (2.4 + Math.random() * 2.2).toFixed(2) + 's;animation-delay:' + (-Math.random() * 3).toFixed(2) + 's"></span>';
    }
    return '<div class="winwrap"><div class="confetti">' + conf + '</div><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,' + CL[w.winner.color] + ',' + CD[w.winner.color] + ')">' +
      (w.winner.avatar ? '<img src="' + w.winner.avatar + '">' : AQ.esc(AQ.initial(w.winner.name))) + '</div>' +
      '<h2>' + (w.winner.gender === 'f' ? 'كسبت يا معلمة!' : 'كسب يا معلم!') + '</h2>' +
      '<p>' + AQ.esc(w.winner.name) + ' خلّص الـ٤ حجر في البيت</p>' +
      '<div class="rank">' + rows + '</div>' +
      '<div class="winbtns">' +
        '<button class="btn primary wide" data-act="again">تاني تاني</button>' +
        '<button class="btn ghost wide" data-act="home">الرئيسية</button>' +
      '</div></div></div>';
  }

  /* ================= الحركة ================= */
  function animateMove(player, token, fromPos, toPos, cb) {
    var sp = S.speed || 1;
    var stepMs = Math.round(105 / sp);
    if (fromPos === -1) {
      setXY(token.id, E.tokenXY(player.color, { pos: 0, id: token.id }));
      AQ.sfx('step');
      setTimeout(cb, stepMs * 1.7);
      return;
    }
    var i = fromPos;
    var timer = setInterval(function () {
      i++;
      setXY(token.id, E.tokenXY(player.color, { pos: i, id: token.id }));
      AQ.sfx('step');
      if (i >= toPos) { clearInterval(timer); setTimeout(cb, Math.round(130 / sp)); }
    }, stepMs);
  }

  function animateCaptureToBase(list, cb) {
    list.forEach(function (c) {
      var pl = S.game.players.filter(function (p) { return p.color === c.color; })[0];
      if (!pl) return;
      var tk = pl.tokens.filter(function (t) { return t.id === c.tokenId; })[0];
      if (!tk) return;
      setXY(tk.id, E.tokenXY(pl.color, { pos: -1, id: tk.id }));
    });
    setTimeout(cb, 340);
  }

  /* ================= السجل ================= */
  function pushLog(color, text) {
    S.log = S.log || [];
    S.log.unshift({ color: color, text: text });
    if (S.log.length > 8) S.log.length = 8;
  }
  function logHTML() {
    var l = (S.log || []).slice(0, 3);
    if (!l.length) return '<div class="logline" style="color:#7f6d55">لسه مفيش حركات — ارمي النرد</div>';
    return l.map(function (e) {
      return '<div class="logline"><i style="background:' + CH[e.color] + '"></i>' + AQ.esc(e.text) + '</div>';
    }).join('');
  }

  /* ================= التدفق ================= */
  AQ.startLocal = function () {
    if ((S.activeGame || 'ludo') === 'domino' && window.Domino) return window.Domino.start();
    if ((S.activeGame || 'ludo') === 'backgammon' && window.Backgammon) return window.Backgammon.start();
    if ((S.activeGame || 'ludo') === 'cards' && window.Cards) return window.Cards.start();
    if ((S.activeGame || 'ludo') === 'tarnib' && window.Tarnib) return window.Tarnib.start();
    if ((S.activeGame || 'ludo') === 'basra' && window.Basra) return window.Basra.start();
    if ((S.activeGame || 'ludo') === 'rami' && window.Rami) return window.Rami.start();
    if ((S.activeGame || 'ludo') === 'shayeb' && window.Shayeb) return window.Shayeb.start();
    if ((S.activeGame || 'ludo') === 'tug' && window.Tug) return window.Tug.start();
    if ((S.activeGame || 'ludo') === 'chess' && window.Chess) return window.Chess.start();
    S.mode = 'local';
    var players = S.players.map(function (p, i) {
      return { name: p.name || ('لاعب ' + (i + 1)), avatar: p.avatar, gender: p.gender };
    });
    S.game = E.createGame(players);
    S.win = null;
    S.log = [];
    S.view = 'board';
    AQ.render();
    var p0 = S.game.players[0];
    AQ.toast('يلا بينا! دور ' + p0.name + (p0.gender === 'f' ? ' ترمي' : ' يرمي'));
    AQ.sfx('ui');
  };

  AQ.doRoll = function () {
    var st = S.game;
    if (!st || S.busy || st.phase !== 'roll' || st.winner) return;
    if (S.mode === 'online') { onlineSend({ type: 'roll' }); return; }
    S.busy = true;
    var cur = st.players[st.turn];
    var ev = E.roll(st, S.rng);
    pushLog(cur.color, cur.name + ' رمى ' + AQ.ar(ev.value));
    spinDice(ev.value);
    AQ.sfx('dice');
    setTimeout(function () {
      S.busy = false;
      if (ev.forcedPass) {
        AQ.render();
        if (ev.note === 'three-sixes') AQ.toast('تلات ستات ورا بعض — الدور يروح');
        else AQ.toast('مفيش حركة للأسف، الدور على ' + S.game.players[S.game.turn].name);
        return;
      }
      AQ.render();
      if (ev.value === 6) AQ.toast(AQ.say(AQ.LUCK, cur.gender) + ' — ستة!');
    }, Math.round(700 / (S.speed || 1)));
  };

  AQ.onToken = function (id) {
    var st = S.game;
    if (!st || S.busy || st.phase !== 'move') return;
    var mv = (st.moves || []).filter(function (m) { return m.tokenId === id; })[0];
    if (!mv) return;
    if (S.mode === 'online') {
      if (!AQ.isMyTurn(st)) return;
      onlineSend({ type: 'move', tokenId: id });
      return;
    }
    S.busy = true;
    var player = st.players[st.turn];
    var token = player.tokens.filter(function (t) { return t.id === id; })[0];
    var from = token.pos, to = mv.to;
    var ev = E.applyMove(st, id);
    if (!ev) { S.busy = false; return; }

    animateMove(player, token, from, to, function () {
      var after = function () {
        S.busy = false;
        if (ev.type === 'win') { AQ.sfx('win'); finishGame(); return; }
        if (ev.captured && ev.captured.length) {
          AQ.sfx('capture');
          var victim = st.players.filter(function (p) { return p.color === ev.captured[0].color; })[0];
          pushLog(player.color, player.name + ' أكل حجر ' + (victim ? victim.name : ''));
          AQ.render();
          AQ.toast(AQ.say(AQ.PRAISE, player.gender) + ' — ' + (victim ? victim.name : 'الخصم') + ' رجع القاعدة', true);
          return;
        }
        if (ev.home) {
          AQ.sfx('cheer');
          pushLog(player.color, player.name + ' دخّل حجر البيت');
          AQ.render();
          var three = player.tokens.filter(function (t) { return t.pos === E.HOME_POS; }).length;
          if (three === 3) AQ.toast('قرب يكسب يا جماعة! ' + player.name + ' باقي له حجر', true);
          else AQ.toast('حجر في البيت! ' + AQ.say(AQ.CHEER, player.gender));
          return;
        }
        pushLog(player.color, player.name + ' حرّك حجر ' + AQ.ar(ev.value));
        AQ.render();
        if (ev.extra) AQ.toast('ستة — ترمي تاني');
        else if (S.mode === 'local') AQ.toast('دور ' + st.players[st.turn].name + ' — سلّم الموبايل');
      };
      if (ev.captured && ev.captured.length) animateCaptureToBase(ev.captured, after);
      else after();
    });
  };

  function finishGame() {
    var st = S.game;
    var winner = st.players.filter(function (p) { return p.id === st.winner; })[0] || st.players[0];
    var order = [winner].concat(st.players.filter(function (p) { return p !== winner; }).sort(function (a, b) {
      var ha = a.tokens.filter(function (t) { return t.pos === E.HOME_POS; }).length;
      var hb = b.tokens.filter(function (t) { return t.pos === E.HOME_POS; }).length;
      return hb - ha;
    }));
    S.win = { winner: winner, order: order };
    AQ.render();
  }
  AQ.finishGame = finishGame;

  /* ================= أونلاين ================= */
  /* ---------- أونلاين عام: أي لعبة تتبعت حالتها ---------- */
  function gameObj() {
    var g = S.activeGame;
    if (g === 'domino') return window.Domino;
    if (g === 'backgammon') return window.Backgammon;
    if (g === 'cards') return window.Cards;
    if (g === 'tarnib') return window.Tarnib;
    if (g === 'basra') return window.Basra;
    if (g === 'rami') return window.Rami;
    if (g === 'shayeb') return window.Shayeb;
    if (g === 'tug') return window.Tug;
    if (g === 'chess') return window.Chess;
    return null;
  }
  AQ.gameObj = gameObj;

  function applyLocal(method, args) {
    var G = gameObj();
    if (!G || typeof G[method] !== 'function') return;
    G[method].apply(G, args || []);
  }

  AQ.pushState = function () {
    if (!S.online || !S.online.ws || !S.online.host || S.online.auth || !S.game) return;
    onlineSend({ type: 'gstate', game: S.activeGame, state: S.game });
  };

  AQ.sheetSwapAsk = function () {
    var a = S.online && S.online.swapAsk;
    if (!a) return;
    var html = '<div class="swk-back"><div class="swk"><div class="swk-h"><b>طلب تبديل مكان</b></div>' +
      '<div class="note-card"><b>' + AQ.esc(a.from) + '</b><p>عايز ياخد مكانك في المقعد ' + AQ.ar(a.seat + 1) + ' ويكمّل هو اللعب. توافق؟</p></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
      '<button class="btn primary wide" data-act="swap-yes">وافق</button>' +
      '<button class="btn ghost wide" data-act="swap-no">لأ، أنا بكمل</button></div></div></div>';
    var host = document.getElementById('app') || document.body;
    var d = document.createElement('div');
    d.id = 'swap-ask';
    d.innerHTML = html;
    host.appendChild(d);
  };

  AQ.closeSwapAsk = function () {
    var d = document.getElementById('swap-ask');
    if (d) d.remove();
    if (S.online) S.online.swapAsk = null;
  };

  AQ.tugTap = function (i) {
    var st = S.game;
    if (!st || !window.Tug || st.phase !== 'play') return;
    var p = st.players[st.turn];
    var c = p && p.hand ? p.hand[i] : null;
    if (!c) return;
    if (c.kind === 'wild' || c.kind === 'wild4') { S.pick = i; AQ.render(); return; }
    AQ.act('onCard', [i]);
  };

  AQ.dominoTap = function (idx) {
    var st = S.game;
    if (!st || !window.Domino) return;
    var mv = window.Domino.moves(st).filter(function (m) { return m.i === idx; });
    if (!mv.length) { AQ.toast('الحجر ده مش نافع دلوقتي'); return; }
    if (mv.length > 1) { S.pendingTile = idx; AQ.render(); return; }
    AQ.act('onTile', [idx]);
  };

  AQ.act = function (method, args) {
    var st = S.game;
    if (S.mode !== 'online') { applyLocal(method, args); return; }
    if (S.online && (S.online.spectator || S.online.seat == null)) { AQ.toast('إنت متفرج — مش بتلعب'); return; }
    if (!st) return;
    if (method === 'onSquare' || method === 'onPoint' || method === 'onBar') { applyLocal(method, args); return; }
    var pi = myIdx();
    var turn = (st.turn != null) ? st.turn : (st.bidTurn != null ? st.bidTurn : 0);
    if (st.phase === 'bid' && st.bidTurn != null) turn = st.bidTurn;
    if (method !== 'nextRound' && typeof turn === 'number' && turn !== pi) { AQ.toast('مستنيين دور حد تاني'); return; }
    if (S.online.auth) { onlineSend({ type: 'gmove', payload: { method: method, args: args } }); return; }
    if (S.online.host) { applyLocal(method, args); AQ.pushState(); }
    else onlineSend({ type: 'gmove', payload: { method: method, args: args } });
  };

  AQ.applyRemote = function (payload) {
    if (!payload) return;
    if (S.online) S.online.remote = true;
    applyLocal(payload.method, payload.args);
    if (S.online) S.online.remote = false;
    AQ.render();
    AQ.pushState();
  };

  function myIdx() {
    if (!S.online) return 0;
    if (S.online.pi != null) return S.online.pi;
    return S.online.seat == null ? -1 : S.online.seat;
  }
  AQ.myIdx = myIdx;

  AQ.isMyTurn = function (st) {
    if (S.mode !== 'online') return true;
    if (S.online && S.online.remote) return true;
    var t = (st.turn != null) ? st.turn : (st.bidTurn != null ? st.bidTurn : 0);
    return t === myIdx();
  };

  function onlineSend(msg) {
    if (S.online && S.online.ws && S.online.ws.readyState === 1) S.online.ws.send(JSON.stringify(msg));
  }
  AQ.onlineSend = onlineSend;

  function offlineToast(ws) {
    if (S.online && S.online.ws && S.online.ws !== ws) return;
    S.online = null;
    AQ.toast('اللعب أونلاين مش متاح على اللينك ده — العبوا على نفس الموبايل');
    if (S.view !== 'board') { S.view = 'home'; AQ.render(); }
  }

  AQ.connectOnline = function (mode, code) {
    var proto = location.protocol === 'https:' ? 'wss' : 'ws';
    var me = S.players[0];
    var ws = new WebSocket(proto + '://' + location.host + '/ws');
    var token = 'tk' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    S.online = { ws: ws, code: null, seat: null, seats: [], mode: mode, token: token };
    var opened = false;
    ws.onerror = function () { if (!opened) offlineToast(ws); };
    ws.onopen = function () {
      opened = true;
      ws.send(JSON.stringify({
        type: mode === 'create' ? 'create' : 'join',
        code: code, name: me.name, avatar: me.avatar, gender: me.gender, token: token
      }));
    };
    ws.onmessage = function (e) {
      var m = JSON.parse(e.data);
      if (m.type === 'room') {
        S.online.code = m.code; S.online.seat = m.seat; S.online.seats = m.seats; S.online.watching = m.watching || [];
        if (m.host != null) S.online.host = !!m.host;
        if (m.auth != null) S.online.auth = !!m.auth;
        if (m.game) S.activeGame = m.game;
        if (!(S.online.host && S.game && m.started)) S.view = 'room';
        AQ.render();
      } else if (m.type === 'state') {
        if (m.game && m.game !== 'ludo') {
          S.game = m.state; S.activeGame = m.game; S.mode = 'online';
          S.online.seat = (m.seat == null) ? null : m.seat;
          S.online.spectator = m.seat == null;
          S.view = 'board'; AQ.render(); return;
        }
        var prev = S.game;
        S.game = m.state;
        S.online.seats = m.seats || S.online.seats;
        if (m.seat != null) S.online.seat = m.seat;
        if (S.game.phase === 'over' && S.game.winner) { S.view = 'board'; AQ.render(); finishGame(); return; }
        S.view = 'board';
        AQ.render();
        diffSounds(prev, m.state);
      } else if (m.type === 'gstate') {
        S.game = m.state;
        if (m.game) S.activeGame = m.game;
        S.mode = 'online';
        clearTimeout(S.online.startT);
        if (m.auth != null) S.online.auth = !!m.auth;
        if (m.code) S.online.code = m.code;
        S.online.seat = (m.seat == null) ? null : m.seat;
        if (m.seats) S.online.seats = m.seats;
        S.online.pi = null;
        if (S.online.seat != null && S.online.seats) {
          var n0 = 0;
          S.online.seats.forEach(function (x, i) {
            if (x && x.name) { if (i === S.online.seat) S.online.pi = n0; n0++; }
          });
        }
        S.online.spectator = !!m.spectator || m.seat == null;
        S.view = 'board';
        AQ.render();
      } else if (m.type === 'swap-ask') {
        S.online.swapAsk = { from: m.from, seat: m.seat };
        AQ.sheetSwapAsk();
      } else if (m.type === 'swap-pending') {
        AQ.toast('بعتنا طلب لـ' + (m.to || 'اللي قاعد') + ' — مستنيين موافقته');
      } else if (m.type === 'swap-denied') {
        AQ.toast('مش وافق يبدّلك مكانه');
      } else if (m.type === 'seat-lost') {
        S.online.seat = null; S.online.spectator = true;
        AQ.toast((m.name || 'حد') + ' خد مكانك — إنت متفرج دلوقتي');
        AQ.render();
      } else if (m.type === 'gmove') {
        AQ.applyRemote(m.payload);
      } else if (m.type === 'queue') {
        if (S.online) S.online.queueSize = m.size;
        AQ.toast('بندور على ناس… (' + AQ.ar(m.size) + ')');
      } else if (m.type === 'error') {
        AQ.toast(m.message || 'حصلت مشكلة');
      }
    };
    ws.onclose = function () {
      if (!opened) { offlineToast(ws); return; }
      if (S.mode !== 'online' || !S.online || !S.online.code) return;
      if (!S.game) { AQ.toast('الاتصال بالغرفة قفل'); return; }
      AQ.toast('الاتصال قفل — بنحاول نرجع…');
      var tries = 0;
      var retry = function () {
        if (tries++ > 8) { AQ.toast('مش قادرين نرجع للغرفة'); return; }
        var w2 = new WebSocket(proto + '://' + location.host + '/ws');
        w2.onopen = function () { w2.send(JSON.stringify({ type: 'rejoin', code: S.online.code, token: S.online.token })); };
        w2.onmessage = function (ev) {
          var mm = JSON.parse(ev.data);
          if (mm.type === 'room' || mm.type === 'gstate') {
            S.online.ws = w2;
            if (mm.type === 'gstate') {
              S.game = mm.state; S.mode = 'online'; S.online.auth = !!mm.auth;
              S.online.seat = mm.seat == null ? null : mm.seat;
              if (mm.seats) S.online.seats = mm.seats;
              S.online.pi = mm.seat == null ? null : mm.seat;
              S.view = 'board'; AQ.render();
            }
            AQ.toast('رجعنا للطاولة');
            w2.onclose = ws.onclose;
            return;
          }
        };
        w2.onclose = function () { setTimeout(retry, 2500); };
      };
      setTimeout(retry, 1500);
    };
  };

  AQ.connectQuick = function () {
    var proto = location.protocol === 'https:' ? 'wss' : 'ws';
    var me = S.players[0];
    var ws = new WebSocket(proto + '://' + location.host + '/ws');
    S.online = { ws: ws, code: null, seat: null, seats: [], mode: 'quick', quick: true };
    var qopened = false;
    ws.onerror = function () { if (!qopened) offlineToast(ws); };
    ws.onclose = function () { if (!qopened) offlineToast(ws); };
    ws.onopen = function () {
      qopened = true;
      ws.send(JSON.stringify({ type: 'quick', game: S.activeGame, name: me.name, avatar: me.avatar, gender: me.gender }));
    };
    ws.onmessage = function (e) {
      var m = JSON.parse(e.data);
      if (m.type === 'queue') { if (S.online) S.online.queueSize = m.size; AQ.toast('بندور على ناس… (' + AQ.ar(m.size) + (m.need ? ' من ' + AQ.ar(m.need) : '') + ')'); return; }
      if (m.type === 'gstate') {
        S.game = m.state; if (m.game) S.activeGame = m.game;
        S.mode = 'online';
        if (m.auth != null) S.online.auth = !!m.auth;
        if (m.code) S.online.code = m.code;
        S.online.seat = (m.seat == null) ? null : m.seat;
        if (m.seats) S.online.seats = m.seats;
        S.online.pi = (m.seat == null) ? null : m.seat;
        S.online.spectator = false;
        clearTimeout(S.online.startT);
        S.view = 'board';
        AQ.render();
        return;
      }
      if (m.type === 'state') {
        var prev = S.game;
        S.game = m.state;
        S.online.seats = m.seats || S.online.seats;
        if (m.seat != null) S.online.seat = m.seat;
        S.view = 'board';
        AQ.render();
        diffSounds(prev, m.state);
        return;
      }
      if (m.type === 'error') AQ.toast(m.message || 'حصلت مشكلة');
    };
  };

  function diffSounds(prev, next) {
    if (!prev || !next || !next.players || !next.players[0] || !next.players[0].tokens) return;
    var moved = false;
    next.players.forEach(function (p) {
      p.tokens.forEach(function (t, i) {
        var old = prev.players.filter(function (q) { return q.color === p.color; })[0].tokens[i];
        if (old.pos !== t.pos) moved = true;
      });
    });
    if (moved) AQ.sfx('step');
  }

  /* ================= الراوتر ================= */
  AQ.render = function () {
    var v = S.view;
    var html = v === 'setup' ? AQ.viewSetup() : v === 'room' ? AQ.viewRoom() : v === 'board' ? AQ.viewBoard()
      : v === 'menu' ? AQ.viewHome() : (AQ.viewTable ? AQ.viewTable() : AQ.viewHome());
    app.innerHTML = html;
    if (v === 'board') {
      var g = document.querySelector('#board #tokens');
      if (g) g.innerHTML = clipsMarkup() + tokensMarkup();
    }
    AQ.renderSheet();
    if (S.online && S.online.swapAsk && !document.getElementById('swap-ask')) AQ.sheetSwapAsk();
  };

  AQ.go = function (v) { S.view = v; AQ.render(); };

  /* ================= الأحداث ================= */
  var fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.style.display = 'none';
  document.body.appendChild(fileInput);
  var uploadTarget = -1;
  fileInput.addEventListener('change', function () {
    var f = fileInput.files && fileInput.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        var s = Math.min(img.width, img.height);
        c.width = c.height = 160;
        var ctx = c.getContext('2d');
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
        var data = c.toDataURL('image/jpeg', 0.86);
        if (uploadTarget >= 0) { S.players[uploadTarget].avatar = data; AQ.render(); }
        else if (S.mode === 'online' && S.online) { S.players[0].avatar = data; onlineSend({ type: 'profile', avatar: data, name: S.players[0].name, gender: S.players[0].gender }); }
      };
      img.src = r.result;
    };
    r.readAsDataURL(f);
    fileInput.value = '';
  });

  app.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    var ckp = e.target.closest('.ck[data-pt]');
    if (ckp) { AQ.act('onPoint', [+ckp.getAttribute('data-pt')]); return; }
    var ckb = e.target.closest('.ck[data-bar]');
    if (ckb) { AQ.act('onBar', [+ckb.getAttribute('data-bar')]); return; }
    var sq = e.target.closest('.sq[data-sq]');
    if (sq) { AQ.act('onSquare', [+sq.getAttribute('data-sq')]); return; }
    var uc = e.target.closest('.uc[data-ucard]');
    if (uc && S.activeGame === 'tug') { AQ.tugTap(+uc.getAttribute('data-ucard')); return; }
    if (uc) { AQ.act('onCard', [+uc.getAttribute('data-ucard')]); return; }
    var sc = e.target.closest('.cc[data-scard]');
    if (sc) { AQ.act('onDraw', [+sc.getAttribute('data-scard')]); return; }
    var rc = e.target.closest('.cc[data-rcard]');
    if (rc) {
      if (S.activeGame === 'rami' && window.Rami) { window.Rami.onCard(+rc.getAttribute('data-rcard')); return; }
      AQ.act('onCard', [+rc.getAttribute('data-rcard')]); return;
    }
    var bc = e.target.closest('.cc[data-bcard]');
    if (bc) { AQ.act('onCard', [+bc.getAttribute('data-bcard')]); return; }
    var tc = e.target.closest('.cc[data-tcard]');
    if (tc) { AQ.act('onCard', [+tc.getAttribute('data-tcard')]); return; }
    var cc = e.target.closest('.cc[data-card]');
    if (cc) { AQ.act('onCard', [+cc.getAttribute('data-card')]); return; }
    var dt = e.target.closest('.dt[data-tile]');
    if (dt) {
      if (S.activeGame === 'domino') { AQ.dominoTap(+dt.getAttribute('data-tile')); return; }
      AQ.act('onTile', [+dt.getAttribute('data-tile')]); return;
    }
    var tk = e.target.closest('.tk');
    if (tk && tk.getAttribute('data-tk')) { AQ.onToken(tk.getAttribute('data-tk')); return; }
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'mode-local') { S.mode = 'local'; AQ.sfx('ui'); AQ.go('setup'); }
    else if (act === 'mode-room') {
      AQ.sfx('ui');
      var params = new URLSearchParams(location.search);
      var c = params.get('code');
      S.mode = 'online';
      if (c) { AQ.connectOnline('join', c); } else { AQ.connectOnline('create'); }
      AQ.go('room');
    }
    else if (act === 'home') { S.view = 'table'; S.game = null; S.win = null; AQ.render(); }
    else if (act === 'menu') { S.view = 'menu'; AQ.render(); }
    else if (act === 'start-local' || act === 'start-active') { AQ.startLocal(); }
    else if (act === 'pick-game') {
      var gid = t.getAttribute('data-game');
      S.activeGame = gid; AQ.sfx('ui'); AQ.go('setup');
    }
    else if (act === 'soon') { AQ.toast('اللعبة دي لسه بنجهزها — قريب'); }
    else if (act === 'draw') { AQ.act('doDraw', []); }
    else if (act === 'next-round') { if (S.mode === 'online') AQ.act('nextRound'); else if (window.Domino) window.Domino.nextRound(); }
    else if (act === 'domino-again') { if (S.mode === 'online') AQ.act('nextRound'); else if (window.Domino) window.Domino.again(); }
    else if (act === 'side') {
      var sd = t.getAttribute('data-side'), pi0 = S.pendingTile;
      S.pendingTile = null;
      if (pi0 != null) {
        if (S.mode === 'online') onlineSend({ type: 'gmove', payload: { method: 'onTile', args: [pi0, sd] } });
        else if (window.Domino) window.Domino.playNow(pi0, sd);
      }
    }
    else if (act === 'side-cancel') { S.pendingTile = null; AQ.render(); }
    else if (act === 'c-again') { if (window.Chess) window.Chess.again(); }
    else if (act === 'c-color') { if (window.Chess) window.Chess.pickColor(t.getAttribute('data-color')); }
    else if (act === 'u-draw') { AQ.act('doDraw', []); }
    else if (act === 'u-color') {
      var ci0 = +t.getAttribute('data-color'), pk0 = S.pick;
      S.pick = null;
      if (S.mode === 'online') { if (pk0 != null) onlineSend({ type: 'gmove', payload: { method: 'onCard', args: [pk0, ci0] } }); }
      else if (window.Tug) { S.pick = pk0; window.Tug.chooseColor(ci0); }
    }
    else if (act === 'u-again') { if (window.Tug) window.Tug.again(); }
    else if (act === 's-next') { if (window.Shayeb) window.Shayeb.nextRound(); }
    else if (act === 's-again') { if (window.Shayeb) window.Shayeb.again(); }
    else if (act === 'r-draw-stock') { AQ.act('drawStock', []); }
    else if (act === 'r-take') { AQ.act('takeDiscard', []); }
    else if (act === 'r-meld') {
      if (S.mode === 'online') { var mk0 = (AQ.S.pick || []).slice(); AQ.S.pick = []; AQ.render(); onlineSend({ type: 'gmove', payload: { method: 'meld', args: [mk0] } }); }
      else if (window.Rami) window.Rami.meld();
    }
    else if (act === 'r-discard') {
      var dIdx = (AQ.S.pick || [])[0];
      if (dIdx == null) return;
      AQ.S.pick = [];
      if (S.mode === 'online') onlineSend({ type: 'gmove', payload: { method: 'discard', args: [dIdx] } });
      else if (window.Rami) window.Rami.discard(dIdx);
    }
    else if (act === 'r-next') { if (window.Rami) window.Rami.nextRound(); }
    else if (act === 'r-again') { if (window.Rami) window.Rami.again(); }
    else if (act === 'b-next') { if (window.Basra) window.Basra.nextRound(); }
    else if (act === 'b-again') { if (window.Basra) window.Basra.again(); }
    else if (act === 't-num') { AQ.act('setNum', [+t.getAttribute('data-num')]); }
    else if (act === 't-bid') { AQ.act('doBid', [t.getAttribute('data-suit')]); }
    else if (act === 't-pass') { AQ.act('doPass', []); }
    else if (act === 't-next') { if (window.Tarnib) window.Tarnib.nextRound(); }
    else if (act === 't-again') { if (window.Tarnib) window.Tarnib.again(); }
    else if (act === 'bid') { AQ.act('doBid', [t.getAttribute('data-choice') || 'hokm', t.getAttribute('data-suit')]); }
    else if (act === 'do-discard') { if (window.Cards) window.Cards.doDiscard(); }
    else if (act === 'auto-discard') { if (window.Cards) window.Cards.uiAutoDiscard(); }
    else if (act === 'cards-next') { if (window.Cards) window.Cards.nextRound(); }
    else if (act === 'cards-again') { if (window.Cards) window.Cards.again(); }
    if (S.online && S.online.host && !S.online.auth && S.game) setTimeout(function () { AQ.pushState(); }, 80);
    else if (act === 'bg-roll') { AQ.act('doRoll'); }
    else if (act === 'bg-again') { if (window.Backgammon) window.Backgammon.again(); }
    else if (act === 'swap-yes') { onlineSend({ type: 'swap-answer', accept: true }); AQ.closeSwapAsk(); }
    else if (act === 'swap-no') { onlineSend({ type: 'swap-answer', accept: false }); AQ.closeSwapAsk(); }
    else if (act === 'take-seat') { AQ.sfx('ui'); onlineSend({ type: 'claim', seat: +t.getAttribute('data-seat'), takeover: true, name: S.players[0].name, avatar: S.players[0].avatar, gender: S.players[0].gender }); }
    else if (act === 'claim-seat') { AQ.sfx('ui'); onlineSend({ type: 'claim', seat: +t.getAttribute('data-seat'), name: S.players[0].name, avatar: S.players[0].avatar, gender: S.players[0].gender }); }
    else if (act === 'watch-mode') { AQ.sfx('ui'); onlineSend({ type: 'watch' }); }
    else if (act === 'start-online') {
      var G0 = gameObj();
      if (S.activeGame === 'ludo' || !G0) { onlineSend({ type: 'start' }); return; }
      var seats = (S.online && S.online.seats) || [];
      var need = { domino: 2, backgammon: 2, cards: 4, tarnib: 4, basra: 2, rami: 2, shayeb: 4, tug: 2, chess: 2 }[S.activeGame] || 2;
      var sitters = [];
      seats.forEach(function (x, i) { if (x && x.name) sitters.push({ seat: i, p: x }); });
      if (sitters.length < need) {
        AQ.toast('اللعبة دي محتاجة ' + AQ.ar(need) + ' قاعدين — فيه ' + AQ.ar(sitters.length) + ' بس');
        return;
      }
      S.players = sitters.map(function (x) {
        return { name: x.p.name, avatar: x.p.avatar || null, gender: x.p.gender || 'm' };
      });
      S.online.pi = null;
      sitters.forEach(function (x, i) { if (x.seat === S.online.seat) S.online.pi = i; });
      if (S.online.pi == null) { AQ.toast('اقعد في مكان الأول عشان تلعب'); return; }
      onlineSend({ type: 'start', game: S.activeGame, seats: sitters.map(function (x) { return x.seat; }) });
      S.online.host = true;
      S.mode = 'online';
      S.online.auth = true;
      AQ.toast('بنجهّز الطاولة…');
      S.view = 'board';
      AQ.render();
      clearTimeout(S.online.startT);
      S.online.startT = setTimeout(function () {
        if (S.online && S.online.auth && !S.game) {
          S.online.auth = false;
          S.view = 'room';
          AQ.render();
          AQ.toast('اللعبة مش جاهزة على السيرفر — ما بدأناش');
        }
      }, 4000);
      S.mode = 'online';
      AQ.pushState();
      S.view = 'board';
      AQ.render();
    }
    else if (act === 'roll') { AQ.doRoll(); }
    else if (act === 'again') { S.win = null; AQ.startLocal(); }
    else if (act === 'sound') { S.sheet = true; AQ.renderSheet(); }
    else if (act === 'close-sheet') { S.sheet = false; AQ.renderSheet(); }
    else if (act === 'toggle-mute') { AQ.setMuted(!S.muted); }
    else if (act === 'gender') {
      var i = +t.getAttribute('data-i');
      S.players[i].gender = t.getAttribute('data-g');
      AQ.sfx('ui'); AQ.render();
    }
    else if (act === 'avatar') { uploadTarget = +t.getAttribute('data-i'); fileInput.click(); }
    else if (act === 'rules') { S.sheetMode = 'rules'; S.sheet = true; AQ.renderSheet(); }
    else if (act === 'quick') { AQ.sfx('ui'); S.mode = 'online'; S.online = { quick: true, seats: [] }; AQ.connectQuick(); AQ.go('room'); }
    else if (act === 'add-friend') { S.sheetMode = 'friend'; S.sheet = true; AQ.renderSheet(); setTimeout(function () { var el = document.getElementById('friendName'); if (el) el.focus(); }, 320); }
    else if (act === 'save-friend') {
      var el = document.getElementById('friendName');
      var nm = el && el.value.trim();
      if (nm) { AQ.friends.push({ name: nm, avatar: null }); AQ.saveFriends(); }
      S.sheet = false; AQ.renderSheet(); AQ.render();
    }
    else if (act === 'invite-friend') {
      var fi = +t.getAttribute('data-i');
      var f = AQ.friends[fi];
      if (!f) return;
      S.inviteName = f.name;
      AQ.connectOnline('create');
      AQ.sheet = false; AQ.renderSheet();
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        if (S.online && S.online.code) {
          clearInterval(iv);
          S.inviteLink = location.origin + '/?code=' + S.online.code;
          S.sheetMode = 'invite'; S.sheet = true; AQ.renderSheet();
        } else if (tries > 40) clearInterval(iv);
      }, 100);
    }
    else if (act === 'copy-invite') {
      if (navigator.clipboard && S.inviteLink) navigator.clipboard.writeText(S.inviteLink);
      AQ.toast('اتنسخ لينك الدعوة');
    }
    else if (act === 'wallet') { AQ.toast('رصيدك ' + AQ.ar(S.balance) + ' جنيه — الشحن قريب'); }
    else if (act === 'copy-code') {
      var code = S.online && S.online.code;
      if (code && navigator.clipboard) navigator.clipboard.writeText(code);
      AQ.toast('اتنسخ الكود: ' + code);
    }
  });

  app.addEventListener('input', function (e) {
    if (e.target.classList.contains('pname')) S.players[+e.target.getAttribute('data-i')].name = e.target.value;
    if (e.target.getAttribute('data-act') === 'vol') {
      var v = +e.target.value / 100;
      e.target.style.setProperty('--p', e.target.value + '%');
      AQ.setVol(v);
    }
  });

  function unlock() {
    K.init();
    K.startAmbience();
    if (K.ctx && K.ctx.state === 'suspended') K.ctx.resume();
    if (K.master) K.master.gain.value = S.muted ? 0 : S.vol;
  }
  document.addEventListener('pointerdown', unlock, { once: true });
  AQ.unlock = unlock;

  AQ.render();
})();
