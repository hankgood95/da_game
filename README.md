# 다겜

내가 만든 게임을 모아 두는 사이트예요.

## 새 게임 추가하는 방법

**1. 게임 폴더 넣기**
`games` 폴더 안에 새 게임 폴더를 넣어요. 폴더 안에 `index.html`이 꼭 있어야 해요.

```
games/
├ rock-paper-scissors/
└ my-new-game/      ← 새 게임
```

**2. 대표 그림 넣기 (안 해도 돼요)**
`assets` 폴더에 그림을 넣어요. 안 넣으면 기본 그림이 나와요.

**3. `games.js`에 한 줄 추가하기**
맨 아래 `];` 바로 위에 한 줄을 복사해서 내용만 바꿔요.

```js
{ title: '내 새 게임', folder: 'my-new-game', desc: '한 줄 소개', date: '2026-11-08', difficulty: '보통', image: 'assets/my-new-game.png' },
```

`folder`는 1번에서 넣은 폴더 이름과 똑같이 적어요. 끝의 쉼표(`,`)도 잊지 마세요!

이제 메뉴와 게임 카드에 새 게임이 저절로 나타나요.

**4. 돌아오는 버튼 만들기**
게임 안에 메인 페이지로 가는 링크를 넣어 주세요. 주소는 `../../index.html` 이에요.

## 깨어진 약속 고친 것 반영하기

`broken-promise` 폴더에서 아래 명령을 실행하면 빌드해서 `games/broken-promise/` 에 자동으로 넣어 줘요.

```
npm run publish:dagame
```

## 사이트 올리기 (GitHub Pages)

이 폴더는 GitHub 저장소 `hankgood95/da_game` 과 연결돼 있어요.
바뀐 걸 커밋하고 `git push` 하면 몇 분 뒤 https://hankgood95.github.io/da_game/ 에 반영돼요.

새 게임을 넣었으면 `sitemap.xml` 에도 그 게임 주소를 한 줄 추가해 주세요 (구글 검색용).
