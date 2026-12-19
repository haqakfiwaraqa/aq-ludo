/* عالقهوة — شاشة الفتحة: الترابيزة والأصحاب والمشاريب والألعاب على الترابيزة */
(function () {
  'use strict';
  var AQ = window.AQ, S = AQ.S;
  var CH = AQ.COLOR_HEX, CD = AQ.COLOR_DARK, CL = AQ.COLOR_LIGHT;

  function glass(kind) {
    if (kind === 'tea') return '<svg viewBox="0 0 40 56" class="gs"><ellipse cx="20" cy="50" rx="15" ry="4" fill="#000" opacity=".35"/><path d="M8 12 h24 l-3 34 a9 9 0 0 1 -18 0 z" fill="#f6efdd" opacity=".35"/><path d="M9.5 22 h21 l-2.4 24 a7 7 0 0 1 -16.2 0 z" fill="#b5651f"/><ellipse cx="20" cy="22" rx="10.5" ry="2.6" fill="#8a4a18"/></svg>';
    if (kind === 'coffee') return '<svg viewBox="0 0 48 56" class="gs"><ellipse cx="24" cy="50" rx="17" ry="4.5" fill="#000" opacity=".35"/><ellipse cx="24" cy="47" rx="17" ry="4" fill="#f2e8d4"/><path d="M9 22 h26 l-3 20 a10 10 0 0 1 -20 0 z" fill="#fbf5e6"/><ellipse cx="22" cy="22" rx="13" ry="4" fill="#fbf5e6"/><ellipse cx="22" cy="22" rx="10.5" ry="3" fill="#5a3218"/><path d="M36 26 a6 6 0 0 1 0 11" fill="none" stroke="#fbf5e6" stroke-width="2.6"/></svg>';
    return '<svg viewBox="0 0 40 56" class="gs"><ellipse cx="20" cy="50" rx="14" ry="4" fill="#000" opacity=".3"/><path d="M11 14 h18 l-2 32 a7 7 0 0 1 -14 0 z" fill="#9fd8e8" opacity=".55"/><path d="M12.5 30 h15 l-1.5 16 a6 6 0 0 1 -12 0 z" fill="#5fb6d0" opacity=".8"/></svg>';
  }

  function miniBoard(kind) {
    if (kind === 'ludo') {
      return '<svg viewBox="0 0 60 60" class="obj"><rect width="60" height="60" rx="6" fill="#f7efdb" stroke="#c9b98f"/>' +
        '<rect x="4" y="4" width="22" height="22" rx="3" fill="' + CH.red + '"/><rect x="34" y="4" width="22" height="22" rx="3" fill="' + CH.green + '"/>' +
        '<rect x="4" y="34" width="22" height="22" rx="3" fill="' + CH.blue + '"/><rect x="34" y="34" width="22" height="22" rx="3" fill="' + CH.yellow + '"/>' +
        '<circle cx="30" cy="30" r="7" fill="#fffdf5" stroke="#c9b98f"/></svg>';
    }
    if (kind === 'domino') {
      return '<svg viewBox="0 0 64 60" class="obj"><g transform="rotate(-9 20 30)"><rect x="2" y="14" width="26" height="32" rx="4" fill="#fffdf5" stroke="#cfc2a6"/><line x1="4" y1="30" x2="26" y2="30" stroke="#cfc2a6"/><circle cx="10" cy="22" r="2.4" fill="#2b1f14"/><circle cx="20" cy="38" r="2.4" fill="#2b1f14"/><circle cx="15" cy="38" r="2.4" fill="#2b1f14"/></g>' +
        '<g transform="rotate(8 44 30)"><rect x="34" y="12" width="26" height="32" rx="4" fill="#fffdf5" stroke="#cfc2a6"/><line x1="36" y1="28" x2="58" y2="28" stroke="#cfc2a6"/><circle cx="42" cy="20" r="2.4" fill="#2b1f14"/><circle cx="47" cy="20" r="2.4" fill="#2b1f14"/><circle cx="52" cy="36" r="2.4" fill="#2b1f14"/></g></svg>';
    }
    if (kind === 'backgammon') {
      var s = '<svg viewBox="0 0 64 48" class="obj"><rect width="64" height="48" rx="5" fill="#3d2a1a" stroke="#6b4a2a"/>';
      for (var i = 0; i < 6; i++) {
        s += '<path d="M' + (4 + i * 9) + ' 4 L' + (8.5 + i * 9) + ' 4 L' + (6.2 + i * 9) + ' 20 Z" fill="' + (i % 2 ? '#8f5b33' : '#e8dcc2') + '"/>';
        s += '<path d="M' + (4 + i * 9) + ' 44 L' + (8.5 + i * 9) + ' 44 L' + (6.2 + i * 9) + ' 28 Z" fill="' + (i % 2 ? '#e8dcc2' : '#8f5b33') + '"/>';
      }
      s += '<rect x="30" y="4" width="4" height="40" fill="#1c1209"/><circle cx="12" cy="10" r="3" fill="' + CH.blue + '"/><circle cx="52" cy="38" r="3" fill="' + CH.yellow + '"/></svg>';
      return s;
    }
    if (kind === 'cards') {
      return '<svg viewBox="0 0 60 60" class="obj"><g transform="rotate(-16 30 34)"><rect x="8" y="16" width="26" height="36" rx="4" fill="#fffdf5" stroke="#cfc2a6"/><text x="21" y="38" text-anchor="middle" font-size="15" fill="#c0392b" font-family="serif">♥</text></g>' +
        '<g transform="rotate(6 34 30)"><rect x="20" y="10" width="26" height="36" rx="4" fill="#fffdf5" stroke="#cfc2a6"/><text x="33" y="33" text-anchor="middle" font-size="15" fill="#241708" font-family="serif">♠</text></g></svg>';
    }
    if (kind === 'uno') {
      return '<svg viewBox="0 0 60 60" class="obj"><g transform="rotate(-12 28 32)"><rect x="6" y="14" width="26" height="36" rx="4" fill="#2f6cc9" stroke="#1a3f7d"/><ellipse cx="19" cy="32" rx="8" ry="11" fill="#fffdf5" opacity=".9"/></g>' +
        '<g transform="rotate(10 34 30)"><rect x="22" y="10" width="26" height="36" rx="4" fill="#d9443a" stroke="#8d231c"/><ellipse cx="35" cy="28" rx="8" ry="11" fill="#fffdf5" opacity=".9"/></g></svg>';
    }
    if (kind === 'chess') {
      return '<svg viewBox="0 0 60 60" class="obj"><rect x="6" y="6" width="48" height="48" rx="5" fill="#efe4c9" stroke="#c9b98f"/>' +
        '<rect x="6" y="6" width="12" height="12" fill="#3a2410" opacity=".85"/><rect x="30" y="6" width="12" height="12" fill="#3a2410" opacity=".85"/>' +
        '<rect x="18" y="18" width="12" height="12" fill="#3a2410" opacity=".85"/><rect x="42" y="18" width="12" height="12" fill="#3a2410" opacity=".85"/>' +
        '<rect x="6" y="30" width="12" height="12" fill="#3a2410" opacity=".85"/><rect x="30" y="30" width="12" height="12" fill="#3a2410" opacity=".85"/>' +
        '<rect x="18" y="42" width="12" height="12" fill="#3a2410" opacity=".85"/><rect x="42" y="42" width="12" height="12" fill="#3a2410" opacity=".85"/>' +
        '<g fill="#2a1c10"><circle cx="33" cy="20" r="5"/><path d="M29 26 h8 l-2 10 h-4 z"/><rect x="26" y="36" width="14" height="4" rx="2"/><rect x="24" y="40" width="18" height="4" rx="2"/></g></svg>';
    }
    return '';
  }

  var GAME_ITEMS = [
    { id: 'ludo', name: 'ليدو', kind: 'ludo', live: true, rot: -7 },
    { id: 'domino', name: 'دومينو', kind: 'domino', live: true, rot: 5 },
    { id: 'backgammon', name: 'طاولة', kind: 'backgammon', live: true, rot: -4 },
    { id: 'cards', name: 'بلوت', kind: 'cards', live: true, rot: 8 },
    { id: 'tarnib', name: 'طرنيب', kind: 'cards', live: true, rot: -5 },
    { id: 'basra', name: 'باصرة', kind: 'cards', live: true, rot: 6 },
    { id: 'rami', name: 'رامي', kind: 'cards', live: true, rot: -8 },
    { id: 'shayeb', name: 'الشايب', kind: 'cards', live: true, rot: 9 },
    { id: 'tug', name: 'شدّ الحبل', kind: 'uno', live: true, rot: -6 },
    { id: 'chess', name: 'شطرنج', kind: 'chess', live: true, rot: 4 }
  ];

  AQ.viewTable = function () {
    var friends = (AQ.friends && AQ.friends.length) ? AQ.friends.slice(0, 3) : [];
    var seats = [
      { cls: 'tl', name: 'مروان', av: friends[0] && friends[0].avatar },
      { cls: 'tr', name: 'نور', av: friends[1] && friends[1].avatar },
      { cls: 'bl', name: 'يوسف', av: friends[2] && friends[2].avatar },
      { cls: 'br', name: 'إنت', av: S.players[0].avatar, me: true }
    ];
    var drinks = { tl: 'tea', tr: 'coffee', bl: 'water', br: 'tea' };

    var seatHTML = seats.map(function (s) {
      return '<div class="seatp ' + s.cls + '">' +
        '<div class="sav">' + (s.av ? '<img src="' + s.av + '">' : AQ.esc(AQ.initial(s.name))) + '</div>' +
        '<div class="snm ' + (s.me ? 'me' : '') + '">' + AQ.esc(s.name) + '</div>' +
        '<div class="sdrink">' + glass(drinks[s.cls]) +
          ((drinks[s.cls] === 'tea' || drinks[s.cls] === 'coffee') ? '<i class="steam"></i><i class="steam s2"></i>' : '') + '</div>' +
        '</div>';
    }).join('');

    var items = GAME_ITEMS.map(function (g) {
      return '<button class="titem ' + (g.live ? '' : 'soon') + '" style="--r:' + g.rot + 'deg" ' +
        (g.live ? 'data-act="pick-game" data-game="' + g.id + '"' : 'data-act="soon"') + '>' +
        '<div class="objwrap">' + miniBoard(g.kind) + '</div>' +
        '<div class="tlabel">' + g.name + (g.live ? '' : ' <i>قريب</i>') + '</div>' +
        '</button>';
    }).join('');

    return '<div class="screen tablescreen">' +
      '<div class="ttop">' +
        '<div class="brand"><div class="brand-mark">' + AQ.icon('cup', 20) + '</div>' +
          '<div><div class="brand-name">عالقهوة</div><div class="brand-sub">اقعد على الترابيزة</div></div></div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<div class="balance" data-act="wallet"><span class="coin">£</span><b>' + AQ.ar(S.balance) + ' ج.م</b></div>' +
          '<button class="icon-btn" data-act="menu">' + AQ.icon('grid', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="tscene">' +
        '<div class="ahwa">' +
          '<div class="aw-wall"></div>' +
          '<div class="aw-stain s1"></div><div class="aw-stain s2"></div><div class="aw-stain s3"></div>' +
          '<div class="aw-lamp"><i class="cord"></i><i class="shade"></i><i class="bulb"></i><i class="cone"></i></div>' +
          '<div class="aw-mirror"><i class="stk"></i></div>' +
          '<div class="aw-frame"><i class="pic"></i></div>' +
          '<div class="aw-clock"><i class="hh"></i><i class="mm"></i><i class="pin"></i></div>' +
          '<div class="aw-tv"><i class="scr"></i><i class="glow"></i></div>' +
          '<div class="aw-shelf"><i class="board"></i><i class="radio"><b class="dial"></b><b class="grill"></b></i><i class="tin"></i><i class="glassrow"></i></div>' +
          '<div class="aw-floor"></div>' +
          '<div class="aw-dust"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
          '<div class="aw-hookah"><i class="base"></i><i class="stem"></i><i class="bowl"></i><i class="hose"></i><i class="coal"></i></div>' +
          '<div class="aw-smoke"><i></i></div>' +
        '</div>' +
        '<div class="chair c1"></div><div class="chair c2"></div><div class="chair c3"></div><div class="chair c4"></div>' +
        '<div class="ttable"><div class="twood"></div><div class="tshine"></div>' +
          '<div class="tprops">' +
            '<i class="ring r1"></i><i class="ring r2"></i><i class="ring r3"></i>' +
            '<span class="tray"><b class="sugar"></b><b class="sugarlid"></b><b class="spoon"></b></span>' +
            '<span class="ashtray"><b class="ash"></b><b class="cig"></b><b class="smoke"></b></span>' +
            '<span class="tissues"></span>' +
            '<span class="seeds"><b></b><b></b><b></b><b></b></span>' +
            '<span class="dicetray"><b class="die d1"></b><b class="die d2"></b></span>' +
          '</div></div>' +
        seatHTML +
        '<div class="titems">' + items + '</div>' +
        '<div class="thint">دوس على أي لعبة على الترابيزة</div>' +
      '</div>' +
      '<div class="tbottom">' +
        '<button class="btn ghost" data-act="menu" style="flex:1">' + AQ.icon('grid', 16) + ' الألعاب والأصحاب</button>' +
        '<button class="btn ghost" data-act="sound" style="flex:0 0 54px">' + AQ.icon(S.muted ? 'mute' : 'sound', 18) + '</button>' +
      '</div>' +
    '</div>';
  };
})();
