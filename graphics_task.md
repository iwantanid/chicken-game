# Graphics Task: 보는 맛 개선용 추가 그래픽 요청

## 배경

사용자 피드백:

- 게임이 보는 맛이 부족하고 루즈하다.
- 배경이나 UI가 아직 덜 적용된 느낌이다.
- `_ai_sheets` 기준 그래픽은 적용되었지만, 화면 연출을 더 풍성하게 만들 추가 그래픽이 필요하다.
- 초등학생 대상이므로 귀엽고 이해하기 쉬워야 한다.

## 현재 유지해야 할 것

- 기존 ID 규칙 유지
- 기존 파일명 규칙 유지
- 기존 폴더 구조 유지
- 기존 캐릭터 스타일 유지
- 상업 IP를 연상시키는 디자인 금지

## 추가 요청 에셋

### 1. 튜토리얼 안내 에셋

경로 제안:

```text
assets/ui/tutorial/
```

필요:

- `pointer_tap.png`: 톡 누르는 손가락
- `pointer_drag.png`: 드래그하는 손가락
- `guide_arrow.png`: 다음 행동을 가리키는 화살표
- `guide_sparkle.png`: 추천 버튼 주변 반짝

스타일:

- 작고 귀엽게
- 화면을 가리지 않게
- 초등학생이 바로 이해할 수 있게

### 2. 부화/진화 연출 에셋

경로 제안:

```text
assets/ui/effects/
```

필요:

- `hatch_glow.png`: 알 부화 빛
- `hatch_crack_spark.png`: 알이 흔들릴 때 반짝
- `evolve_glow.png`: 진화 빛
- `evolve_stars.png`: 진화 후 별 파티클
- `new_dex_badge.png`: 도감 신규 등록 배지

스타일:

- 밝고 따뜻하게
- 과한 번쩍임 금지
- 캐릭터를 가리지 않는 투명 PNG

### 3. 상태별 작은 이펙트

경로 제안:

```text
assets/ui/status-effects/
```

필요:

- `hungry_bubble.png`: 배고픔 꼬르륵
- `happy_spark.png`: 기분 좋음
- `clean_sparkle.png`: 깨끗함
- `sleepy_zzz.png`: 졸림
- `messy_dust.png`: 씻고 싶음

### 4. 미니게임별 아이콘

경로 제안:

```text
assets/ui/minigames/
```

필요:

- `minigame_food_catch.png`
- `minigame_star_follow.png`
- `minigame_bubble_wash.png`
- `minigame_blanket_set.png`
- `minigame_memory_cards.png`
- `minigame_cloud_jump.png`
- `minigame_seed_care.png`
- `minigame_clue_find.png`

각 아이콘은 64x64 또는 96x96 투명 PNG를 권장합니다.

### 5. 화면 배경 보강

현재 배경 3종은 유지하되, 화면 분위기용 오버레이를 추가해 주세요.

경로 제안:

```text
assets/backgrounds/overlays/
```

필요:

- `leaf_overlay.png`
- `water_overlay.png`
- `spark_overlay.png`
- `sleep_overlay.png`
- `rain_overlay.png`

용도:

- 캐릭터 뒤에 은은하게 깔리는 분위기 장식
- 배경 전체를 새로 그리는 것이 아니라 가벼운 투명 PNG

## 품질 기준

- 투명 PNG
- 모바일 작은 화면에서 잘 보이는 단순한 실루엣
- 기존 `_ai_sheets` 캐릭터와 같은 따뜻한 그림체
- 너무 무겁지 않게 최적화
- 캐릭터보다 튀지 않게
- 초등학생에게 무섭거나 복잡하지 않게

## manifest 반영

가능하면 `assets/manifest.json`에 아래 그룹을 추가해 주세요.

```json
{
  "tutorial": {},
  "effects": {},
  "statusEffects": {},
  "minigameIcons": {},
  "backgroundOverlays": {}
}
```

ID와 경로가 명확하면 개발팀에서 AssetManager에 연결하겠습니다.

## 검수

에셋 추가 후 아래 검증이 통과해야 합니다.

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\validate-assets.ps1
```

프리뷰에서도 확인할 수 있게 `asset-preview.html`에 새 섹션을 추가해 주세요.

