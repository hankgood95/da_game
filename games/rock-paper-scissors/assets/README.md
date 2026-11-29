# assets 폴더

지금은 그림과 소리를 모두 코드(`script.js`)로 직접 만들어서 이 폴더가 비어 있어도 게임이 돌아갑니다.
나중에 진짜 파일로 바꾸고 싶으면:

1. 그림은 `images/`, 소리는 `sounds/` 에 파일을 넣습니다.
2. `script.js` 맨 위의 `ASSETS` 에서 해당 항목의 `null` 을 파일 경로로 바꿉니다.

```js
images: { knight: 'assets/images/knight.png', ... },
sounds: { bgm: 'assets/sounds/bgm.mp3', hit: 'assets/sounds/hit.wav', ... },
```

경로는 꼭 `assets/...` 처럼 상대 경로로 적어야 게임 폴더를 옮겨도 깨지지 않습니다.
