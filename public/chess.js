/* عالقهوة — شطرنج (إنت ضد الكمبيوتر، قواعد كاملة: كش، كش مات، تعادل، ترقية، كاستلينج، إن باسان) */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;
  var C = window.Chess = {};

  var GLYPH = {
    wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
    bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
  };
  var NAMES = { K: 'الملك', Q: 'الوزير', R: 'الرخ', B: 'الفيل', N: 'الحصان', P: 'الجندي' };
  C.GLYPH = GLYPH; C.NAMES = NAMES;

  /* اللوحة: مصفوفة ٦٤ (0..63) من الصف ٨ (index 0) للصف ١ */
  function startBoard() {
    var b = new Array(64).fill(null);
    var back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    for (var i = 0; i < 8; i++) {
      b[i] = { c: 'b', t: back[i] };
      b[8 + i] = { c: 'b', t: 'P' };
      b[48 + i] = { c: 'w', t: 'P' };
      b[56 + i] = { c: 'w', t: back[i] };
    }
    return b;
  }

  C.createGame = function (opts) {
    opts = opts || {};
    return {
      game: 'chess',
      board: startBoard(),
      turn: 'w',
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      ep: null,             // خانة الإن باسان
      halfmove: 0, fullmove: 1,
      phase: 'play', result: null, winner: null,
      lastMove: null, selected: null, moves: [],
      humanColor: opts.humanColor || 'w', aiColor: enemy(opts.humanColor || 'w'), aiThinking: false,
      history: [], log: []
    };
  };

  function idx(f, r) { return r * 8 + f; }
  function fileOf(i) { return i % 8; }
  function rankOf(i) { return Math.floor(i / 8); }
  function onBoard(f, r) { return f >= 0 && f < 8 && r >= 0 && r < 8; }
  function enemy(c) { return c === 'w' ? 'b' : 'w'; }

  /* ---------- توليد الحركات ---------- */
  var DIRS = {
    N: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]],
    B: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
    R: [[1, 0], [-1, 0], [0, 1], [0, -1]],
    Q: [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]],
    K: [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]
  };

  function pseudoMoves(st, color, forAttack) {
    var out = [], b = st.board;
    for (var i = 0; i < 64; i++) {
      var p = b[i];
      if (!p || p.c !== color) continue;
      var f = fileOf(i), r = rankOf(i);
      if (p.t === 'P') {
        var dir = color === 'w' ? -1 : 1;
        var startRank = color === 'w' ? 6 : 1;
        var one = idx(f, r + dir);
        if (onBoard(f, r + dir) && !b[one]) {
          out.push({ from: i, to: one, promo: (rankOf(one) === 0 || rankOf(one) === 7) ? 'Q' : null });
          if (r === startRank && !b[idx(f, r + 2 * dir)]) out.push({ from: i, to: idx(f, r + 2 * dir) });
        }
        [-1, 1].forEach(function (df) {
          var tf = f + df, tr = r + dir;
          if (!onBoard(tf, tr)) return;
          var ti = idx(tf, tr);
          if (b[ti] && b[ti].c !== color) out.push({ from: i, to: ti, promo: (tr === 0 || tr === 7) ? 'Q' : null });
          if (st.ep === ti) out.push({ from: i, to: ti, ep: true });
        });
      } else if (p.t === 'N' || p.t === 'K') {
        DIRS[p.t].forEach(function (d) {
          var tf = f + d[0], tr = r + d[1];
          if (!onBoard(tf, tr)) return;
          var ti = idx(tf, tr);
          if (!b[ti] || b[ti].c !== color) out.push({ from: i, to: ti });
        });
      } else {
        var dirs = DIRS[p.t === 'B' ? 'B' : p.t === 'R' ? 'R' : 'Q'];
        dirs.forEach(function (d) {
          var tf = f + d[0], tr = r + d[1];
          while (onBoard(tf, tr)) {
            var ti = idx(tf, tr);
            if (!b[ti]) out.push({ from: i, to: ti });
            else {
              if (b[ti].c !== color) out.push({ from: i, to: ti });
              break;
            }
            tf += d[0]; tr += d[1];
          }
        });
      }
    }
    // كاستلينج
    if (!forAttack) {
      var homeR = color === 'w' ? 7 : 0;
      var kIdx = idx(4, homeR);
      var king = b[kIdx];
      if (king && king.t === 'K' && king.c === color) {
        if (st.castling[color + 'K'] && !b[idx(5, homeR)] && !b[idx(6, homeR)] &&
          b[idx(7, homeR)] && b[idx(7, homeR)].t === 'R' && b[idx(7, homeR)].c === color &&
          !inCheck(st, color) && !attacked(st, idx(5, homeR), color) && !attacked(st, idx(6, homeR), color)) {
          out.push({ from: kIdx, to: idx(6, homeR), castle: 'K' });
        }
        if (st.castling[color + 'Q'] && !b[idx(3, homeR)] && !b[idx(2, homeR)] && !b[idx(1, homeR)] &&
          b[idx(0, homeR)] && b[idx(0, homeR)].t === 'R' && b[idx(0, homeR)].c === color &&
          !inCheck(st, color) && !attacked(st, idx(3, homeR), color) && !attacked(st, idx(2, homeR), color)) {
          out.push({ from: kIdx, to: idx(2, homeR), castle: 'Q' });
        }
      }
    }
    return out;
  }

  function attacked(st, sq, byColor) {
    var moves = pseudoMoves(st, byColor, true);
    for (var i = 0; i < moves.length; i++) if (moves[i].to === sq) return true;
    return false;
  }
  C.attacked = attacked;

  function kingSquare(st, color) {
    for (var i = 0; i < 64; i++) if (st.board[i] && st.board[i].c === color && st.board[i].t === 'K') return i;
    return -1;
  }
  function inCheck(st, color) {
    var k = kingSquare(st, color);
    if (k < 0) return false;
    return attacked(st, k, enemy(color));
  }
  C.inCheck = inCheck;

  function applyMove(st, mv) {
    var b = st.board.slice();
    var p = b[mv.from];
    b[mv.to] = mv.promo ? { c: p.c, t: mv.promo } : p;
    b[mv.from] = null;
    if (mv.ep) {
      var capRank = p.c === 'w' ? rankOf(mv.to) + 1 : rankOf(mv.to) - 1;
      b[idx(fileOf(mv.to), capRank)] = null;
    }
    if (mv.castle) {
      var homeR = p.c === 'w' ? 7 : 0;
      if (mv.castle === 'K') { b[idx(5, homeR)] = b[idx(7, homeR)]; b[idx(7, homeR)] = null; }
      else { b[idx(3, homeR)] = b[idx(0, homeR)]; b[idx(0, homeR)] = null; }
    }
    var cast = Object.assign({}, st.castling);
    if (p.t === 'K') { cast[p.c + 'K'] = false; cast[p.c + 'Q'] = false; }
    if (p.t === 'R') {
      if (mv.from === idx(0, 7)) cast.wQ = false;
      if (mv.from === idx(7, 7)) cast.wK = false;
      if (mv.from === idx(0, 0)) cast.bQ = false;
      if (mv.from === idx(7, 0)) cast.bK = false;
    }
    var ep = null;
    if (p.t === 'P' && Math.abs(rankOf(mv.to) - rankOf(mv.from)) === 2) {
      ep = idx(fileOf(mv.from), (rankOf(mv.from) + rankOf(mv.to)) / 2);
    }
    return { board: b, castling: cast, ep: ep, moved: p };
  }
  C.applyMove = applyMove;

  C.legalMoves = function (st, color) {
    color = color || st.turn;
    var res = [], pseudo = pseudoMoves(st, color);
    for (var i = 0; i < pseudo.length; i++) {
      var mv = pseudo[i];
      var after = applyMove(st, mv);
      var test = { board: after.board, ep: after.ep, castling: after.castling };
      if (!inCheck(test, color)) res.push(mv);
    }
    return res;
  };

  C.movesFrom = function (st, sq) {
    return C.legalMoves(st).filter(function (m) { return m.from === sq; });
  };

  C.playMove = function (st, mv) {
    var after = applyMove(st, mv);
    st.history.push({ board: st.board, turn: st.turn, castling: st.castling, ep: st.ep });
    st.board = after.board;
    st.castling = after.castling;
    st.ep = after.ep;
    st.lastMove = mv;
    st.turn = enemy(st.turn);
    st.selected = null;
    var moves = C.legalMoves(st);
    if (!moves.length) {
      if (inCheck(st, st.turn)) {
        st.result = 'checkmate';
        st.winner = enemy(st.turn);
      } else {
        st.result = 'stalemate';
      }
      st.phase = 'over';
    }
    return { moves: moves.length, check: inCheck(st, st.turn) };
  };

  /* ---------- الكمبيوتر ---------- */
  var VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
  function evaluate(st, color) {
    var s = 0;
    for (var i = 0; i < 64; i++) {
      var p = st.board[i];
      if (!p) continue;
      var v = VAL[p.t];
      // الجندي لما يتقدم
      if (p.t === 'P') v += (p.c === 'w') ? (6 - rankOf(i)) * 6 : (rankOf(i) - 1) * 6;
      s += (p.c === color) ? v : -v;
    }
    return s;
  }

  function bestMove(st, color, depth) {
    var moves = C.legalMoves(st, color);
    if (!moves.length) return null;
    var best = null, bestScore = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var mv = moves[i];
      var after = applyMove(st, mv);
      var sub = { board: after.board, ep: after.ep, castling: after.castling, turn: enemy(color) };
      var score;
      if (depth <= 1) score = evaluate(sub, color);
      else {
        var reply = C.legalMoves(sub, enemy(color));
        var worst = Infinity;
        if (!reply.length) score = inCheck(sub, enemy(color)) ? 9000 : 0;
        else {
          for (var j = 0; j < Math.min(reply.length, 18); j++) {
            var a2 = applyMove(sub, reply[j]);
            var s2 = evaluate({ board: a2.board }, color);
            if (s2 < worst) worst = s2;
          }
          score = worst;
        }
      }
      score += Math.random() * 12;
      if (score > bestScore) { bestScore = score; best = mv; }
    }
    return best;
  }
  C.bestMove = bestMove;

  /* ================= العرض ================= */
  function pieceEl(p) {
    return '<span class="cp ' + p.c + '">' + GLYPH[p.c + p.t] + '</span>';
  }

  C.view = function () {
    var st = S.game;
    if (S.chessPick || !st) return C.pickView();
    var sel = st.selected;
    var targets = sel != null ? st.moves.filter(function (m) { return m.from === sel; }) : [];
    var targetSet = {};
    targets.forEach(function (m) { targetSet[m.to] = true; });

    var cells = '';
    for (var i = 0; i < 64; i++) {
      var f = fileOf(i), r = rankOf(i);
      var dark = (f + r) % 2 === 1;
      var p = st.board[i];
      var cls = 'sq' + (dark ? ' dark' : '') + (sel === i ? ' sel' : '') + (targetSet[i] ? ' tgt' : '');
      if (st.lastMove && (st.lastMove.from === i || st.lastMove.to === i)) cls += ' last';
      cells += '<div class="' + cls + '" data-sq="' + i + '">' +
        (p ? pieceEl(p) : '') +
        (targetSet[i] && p ? '<span class="cap"></span>' : '') +
        '</div>';
    }

    var human = C.myColor();
    var status;
    var onl = S.mode === 'online';
    var foeName = 'الكمبيوتر';
    if (onl && st.players) {
      var meI = AQ.myIdx();
      var oP = st.players.filter(function (p, j) { return j !== meI; })[0];
      if (oP) foeName = oP.name;
    }
    if (st.phase === 'over') {
      status = st.result === 'checkmate'
        ? (st.winner === human ? 'كش مات — إنت كسبت!' : 'كش مات — الكمبيوتر كسب')
        : 'تعادل — مفيش حركات';
    } else if (st.aiThinking) status = 'بيفكر…';
    else if (inCheck(st, st.turn)) status = st.turn === human ? 'إنت في كش!' : 'الكمبيوتر في كش';
    else status = st.turn === human ? 'دورك — دوس على القطعة' : ('دور ' + foeName);

    return '<div class="screen bscreen cardscreen">' +
      '<div class="bhead">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div class="roundtag">' + status + '</div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" style="padding:5px 10px 5px 7px"><span class="coin" style="width:18px;height:18px;font-size:9px">£</span><b style="font-size:12px">' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="table cards-table chesstable">' +
        '<div class="tcup c-tl">' + AQ.cupSVG('tea') + '</div>' +
        '<div class="tcup c-br">' + AQ.cupSVG('coffee') + '</div>' +
        '<div class="chessboard">' + cells + '</div>' +
        '<div class="ctablefoot">' +
          '<span class="rchip">' + (st.phase === 'play' ? 'إنت ' + (human === 'w' ? 'الأبيض' : 'الأسود') + ' · ' + foeName + ' ' + (human === 'w' ? 'الأسود' : 'الأبيض') : status) + '</span>' +
          (st.history.length ? '<span class="rchip">' + AQ.ar(st.history.length) + ' حركة' : '') +
        '</div>' +
      '</div>' +
      '<div class="rules-strip" style="margin-top:8px">' +
        '<span class="rchip">دوس على قطعتك وبعدين على الخانة · كش · كش مات · ترقية · كاستلينج</span>' +
      '</div>' +
      '<div class="toast"></div>' +
      (st.phase === 'over' ? C.overMarkup() : '') +
    '</div>';
  };

  C.pickView = function () {
    return '<div class="screen bscreen cardscreen">' +
      '<div class="bhead">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div class="roundtag">شطرنج · ' + (S.mode === 'online' ? 'أونلاين' : 'إنت ضد الكمبيوتر') + '</div>' +
        '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
      '</div>' +
      '<div class="table cards-table picktable">' +
        '<div class="tcup c-tl">' + AQ.cupSVG('tea') + '</div>' +
        '<div class="tcup c-br">' + AQ.cupSVG('coffee') + '</div>' +
        '<div class="pickcolor">' +
          '<div class="pctitle">إنت عايز تلعب بأي لون؟</div>' +
          '<div class="pcrow">' +
            '<button class="pcbtn w" data-act="c-color" data-color="w"><span class="cp w">♔</span><b>الأبيض</b><small>إنت اللي تبدأ</small></button>' +
            '<button class="pcbtn b" data-act="c-color" data-color="b"><span class="cp b">♚</span><b>الأسود</b><small>الكمبيوتر يبدأ</small></button>' +
          '</div>' +
          '<div class="pchint">الأبيض دايمًا بيبدأ — اختار وقول لي</div>' +
        '</div>' +
      '</div>' +
      '<div class="toast"></div>' +
    '</div>';
  };

  C.overMarkup = function () {
    var st = S.game;
    var won = st.result === 'checkmate' && st.winner === C.myColor();
    return '<div class="winwrap"><div class="win-card">' +
      '<div class="wav" style="background:linear-gradient(155deg,#f7d47a,#a4761a)">' + (won ? '🏆' : st.result === 'stalemate' ? '🤝' : '♟') + '</div>' +
      '<h2>' + (st.result === 'checkmate' ? (won ? 'كش مات — كسبت يا معلم!' : 'كش مات — الكمبيوتر كسب') : 'تعادل') + '</h2>' +
      '<p>' + (st.result === 'stalemate' ? 'مفيش حركات قانونية للملك — تعادل' : 'خلصت اللعبة بعد ' + AQ.ar(st.history.length) + ' حركة') + '</p>' +
      '<div class="winbtns"><button class="btn primary wide" data-act="c-again">تاني تاني</button>' +
      '<button class="btn ghost wide" data-act="home">الرئيسية</button></div></div></div>';
  };

  /* ================= التدفق ================= */
  C.myColor = function () {
    var st = S.game;
    if (S.mode === 'online' && S.online) return (AQ.myIdx() === 0) ? 'w' : 'b';
    return st ? st.humanColor : 'w';
  };

  C.start = function () {
    S.activeGame = 'chess';
    if (S.mode === 'online') {
      S.chessPick = false;
      S.game = C.createGame({ humanColor: 'w' });
      S.game.aiColor = null;
      S.game.players = (S.players || []).map(function (p) { return { name: p.name, avatar: p.avatar, gender: p.gender }; });
      S.win = null;
      S.view = 'board';
      AQ.render();
      return;
    }
    S.mode = 'local';
    S.game = null;
    S.chessPick = true;
    S.win = null;
    S.view = 'board';
    AQ.render();
    AQ.sfx('ui');
  };

  /* اختيار اللون قبل الماتش */
  C.pickColor = function (c) {
    S.chessPick = false;
    S.game = C.createGame({ humanColor: c });
    AQ.sfx('ui');
    AQ.render();
    if (S.game.aiColor && S.game.turn !== S.game.humanColor) aiTurn(S.game);
    else AQ.toast('إنت ' + (c === 'w' ? 'الأبيض' : 'الأسود') + ' — يلا');
  };

  C.onSquare = function (sq) {
    var st = S.game;
    if (!st || st.phase !== 'play' || st.turn !== C.myColor() || st.aiThinking) return;
    var p = st.board[sq];
    if (st.selected != null) {
      var mv = st.moves.filter(function (m) { return m.from === st.selected && m.to === sq; })[0];
      if (mv) { AQ.act('applyMove', [mv.from, mv.to]); return; }
    }
    if (p && p.c === C.myColor()) {
      st.selected = sq;
      st.moves = C.legalMoves(st, C.myColor());
      AQ.sfx('ui');
      AQ.render();
      return;
    }
    st.selected = null;
    AQ.render();
  };

  C.applyMove = function (from, to) {
    var st = S.game;
    if (!st || st.phase !== 'play') return;
    var pool = (st.moves && st.moves.length ? st.moves : C.legalMoves(st, st.turn));
    var mv = pool.filter(function (m) { return m.from === from && m.to === to; })[0];
    if (!mv) { var alt = C.legalMoves(st, st.turn).filter(function (m) { return m.from === from && m.to === to; })[0]; mv = alt; }
    if (!mv) return;
    st.selected = null;
    doMove(st, mv);
  };

  function doMove(st, mv) {
    var r = C.playMove(st, mv);
    AQ.sfx(r.check ? 'capture' : 'step');
    AQ.render();
    if (st.phase === 'over') { afterOver(st); return; }
    if (r.check) AQ.toast('كش!');
    if (st.aiColor) aiTurn(st);
  }

  function aiTurn(st) {
    st.aiThinking = true;
    AQ.render();
    setTimeout(function () {
      var mv = C.bestMove(st, st.aiColor, 2);
      st.aiThinking = false;
      if (!mv) { AQ.render(); return; }
      var r = C.playMove(st, mv);
      AQ.sfx('step');
      AQ.render();
      if (r.check) AQ.toast('الكمبيوتر عمل كش');
      if (st.phase === 'over') afterOver(st);
    }, 420);
  }

  function afterOver(st) {
    AQ.sfx(st.winner === 'w' ? 'win' : 'cheer');
    if (st.winner === 'w') S.win = { winner: 'إنت' };
    AQ.render();
  }

  C.again = function () { S.win = null; C.start(); };
})();
