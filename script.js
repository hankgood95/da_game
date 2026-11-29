/*
 * 다겜 사이트 동작 — script.js
 * 게임 코드와 충돌하지 않도록 전체 코드를 즉시 실행 함수 안에 넣었습니다.
 * 게임 목록은 이 파일이 아니라 games.js 에서 관리합니다.
 */
(function () {
  'use strict';

  const CONFIG = {
    themeKey: 'dagame.theme',  // localStorage 키 (사이트 전용 이름)
    newDays: 14,               // 만든 지 며칠까지 NEW 표시를 할지
    defaultImage: 'assets/default-game.svg',
    longPressMs: 250,          // 이만큼 누르고 있으면 카드 돌리기 시작
    spinPerPixel: 0.9,         // 커서 1px 당 도는 각도
  };

  const games = (window.DAGAME_GAMES || []).filter((game) => game && game.title && game.folder);

  // =========================================================
  // 1. 다크 모드 — 화면이 그려지기 전에 먼저 적용합니다
  // =========================================================
  function loadTheme() {
    try { return localStorage.getItem(CONFIG.themeKey); } catch (e) { return null; }
  }

  function saveTheme(theme) {
    try { localStorage.setItem(CONFIG.themeKey, theme); } catch (e) { /* 저장 불가 환경은 무시 */ }
  }

  function isDark() {
    return document.documentElement.dataset.theme === 'dark';
  }

  const savedTheme = loadTheme();
  if (savedTheme) document.documentElement.dataset.theme = savedTheme;

  // =========================================================
  // 2. 공통 도우미
  // =========================================================
  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function gameUrl(game) {
    return 'games/' + encodeURIComponent(game.folder) + '/index.html';
  }

  function dateValue(game) {
    const time = Date.parse(game.date);
    return Number.isNaN(time) ? 0 : time;
  }

  function isNew(game) {
    const time = dateValue(game);
    return time > 0 && Date.now() - time < CONFIG.newDays * 24 * 60 * 60 * 1000;
  }

  function formatDate(text) {
    return String(text || '').replace(/-/g, '.');
  }

  // =========================================================
  // 3. 네비게이션 바
  // =========================================================
  function navLink(label, href, isCurrent) {
    const item = make('li');
    const link = make('a', 'nav__link' + (isCurrent ? ' is-current' : ''), label);
    link.href = href;
    if (isCurrent) link.setAttribute('aria-current', 'page');
    item.appendChild(link);
    return item;
  }

  function renderHeader() {
    const header = document.getElementById('site-header');
    if (!header) return;

    const nav = make('nav', 'nav');
    nav.setAttribute('aria-label', '메뉴');

    const brand = make('a', 'nav__brand');
    brand.href = 'index.html';
    const logo = make('img', 'nav__logo');
    logo.src = 'assets/logo.svg';
    logo.alt = '';
    brand.append(logo, make('span', '', '다겜'));

    const list = make('ul', 'nav__list');
    list.id = 'nav-list';
    list.appendChild(navLink('홈', 'index.html', true));
    games.forEach((game) => list.appendChild(navLink(game.title, gameUrl(game), false)));

    const toggle = make('button', 'nav__menu', '☰');
    toggle.type = 'button';
    toggle.setAttribute('aria-label', '메뉴 열기');
    toggle.setAttribute('aria-controls', 'nav-list');
    toggle.setAttribute('aria-expanded', 'false');

    const setOpen = (open) => {
      list.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? '✕' : '☰';
    };
    toggle.addEventListener('click', () => setOpen(!list.classList.contains('is-open')));
    list.addEventListener('click', (ev) => { if (ev.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') setOpen(false); });

    const themeBtn = make('button', 'nav__theme');
    themeBtn.type = 'button';
    const renderThemeBtn = () => {
      themeBtn.textContent = isDark() ? '☀' : '☾';
      themeBtn.setAttribute('aria-label', isDark() ? '밝은 모드로 바꾸기' : '다크 모드로 바꾸기');
    };
    themeBtn.addEventListener('click', () => {
      const theme = isDark() ? 'light' : 'dark';
      document.documentElement.dataset.theme = theme;
      saveTheme(theme);
      renderThemeBtn();
    });
    renderThemeBtn();

    nav.append(brand, list, themeBtn, toggle);
    header.appendChild(nav);
  }

  // =========================================================
  // 4. 게임 카드
  // =========================================================
  function renderCard(game) {
    const card = make('a', 'game-card');
    card.href = gameUrl(game);
    card.draggable = false;

    const inner = make('div', 'game-card__inner');
    const front = make('div', 'game-card__face');

    const cover = make('div', 'game-card__cover');
    const image = make('img');
    image.src = game.image || CONFIG.defaultImage;
    image.alt = game.title + ' 대표 그림';
    image.draggable = false;
    image.addEventListener('error', () => {
      if (!image.src.endsWith(CONFIG.defaultImage)) image.src = CONFIG.defaultImage;
    }, { once: true });
    cover.appendChild(image);
    if (isNew(game)) cover.appendChild(make('span', 'game-card__new', 'NEW'));

    const body = make('div', 'game-card__body');
    const meta = make('div', 'game-card__meta');
    if (game.difficulty) meta.appendChild(make('span', 'game-card__level', '난이도 ' + game.difficulty));
    if (game.date) meta.appendChild(make('span', 'game-card__date', formatDate(game.date)));
    body.append(
      make('h3', 'game-card__title', game.title),
      make('p', 'game-card__desc', game.desc || ''),
      meta,
      make('span', 'btn game-card__play', '▶ 플레이')
    );

    front.append(cover, body);

    const back = make('div', 'game-card__face game-card__face--back');
    const backLogo = make('img', 'game-card__back-logo');
    backLogo.src = 'assets/logo.svg';
    backLogo.alt = '';
    backLogo.draggable = false;
    back.append(backLogo, make('p', 'game-card__back-title', game.title));

    inner.append(front, back);
    card.appendChild(inner);
    enableCardSpin(card, inner);
    return card;
  }

  // 카드를 길게 누른 채 옆으로 밀면 그 방향으로 돌고, 손을 떼면 제자리로 돌아옵니다.
  function enableCardSpin(card, inner) {
    let timer = null;
    let startX = 0;
    let startY = 0;
    let angle = 0;
    let spinning = false;
    let blockClick = false;

    const cancelPress = () => {
      clearTimeout(timer);
      timer = null;
    };

    const finishSpin = () => {
      cancelPress();
      if (!spinning) return;
      spinning = false;
      card.classList.remove('is-spinning');

      // 여러 바퀴 돌렸어도 가장 가까운 길로 돌아오도록 각도를 -180~180 으로 줄입니다.
      const nearest = ((angle % 360) + 540) % 360 - 180;
      inner.style.transition = 'none';
      inner.style.transform = 'rotateY(' + nearest + 'deg)';
      inner.getBoundingClientRect();
      inner.style.transition = '';
      inner.style.transform = '';

      if (Math.abs(angle) > 3) {
        blockClick = true;
        setTimeout(() => { blockClick = false; }, 50);
      }
      angle = 0;
    };

    card.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      startX = ev.clientX;
      startY = ev.clientY;
      timer = setTimeout(() => {
        timer = null;
        spinning = true;
        card.classList.add('is-spinning');
        card.setPointerCapture(ev.pointerId);
      }, CONFIG.longPressMs);
    });

    card.addEventListener('pointermove', (ev) => {
      if (spinning) {
        angle = (ev.clientX - startX) * CONFIG.spinPerPixel;
        inner.style.transform = 'rotateY(' + angle + 'deg)';
      } else if (timer && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) {
        cancelPress();
      }
    });

    card.addEventListener('pointerup', finishSpin);
    card.addEventListener('pointercancel', finishSpin);
    card.addEventListener('dragstart', (ev) => ev.preventDefault());
    card.addEventListener('contextmenu', (ev) => { if (timer || spinning) ev.preventDefault(); });
    card.addEventListener('click', (ev) => { if (blockClick) ev.preventDefault(); });
  }

  function renderGames() {
    const grid = document.getElementById('game-grid');
    if (!grid) return;

    const sorted = games.slice().sort((a, b) => dateValue(b) - dateValue(a));
    const cards = sorted.map((game) => ({ game, el: renderCard(game) }));
    cards.forEach((card) => grid.appendChild(card.el));

    const search = document.getElementById('game-search');
    const empty = document.getElementById('games-empty');
    const applySearch = () => {
      const word = search.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach(({ game, el }) => {
        const matched = (game.title + ' ' + (game.desc || '')).toLowerCase().includes(word);
        el.hidden = !matched;
        if (matched) shown += 1;
      });
      empty.hidden = shown > 0;
    };
    search.addEventListener('input', applySearch);
    applySearch();
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    renderGames();
  });
})();
