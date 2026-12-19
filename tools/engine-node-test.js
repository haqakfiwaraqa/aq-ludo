// هل محركات اللعبة تشتغل في Node من غير متصفح؟
const fs = require('fs'), vm = require('vm');
const ctx = { console, setTimeout, clearTimeout, Math, JSON, Date };
ctx.window = ctx;
ctx.AQ = {
  toast() {}, sfx() {}, render() {}, ar: n => String(n), esc: s => String(s),
  initial: n => String(n)[0], myIdx: () => 0, isMyTurn: () => true,
  icon: () => '', cupSVG: '', shuffleOverlay() {}, go() {}
};
ctx.S = { players: [{ name: 'أ', gender: 'm' }, { name: 'ب', gender: 'm' }], mode: 'local', rng: Math.random };
ctx.document = { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({ style: {}, appendChild() {}, setAttribute() {}, classList: { add() {}, remove() {} } }), body: { appendChild() {} }, addEventListener() {} };
ctx.AQ.S = ctx.S;
vm.createContext(ctx);
for (const f of ['public/domino.js', 'public/tug.js', 'public/chess.js']) {
  try { vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }); console.log('loaded', f); }
  catch (e) { console.log('LOAD-ERR', f, e.message); }
}
try {
  const D = ctx.window.Domino;
  const st = D.createGame([{ name: 'أ' }, { name: 'ب' }], { rng: Math.random });
  const moves = D.moves(st);
  console.log('domino moves for turn', st.turn, '=', moves.length);
  ctx.S.game = st;
  D.onTile(moves[0].i);
  console.log('after play: chain', st.chain.length, 'turn', st.turn);
} catch (e) { console.log('DOMINO-ERR', e.message, (e.stack||'').split('\n').slice(0,3).join(' | ')); }
try {
  const U = ctx.window.Tug;
  const st2 = U.createGame([{ name: 'أ' }, { name: 'ب' }, { name: 'ج' }, { name: 'د' }], { rng: Math.random });
  console.log('tug created, hands:', st2.players.map(p => p.hand.length).join(','));
} catch (e) { console.log('TUG-ERR', e.message); }
try {
  const C = ctx.window.Chess;
  const st3 = C.createGame({ humanColor: 'w' });
  console.log('chess created, legal moves:', C.legalMoves(st3, 'w').length);
} catch (e) { console.log('CHESS-ERR', e.message); }
