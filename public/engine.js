/* القعدة — محرك ليدو (قواعد كاملة) — يعمل في المتصفح وفي Node */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LudoEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var COLORS = ['red', 'green', 'yellow', 'blue'];
  var COLOR_AR = { red: 'أحمر', green: 'أخضر', yellow: 'أصفر', blue: 'أزرق' };
  var START = [0, 13, 26, 39];
  var SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
  var TRACK_LEN = 52;
  var HOME_POS = 56;   // آخر خانة = البيت
  var LAST_TRACK = 50; // آخر خانة في المسار العام

  // المسار العام: 52 خانة [col,row] على شبكة 15×15
  var PATH = [
    [1,6],[2,6],[3,6],[4,6],[5,6],
    [6,5],[6,4],[6,3],[6,2],[6,1],[6,0],
    [7,0],
    [8,0],[8,1],[8,2],[8,3],[8,4],[8,5],
    [9,6],[10,6],[11,6],[12,6],[13,6],[14,6],
    [14,7],
    [14,8],[13,8],[12,8],[11,8],[10,8],[9,8],
    [8,9],[8,10],[8,11],[8,12],[8,13],[8,14],
    [7,14],
    [6,14],[6,13],[6,12],[6,11],[6,10],[6,9],
    [5,8],[4,8],[3,8],[2,8],[1,8],[0,8],
    [0,7],
    [0,6]
  ];

  // بيت كل لون: 5 خانات ملوّنة + خانة البيت في النص
  var HOME_COL = {
    red:    [[1,7],[2,7],[3,7],[4,7],[5,7]],
    green:  [[7,1],[7,2],[7,3],[7,4],[7,5]],
    yellow: [[13,7],[12,7],[11,7],[10,7],[9,7]],
    blue:   [[7,13],[7,12],[7,11],[7,10],[7,9]]
  };
  var HOME_CELL = { red: [6,7], green: [7,6], yellow: [8,7], blue: [7,8] };

  // أماكن الحجر في القاعدة (2×2)
  var BASE_SLOTS = {
    red:    [[1.6,1.6],[3.4,1.6],[1.6,3.4],[3.4,3.4]],
    green:  [[10.6,1.6],[12.4,1.6],[10.6,3.4],[12.4,3.4]],
    yellow: [[10.6,10.6],[12.4,10.6],[10.6,12.4],[12.4,12.4]],
    blue:   [[1.6,10.6],[3.4,10.6],[1.6,12.4],[3.4,12.4]]
  };

  function isSafe(idx) { return SAFE.indexOf(idx) !== -1; }

  function absCell(color, relPos) {
    if (relPos < 0 || relPos > LAST_TRACK) return null;
    return (START[COLORS.indexOf(color)] + relPos) % TRACK_LEN;
  }

  function createGame(players, opts) {
    opts = opts || {};
    var state = {
      players: players.map(function (p, i) {
        return {
          id: p.id || ('p' + i),
          name: p.name || ('لاعب ' + (i + 1)),
          avatar: p.avatar || null,
          gender: p.gender || 'm',
          color: COLORS[i],
          tokens: [0, 1, 2, 3].map(function (t) { return { id: i + '-' + t, pos: -1 }; })
        };
      }),
      turn: 0,
      dice: null,
      phase: 'roll',        // roll | move | over
      sixes: 0,
      winner: null,
      ranking: [],
      moves: [],
      log: [],
      lastEvent: null,
      seq: 0
    };
    return state;
  }

  function current(state) { return state.players[state.turn]; }

  function rollDie(rng) {
    rng = rng || Math.random;
    return 1 + Math.floor(rng() * 6);
  }

  function legalMoves(state, value) {
    var p = current(state);
    var out = [];
    for (var i = 0; i < p.tokens.length; i++) {
      var t = p.tokens[i];
      if (t.pos === HOME_POS) continue;
      if (t.pos === -1) {
        if (value === 6) out.push({ tokenId: t.id, from: -1, to: 0, type: 'exit' });
      } else {
        var to = t.pos + value;
        if (to <= HOME_POS) out.push({ tokenId: t.id, from: t.pos, to: to, type: to === HOME_POS ? 'home' : 'step' });
      }
    }
    return out;
  }

  function tokensAt(state, color, relPos) {
    var res = [];
    if (relPos < 0 || relPos > LAST_TRACK) return res;
    var target = absCell(color, relPos);
    state.players.forEach(function (pl) {
      pl.tokens.forEach(function (t) {
        if (t.pos >= 0 && t.pos <= LAST_TRACK && absCell(pl.color, t.pos) === target) {
          res.push({ player: pl, token: t });
        }
      });
    });
    return res;
  }

  // رمي النرد — بيرجّع { value, moves, forcedPass, extra }
  function roll(state, rng) {
    if (state.phase !== 'roll' || state.winner) return null;
    var value = rollDie(rng);
    state.dice = value;
    var ev = { type: 'roll', value: value, player: state.turn };

    if (value === 6) state.sixes += 1; else state.sixes = 0;

    if (state.sixes >= 3) {
      ev.forcedPass = true;
      ev.note = 'three-sixes';
      state.lastEvent = ev;
      state.moves = [];
      pass(state, ev);
      return ev;
    }

    var moves = legalMoves(state, value);
    state.moves = moves;
    if (moves.length === 0) {
      ev.forcedPass = true;
      ev.note = 'no-move';
      state.lastEvent = ev;
      pass(state, ev);
      return ev;
    }
    state.phase = 'move';
    state.lastEvent = ev;
    return ev;
  }

  function applyMove(state, tokenId, rng) {
    if (state.phase !== 'move' || state.winner) return null;
    var mv = null;
    for (var i = 0; i < state.moves.length; i++) if (state.moves[i].tokenId === tokenId) mv = state.moves[i];
    if (!mv) return null;
    var p = current(state);
    var token = null;
    p.tokens.forEach(function (t) { if (t.id === tokenId) token = t; });

    var captured = [];
    token.pos = mv.to;

    if (mv.to <= LAST_TRACK && !isSafe(absCell(p.color, mv.to))) {
      var here = tokensAt(state, p.color, mv.to);
      here.forEach(function (h) {
        if (h.player.color !== p.color) {
          h.token.pos = -1;
          captured.push({ color: h.player.color, tokenId: h.token.id, player: h.player.id });
        }
      });
    }

    var reachedHome = mv.to === HOME_POS;
    var extra = (state.dice === 6) || captured.length > 0 || reachedHome;

    var finished = p.tokens.filter(function (t) { return t.pos === HOME_POS; }).length;
    var ev = {
      type: 'move', player: state.turn, tokenId: tokenId,
      from: mv.from, to: mv.to, captured: captured, home: reachedHome,
      finished: finished, extra: extra, value: state.dice
    };

    if (finished === 4) {
      state.winner = p.id;
      state.phase = 'over';
      state.ranking.push(p.id);
      ev.type = 'win';
      state.lastEvent = ev;
      state.moves = [];
      return ev;
    }

    state.lastEvent = ev;
    if (extra) {
      state.phase = 'roll';
      state.moves = [];
    } else {
      pass(state, null);
    }
    return ev;
  }

  function pass(state, ev) {
    state.turn = (state.turn + 1) % state.players.length;
    state.sixes = 0;
    state.phase = 'roll';
    state.moves = [];
    state.dice = null;
  }

  // ---- مساعدات للعرض ----
  function tokenXY(color, token) {
    if (token.pos === -1) {
      var slot = BASE_SLOTS[color][parseInt(String(token.id).split('-')[1], 10) || 0];
      return [slot[0] + 0.5, slot[1] + 0.5];
    }
    if (token.pos === HOME_POS) {
      var hc = HOME_CELL[color];
      return [hc[0] + 0.5, hc[1] + 0.5];
    }
    if (token.pos <= LAST_TRACK) {
      var c = PATH[absCell(color, token.pos)];
      return [c[0] + 0.5, c[1] + 0.5];
    }
    var h = HOME_COL[color][token.pos - 51];
    return [h[0] + 0.5, h[1] + 0.5];
  }

  return {
    COLORS: COLORS, COLOR_AR: COLOR_AR, START: START, SAFE: SAFE, PATH: PATH,
    HOME_COL: HOME_COL, HOME_CELL: HOME_CELL, BASE_SLOTS: BASE_SLOTS,
    TRACK_LEN: TRACK_LEN, HOME_POS: HOME_POS, LAST_TRACK: LAST_TRACK,
    createGame: createGame, roll: roll, applyMove: applyMove, legalMoves: legalMoves,
    current: current, absCell: absCell, isSafe: isSafe, tokensAt: tokensAt,
    tokenXY: tokenXY, rollDie: rollDie
  };
});
