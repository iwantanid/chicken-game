# 성체 에셋 점검 기록

## 이번 정리에서 한 일

- `assets/png/adults` 아래 성체 PNG를 다시 훑었습니다.
- 문제 유형은 주로 아래 네 가지였습니다.
  - 몸통 일부가 잘려 보이는 크롭 문제
  - 알파 마스크가 파편화되어 몸이 구멍 난 것처럼 보이는 문제
  - 흰 배경 또는 흰 매트가 가장자리에 남아 투명 배경처럼 보이지 않는 문제
  - 중심이 치우쳐 도감 카드 안에서 위치가 어색해 보이는 문제
- 그래픽 에이전트들과 분담해서 문제 파일을 재생성하거나 투명 배경 후처리로 교체했습니다.
- 기존 원본은 `assets/png/adults/backup_2026-04-21_regen/` 아래에 백업했습니다.

## 실제 교체된 성체 PNG 36개

- `assets/png/adults/berry_play_adult_balanced.png`
- `assets/png/adults/berry_play_adult_lovely.png`
- `assets/png/adults/berry_sleep_adult_balanced.png`
- `assets/png/adults/berry_sleep_adult_wise.png`
- `assets/png/adults/cloud_care_adult_balanced.png`
- `assets/png/adults/cloud_care_adult_gourmet.png`
- `assets/png/adults/cloud_care_adult_lovely.png`
- `assets/png/adults/cloud_mystery_adult_balanced.png`
- `assets/png/adults/cloud_mystery_adult_wise.png`
- `assets/png/adults/cloud_play_adult_balanced.png`
- `assets/png/adults/cloud_play_adult_sleepy.png`
- `assets/png/adults/cloud_sleep_adult_balanced.png`
- `assets/png/adults/cloud_sleep_adult_neglect.png`
- `assets/png/adults/flame_sleep_adult_balanced.png`
- `assets/png/adults/flame_sleep_adult_gourmet.png`
- `assets/png/adults/flame_sleep_adult_sleepy.png`
- `assets/png/adults/leaf_care_adult_lovely.png`
- `assets/png/adults/leaf_play_adult_lovely.png`
- `assets/png/adults/leaf_sleep_adult_balanced.png`
- `assets/png/adults/leaf_sleep_adult_sleepy.png`
- `assets/png/adults/moon_sleep_adult_balanced.png`
- `assets/png/adults/moon_sleep_adult_lovely.png`
- `assets/png/adults/moon_sleep_adult_rare.png`
- `assets/png/adults/spark_care_adult_lovely.png`
- `assets/png/adults/spark_play_adult_lovely.png`
- `assets/png/adults/spark_sleep_adult_balanced.png`
- `assets/png/adults/spark_sleep_adult_gourmet.png`
- `assets/png/adults/spark_sleep_adult_lovely.png`
- `assets/png/adults/spark_sleep_adult_neglect.png`
- `assets/png/adults/spark_sleep_adult_rare.png`
- `assets/png/adults/spark_sleep_adult_sleepy.png`
- `assets/png/adults/spark_sleep_adult_wild.png`
- `assets/png/adults/spark_sleep_adult_wise.png`
- `assets/png/adults/stone_sleep_adult_balanced.png`
- `assets/png/adults/stone_sleep_adult_gourmet.png`
- `assets/png/adults/stone_sleep_adult_sleepy.png`

## 화면 쪽 보정

- `src/game/main.js`
  - 도감 카드 안 썸네일 크기와 위치를 다시 잡았습니다.
  - 성체 도감 썸네일의 보조 레이어 알파를 낮춰 카드가 과하게 희게 뜨지 않게 조정했습니다.
  - 도감 슬롯 종이 패널의 알파와 색을 조정해 흰 박스처럼 뜨는 느낌을 줄였습니다.
  - 미니게임 안내 문구의 깨진 한글도 정리했습니다.

## 현재 판단

- 현재 교체된 36개는 원본 문제가 뚜렷했던 성체들입니다.
- 2차 테마별 재점검에서 추가 교체가 없었던 묶음은 현재 파일을 유지해도 된다고 판단한 경우입니다.
- 남은 이슈는 “도감 카드 안에서 더 예쁘게 보이게 다듬는 화면 연출” 성격이 크고, 원본 PNG 자체가 깨진 문제는 이번 교체 묶음에서 대부분 정리됐습니다.

## 확인 포인트

- 도감에서 캐릭터가 카드 밖으로 튀지 않는지
- 구름 계열이 지나치게 투명하거나 배경과 섞여 사라지지 않는지
- 성체 가장자리에 흰 테두리나 흰 박스가 남지 않는지
- 같은 캐릭터가 메인 화면과 도감에서 너무 다른 비율로 보이지 않는지
