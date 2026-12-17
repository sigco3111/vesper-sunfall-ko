# 베스퍼: 기계수의 기수

[한국어판 플레이](https://sigco3111.github.io/vesper-sunfall-ko/) · [원본 저장소](https://github.com/pradeepxkapoor/vesper-sunfall-source) · [원본 플레이](https://vesper-sunfall.lazypers.chatgpt.site/) · [English README](README.en.md)

변신하는 기계 야수 베스퍼에 올라 선폴 계곡의 폐허를 탐험하는 3인칭 3D 브라우저 게임입니다. 오래된 길을 달리고, 절벽과 탑을 오르고, 수호자를 쓰러뜨리세요. 첨탑 세 곳을 깨운 뒤 하늘의 고리인 태양의 성소를 통과하면 여정이 끝납니다.

## 첫 여정

1. **W**와 **Shift**를 눌러 오래된 길에서 속도를 올리고, 끊어진 길 끝에서 **Space**로 뛰어오르세요. **3**을 눌러 비행으로 건널 수도 있습니다.
2. 탑 벽 가까이에서 **2**로 등반 형태를 선택하고 **W**를 눌러 꼭대기까지 오르세요.
3. **4**로 전투 형태를 선택해 수호자를 쓰러뜨리세요. 떠 있는 프리즘 가까이에서 **E**를 누르면 첨탑이 깨어납니다.
4. 첨탑 세 곳을 모두 깨운 뒤 비행 형태로 태양의 성소 중앙을 통과하세요. 물길지기와 물결나루에서 녹음 기록 두 개도 찾을 수 있습니다.

| 키보드·마우스 | 동작 |
| --- | --- |
| W / S, A / D | 전진, 제동·후진 / 방향 조절 |
| 1 · 질주 | Shift 전력 질주, Space 점프, 방향을 틀며 C 드리프트 |
| 2 · 등반 | W로 접근해 벽 붙잡기, A / D로 가로 이동, Space로 벽 차고 뛰기 |
| 3 · 비행 | Space 상승, C 하강, Shift 가속, Q / E 회전 |
| 4 · 전투 | J 또는 왼쪽 버튼 타격, F 또는 오른쪽 버튼 충격파, Q 회피 |
| 프리즘·기록 근처에서 E | 첨탑 깨우기 / 녹음 기록 듣기 |
| 드래그, 스크롤, V | 시점 회전, 확대·축소, 시점 초기화 |
| Tab, M, Esc | 조작법, 지도, 메뉴 |
| P, H, T, B, R | 사진 모드, HUD, 전체 화면, 소리, 시작 지점으로 이동 |

터치 화면에서는 왼쪽 스틱으로 이동하고, 하단의 형태 아이콘을 탭해 변신합니다. 오른쪽 동작 버튼은 형태에 따라 바뀝니다. 화면을 드래그하면 시점이 회전하고, 두 손가락으로 확대·축소할 수 있습니다. 게임패드로 조작하면 버튼 안내도 바뀝니다. 처음 조작할 때 소리가 켜집니다. 화면이 끊기면 **메뉴 → 설정 → 그래픽 품질**에서 **성능** 또는 **균형**을 선택하세요.

## 한국어판 변경 사항

- 로딩 및 오류 메시지, HUD, 조작법, 설정, 지도, 사진 모드, 목표 안내, 첨탑 이야기, 녹음 기록 텍스트를 번역했습니다.
- 한글 글자가 시스템에 없어도 표시되도록 Noto Sans KR의 한글 글리프를 담은 WOFF2를 함께 제공합니다. 기존 라틴 글꼴은 유지했습니다.
- 원본의 엔진·조작·저장 데이터 형식과 내부 식별자는 유지했습니다. 키 이름, HUD·WebGL 같은 기술 표기, 제작 도구와 개발자용 로그는 영어로 남겼습니다. 원본 음향과 웹 게임과 별개인 단편 영화 제작 자료도 변경하지 않았습니다.

## 로컬 실행과 빌드

원본 안내 기준으로 Node.js 24, pnpm 11, WebGL 2를 지원하는 최신 브라우저를 권장합니다.

```sh
git clone https://github.com/sigco3111/vesper-sunfall-ko.git
cd vesper-sunfall-ko
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

[http://127.0.0.1:4177/](http://127.0.0.1:4177/)을 열어 플레이하세요. 빌드에서 생성된 `Vesper.html`은 브라우저에서 직접 열어 오프라인으로 실행할 수 있습니다. 오프라인과 각 배포 주소의 진행도는 별도로 저장됩니다.

`node tools/build.mjs --standalone --site`는 배포할 정적 파일을 `sites/vesper/dist`에 만듭니다. GitHub Pages는 `main` 브랜치의 `docs/`에 복사된 배포본을 서비스합니다. 이미지, 글꼴, 지형 파일 경로는 모두 프로젝트 하위 경로에서 동작합니다. `pnpm test`로 시뮬레이션 테스트를 실행할 수 있습니다.

## 코드 구조

| 영역 | 주요 파일 |
| --- | --- |
| 게임 루프·입력 | [`src/main.js`](src/main.js), [`src/controls.js`](src/controls.js) |
| 이동·변신·모델 | [`src/motion.js`](src/motion.js), [`src/beast.js`](src/beast.js), [`src/limbs.js`](src/limbs.js), [`src/wings.js`](src/wings.js) |
| 지형·식생·조명 | [`src/land.js`](src/land.js), [`src/forest.js`](src/forest.js), [`src/renderer.js`](src/renderer.js) |
| 여정·지도·화면 | [`src/journey.js`](src/journey.js), [`src/atlas.js`](src/atlas.js), [`src/hud.js`](src/hud.js), [`src/menu.js`](src/menu.js) |
| 카메라·음향 | [`src/camera.js`](src/camera.js), [`src/audio.js`](src/audio.js) |

## 출처와 라이선스

[pradeepxkapoor의 원작](https://github.com/pradeepxkapoor/vesper-sunfall-source)을 바탕으로 만든 비공식 한국어판입니다. 원본 프로젝트 전체에 적용되는 라이선스는 확인되지 않았습니다. 아래 개별 라이선스가 게임 전체에 적용되지는 않습니다.

- [Three.js: MIT](vendor/THREE-LICENSE.txt)
- [Cinzel](vendor/CINZEL-LICENSE.txt), [Barlow](vendor/BARLOW-LICENSE.txt), [Noto Sans KR](vendor/NOTOSANSKR-LICENSE.txt): SIL Open Font License 1.1
- [지면·하늘 에셋 크레딧](vendor/surfaces/CREDITS.md) · [영화 《The Last Crossing》 제작 및 음원 크레딧](qa/oner/README.md#sound)
