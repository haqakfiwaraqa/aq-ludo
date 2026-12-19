/* عالقهوة — ليدو. النواة: الحالة، الأيقونات، الشاشات (رئيسية/لاعيبة/غرفة). */
(function () {
  'use strict';
  var E = window.LudoEngine, K = window.SoundKit;
  var AQ = window.AQ = window.AQ || {};
  var NS = 'http://www.w3.org/2000/svg';

  AQ.NS = NS;
  AQ.COLOR_HEX = { red: '#d9443a', green: '#27965a', yellow: '#e8b53c', blue: '#2f6cc9' };
  AQ.COLOR_DARK = { red: '#8d231c', green: '#125c36', yellow: '#a4761a', blue: '#1a3f7d' };
  AQ.COLOR_LIGHT = { red: '#f0796c', green: '#5cc78c', yellow: '#f7d47a', blue: '#6fa3ea' };

  var S = AQ.S = {
    view: 'table',
    balance: 125,
    muted: false,
    vol: 0.8,
    sheet: false,
    players: [
      { name: 'حسام', gender: 'm', avatar: null },
      { name: 'مروان', gender: 'm', avatar: null },
      { name: 'نور', gender: 'f', avatar: null },
      { name: 'يوسف', gender: 'm', avatar: null }
    ],
    game: null,
    online: null,
    mode: 'local',
    busy: false,
    toastTimer: null,
    win: null,
    speed: 1
  };

  AQ.ar = function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); };
  AQ.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
  AQ.initial = function (name) { return (name || '؟').trim().charAt(0); };
  AQ.pick = function (arr, gender) { return gender === 'f' ? arr.f : arr.m; };
  AQ.say = function (bank, gender) {
    var a = (gender === 'f') ? bank.f : bank.m;
    if (!a || !a.length) return '';
    return a[Math.floor(Math.random() * a.length)];
  };

  AQ.PRAISE = { m: ['جامد يا معلم!', 'يلا يا كبير!', 'تمام يا نجم!', 'كده يا وحش!'], f: ['جامدة يا معلمة!', 'يلا يا كبيرة!', 'تمام يا نجمة!', 'كده يا قمر!'] };
  AQ.CHEER = { m: ['تاني تاني يا كبير', 'كمّل يا معلم', 'إيه الحلاوة دي'], f: ['تاني تاني يا كبيرة', 'كمّلي يا معلمة', 'إيه الحلاوة دي'] };
  AQ.LUCK = { m: ['حظك حلو يا معلم', 'النرد معاك يا كبير'], f: ['حظك حلو يا معلمة', 'النرد معاك يا كبيرة'] };

  AQ.avatarHTML = function (p, cls, size) {
    var c = p.color || 'yellow';
    var bg = p.avatar ? '' : 'background:linear-gradient(155deg,' + AQ.COLOR_LIGHT[c] + ',' + AQ.COLOR_DARK[c] + ')';
    return '<div class="av ' + (cls || '') + '" style="' + bg + '">' +
      (p.avatar ? '<img src="' + p.avatar + '" alt="">' : '<span>' + AQ.esc(AQ.initial(p.name)) + '</span>') + '</div>';
  };

  var ICONS = {
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M10.5 18.5h3"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.9-4.6 5.5-4.6S14 16 14.6 19"/><circle cx="17" cy="9.2" r="2.4"/><path d="M15.5 14.6c2.3.2 4 1.7 4.5 4"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="17" cy="14.5" r="1.2"/>',
    home: '<path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5"/>',
    cup: '<path d="M5 8h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z"/><path d="M16 9.5h1.8a2.7 2.7 0 0 1 0 5.4H16"/><path d="M4 21h13"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.1"/><circle cx="15" cy="15" r="1.1"/><circle cx="12" cy="12" r="1.1"/>',
    sound: '<path d="M4 9.5h3L12 5v14l-5-4.5H4z"/><path d="M16 8.5a5 5 0 0 1 0 7"/><path d="M18.6 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M4 9.5h3L12 5v14l-5-4.5H4z"/><path d="M16.5 9.5l5 5"/><path d="M21.5 9.5l-5 5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    copy: '<rect x="8" y="8" width="11" height="12" rx="2.5"/><path d="M15.5 5.5H7A2.5 2.5 0 0 0 4.5 8v9"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>'
  };
  AQ.icon = function (name, size) {
    return '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
  };
  AQ.sfx = function (n) { try { K.play(n); } catch (e) { } };

  AQ.setMuted = function (m) {
    S.muted = m;
    K.setMuted(m);
    if (K.ctx) { if (m) { try { K.ctx.suspend(); } catch (e) { } } else { try { K.ctx.resume(); } catch (e) { } } }
    AQ.renderSheet();
  };
  AQ.setVol = function (v) {
    S.vol = v;
    if (K.master) K.master.gain.value = S.muted ? 0 : v;
    AQ.renderSheet();
  };

  AQ.toast = function (msg, big) {
    var el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.toggle('big', !!big);
    el.classList.add('show');
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  };

  AQ.renderSheet = function () {
    var host = document.getElementById('sheet');
    var on = S.sheet, mode = S.sheetMode || 'audio', body = '';
    if (mode === 'rules') {
      body = '<h3>قواعد ليدو</h3>' +
        '<div class="ruleline">١ · كل لاعب معاه ٤ حجر وبيبدأ من قاعدته.</div>' +
        '<div class="ruleline">٢ · لازم ترمي ٦ عشان تنزّل حجر على أول خانة.</div>' +
        '<div class="ruleline">٣ · الستة بتديك رمية كمان، وكمان لو أكلت حجر أو دخّلت البيت.</div>' +
        '<div class="ruleline">٤ · الخانات المعلّمة بنجمة والخانات الملوّنة أمان — مفيش أكل فيها.</div>' +
        '<div class="ruleline">٥ · تلات ستات ورا بعض = الدور يروح لغيرك.</div>' +
        '<div class="ruleline">٦ · اللي يدخّل الـ٤ حجر بيته الأول يكسب.</div>';
    } else if (mode === 'friend') {
      body = '<h3>ضيف صاحب</h3>' +
        '<div class="srow"><span class="lbl">الاسم</span><input class="pname" id="friendName" placeholder="اسم صاحبك" maxlength="14" style="flex:1"></div>' +
        '<button class="btn primary wide" data-act="save-friend" style="width:100%">حفظ</button>';
    } else if (mode === 'invite') {
      body = '<h3>دعوة ' + AQ.esc(S.inviteName || '') + '</h3>' +
        '<p class="muted-note" style="margin:0 0 10px">ابعت اللينك ده لصاحبك، يفتحه ويدخل الغرفة على طول.</p>' +
        '<div class="linkbox" id="inviteLink">' + AQ.esc(S.inviteLink || '') + '</div>' +
        '<button class="btn primary wide" data-act="copy-invite" style="width:100%;margin-top:10px">انسخ اللينك</button>';
    } else {
      body = '<h3>الصوت</h3>' +
        '<div class="srow"><span class="lbl">كتم الكل</span><div class="switch ' + (S.muted ? 'on' : '') + '" data-act="toggle-mute"><i></i></div>' +
        '<span class="muted-note">' + (S.muted ? 'كل الأصوات مقفولة خالص' : 'الصوت شغال') + '</span></div>' +
        '<div class="srow"><span class="lbl">المستوى</span><input type="range" min="0" max="100" value="' + Math.round(S.vol * 100) + '" data-act="vol" style="--p:' + Math.round(S.vol * 100) + '%"></div>' +
        '<p class="muted-note">دوشة القهوة والنرد والتشجيع كلهم على نفس الزر — الكتم بيقفل كل حاجة خالص.</p>';
    }
    host.innerHTML = '<div class="sheet-bg ' + (on ? 'on' : '') + '" data-act="close-sheet"></div>' +
      '<div class="sheet ' + (on ? 'on' : '') + '">' + body + '</div>';
  };

  /* ---------- HOME ---------- */
  AQ.heroArt = function () {
    return '<svg viewBox="0 0 120 120" width="118" height="118">' +
      '<defs>' +
      '<radialGradient id="ha1" cx="40%" cy="25%"><stop offset="0" stop-color="#5d3a22"/><stop offset="1" stop-color="#2a190f"/></radialGradient>' +
      '<linearGradient id="ha2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7dd9d"/><stop offset="1" stop-color="#c8963f"/></linearGradient>' +
      '<linearGradient id="ha3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#e6dcc8"/></linearGradient>' +
      '<filter id="hs"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#000" flood-opacity=".55"/></filter>' +
      '</defs>' +
      '<ellipse cx="60" cy="98" rx="52" ry="12" fill="#000" opacity=".35"/>' +
      '<rect x="12" y="24" width="96" height="70" rx="17" fill="url(#ha1)" stroke="#7d4c2b" stroke-width="1.2" filter="url(#hs)"/>' +
      '<g transform="translate(60 58) rotate(-14)">' +
        '<rect x="-22" y="-22" width="44" height="44" rx="9" fill="url(#ha3)" stroke="#cfc2a6"/>' +
        '<circle cx="-9" cy="-9" r="3.2" fill="#3a2a1c"/><circle cx="9" cy="9" r="3.2" fill="#3a2a1c"/><circle cx="0" cy="0" r="3.2" fill="#3a2a1c"/>' +
      '</g>' +
      '<g transform="translate(33 42) rotate(18)">' +
        '<rect x="-11" y="-11" width="22" height="22" rx="5" fill="url(#ha3)" stroke="#cfc2a6"/>' +
        '<circle cx="-4" cy="-4" r="2.2" fill="#3a2a1c"/><circle cx="4" cy="4" r="2.2" fill="#3a2a1c"/>' +
      '</g>' +
      '<g transform="translate(88 76)"><circle r="12" fill="url(#ha2)" stroke="#fff8e6" stroke-width="2"/><circle r="5.5" fill="#8d231c" opacity=".5"/></g>' +
      '<g transform="translate(24 84)"><circle r="10" fill="#2f6cc9" stroke="#fff8e6" stroke-width="2"/><circle r="4.5" fill="#0b1a3a" opacity=".3"/></g>' +
      '</svg>';
  };

  AQ.friends = [];
  try { AQ.friends = JSON.parse(localStorage.getItem('aq_friends') || '[]'); } catch (e) { AQ.friends = []; }
  AQ.saveFriends = function () { try { localStorage.setItem('aq_friends', JSON.stringify(AQ.friends)); } catch (e) { } };

  AQ.friendsHTML = function () {
    if (!AQ.friends.length) {
      return '<div class="note-card" style="border-style:solid"><p>لسه مفيش أصحاب. ضيف صاحب وابعته دعوة عشان تلعبوا مع بعض.</p></div>';
    }
    return '<div class="friends">' + AQ.friends.map(function (f, i) {
      var bg = f.avatar ? '' : 'background:linear-gradient(155deg,#f7d47a,#a4761a)';
      return '<button class="friend" data-act="invite-friend" data-i="' + i + '">' +
        '<div class="fav" style="' + bg + '">' + (f.avatar ? '<img src="' + f.avatar + '">' : AQ.esc(AQ.initial(f.name))) + '</div>' +
        '<b>' + AQ.esc(f.name) + '</b><small>دعوة</small></button>';
    }).join('') + '</div>';
  };

  /* ---------- عكش الورق قبل التوزيع ---------- */
  /* كوباية/كوباية شاي على الترابيزة */
  AQ.cupSVG = function (kind) {
    if (kind === 'tea') return '<svg viewBox="0 0 40 56" class="gs"><ellipse cx="20" cy="50" rx="15" ry="4" fill="#000" opacity=".4"/><path d="M8 12 h24 l-3 34 a9 9 0 0 1 -18 0 z" fill="#f6efdd" opacity=".3"/><path d="M9.5 22 h21 l-2.4 24 a7 7 0 0 1 -16.2 0 z" fill="#b5651f"/><ellipse cx="20" cy="22" rx="10.5" ry="2.6" fill="#8a4a18"/></svg>';
    if (kind === 'coffee') return '<svg viewBox="0 0 48 56" class="gs"><ellipse cx="24" cy="50" rx="17" ry="4.5" fill="#000" opacity=".4"/><ellipse cx="24" cy="47" rx="17" ry="4" fill="#efe3cc"/><path d="M9 22 h26 l-3 20 a10 10 0 0 1 -20 0 z" fill="#fbf5e6"/><ellipse cx="22" cy="22" rx="13" ry="4" fill="#fbf5e6"/><ellipse cx="22" cy="22" rx="10.5" ry="3" fill="#5a3218"/><path d="M36 26 a6 6 0 0 1 0 11" fill="none" stroke="#fbf5e6" stroke-width="2.6"/></svg>';
    return '<svg viewBox="0 0 40 56" class="gs"><ellipse cx="20" cy="50" rx="14" ry="4" fill="#000" opacity=".35"/><path d="M11 14 h18 l-2 32 a7 7 0 0 1 -14 0 z" fill="#9fd8e8" opacity=".5"/><path d="M12.5 30 h15 l-1.5 16 a6 6 0 0 1 -12 0 z" fill="#5fb6d0" opacity=".75"/></svg>';
  };

  AQ.shuffleOverlay = function (kind, n, label) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var ang = (i * 37) % 360, rad = ang * Math.PI / 180;
      var r = 20 + ((i * 53) % 78);
      var x = Math.cos(rad) * r, y = Math.sin(rad) * r * 1.25;
      var rot = ((i * 47) % 90) - 45;
      out += '<div class="shf ' + kind + '" style="--x:' + x.toFixed(1) + 'px;--y:' + y.toFixed(1) + 'px;--r:' + rot + 'deg;--d:' + (i * 22) + 'ms">' +
        '<i></i></div>';
    }
    return '<div class="shufflewrap"><div class="shfstage">' + out + '</div>' +
      '<div class="shflbl">' + AQ.esc(label || 'بنعكش الورق…') + '</div></div>';
  };

  AQ.GAMES = {
    ludo: { name: 'قعدة ليدو', live: true },
    domino: { name: 'دومينو', live: true },
    backgammon: { name: 'طاولة', live: false },
    cards: { name: 'بلوت', live: true },
    tarnib: { name: 'طرنيب', live: true },
    basra: { name: 'باصرة', live: true },
    rami: { name: 'رامي', live: true },
    shayeb: { name: 'الشايب', live: true },
    tug: { name: 'شدّ الحبل', live: true },
    chess: { name: 'شطرنج', live: true }
  };
  AQ.gameTile = function (id, label, ico, live) {
    return '<button class="game-tile ' + (live ? 'live' : 'soon') + '" ' + (live ? 'data-act="pick-game" data-game="' + id + '"' : 'data-act="soon"') + '>' +
      '<div class="gt-ico">' + ico + '</div><b>' + label + '</b><i>' + (live ? 'شغالة' : 'قريب') + '</i></button>';
  };

  AQ.viewHome = function () {
    return '<div class="screen home">' +
      '<div class="topbar">' +
        '<div class="brand"><div class="brand-mark">' + AQ.icon('cup', 22) + '</div>' +
          '<div><div class="brand-name">عالقهوة</div><div class="brand-sub">ألعاب القعدة المصرية</div></div></div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" data-act="wallet"><span class="coin">£</span><b>' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 19) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="hero">' +
        '<div class="hero-top">' +
          '<div class="hero-art">' + AQ.heroArt() + '</div>' +
          '<div><div class="hero-kicker">اللعبة الأشهر عندنا</div>' +
            '<h1>قعدة ليدو</h1>' +
            '<p>٤ لاعبين · موبايل واحد بالتبادل<br>أو غرفة بكود مع أصحابك</p>' +
            '<div class="hero-tags"><span class="tag">نرد حقيقي</span><span class="tag">أكل حجر</span><span class="tag">بيت</span></div>' +
          '</div>' +
        '</div>' +
        '<button class="btn primary big" data-act="mode-local">' + AQ.icon('play', 18) + ' يلا نلعب</button>' +
      '</div>' +
      '<div class="mode-row">' +
        '<button class="mode-card" data-act="mode-local"><span class="mc-ico">' + AQ.icon('phone', 20) + '</span><b>موبايل واحد</b><small>بالتبادل بين اللاعيبة</small></button>' +
        '<button class="mode-card" data-act="mode-room"><span class="mc-ico">' + AQ.icon('users', 20) + '</span><b>غرفة بكود</b><small>كل واحد من موبايله</small></button>' +
      '</div>' +
      '<button class="btn ghost big" data-act="quick" style="margin-top:10px;display:flex;align-items:center;justify-content:center;gap:8px">' +
        AQ.icon('users', 18) + ' العب مع ناس <span style="font-size:11px;color:#a08c6d;font-weight:400">دخول سريع من غير كود</span></button>' +
      '<div class="section-title">أصحابك <span data-act="add-friend">+ ضيف صاحب</span></div>' +
      AQ.friendsHTML() +
      '<div class="section-title">ألعاب تانية <span>قريب</span></div>' +
      '<div class="games-strip">' +
        AQ.gameTile('ludo', 'ليدو', AQ.icon('dice', 18), true) +
        AQ.gameTile('domino', 'دومينو', '▦', true) +
        AQ.gameTile('backgammon', 'طاولة', '◉', false) +
        AQ.gameTile('cards', 'كوتشينة', '♠', false) +
        AQ.gameTile('uno', 'شدّ الحبل', '▤', false) +
        AQ.gameTile('chess', 'شطرنج', '♞', false) +
      '</div>' +
      '<div class="tabbar">' +
        '<div class="tab on"><span class="tb-ico">' + AQ.icon('home', 19) + '</span>الرئيسية</div>' +
        '<div class="tab"><span class="tb-ico">' + AQ.icon('grid', 19) + '</span>الألعاب</div>' +
        '<div class="tab" data-act="wallet"><span class="tb-ico">' + AQ.icon('wallet', 19) + '</span>المحفظة</div>' +
        '<div class="tab"><span class="tb-ico">' + AQ.icon('user', 19) + '</span>حسابي</div>' +
      '</div>' +
    '</div>';
  };

  /* ---------- SETUP ---------- */
  AQ.viewSetup = function () {
    var cards = S.players.map(function (p, i) {
      var c = E.COLORS[i];
      return '<div class="pcard">' +
        '<div class="av" style="background:linear-gradient(155deg,' + AQ.COLOR_LIGHT[c] + ',' + AQ.COLOR_DARK[c] + ')" data-act="avatar" data-i="' + i + '">' +
          (p.avatar ? '<img src="' + p.avatar + '" alt="">' : '<span>' + AQ.esc(AQ.initial(p.name)) + '</span>') +
          '<span class="cam">' + AQ.icon('user', 11) + '</span>' +
        '</div>' +
        '<div class="pinfo">' +
          '<div class="prow"><span class="pdot" style="background:' + AQ.COLOR_HEX[c] + '"></span>' +
            '<input class="pname" data-i="' + i + '" value="' + AQ.esc(p.name) + '" placeholder="اكتب اسمك" maxlength="14">' +
          '</div>' +
          '<div class="gender">' +
            '<button class="gchip ' + (p.gender === 'm' ? 'on' : '') + '" data-act="gender" data-i="' + i + '" data-g="m">ولد</button>' +
            '<button class="gchip ' + (p.gender === 'f' ? 'on' : '') + '" data-act="gender" data-i="' + i + '" data-g="f">بنت</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    return '<div class="screen">' +
      '<div class="topbar">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div style="font-weight:800;font-size:15px">اللاعيبة</div>' +
        '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 19) + '</button>' +
      '</div>' +
      '<div class="head" style="margin-top:14px"><div><h2>' + AQ.esc((AQ.GAMES[S.activeGame || 'ludo'] || {}).name || 'قعدة') + ' — مين قاعد؟</h2>' +
        '<p>حطّ اسمك وصورتك، وكل واحد واخد لونه.</p></div></div>' +
      '<div class="players">' + cards + '</div>' +
      '<div class="note-card" style="margin-top:12px"><b>ترتيب القعدة</b>' +
        '<p>اللون بيتحدد بالترتيب: أول واحد أحمر، وبعده أخضر، وبعده أصفر، والرابع أزرق. دوس على الصورة عشان تحطّ صورتك.</p></div>' +
      '<div class="setup-cta">' +
        '<button class="btn primary big" data-act="start-active">افتح الطاولة</button>' +
        '<div class="hint">دوس على الصورة عشان تحطّ صورتك من الموبايل</div>' +
      '</div>' +
    '</div>';
  };

  /* ---------- ROOM ---------- */
  AQ.viewRoom = function () {
    var o = S.online || { code: '····', seats: [] };
    var meSeat = (o.seat == null) ? null : o.seat;
    var seats = [];
    for (var i = 0; i < 4; i++) {
      var pl = (o.seats || [])[i];
      if (pl) {
        var c = E.COLORS[i];
        seats.push('<div class="seat filled' + (i === meSeat ? ' mine' : '') + '">' +
          '<div class="av" style="background:linear-gradient(155deg,' + AQ.COLOR_LIGHT[c] + ',' + AQ.COLOR_DARK[c] + ')">' +
          (pl.avatar ? '<img src="' + pl.avatar + '">' : AQ.esc(AQ.initial(pl.name))) + '</div>' +
          '<div><b>' + AQ.esc(pl.name) + '</b><small>' + (i === meSeat ? 'إنت — مكان ' + AQ.ar(i + 1) : 'قاعد على ' + AQ.ar(i + 1)) + '</small></div>' +
          (i !== meSeat ? '<button class="takebtn" data-act="take-seat" data-seat="' + i + '">خد مكانه</button>' : '') +
          '</div>');
      } else {
        seats.push('<button class="seat free" data-act="claim-seat" data-seat="' + i + '">' +
          '<span class="chairn">' + AQ.ar(i + 1) + '</span>' +
          '<span class="wait">' + (meSeat == null ? 'اقعد هنا' : 'مكان فاضي') + '</span></button>');
      }
    }
    var watchers = (o.watching || []);
    var isQuick = o.quick;
    return '<div class="screen">' +
      '<div class="topbar">' +
        '<button class="icon-btn" data-act="home">' + AQ.icon('back', 19) + '</button>' +
        '<div style="font-weight:800;font-size:15px">' + (isQuick ? 'العب مع ناس' : 'غرفة بكود') + '</div>' +
        '<button class="icon-btn" data-act="sound">' + AQ.icon(S.muted ? 'mute' : 'sound', 19) + '</button>' +
      '</div>' +
      '<div class="room">' +
        '<div class="code-card">' +
          '<div class="code-lbl">' + (isQuick ? 'بندور على ناس معاك' : 'الكود بتاع الغرفة') + '</div>' +
          '<div class="code">' + (isQuick ? '····' : (o.code || '····')) + '</div>' +
          '<div class="sub">' + (isQuick ? 'أول ما الـ٤ يكملوا، الطاولة تفتح لوحدها' : 'قول الكود لأصحابك يدخلوا بيه من نفس اللينك') + '</div>' +
          '<div style="display:flex;gap:8px;margin-top:12px">' +
            (isQuick
              ? '<button class="btn ghost wide" data-act="home" style="flex:1">اطلع</button>'
              : '<button class="btn ghost wide" data-act="copy-code" style="flex:1">' + AQ.icon('copy', 16) + ' انسخ الكود</button>' +
                (S.online && S.online.host
                  ? '<button class="btn primary wide" data-act="start-online" style="flex:1">ابدأ اللعب</button>'
                  : '<span class="rchip" style="flex:1;text-align:center">صاحب الغرفة هو اللي يبدأ</span>')) +
          '</div>' +
        '</div>' +
        '<div class="section-title">الطاولة <span>' + AQ.ar((o.seats || []).filter(function (x) { return x && x.name; }).length) + ' من ٤</span></div>' +
        '<div class="seats">' + seats.join('') + '</div>' +
        '<div class="watchrow">' +
          (watchers.length ? '<span class="rchip">متفرجين: ' + watchers.map(function (n) { return AQ.esc(n); }).join(' · ') + '</span>' : '') +
          (meSeat != null
            ? '<button class="btn ghost" data-act="watch-mode">اتفرج بس</button>'
            : '<span class="rchip gold">إنت متفرج — اختار مكان عشان تلعب</span>') +
        '</div>' +
        '<div class="note-card" style="margin-top:12px"><b>ابعت الدعوة</b><p>الكود شغال على نفس الشبكة. تقدر كمان تنسخ اللينك وتبعته لصاحبك على واتساب يفتحه ويدخل على طول.</p></div>' +
        '<div class="hint" style="margin-top:auto;padding-bottom:18px">لما الـ٤ يقعدوا، اضغط «ابدأ اللعب».</div>' +
      '</div>' +
    '</div>';
  };
})();
