/* عالقهوة — سيرفر: ملفات الاستاتيك + غرف بكود + «العب مع ناس» (طابور وبوتات). */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
let SRV = null; try { SRV = require('./server-engine.js'); } catch (e) { console.error('[auth] engine off:', e.message); }
const E = require('./public/engine.js');

const ROOT = path.join(__dirname, 'public');
const PORT = process.env.PORT || 4173;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf', '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg'
};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('no'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
});

const wss = new WebSocketServer({ server, path: '/ws' });
const rooms = new Map();
const BOTS = [
  { name: 'سيد', gender: 'm' }, { name: 'ميمي', gender: 'f' },
  { name: 'عبده', gender: 'm' }, { name: 'هند', gender: 'f' }
];

function newCode() { let c; do { c = String(Math.floor(1000 + Math.random() * 9000)); } while (rooms.has(c)); return c; }
function seatsPublic(room) { return room.seats.map(s => s ? { name: s.name, avatar: s.avatar, gender: s.gender, bot: !!s.bot } : null); }
function send(ws, msg) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); }
function hideSecrets(state, seat, playerSeats, game) {
  if (!state || !Array.isArray(state.players)) return state;
  const s = JSON.parse(JSON.stringify(state));
  const pi = (playerSeats || []).indexOf(seat);
  const blank = arr => arr.map(() => null);
  s.players.forEach((p, i) => {
    if (i === pi) return;
    if (Array.isArray(p.hand)) p.hand = blank(p.hand);
    if (Array.isArray(p.tiles)) p.tiles = blank(p.tiles);
  });
  var hidden = ['stock', 'deck', 'talon'];
  if (game === 'domino') hidden.push('pile');
  hidden.forEach(k => { if (Array.isArray(s[k])) s[k] = blank(s[k]); });
  return s;
}

function broadcast(room) {
  const watchers = (room.spectators || []).map(s => s.name);
  room.seats.forEach(s => {
    if (!s || !s.ws) return;
    if (room.state) send(s.ws, { type: 'state', state: room.state, seats: seatsPublic(room), seat: s.seat, game: room.game, watching: watchers });
    else send(s.ws, { type: 'room', code: room.code, seat: s.seat, seats: seatsPublic(room), game: room.game, started: !!room.started, watching: watchers, host: room.hostWs === s.ws, auth: !!room.auth });
  });
  (room.spectators || []).forEach(sp => {
    send(sp.ws, { type: 'room', code: room.code, seat: null, seats: seatsPublic(room), game: room.game, started: !!room.started, watching: watchers, spectator: true, host: room.hostWs === sp.ws, auth: !!room.auth });
  });
}

function sendStateToAll(room) {
  if (!room.state) return;
  room.seats.forEach((s2, i) => {
    if (s2 && s2.ws) send(s2.ws, { type: 'gstate', state: hideSecrets(room.state, i, room.playerSeats, room.game), game: room.game, seat: i, seats: seatsPublic(room), auth: !!room.auth, code: room.code });
  });
  (room.spectators || []).forEach(sp => {
    send(sp.ws, { type: 'gstate', state: hideSecrets(room.state, null, room.playerSeats, room.game), game: room.game, seat: null, seats: seatsPublic(room), spectator: true, auth: !!room.auth, code: room.code });
  });
}

function botMove(state) {
  const moves = state.moves || [];
  if (!moves.length) return null;
  const score = m => {
    let s = m.to;
    if (m.type === 'home') s += 60;
    if (m.type === 'exit') s += 8;
    return s;
  };
  return moves.slice().sort((a, b) => score(b) - score(a))[0];
}

function driveBots(room) {
  if (!room.state || room.state.winner) return;
  const seat = room.seats[room.state.turn];
  if (!seat || !seat.bot) return;
  clearTimeout(room.botTimer);
  room.botTimer = setTimeout(() => {
    if (!room.state || room.state.winner) return;
    if (room.state.phase === 'roll') {
      E.roll(room.state, Math.random);
      broadcast(room);
      setTimeout(() => {
        if (!room.state || room.state.winner) return;
        if (room.state.phase === 'move') {
          const mv = botMove(room.state);
          if (mv) E.applyMove(room.state, mv.tokenId, Math.random);
          broadcast(room);
        }
        driveBots(room);
      }, 850);
    } else if (room.state.phase === 'move') {
      const mv = botMove(room.state);
      if (mv) E.applyMove(room.state, mv.tokenId, Math.random);
      broadcast(room);
      driveBots(room);
    }
  }, 1100);
}

/* ---------- طابور «العب مع ناس» ---------- */
let queue = [];
const quickByGame = {};
const QUICK_NEED = { domino: 2, backgammon: 2, basra: 2, rami: 2, chess: 2, cards: 4, tarnib: 4, shayeb: 4, tug: 4 };
let queueTimer = null;

function startQuickGame(game) {
  const need = QUICK_NEED[game];
  const players = (quickByGame[game] || []).slice(0, need);
  quickByGame[game] = (quickByGame[game] || []).slice(players.length);
  if (players.length < need) return;
  const room = { code: newCode(), seats: [null, null, null, null], spectators: [], state: null, started: true, quick: true, game, playerSeats: [] };
  rooms.set(room.code, room);
  room.hostWs = players[0].ws;
  players.forEach((p, i) => {
    room.seats[i] = { seat: i, name: p.name, avatar: p.avatar, gender: p.gender, ws: p.ws };
    room.playerSeats.push(i);
    p.ws.room = room; p.ws.seat = i; p.ws.inQueue = false;
  });
  if (!SRV) {
    players.forEach(p => send(p.ws, { type: 'error', message: 'اللعب الجماعي مش جاهز على السيرفر' }));
    rooms.delete(room.code);
    return;
  }
  try {
    room.state = SRV.createGame(game, players.map(p => ({ name: p.name, avatar: p.avatar, gender: p.gender })));
    room.auth = true;
  } catch (e) {
    console.error('[quick] create failed', game, e.message);
    players.forEach(p => send(p.ws, { type: 'error', message: 'اللعبة دي مش جاهزة على السيرفر دلوقتي' }));
    rooms.delete(room.code);
    return;
  }
  sendStateToAll(room);
}

function startQuickRoom() {
  const players = queue.slice(0, 4);
  queue = queue.slice(players.length);
  clearTimeout(queueTimer); queueTimer = null;
  if (players.length) armQueue();
  const room = { code: newCode(), seats: [null, null, null, null], state: null, started: false, quick: true };
  rooms.set(room.code, room);
  players.forEach((p, i) => {
    room.seats[i] = { seat: i, name: p.name, avatar: p.avatar, gender: p.gender, ws: p.ws };
    p.ws.room = room; p.ws.seat = i;
  });
  let bi = 0;
  for (let i = players.length; i < 4; i++) {
    const b = BOTS[bi++ % BOTS.length];
    room.seats[i] = { seat: i, name: b.name, gender: b.gender, avatar: null, ws: null, bot: true };
  }
  const list = room.seats.map(s => ({ name: s.name, avatar: s.avatar, gender: s.gender }));
  room.state = E.createGame(list);
  room.started = true;
  broadcast(room);
  driveBots(room);
}

function armQueue() {
  if (queueTimer || !queue.length) return;
  queueTimer = setTimeout(() => { queueTimer = null; if (queue.length) startQuickRoom(); }, 6000);
}

wss.on('connection', ws => {
  ws.room = null; ws.seat = -1;
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw.toString()); } catch (e) { return; }

    if (m.type === 'rejoin') {
      const rm = rooms.get(String(m.code || '').trim());
      if (!rm) return send(ws, { type: 'error', message: 'الغرفة دي اتقفلت' });
      let target = null;
      (rm.seats || []).forEach(s2 => { if (s2 && s2.token === m.token) target = s2; });
      (rm.spectators || []).forEach(s2 => { if (s2 && s2.token === m.token) target = s2; });
      if (!target) return send(ws, { type: 'error', message: 'مش لاقيين مقعدك — ادخل من جديد' });
      target.ws = ws; target.offline = false;
      ws.room = rm; ws.seat = target.seat == null ? null : target.seat; ws.token = m.token;
      send(ws, { type: 'room', code: rm.code, seat: ws.seat, seats: seatsPublic(rm), game: rm.game, started: !!rm.started, watching: (rm.spectators || []).map(x => x.name), host: rm.hostWs === ws || !!target.isHost, auth: !!rm.auth });
      if (rm.state) send(ws, { type: 'gstate', state: hideSecrets(rm.state, ws.seat, rm.playerSeats, rm.game), game: rm.game, seat: ws.seat, seats: seatsPublic(rm), auth: !!rm.auth, code: rm.code });
      broadcast(rm);
      return;
    }

    if (m.type === 'create') {
      const code = newCode();
      const room = { code, seats: [null, null, null, null], spectators: [], state: null, started: false, hostWs: ws };
      rooms.set(code, room);
      ws.token = m.token || ('t' + Math.random().toString(36).slice(2));
      room.seats[0] = { seat: 0, name: m.name || 'لاعب ١', avatar: m.avatar || null, gender: m.gender || 'm', ws, token: ws.token, isHost: true };
      ws.room = room; ws.seat = 0;
      broadcast(room);
      return;
    }

    if (m.type === 'quick') {
      const g = m.game && m.game !== 'ludo' ? m.game : null;
      if (g && QUICK_NEED[g]) {
        const me = { ws, name: m.name || 'لاعب', avatar: m.avatar || null, gender: m.gender || 'm' };
        quickByGame[g] = (quickByGame[g] || []).concat([me]);
        ws.inQueue = true; ws.quickGame = g;
        const need = QUICK_NEED[g];
        send(ws, { type: 'queue', size: quickByGame[g].length, need: need, game: g });
        if (quickByGame[g].length >= need) startQuickGame(g);
        return;
      }
      queue.push({ ws, name: m.name || 'لاعب', avatar: m.avatar || null, gender: m.gender || 'm' });
      ws.inQueue = true;
      send(ws, { type: 'queue', size: queue.length });
      if (queue.length >= 4) startQuickRoom(); else armQueue();
      return;
    }

    if (m.type === 'join') {
      const room = rooms.get(String(m.code || '').trim());
      if (!room) return send(ws, { type: 'error', message: 'مفيش غرفة بالكود ده' });
      // الداخل الجديد بيتفرج الأول، وبعدين يختار مكانه بنفسه (حتى لو اللعب بدأ)
      ws.token = m.token || ('t' + Math.random().toString(36).slice(2));
      const me = { seat: null, name: m.name || 'لاعب', avatar: m.avatar || null, gender: m.gender || 'm', ws, watching: true, token: ws.token };
      room.spectators.push(me);
      ws.room = room; ws.seat = null;
      broadcast(room);
      if (room.started && room.state) {
        send(ws, { type: 'gstate', state: hideSecrets(room.state, null, room.playerSeats, room.game), game: room.game, seat: null, seats: seatsPublic(room), spectator: true });
      }
      return;
    }

    if (m.type === 'claim') {
      const room = ws.room;
      if (!room) return;
      const want = +m.seat;
      if (!(want >= 0 && want < 4)) return;
      const roundOver = !room.started || (room.state && (room.state.winner || room.state.phase === 'over'));
      if (!roundOver) return send(ws, { type: 'error', message: 'استنى الدور يخلص وبعدها بدّل مكانك' });
      const occ = room.seats[want];
      if (occ && occ.ws === ws) return;
      if (occ && !m.takeover) return send(ws, { type: 'error', message: 'المكان ده مقبوض' });
      if (occ && m.takeover) {
        if (occ.ws && !occ.bot) {
          // لازم موافقة القاعد — بنبعتله طلب
          room.pendingSwap = { seat: want, from: ws, fromName: m.name || 'لاعب' };
          send(occ.ws, { type: 'swap-ask', from: m.name || 'لاعب', seat: want });
          send(ws, { type: 'swap-pending', to: occ.name });
          return;
        }
        occ.seat = null; occ.watching = true;
        room.spectators = room.spectators.filter(s2 => s2.ws !== occ.ws);
        room.spectators.push(occ);
        if (occ.ws) send(occ.ws, { type: 'seat-lost', name: m.name || 'حد تاني' });
      }
      // شيل نفسه من مكانه القديم أو من المتفرجين
      if (ws.seat != null && room.seats[ws.seat] && room.seats[ws.seat].ws === ws) room.seats[ws.seat] = null;
      room.spectators = room.spectators.filter(s2 => s2.ws !== ws);
      const me = room.spectators.find(s2 => s2.ws === ws) || { name: m.name || 'لاعب', avatar: m.avatar || null, gender: m.gender || 'm', ws };
      me.token = me.token || ws.token || ('t' + Math.random().toString(36).slice(2));
      me.seat = want; me.watching = false;
      room.seats[want] = me;
      ws.seat = want;
      broadcast(room);
      return;
    }

    if (m.type === 'swap-answer') {
      const room2 = ws.room;
      const ps = room2 && room2.pendingSwap;
      if (!ps || ws.seat !== ps.seat) return;
      room2.pendingSwap = null;
      if (!m.accept) {
        send(ps.from, { type: 'swap-denied' });
        return;
      }
      const occ = room2.seats[ps.seat];
      if (occ && occ.ws === ws) {
        occ.seat = null; occ.watching = true;
        room2.seats[ps.seat] = null;
        room2.spectators = room2.spectators.filter(s2 => s2.ws !== ws);
        room2.spectators.push(occ);
        send(ws, { type: 'seat-lost', name: ps.fromName });
      }
      const me2 = room2.spectators.find(s2 => s2.ws === ps.from) || { name: ps.fromName, avatar: null, gender: 'm', ws: ps.from };
      room2.spectators = room2.spectators.filter(s2 => s2.ws !== ps.from);
      me2.seat = ps.seat; me2.watching = false;
      room2.seats[ps.seat] = me2;
      ps.from.seat = ps.seat;
      broadcast(room2);
      return;
    }

    if (m.type === 'watch') {
      const room = ws.room;
      if (!room) return;
      const ro = !room.started || (room.state && (room.state.winner || room.state.phase === 'over'));
      if (!ro) return send(ws, { type: 'error', message: 'الدور شغال — استنى يخلص' });
      if (ws.seat != null && room.seats[ws.seat] && room.seats[ws.seat].ws === ws) {
        const me = room.seats[ws.seat];
        room.seats[ws.seat] = null;
        me.seat = null; me.watching = true;
        room.spectators.push(me);
      }
      ws.seat = null;
      broadcast(room);
      return;
    }

    const room = ws.room;
    if (!room) return;

    if (m.type === 'profile') {
      const s = room.seats[ws.seat];
      if (s) { s.name = m.name || s.name; s.avatar = m.avatar || s.avatar; s.gender = m.gender || s.gender; }
      broadcast(room);
      return;
    }

    if (m.type === 'gstate') {
      if (room.auth) return;
      if (room.hostWs !== ws) return;
      room.state = m.state;
      room.game = m.game || room.game;
      room.seats.forEach((st2, i) => {
        if (st2 && st2.ws && st2.ws !== ws) send(st2.ws, { type: 'gstate', state: hideSecrets(m.state, i, room.playerSeats, room.game), game: room.game, seat: i, seats: seatsPublic(room) });
      });
      (room.spectators || []).forEach(sp => send(sp.ws, { type: 'gstate', state: hideSecrets(m.state, null, room.playerSeats, room.game), game: room.game, seat: null, seats: seatsPublic(room), spectator: true }));
      return;
    }

    if (m.type === 'gmove') {
      if (ws.seat == null) return;
      if (room.auth && room.state && SRV) {
        const pi = (room.playerSeats || []).indexOf(ws.seat);
        if (pi < 0) return send(ws, { type: 'error', message: 'إنت مش قاعد في اللعبة دي' });
        const r = SRV.applyMove(room.game, room.state, m.payload, pi);
        if (process.env.DBG) console.log('[gmove]', room.game, 'seat', ws.seat, 'pi', pi, 'ok', r && r.ok, r && r.reason || '', r && r.error || '');
        if (!r || !r.ok) return send(ws, { type: 'error', message: 'النقلة دي مش مسموحة' });
        try { sendStateToAll(room); } catch (e) { console.error('[gmove] send err', e.message); }
        return;
      }
      if (room.hostWs) send(room.hostWs, { type: 'gmove', payload: m.payload, seat: ws.seat });
      return;
    }

    if (m.type === 'start') {
      if (room.hostWs !== ws) return send(ws, { type: 'error', message: 'صاحب الغرفة بس اللي يبدأ' });
      if (m.game && m.game !== 'ludo') {
        room.game = m.game; room.started = true;
        room.playerSeats = Array.isArray(m.seats) ? m.seats.slice() : room.seats.map((x, i) => (x ? i : -1)).filter(i => i >= 0);
        const sitters = room.playerSeats.map(i => room.seats[i]).filter(Boolean);
        let created = null;
        if (SRV) {
          try {
            created = SRV.createGame(m.game, sitters.map(x => ({ name: x.name, avatar: x.avatar, gender: x.gender })));
          } catch (e) {
            console.error('[auth] create failed', m.game, e.message);
            created = null;
          }
        }
        if (!created) {
          room.started = false; room.auth = false; room.state = null;
          send(ws, { type: 'error', message: 'اللعبة دي مش جاهزة على السيرفر دلوقتي — جرّب لعبة تانية' });
          broadcast(room);
          return;
        }
        room.state = created;
        room.auth = true;
        broadcast(room);
        sendStateToAll(room);
        return;
      }
      const players = room.seats.filter(Boolean).map(s => ({ name: s.name, avatar: s.avatar, gender: s.gender }));
      let bi = 0;
      while (players.length < 4) {
        const b = BOTS[bi++ % BOTS.length];
        const idx = players.length;
        room.seats[idx] = { seat: idx, name: b.name, gender: b.gender, avatar: null, ws: null, bot: true };
        players.push({ name: b.name, avatar: null, gender: b.gender });
      }
      room.state = E.createGame(players.slice(0, 4));
      room.started = true;
      broadcast(room);
      driveBots(room);
      return;
    }

    if (m.type === 'roll' || m.type === 'move') {
      if (!room.state) return;
      if (room.state.turn !== ws.seat) return send(ws, { type: 'error', message: 'مش دورك' });
      if (m.type === 'roll') E.roll(room.state, Math.random);
      else E.applyMove(room.state, m.tokenId, Math.random);
      broadcast(room);
      driveBots(room);
      return;
    }
  });

  ws.on('close', () => {
    if (ws.inQueue) { queue = queue.filter(q => q.ws !== ws); Object.keys(quickByGame).forEach(g => { quickByGame[g] = (quickByGame[g] || []).filter(q => q.ws !== ws); }); }
    const room = ws.room;
    if (!room) return;
    if (room.started && ws.seat != null && room.seats[ws.seat] && room.seats[ws.seat].ws === ws) {
      // اللعبة شغالة — بنسيب المقعد محجوز ٩٠ ثانية لحد ما يرجع
      const seatObj = room.seats[ws.seat];
      seatObj.ws = null; seatObj.offline = true;
      sendStateToAll(room);
      clearTimeout(seatObj.dropT);
      seatObj.dropT = setTimeout(() => {
        if (seatObj.offline) {
          room.seats[seatObj.seat] = null;
          broadcast(room);
          sendStateToAll(room);
        }
      }, 90000);
      return;
    }
    room.spectators = (room.spectators || []).filter(s2 => s2.ws !== ws);
    if (!room.started) {
      if (ws.seat != null) room.seats[ws.seat] = null;
      if (room.seats.every(s => !s)) rooms.delete(room.code);
      else broadcast(room);
    }
  });
});

server.listen(PORT, () => console.log('عالقهوة شغالة على http://localhost:' + PORT));
