# 19_hand-gesture-3d

웹캠 손 관절 추적으로 3D 로켓 엔진 모델을 회전·확대·이동하는 웹 페이지.

## 데모

2단계 페이지에서 엔진 모델을 돌리는 화면 ([MP4](docs/media/hand_gesture_3d.mp4)). 헤드리스 브라우저에는 웹캠이 없어 마우스 드래그로 같은 회전을 녹화함.

![손짓 3D 조작 데모](docs/media/hand_gesture_3d.gif)

## 구성

| 경로 | 내용 |
|---|---|
| `web/hand_tracking.html` | 1단계. MediaPipe Hand Landmarker로 두 손 21개 관절 추적·표시 |
| `web/index.html` | 2단계. 손짓으로 3D 엔진 모델(`engine.glb`) 조작 |
| `web/engine.glb` | 직접 생성한 엔진 메시(부품 112개, 삼각형 약 5.6만 개) |
| `tools/build_engine_glb.mjs` | Three.js GLTFExporter로 `engine.glb` 생성 |
| `tools/verify_glb.mjs` | GLTFLoader로 `engine.glb` 파싱 검증 |

## 조작 방식 (기본값: 영상 자막 방식)

- 한 손 쥐기(주먹 또는 집기) 후 이동: X/Y축 회전, 손목 회전: Z축 회전.
- 놓을 때 속도가 있으면 계속 회전(spin), 다시 쥐면 정지(catch).
- 두 손 쥐기: 손 사이 거리로 배율 조절, 중점 이동으로 평행 이동.
- 마우스 드래그·휠, 와이어프레임/솔리드 전환, 내 모델 불러오기(.glb/.gltf/.stl) 지원.

## 실행 방법

```bash
cd web && python -m http.server 8000
```

- Chrome에서 `http://localhost:8000` 접속 후 카메라 권한 허용. 1단계는 `http://localhost:8000/hand_tracking.html`.
- 카메라 접근은 `localhost` 또는 HTTPS에서만 동작.

`engine.glb` 다시 생성:

```bash
npm install three@0.160.0
node tools/build_engine_glb.mjs web/engine.glb
node tools/verify_glb.mjs web/engine.glb
```

## 서드파티

- MediaPipe Tasks Vision 0.10.14 (`vision_classic.js`, `wasm/`, `hand_landmarker.task`): Apache License 2.0. `vision_classic.js`는 ESM 번들을 일반 스크립트로 바꾼 파일.
- Three.js 0.160.0 (`three.module.min.js`, `addons/`): MIT License, `web/THREE_LICENSE.txt` 참고.
