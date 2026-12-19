// محرك الألعاب على السيرفر — بيحمّل نفس ملفات public/ في Node بـshim صغير
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILES = {
  domino: 'domino.js', backgammon: 'backgammon.js', cards: 'cards.js', tarnib: 'tarnib.js',
  basra: 'basra.js', rami: 'rami.js', shayeb: 'shayeb.js', tug: 'tug.js', chess: 'chess.js'
};
const GLOBALS = {
  domino: 'Domino', backgammon: 'Backgammon', cards: 'Cards', tarnib: 'Tarnib',
  basra: 'Basra', rami: 'Rami', shayeb: 'Shayeb', tug: 'Tug', chess: 'Chess'
};

function makeCtx() {
  const ctx = { console, setTimeout, clearTimeout, Math, JSON, Date, parseInt, parseFloat, isNaN };
  ctx.window = ctx;
  ctx.S = { players: [], mode: 'online', rng: Math.random, online: { remote: true }, view: 'board', pick: null };
  const noop = () => {};
  ctx.AQ = {
    toast: noop, say: noop, sfx: noop, render: noop, go: noop, pushState: noop, act: noop, applyRemote: noop,
    shuffleOverlay: noop, renderSheet: noop, closeSwapAsk: noop, sheetSwapAsk: noop, unlock: noop, setMuted: noop, setVol: noop,
    pick: noop, onToken: noop, startLocal: noop, finishGame: noop, doRoll: noop, saveFriends: noop,
    onlineSend: noop, connectOnline: noop, connectQuick: noop,
    ar: n => String(n), esc: s => String(s), initial: n => String(n)[0], avatarHTML: () => '',
    icon: () => '', cupSVG: '', heroArt: '', gameTile: '', friendsHTML: () => '', viewHome: () => '', viewSetup: () => '',
    viewRoom: () => '', viewBoard: () => '', viewTable: () => '', sheet: () => '', friends: () => [],
    myIdx: () => 0, isMyTurn: () => true, gameObj: () => null,
    S: ctx.S, PRAISE: [], CHEER: [], LUCK: [], GAMES: [], NS: {}, COLOR_HEX: {}, COLOR_LIGHT: {}, COLOR_DARK: {}
  };
  ctx.document = {
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
    createElement: () => ({ style: {}, appendChild() {}, setAttribute() {}, classList: { add() {}, remove() {} } }),
    body: { appendChild() {} }, addEventListener() {}
  };
  vm.createContext(ctx);
  return ctx;
}

const ctx = makeCtx();
const mods = {};
for (const [game, file] of Object.entries(FILES)) {
  const p = path.join(__dirname, 'public', file);
  try {
    vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: file });
    mods[game] = ctx.window[GLOBALS[game]];
  } catch (e) {
    mods[game] = null;
    console.error('[engine] failed to load', game, e.message);
  }
}

// إنشاء جيم على السيرفر
function createGame(game, players) {
  const M = mods[game];
  if (!M) throw new Error('no engine for ' + game);
  if (game === 'chess') {
    const st = M.createGame({ humanColor: 'w' });
    st.aiColor = null;
    st.players = players.map(p => ({ name: p.name, avatar: p.avatar || null, gender: p.gender || 'm' }));
    return st;
  }
  const st = M.createGame(players.map(p => ({ name: p.name, avatar: p.avatar || null, gender: p.gender || 'm' })), { rng: Math.random });
  return st;
}

// تنفيذ نقلة جاية من لاعب — التحقق هنا على السيرفر
function applyMove(game, state, payload, pi) {
  const M = mods[game];
  if (!M || !state || !payload) return { ok: false, reason: 'no-engine' };
  const before = JSON.stringify(state);
  ctx.S.game = state;
  ctx.S.mode = 'online';
  const me = (pi == null) ? 0 : pi;
  ctx.S.online = { remote: false, seat: me, pi: me, spectator: false, host: false };
  ctx.AQ.S = ctx.S;
  ctx.AQ.isMyTurn = function (st) {
    const t = (st && st.turn != null) ? st.turn : (st && st.bidTurn != null ? st.bidTurn : 0);
    return t === me;
  };
  try {
      if (process.env.DBG && game === 'tug') {
      try { const c = state.players[state.turn].hand[payload.args[0]]; console.log('[tug] turn', state.turn, 'idx', payload.args[0], 'hand', state.players[state.turn].hand.length, 'card', JSON.stringify(c), 'playable', M.playable ? M.playable(state, c) : 'n/a'); } catch (e) { console.log('[tug] dbg err', e.message); }
    }
    if (typeof M[payload.method] === 'function') M[payload.method].apply(M, payload.args || []);
    else return { ok: false, reason: 'no-method' };
  } catch (e) {
    return { ok: false, reason: 'threw', error: e.message + ' @ ' + (e.stack || '').split('\n')[1] };
  }
  const after = JSON.stringify(state);
  const changed = after !== before;
  return { ok: changed, state };
}

module.exports = { createGame, applyMove, mods, ctx };
