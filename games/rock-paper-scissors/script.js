/*
 * 가위바위보 PvP — script.js
 * 다른 게임과 한 사이트에 합쳐도 충돌하지 않도록 전체 코드를 즉시 실행 함수 안에 넣었습니다.
 * (전역 변수를 하나도 만들지 않습니다.)
 */
(function () {
  'use strict';

  // =========================================================
  // 1. 설정 — 숫자를 바꾸면 게임 밸런스가 바뀝니다
  // =========================================================
  const CONFIG = {
    // 게임 아카이브 사이트에 합칠 때 목록 페이지 주소를 넣으면 시작 화면에 '게임 목록으로' 버튼이 나타납니다.
    // 예: '../../index.html'
    backToListUrl: '../../index.html',

    player: { name: '검사', sprite: 'knight', maxHp: 100, atk: 10 },
    monsters: {
      easy:   { name: '슬라임', sprite: 'slime',  maxHp: 50,  atk: 8,  ai: 'random' },
      normal: { name: '고블린', sprite: 'goblin', maxHp: 80,  atk: 10, ai: 'frequency' },
      hard:   { name: '오거',   sprite: 'ogre',   maxHp: 120, atk: 14, ai: 'pattern' },
    },

    // 이긴 손에 따라 확률로 터지는 특수 효과 (플레이어·몬스터 모두 적용)
    special: {
      scissors: { chance: 0.5 },            // 50% 확률로 2타
      rock:     { chance: 0.9, mult: 1.5 }, // 90% 확률로 피해 1.5배
      paper:    { chance: 0.4 },            // 40% 확률로 다음 공격 1회 완전 방어
    },

    comboBonus: 2,     // 연속 승리 1회당 추가 피해
    comboBonusMax: 10, // 추가 피해 최대치

    storageKey: 'rpsPvp.muted', // localStorage 키 (이 게임 전용 이름)
  };

  // 나중에 그림/소리 파일을 넣고 싶으면 여기에 경로만 적으면 됩니다. null 이면 코드로 그린 그림/소리를 사용합니다.
  const ASSETS = {
    images: {
      knight: null, // 예: 'assets/images/knight.png'
      slime: null,
      goblin: null,
      ogre: null,
    },
    sounds: {
      bgm: null, // 예: 'assets/sounds/bgm.mp3'
      tick: null, go: null, hit: null, crit: null, block: null, shield: null,
      combo: null, draw: null, appear: null, win: null, lose: null, laugh: null,
    },
  };

  const HANDS = {
    scissors: { label: '가위', icon: '✌️' },
    rock:     { label: '바위', icon: '✊' },
    paper:    { label: '보',   icon: '✋' },
  };
  const HAND_KEYS = Object.keys(HANDS);
  const BEATS = { scissors: 'paper', rock: 'scissors', paper: 'rock' };   // 왼쪽이 오른쪽을 이김
  const COUNTER = { paper: 'scissors', scissors: 'rock', rock: 'paper' }; // 오른쪽이 왼쪽을 이김

  // =========================================================
  // 2. 픽셀 캐릭터 (문자 하나 = 픽셀 하나, '.' 은 투명)
  // =========================================================
  const SPRITES = {
    knight: {
      palette: {
        K: '#141019', H: '#b3bccd', h: '#6a7388', V: '#141019', S: '#eab68c',
        B: '#3b5bdb', b: '#2a3f9a', W: '#eef3fa', G: '#e8b83a', L: '#6b4426', P: '#3a2f45',
      },
      rows: [
        '.............K..',
        '....KKKKK...KWK.',
        '...KHHHHHK..KWK.',
        '..KHHHHHHHK.KWK.',
        '..KHhVVVVHK.KWK.',
        '..KHhSSSSHK.KWK.',
        '..KhhHHHHhK.KWK.',
        '...KKKKKKK.KGGGK',
        '..KBBBBBBBKKLK..',
        '.KBBbBBBBbBSSK..',
        '.KBbBBGBBbKKK...',
        '.KSKBBBBBBK.....',
        '..KKLLGLLLK.....',
        '...KPPPPPK......',
        '...KPPKPPK......',
        '...KPPKPPK......',
        '..KLLK.KLLK.....',
        '..KKKK.KKKK.....',
      ],
    },
    slime: {
      palette: { K: '#10200f', G: '#5ccf5c', g: '#2f8f3a', l: '#c4f7b4', W: '#ffffff' },
      rows: [
        '................',
        '......KKKK......',
        '....KKGGGGKK....',
        '...KGGlGGGGGK...',
        '..KGGllGGGGGGK..',
        '..KGGGGGGGGGGK..',
        '.KGGGKKGGGKKGGK.',
        '.KGGGKWGGGKWGGK.',
        '.KGGGGGGGGGGGGK.',
        '.KgGGGGKKKGGGgK.',
        '.KggGGGGGGGGggK.',
        '..KKKKKKKKKKKK..',
      ],
    },
    goblin: {
      palette: {
        K: '#121a0c', N: '#7bb34a', n: '#4c7a2a', R: '#ff3b30', W: '#f2eedc',
        L: '#7a5230', c: '#4a311c', G: '#e8b83a',
      },
      rows: [
        '................',
        '......KKKK......',
        '.....KNNNNK.....',
        'K...KNNNNNNK...K',
        'KNKKNRNNNRNNKKNK',
        '.KNNNNNNNNNNNNK.',
        '..KKNNKWKWKNNK..',
        '...KnNNNNNNnK...',
        '..KLLKKKKKKLLK..',
        '.KNLLLLcLLLLLNK.',
        'KWKNLLLcLLLLNK..',
        'KWKNKLLcLLLKNK..',
        '.GK.KLLLLLLK....',
        '....KccccccK....',
        '....KNNKKNNK....',
        '....KNNKKNNK....',
        '...KnnK..KnnK...',
        '...KKKK..KKKK...',
      ],
    },
    ogre: {
      palette: {
        K: '#130f18', O: '#9a84b4', o: '#655184', Y: '#ffd43b', W: '#f4eedb',
        L: '#6b4426', c: '#3f2814', C: '#8a5a32',
      },
      rows: [
        '....................',
        '......KKKKKKK.......',
        '.....KOOOOOOOK......',
        '....KOOOOOOOOOK.....',
        '....KOKKOOOKKOK.....',
        '....KOYKOOOYKOK.....',
        '....KOOOOOOOOOK.....',
        '....KOWKKKKKWOK.....',
        '...KKoOOOOOOOoKK....',
        '..KOOOoooooooOOOK...',
        '.KOOOOOOOOOOOOOOOK..',
        'KCKOOoOOOOOOOoOOOK..',
        'KCCKOoOOOOOOOoKOOK..',
        'KCCKOKoooooooKKOOK..',
        'KCcKOK.KLLLLLK.KOOK.',
        '.KCKKK.KLLcLLK..KK..',
        '.KcK...KLLLLLK......',
        '.KcK...KOOKOOK......',
        '..K....KOOKOOK......',
        '.......KOOKOOK......',
        '......KooK.KooK.....',
        '......KKKK.KKKK.....',
      ],
    },
  };

  function makeSprite(name, extraClass) {
    const def = SPRITES[name];
    const rows = def.rows.length;
    let el;
    if (ASSETS.images[name]) {
      el = new Image();
      el.src = ASSETS.images[name];
      el.alt = '';
    } else {
      el = document.createElement('canvas');
      el.width = def.rows[0].length;
      el.height = rows;
      const c = el.getContext('2d');
      def.rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const color = def.palette[row[x]];
          if (color) {
            c.fillStyle = color;
            c.fillRect(x, y, 1, 1);
          }
        }
      });
    }
    el.className = 'rps-sprite' + (extraClass ? ' ' + extraClass : '');
    el.style.height = `calc(${rows} * var(--rps-px))`;
    el.setAttribute('aria-hidden', 'true');
    return el;
  }

  // =========================================================
  // 3. 픽셀 배경 (던전 입구 / 던전 내부)
  // =========================================================
  const BG_W = 192;
  const BG_H = 108;

  function seeded(seed) {
    let a = seed;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rand, list) { return list[Math.floor(rand() * list.length)]; }
  function layer() {
    const cv = document.createElement('canvas');
    cv.width = BG_W;
    cv.height = BG_H;
    return cv;
  }

  function buildEntrance() {
    const cv = layer();
    const c = cv.getContext('2d');
    const r = seeded(11);

    // 밤하늘
    const sky = ['#06051a', '#0a0922', '#0e0c2a', '#131031', '#181438'];
    sky.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * 9, BG_W, 9); });
    c.fillStyle = sky[sky.length - 1];
    c.fillRect(0, 45, BG_W, BG_H);
    for (let i = 0; i < 45; i++) {
      c.fillStyle = r() < 0.3 ? '#ffffff' : '#7d78aa';
      c.fillRect(Math.floor(r() * BG_W), Math.floor(r() * 40), 1, 1);
    }
    // 초승달
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const inMoon = dx * dx + dy * dy <= 25;
        const inBite = (dx - 2) * (dx - 2) + (dy + 1) * (dy + 1) <= 16;
        if (inMoon && !inBite) { c.fillStyle = '#e9e2bf'; c.fillRect(165 + dx, 14 + dy, 1, 1); }
      }
    }
    // 먼 산
    c.fillStyle = '#100d1f';
    for (let x = 0; x < BG_W; x++) {
      const h = Math.floor(52 + Math.sin(x * 0.06) * 6 + Math.sin(x * 0.17) * 3);
      c.fillRect(x, h, 1, BG_H - h);
    }

    // 바위 절벽 (던전 외벽)
    const top = [];
    for (let x = 0; x < BG_W; x++) {
      const dist = Math.abs(x - 96);
      let t = 18 + Math.floor(Math.abs(Math.sin(x * 0.35)) * 3 + r() * 2);
      if (dist > 58) t += Math.floor((dist - 58) * 1.4);
      top[x] = Math.min(t, 95);
    }
    const stones = ['#2c2638', '#312a3f', '#282233', '#352d44'];
    for (let by = 16; by < 94; by += 7) {
      const offset = (by / 7) % 2 ? 0 : 6;
      for (let bx = -offset; bx < BG_W; bx += 12) {
        c.fillStyle = pick(r, stones);
        for (let x = Math.max(0, bx); x < Math.min(BG_W, bx + 12); x++) {
          const y0 = Math.max(by, top[x]);
          if (y0 < by + 7) c.fillRect(x, y0, 1, by + 7 - y0);
        }
      }
    }
    // 돌 사이 줄눈
    c.fillStyle = '#1a1622';
    for (let by = 16; by < 94; by += 7) {
      const offset = (by / 7) % 2 ? 0 : 6;
      for (let x = 0; x < BG_W; x++) {
        if (by >= top[x]) c.fillRect(x, by, 1, 1);
        if ((x + offset) % 12 === 0) {
          for (let y = Math.max(by, top[x]); y < by + 7; y++) c.fillRect(x, y, 1, 1);
        }
      }
    }
    // 이끼
    for (let i = 0; i < 70; i++) {
      const x = Math.floor(r() * BG_W);
      const y = top[x] + Math.floor(r() * 5);
      c.fillStyle = r() < 0.5 ? '#2f4a2a' : '#25391f';
      c.fillRect(x, y, 1, 1 + Math.floor(r() * 2));
    }

    // 아치형 입구
    const inDoor = (x, y, pad) =>
      (x >= 78 - pad && x <= 114 + pad && y >= 58 && y <= 93) ||
      (y < 58 && (x - 96) * (x - 96) + (y - 58) * (y - 58) <= (18 + pad) * (18 + pad));
    for (let y = 30; y < 94; y++) {
      for (let x = 70; x < 122; x++) {
        if (inDoor(x, y, 4)) {
          c.fillStyle = ((x + y) % 9 === 0) ? '#3a3350' : '#4c4363';
          c.fillRect(x, y, 1, 1);
        }
      }
    }
    for (let y = 30; y < 94; y++) {
      for (let x = 70; x < 122; x++) {
        if (inDoor(x, y, 0)) {
          c.fillStyle = y > 84 ? '#140d22' : '#05030a';
          c.fillRect(x, y, 1, 1);
        }
      }
    }
    // 입구 안쪽의 희미한 보랏빛
    c.fillStyle = '#2a1846';
    for (let x = 82; x < 111; x += 3) c.fillRect(x, 91 - (x % 2), 1, 1);
    // 해골 장식
    c.fillStyle = '#d9d2bd';
    c.fillRect(94, 33, 5, 3); c.fillRect(95, 36, 3, 1);
    c.fillStyle = '#05030a';
    c.fillRect(95, 34, 1, 1); c.fillRect(97, 34, 1, 1);

    // 계단과 바닥
    c.fillStyle = '#3a3348'; c.fillRect(74, 93, 44, 2);
    c.fillStyle = '#2d2739'; c.fillRect(70, 95, 52, 2);
    c.fillStyle = '#15111b'; c.fillRect(0, 97, BG_W, BG_H - 97);
    for (let y = 97; y < BG_H; y++) {
      const half = 26 + (y - 97) * 3;
      c.fillStyle = '#211c28';
      c.fillRect(96 - half, y, half * 2, 1);
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = r() < 0.5 ? '#2b2533' : '#0e0b13';
      c.fillRect(Math.floor(r() * BG_W), 97 + Math.floor(r() * 11), 1, 1);
    }
    // 횃불 받침대
    [66, 126].forEach((tx) => {
      c.fillStyle = '#3d2a18'; c.fillRect(tx - 2, 62, 5, 2);
      c.fillStyle = '#5a3a1e'; c.fillRect(tx - 1, 64, 3, 6);
    });
    return { canvas: cv, torches: [[66, 62], [126, 62]] };
  }

  function buildInside() {
    const cv = layer();
    const c = cv.getContext('2d');
    const r = seeded(29);
    const wallH = 66;

    // 벽돌 벽
    const bricks = ['#2b2736', '#302b3d', '#272332', '#342e43', '#2e2a3b'];
    for (let row = 0; row * 8 < wallH; row++) {
      const offset = row % 2 ? 8 : 0;
      for (let bx = -offset; bx < BG_W; bx += 16) {
        c.fillStyle = pick(r, bricks);
        c.fillRect(bx, row * 8, 16, 8);
        c.fillStyle = 'rgba(255,255,255,0.05)';
        c.fillRect(bx + 1, row * 8 + 1, 14, 1);
        if (r() < 0.12) { // 금 간 벽돌
          c.fillStyle = '#19161f';
          const cx = bx + 4 + Math.floor(r() * 8);
          c.fillRect(cx, row * 8 + 2, 1, 2); c.fillRect(cx + 1, row * 8 + 4, 1, 2);
        }
      }
    }
    c.fillStyle = '#17141f';
    for (let row = 0; row * 8 < wallH; row++) {
      const offset = row % 2 ? 8 : 0;
      c.fillRect(0, row * 8, BG_W, 1);
      for (let bx = -offset; bx < BG_W; bx += 16) c.fillRect(bx, row * 8, 1, 8);
    }
    // 위쪽 어둠
    for (let y = 0; y < 24; y++) {
      c.fillStyle = `rgba(0,0,0,${0.55 - y * 0.022})`;
      c.fillRect(0, y, BG_W, 1);
    }
    // 이끼와 물자국
    for (let i = 0; i < 50; i++) {
      c.fillStyle = r() < 0.6 ? '#263a22' : '#1d2a1a';
      c.fillRect(Math.floor(r() * BG_W), wallH - 1 - Math.floor(r() * 10), 1, 1 + Math.floor(r() * 3));
    }
    // 사슬
    [72, 120].forEach((x) => {
      for (let y = 0; y < 22; y++) {
        c.fillStyle = y % 3 === 0 ? '#2a2733' : '#5b5670';
        c.fillRect(x, y, 1, 1);
      }
      c.fillStyle = '#5b5670'; c.fillRect(x - 1, 22, 3, 2);
    });
    // 뒤쪽 철창문
    c.fillStyle = '#0b0910'; c.fillRect(84, 34, 24, 32);
    c.fillStyle = '#3e3a4c';
    c.fillRect(82, 32, 28, 2); c.fillRect(82, 34, 2, 32); c.fillRect(108, 34, 2, 32);
    for (let x = 87; x < 106; x += 4) c.fillRect(x, 34, 1, 32);
    c.fillRect(84, 46, 24, 1);

    // 바닥 타일 (원근감)
    c.fillStyle = '#211c19';
    c.fillRect(0, wallH, BG_W, BG_H - wallH);
    c.fillStyle = '#0d0a0c';
    c.fillRect(0, wallH, BG_W, 2);
    const lines = [wallH + 2, 70, 75, 81, 88, 97, 108];
    lines.forEach((y, i) => {
      c.fillStyle = '#120e0d'; c.fillRect(0, y, BG_W, 1);
      if (i < lines.length - 1) {
        c.fillStyle = 'rgba(255,230,200,0.04)';
        c.fillRect(0, y + 1, BG_W, 1);
      }
    });
    for (let k = -12; k <= 12; k++) {
      for (let y = wallH + 2; y < BG_H; y++) {
        const spread = 1 + (y - wallH) / 12;
        const x = Math.round(96 + k * 9 * spread);
        if (x >= 0 && x < BG_W) { c.fillStyle = '#120e0d'; c.fillRect(x, y, 1, 1); }
      }
    }
    for (let i = 0; i < 80; i++) {
      c.fillStyle = r() < 0.5 ? '#2a2420' : '#171311';
      c.fillRect(Math.floor(r() * BG_W), wallH + 3 + Math.floor(r() * (BG_H - wallH - 3)), 1, 1);
    }
    // 횃불 받침대
    [30, 162].forEach((tx) => {
      c.fillStyle = '#3d2a18'; c.fillRect(tx - 2, 30, 5, 2);
      c.fillStyle = '#5a3a1e'; c.fillRect(tx - 1, 32, 3, 7);
    });
    return { canvas: cv, torches: [[30, 30], [162, 30]] };
  }

  function drawFlame(c, x, y) {
    const h = 6 + Math.floor(Math.random() * 3);
    const sway = Math.random() < 0.5 ? 0 : (Math.random() < 0.5 ? -1 : 1);
    const glow = c.createRadialGradient(x, y - 3, 1, x, y - 3, 34);
    const a = 0.2 + Math.random() * 0.1;
    glow.addColorStop(0, `rgba(255,150,60,${a})`);
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    c.fillStyle = glow;
    c.fillRect(x - 34, y - 37, 68, 68);
    c.fillStyle = '#b8320f'; c.fillRect(x - 2, y - h + 2, 5, h - 2); c.fillRect(x - 1 + sway, y - h, 3, 2);
    c.fillStyle = '#ff7a1f'; c.fillRect(x - 1, y - h + 3, 3, h - 3); c.fillRect(x + sway, y - h + 1, 1, 2);
    c.fillStyle = '#ffd257'; c.fillRect(x - 1, y - 3, 3, 3);
    c.fillStyle = '#fff6c4'; c.fillRect(x, y - 2, 1, 1);
  }

  const BACKGROUNDS = {};
  function startBackgrounds() {
    BACKGROUNDS.entrance = buildEntrance();
    BACKGROUNDS.inside = buildInside();
    const canvases = Array.from(root.querySelectorAll('canvas.rps-bg'));
    canvases.forEach((cv) => { cv.width = BG_W; cv.height = BG_H; });
    let last = 0;
    function frame(now) {
      if (now - last > 110) {
        last = now;
        canvases.forEach((cv) => {
          if (!cv.closest('.rps-screen').classList.contains('is-active')) return;
          const bg = BACKGROUNDS[cv.dataset.bg];
          const c = cv.getContext('2d');
          c.drawImage(bg.canvas, 0, 0);
          bg.torches.forEach(([x, y]) => drawFlame(c, x, y));
        });
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // =========================================================
  // 4. 소리 (파일이 없으면 Web Audio 로 직접 만든 소리 사용)
  // =========================================================
  const SFX = {
    tick:   (s) => s.tone(330, 0.07, { vol: 0.08 }),
    go:     (s) => s.tone(660, 0.12, { vol: 0.1 }),
    hit:    (s) => { s.noise(0.15, { vol: 0.35, freq: 900 }); s.tone(160, 0.16, { type: 'sine', vol: 0.4, slideTo: 50 }); },
    crit:   (s) => { s.noise(0.28, { vol: 0.5, freq: 1600 }); s.tone(220, 0.28, { type: 'sawtooth', vol: 0.2, slideTo: 40 }); s.tone(1100, 0.08, { vol: 0.07 }); },
    block:  (s) => { s.tone(1400, 0.08, { vol: 0.1 }); s.tone(900, 0.2, { type: 'triangle', vol: 0.14, delay: 0.03 }); },
    shield: (s) => s.tone(400, 0.32, { type: 'triangle', vol: 0.16, slideTo: 1100 }),
    combo:  (s, n) => {
      const base = 440 * Math.pow(2, Math.min(n, 9) / 12);
      [0, 4, 7, 12].forEach((st, i) => s.tone(base * Math.pow(2, st / 12), 0.1, { vol: 0.09, delay: i * 0.055 }));
    },
    draw:   (s) => { s.tone(300, 0.08, { vol: 0.08 }); s.tone(300, 0.08, { vol: 0.08, delay: 0.12 }); },
    appear: (s) => { s.tone(90, 0.4, { type: 'sawtooth', vol: 0.18, slideTo: 45 }); s.noise(0.3, { vol: 0.15, freq: 400 }); },
    win:    (s) => {
      [523, 659, 784, 1047].forEach((f, i) => s.tone(f, 0.2, { vol: 0.12, delay: i * 0.11 }));
      s.tone(1047, 0.7, { type: 'triangle', vol: 0.14, delay: 0.46 });
      s.tone(1319, 0.7, { type: 'triangle', vol: 0.1, delay: 0.46 });
    },
    lose:   (s) => [392, 330, 262, 196].forEach((f, i) => s.tone(f, 0.32, { type: 'triangle', vol: 0.15, delay: i * 0.2 })),
    laugh:  (s) => { for (let i = 0; i < 6; i++) s.tone(280 - i * 12, 0.09, { type: 'sawtooth', vol: 0.08, slideTo: 190, delay: i * 0.13 }); },
  };

  const Sound = {
    ctx: null,
    master: null,
    muted: false,
    bgmPlaying: false,
    bgmTimer: null,
    bgmNodes: null,
    bgmAudio: null,

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.master.connect(this.ctx.destination);
    },
    setMuted(m) {
      this.muted = m;
      if (this.master) this.master.gain.value = m ? 0 : 0.7;
      if (this.bgmAudio) this.bgmAudio.muted = m;
    },
    tone(freq, dur, opts) {
      const { type = 'square', vol = 0.15, slideTo = null, delay = 0 } = opts || {};
      const ctx = this.ctx;
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.02);
    },
    noise(dur, opts) {
      const { vol = 0.3, freq = 1200, delay = 0 } = opts || {};
      const ctx = this.ctx;
      const t = ctx.currentTime + delay;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = buf;
      f.type = 'lowpass';
      f.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    },
    play(name, arg) {
      if (ASSETS.sounds[name]) {
        if (this.muted) return;
        const a = new Audio(ASSETS.sounds[name]);
        a.volume = 0.8;
        a.play().catch(() => {});
        return;
      }
      if (this.ctx && SFX[name]) SFX[name](this, arg);
    },
    startBgm() {
      if (this.bgmPlaying) return;
      this.bgmPlaying = true;
      if (ASSETS.sounds.bgm) {
        if (!this.bgmAudio) {
          this.bgmAudio = new Audio(ASSETS.sounds.bgm);
          this.bgmAudio.loop = true;
          this.bgmAudio.volume = 0.5;
        }
        this.bgmAudio.muted = this.muted;
        this.bgmAudio.play().catch(() => {});
        return;
      }
      if (!this.ctx) return;
      // 낮은 음의 던전 배경음: 낮게 깔리는 드론 + 천천히 울리는 저음
      const ctx = this.ctx;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0, ctx.currentTime);
      out.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
      out.connect(this.master);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      filter.Q.value = 4;
      filter.connect(out);
      const drone = (freq, type, vol) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq; g.gain.value = vol;
        o.connect(g); g.connect(filter); o.start();
        return o;
      };
      const d1 = drone(55, 'sawtooth', 0.05);
      const d2 = drone(82.41, 'triangle', 0.04);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 120;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();

      const notes = [110, 110, 103.83, 98, 110, 92.5, 98, 82.41];
      let i = 0;
      const pulse = () => {
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = notes[i++ % notes.length];
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
        o.connect(g); g.connect(out);
        o.start(t); o.stop(t + 1.7);
      };
      pulse();
      this.bgmTimer = setInterval(pulse, 1800);
      this.bgmNodes = { out, oscs: [d1, d2, lfo] };
    },
  };

  // =========================================================
  // 5. 게임 상태와 화면 도우미
  // =========================================================
  const root = document.getElementById('rps-game');
  const role = (name) => root.querySelector(`[data-role="${name}"]`);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const DIFF_LABEL = { easy: '쉬움', normal: '중간', hard: '어려움' };

  const state = {
    diff: null,
    player: null,
    enemy: null,
    combo: 0,
    turn: 1,
    busy: true,
    over: false,
    history: [], // 플레이어가 낸 손 기록 (AI 가 사용)
  };

  // 받침에 따라 조사 고르기: josa('슬라임', '이', '가') → '슬라임이'
  function josa(word, withFinal, withoutFinal) {
    const code = word.charCodeAt(word.length - 1) - 0xAC00;
    const hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0;
    return word + (hasFinal ? withFinal : withoutFinal);
  }

  function restart(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // 같은 애니메이션을 다시 재생하기 위한 리플로우
    el.classList.add(cls);
  }

  function showScreen(name) {
    root.querySelectorAll('.rps-screen').forEach((s) => s.classList.toggle('is-active', s.dataset.screen === name));
  }

  async function fadeTo(change) {
    const fade = role('fade');
    fade.classList.add('is-on');
    await wait(420);
    change();
    await wait(60);
    fade.classList.remove('is-on');
    await wait(400);
  }

  function setLog(html) { role('log').innerHTML = html; }

  function setControls(on) {
    root.querySelectorAll('.rps-choice').forEach((b) => { b.disabled = !on; });
    root.querySelector('[data-action="forfeit"]').disabled = !on;
  }

  function updateHp(f, instant) {
    const bar = role(`${f.side}-hp`);
    const pct = (Math.max(0, f.hp) / f.maxHp) * 100;
    if (instant) bar.classList.add('is-instant');
    bar.querySelector('.rps-hp__fill').style.width = pct + '%';
    bar.querySelector('.rps-hp__lag').style.width = pct + '%';
    if (instant) { void bar.offsetWidth; bar.classList.remove('is-instant'); }
    bar.classList.toggle('is-low', pct <= 30);
    role(`${f.side}-hp-text`).textContent = `${Math.max(0, f.hp)} / ${f.maxHp}`;
  }

  function updateShield(f) {
    role(`${f.side}-hp`).classList.toggle('has-shield', f.shield);
    role(f.side).classList.toggle('has-shield', f.shield);
  }

  function popText(side, text, kind) {
    const host = role(`${side}-body`);
    const el = document.createElement('div');
    el.className = `rps-pop rps-pop--${kind}`;
    el.textContent = text;
    el.style.marginLeft = `${Math.round((Math.random() - 0.5) * 30)}px`;
    host.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }

  function flash(red) {
    const f = role('flash');
    f.classList.toggle('is-red', !!red);
    restart(f, 'is-on');
  }

  function comboBonus() {
    return Math.min(CONFIG.comboBonusMax, Math.max(0, state.combo - 1) * CONFIG.comboBonus);
  }

  function showCombo() {
    const el = role('combo');
    el.classList.remove('is-break');
    if (state.combo >= 2) {
      el.dataset.level = String(Math.min(state.combo, 5));
      el.innerHTML = `<strong>${state.combo}</strong>COMBO!<small>다음 승리 +${Math.min(CONFIG.comboBonusMax, state.combo * CONFIG.comboBonus)} 피해</small>`;
      el.classList.add('is-show');
      restart(el, 'is-pop');
    } else {
      el.classList.remove('is-show', 'is-pop');
    }
  }

  function breakCombo() {
    const el = role('combo');
    const had = state.combo >= 2;
    state.combo = 0;
    if (!had) return;
    el.classList.remove('is-show', 'is-pop');
    el.removeAttribute('data-level');
    el.innerHTML = 'COMBO BREAK';
    restart(el, 'is-break');
  }

  // =========================================================
  // 6. AI — 난이도마다 생각하는 방식이 다름
  // =========================================================
  function mostFrequent(list) {
    const count = { scissors: 0, rock: 0, paper: 0 };
    list.forEach((h) => { count[h]++; });
    const max = Math.max(count.scissors, count.rock, count.paper);
    const tops = HAND_KEYS.filter((h) => count[h] === max);
    return tops[Math.floor(Math.random() * tops.length)];
  }

  // 플레이어가 '지난번 손' 다음에 주로 무엇을 냈는지 보고 다음 손을 예측
  function predictNext(list) {
    const last = list[list.length - 1];
    const after = [];
    for (let i = 0; i < list.length - 1; i++) {
      if (list[i] === last) after.push(list[i + 1]);
    }
    return after.length ? mostFrequent(after) : mostFrequent(list);
  }

  function aiPick() {
    const hist = state.history;
    const random = HAND_KEYS[Math.floor(Math.random() * 3)];
    switch (state.enemy.ai) {
      case 'frequency': // 고블린: 35% 확률로 플레이어가 가장 자주 낸 손을 이기는 손
        return hist.length >= 2 && Math.random() < 0.35 ? COUNTER[mostFrequent(hist)] : random;
      case 'pattern':   // 오거: 60% 확률로 플레이어의 패턴을 예측해서 대응
        return hist.length >= 3 && Math.random() < 0.6 ? COUNTER[predictNext(hist)] : random;
      default:          // 슬라임: 완전 무작위
        return random;
    }
  }

  // =========================================================
  // 7. 전투
  // =========================================================
  function judge(a, b) {
    if (a === b) return 0;
    return BEATS[a] === b ? 1 : -1;
  }

  function setupBattle(diff) {
    const m = CONFIG.monsters[diff];
    state.diff = diff;
    state.player = { ...CONFIG.player, hp: CONFIG.player.maxHp, shield: false, side: 'player' };
    state.enemy = { ...m, hp: m.maxHp, shield: false, side: 'enemy' };
    state.combo = 0;
    state.turn = 1;
    state.history = [];
    state.over = false;
    state.busy = true;

    const enemyBody = role('enemy-body');
    enemyBody.innerHTML = '';
    enemyBody.appendChild(makeSprite(m.sprite));
    role('enemy-name').textContent = `${m.name} (${DIFF_LABEL[diff]})`;
    role('turn').textContent = '1턴';

    ['player', 'enemy'].forEach((side) => {
      const body = role(`${side}-body`);
      body.classList.remove('is-dead', 'is-hit', 'is-attack', 'is-appear');
      body.querySelectorAll('.rps-pop').forEach((p) => p.remove());
      role(side).classList.remove('has-shield', 'is-shield-break');
      const hand = role(`${side}-hand`);
      hand.className = 'rps-hand';
      hand.textContent = '';
    });
    root.querySelectorAll('.rps-choice').forEach((b) => b.classList.remove('is-picked'));
    const combo = role('combo');
    combo.className = 'rps-combo';
    combo.innerHTML = '';

    updateHp(state.player, true);
    updateHp(state.enemy, true);
    updateShield(state.player);
    updateShield(state.enemy);
    setControls(false);
    setLog('');
  }

  async function introBattle() {
    restart(role('enemy-body'), 'is-appear');
    Sound.play('appear');
    setLog(`${josa(state.enemy.name, '이', '가')} 나타났다!`);
    await wait(900);
    setLog('무엇을 낼까?');
    state.busy = false;
    setControls(true);
  }

  async function countdown() {
    const hands = [role('player-hand'), role('enemy-hand')];
    hands.forEach((h) => {
      h.className = 'rps-hand is-visible is-shaking';
      h.textContent = '✊';
    });
    const words = ['가위...', '바위...', '보!'];
    for (let i = 0; i < words.length; i++) {
      setLog(words[i]);
      Sound.play(i < 2 ? 'tick' : 'go');
      await wait(i < 2 ? 260 : 120);
    }
  }

  function reveal(playerHand, enemyHand, result) {
    const ph = role('player-hand');
    const eh = role('enemy-hand');
    ph.textContent = HANDS[playerHand].icon;
    eh.textContent = HANDS[enemyHand].icon;
    [ph, eh].forEach((h) => h.classList.remove('is-shaking'));
    restart(ph, 'is-reveal');
    restart(eh, 'is-reveal');
    if (result === 1) { ph.classList.add('is-winner'); eh.classList.add('is-loser'); }
    if (result === -1) { eh.classList.add('is-winner'); ph.classList.add('is-loser'); }
  }

  // 이긴 쪽(att)이 진 쪽(def)을 공격
  async function attack(att, def, hand, bonus) {
    const sp = CONFIG.special[hand];
    const proc = Math.random() < sp.chance;
    let dmg = att.atk + bonus;
    let hits = 1;
    let skill = '';
    if (hand === 'scissors' && proc) { hits = 2; skill = '2타!'; }
    if (hand === 'rock' && proc) { dmg = Math.round(dmg * sp.mult); skill = '강타! ×1.5'; }

    if (skill) popText(att.side, skill, 'skill');
    restart(role(`${att.side}-body`), 'is-attack');
    await wait(170);

    const out = { skill, total: 0, hits, blocked: false, shielded: false };
    if (def.shield) {
      def.shield = false;
      out.blocked = true;
      updateShield(def);
      restart(role(def.side), 'is-shield-break');
      popText(def.side, '막아냄!', 'block');
      Sound.play('block');
    } else {
      for (let i = 0; i < hits && def.hp > 0; i++) {
        if (i > 0) {
          await wait(300);
          restart(role(`${att.side}-body`), 'is-attack');
          await wait(120);
        }
        def.hp = Math.max(0, def.hp - dmg);
        out.total += dmg;
        updateHp(def);
        restart(role(`${def.side}-body`), 'is-hit');
        popText(def.side, `-${dmg}`, def.side === 'enemy' ? 'dmg' : 'hurt');
        Sound.play(skill ? 'crit' : 'hit');
        if (skill) restart(role('arena'), 'is-quake');
        flash(def.side === 'player');
      }
    }

    if (hand === 'paper' && proc) {
      await wait(250);
      att.shield = true;
      out.shielded = true;
      updateShield(att);
      popText(att.side, '방어막!', 'shield');
      Sound.play('shield');
    }
    return out;
  }

  function describe(attackerName, hand, out, defName) {
    const h = HANDS[hand];
    let text = `${h.icon} ${attackerName}의 ${h.label} 승리! `;
    if (out.skill) text += `<b style="color:#f7c948">${out.skill}</b> `;
    if (out.blocked) text += `${josa(defName, '이', '가')} 방어막으로 막아냈다!`;
    else text += `${defName}에게 ${out.total} 피해`;
    if (out.shielded) text += ' · <b style="color:#6cc4ff">방어막 획득!</b>';
    return text;
  }

  async function playTurn(choice) {
    if (state.busy || state.over) return;
    state.busy = true;
    setControls(false);
    const btn = root.querySelector(`.rps-choice[data-choice="${choice}"]`);
    btn.classList.add('is-picked');

    const enemyChoice = aiPick();
    state.history.push(choice);

    await countdown();
    const result = judge(choice, enemyChoice);
    reveal(choice, enemyChoice, result);
    await wait(380);

    const p = state.player;
    const e = state.enemy;
    if (result === 0) {
      Sound.play('draw');
      setLog(`${HANDS[choice].icon} 무승부! 다시 한 번!`);
      await wait(600);
    } else if (result === 1) {
      state.combo++;
      const bonus = comboBonus();
      if (state.combo >= 2) Sound.play('combo', state.combo);
      showCombo();
      const out = await attack(p, e, choice, bonus);
      let text = describe(p.name, choice, out, e.name);
      if (bonus && !out.blocked) text += ` <small>(콤보 +${bonus})</small>`;
      setLog(text);
      await wait(700);
    } else {
      breakCombo();
      const out = await attack(e, p, enemyChoice, 0);
      setLog(describe(e.name, enemyChoice, out, p.name));
      await wait(700);
    }

    btn.classList.remove('is-picked');
    if (e.hp <= 0) return endGame('win');
    if (p.hp <= 0) return endGame('lose');

    state.turn++;
    role('turn').textContent = `${state.turn}턴`;
    state.busy = false;
    setControls(true);
  }

  // =========================================================
  // 8. 기권 / 게임 종료
  // =========================================================
  function forfeit() {
    if (state.busy || state.over) return;
    // 특별 규칙 2: 체력이 하나도 닳지 않았는데 기권하면 숨겨진 엔딩
    endGame(state.player.hp === state.player.maxHp ? 'hidden' : 'forfeit');
  }

  async function endGame(type) {
    state.over = true;
    state.busy = true;
    setControls(false);
    if (type === 'win') {
      setLog(`${josa(state.enemy.name, '을', '를')} 쓰러뜨렸다!`);
      role('enemy-body').classList.add('is-dead');
      await wait(1200);
    } else if (type === 'lose') {
      setLog('검사가 쓰러졌다...');
      role('player-body').classList.add('is-dead');
      await wait(1200);
    } else {
      await wait(150);
    }
    await fadeTo(() => {
      renderResult(type);
      showScreen('result');
    });
  }

  function renderResult(type) {
    const box = role('result');
    const win = type === 'win';
    box.className = 'rps-result ' + (win ? 'rps-result--win' : 'rps-result--fail');
    role('result-title').textContent = win ? 'WIN' : 'FAIL';

    const tag = role('result-tag');
    tag.hidden = type !== 'hidden';
    tag.textContent = '★ 숨겨진 엔딩 : 도망친 검사 ★';

    const name = state.enemy.name;
    const messages = {
      win: `${josa(name, '을', '를')} 쓰러뜨렸다! 던전에 승리의 함성이 울려 퍼진다.`,
      lose: `${name}에게 쓰러졌습니다... 다시 일어나 도전하세요!`,
      forfeit: '당신은 일부러 패배하였습니다. 다시 도전하세요!',
      hidden: `칼 한 번 맞지 않고 도망쳤습니다...<br>${josa(name, '이', '가')} 당신을 비웃고 있다!`,
    };
    role('result-msg').innerHTML = messages[type];

    const art = role('result-art');
    art.innerHTML = '';
    if (win) {
      art.appendChild(makeSprite('knight', 'is-victory'));
    } else if (type === 'hidden') {
      art.appendChild(makeSprite(state.enemy.sprite, 'is-laughing'));
      const bubble = document.createElement('span');
      bubble.className = 'rps-result__bubble';
      bubble.textContent = 'ㅋㅋㅋ';
      art.appendChild(bubble);
    } else {
      art.appendChild(makeSprite(state.enemy.sprite));
    }

    const sparkles = role('sparkles');
    sparkles.innerHTML = '';
    if (win) {
      for (let i = 0; i < 16; i++) {
        const s = document.createElement('span');
        s.className = 'rps-spark';
        s.style.left = `${Math.random() * 100}%`;
        s.style.top = `${Math.random() * 100}%`;
        s.style.animationDelay = `${(Math.random() * 1.6).toFixed(2)}s`;
        sparkles.appendChild(s);
      }
    }
    Sound.play(win ? 'win' : type === 'hidden' ? 'laugh' : 'lose');
  }

  // =========================================================
  // 9. 시작 화면 흐름
  // =========================================================
  function resetStart() {
    role('hero').classList.remove('is-entering');
    role('difficulty').hidden = true;
  }

  async function enterDungeon(diff) {
    state.busy = true;
    role('difficulty').hidden = true;
    restart(role('hero'), 'is-entering');
    await wait(1650);
    await fadeTo(() => {
      setupBattle(diff);
      showScreen('battle');
    });
    introBattle();
  }

  async function retry() {
    await fadeTo(() => {
      setupBattle(state.diff);
      showScreen('battle');
    });
    introBattle();
  }

  async function exitToStart() {
    await fadeTo(() => {
      resetStart();
      showScreen('start');
    });
  }

  // =========================================================
  // 10. 초기화와 버튼 연결
  // =========================================================
  function loadMuted() {
    try { return localStorage.getItem(CONFIG.storageKey) === '1'; } catch (e) { return false; }
  }
  function saveMuted(m) {
    try { localStorage.setItem(CONFIG.storageKey, m ? '1' : '0'); } catch (e) { /* 저장 불가 환경은 무시 */ }
  }
  function renderMute() {
    root.querySelector('[data-action="mute"]').textContent = Sound.muted ? '🔇' : '🔊';
  }

  function init() {
    root.querySelectorAll('[data-sprite]').forEach((el) => el.appendChild(makeSprite(el.dataset.sprite)));
    startBackgrounds();

    if (CONFIG.backToListUrl) {
      const link = role('back-to-list');
      link.href = CONFIG.backToListUrl;
      link.hidden = false;
    }

    Sound.muted = loadMuted();
    renderMute();

    root.addEventListener('click', (ev) => {
      const choiceBtn = ev.target.closest('.rps-choice');
      if (choiceBtn && !choiceBtn.disabled) {
        Sound.init();
        playTurn(choiceBtn.dataset.choice);
        return;
      }
      const diffBtn = ev.target.closest('.rps-diff');
      if (diffBtn) {
        Sound.init();
        Sound.play('go');
        enterDungeon(diffBtn.dataset.diff);
        return;
      }
      const actionBtn = ev.target.closest('[data-action]');
      if (!actionBtn || actionBtn.disabled) return;
      switch (actionBtn.dataset.action) {
        case 'open-difficulty':
          Sound.init();
          Sound.startBgm();
          Sound.play('tick');
          role('difficulty').hidden = false;
          break;
        case 'close-difficulty':
          role('difficulty').hidden = true;
          break;
        case 'forfeit':
          forfeit();
          break;
        case 'retry':
          Sound.init();
          retry();
          break;
        case 'exit':
          exitToStart();
          break;
        case 'mute':
          Sound.init();
          Sound.setMuted(!Sound.muted);
          saveMuted(Sound.muted);
          renderMute();
          if (!Sound.muted) Sound.startBgm();
          break;
        default:
          break;
      }
    });
  }

  init();
})();
