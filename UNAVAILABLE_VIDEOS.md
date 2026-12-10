# 지금 재생되지 않는 영상

2026-12-10에 포트폴리오의 유튜브 아이디 133개를 oEmbed로 다시 확인했습니다. 아래 12개는 열리지 않아서 사이트 목록(`content/site.json`)에서 빼 두었습니다. 원본 데이터는 `content/unavailable.json`에 있습니다. 이 파일은 빌드에 포함되지 않습니다.

확인 방법: `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=아이디&format=json` 와 시청 페이지의 `playabilityStatus`.

| 시기 | 갈래 | 순서 | 제목 / 설명 | 유튜브 | 이유 |
| --- | --- | --- | --- | --- | --- |
| ~2016 기본기와 경험 쌓기 | PR | 1 | 서울시 X WNI 합작 '서울시 홍보영상' — PD 입봉작품 / 촬영 : 촬영 감독 / 편집 : 김준서 / 후반 : 김준서 / 사운드 : 외주 / 총 8부작, 1년 프로젝트 | https://www.youtube.com/watch?v=KPVZp7nVWbA | oEmbed 403, 비공개 |
| ~2016 기본기와 경험 쌓기 | PR | 2 | 서울시 X WNI 합작 '서울시 홍보영상' — PD 입봉작품 / 촬영 : 촬영 감독 / 편집 : 김준서 / 후반 : 김준서 / 사운드 : 외주 / 총 8부작, 1년 프로젝트 | https://www.youtube.com/watch?v=PAhDfiObyGc | oEmbed 403, 비공개 |
| ~2016 기본기와 경험 쌓기 | PR | 4 | 3M Cubitron 연마제 마트 팝업영상 — 클라이언트 : 3M (KR) / 촬영 : 김준서 / 연출 : 김준서 / 편집 : 김준서 / 후반 : 김준서 | https://www.youtube.com/watch?v=DzUiMvvwY8k | oEmbed 404, 삭제되었거나 더 이상 없음 |
| ~2016 기본기와 경험 쌓기 | 교육 | 5 | ETOOSINDIA Tablet Guide Video — ETOOSINDIA 파견 제작 / 기획 : 김준서 / 연출 : 김준서 / 촬영 : 김준서 , 동료1 / 편집 : 김준서 | https://www.youtube.com/watch?v=Le1Q2J4W7Is | oEmbed 403, 비공개 |
| ~2016 기본기와 경험 쌓기 | 교육 | 7 | ETOOSINDIA Webpage Guide Video — ETOOSINDIA 파견 제작 / 기획 : 김준서 / 연출 : 김준서 / 촬영 : 김준서 / 편집 : 김준서 | https://www.youtube.com/watch?v=im5tgkm5Msk | oEmbed 403, 비공개 |
| ~2016 기본기와 경험 쌓기 | 교육 | 8 | ETOOSINDIA SmartLearningCenter PV — ETOOSINDIA 파견 제작 / 기획 : 김준서 / 연출 : 김준서 / 촬영 : 김준서 / 편집 : 김준서 | https://www.youtube.com/watch?v=4W_eyTsKDNU | oEmbed 403, 비공개 |
| 2016–2024 기본기와 경험을 능력으로 발휘 | 게임 | 5 | (원래 사이트에 제목과 설명이 없었음) | https://www.youtube.com/watch?v=1z1Iv_o9kWE | oEmbed 403, 비공개 |
| 2016–2024 기본기와 경험을 능력으로 발휘 | 게임 | 6 | (원래 사이트에 제목과 설명이 없었음) | https://www.youtube.com/watch?v=8pFr9_7SXs0 | oEmbed 403, 비공개 |
| 2016–2024 기본기와 경험을 능력으로 발휘 | 게임 | 7 | (원래 사이트에 제목과 설명이 없었음) | https://www.youtube.com/watch?v=z-Cw50VY77Y | oEmbed 403, 비공개 |
| 2016–2024 기본기와 경험을 능력으로 발휘 | 라이브 | 2 | (원래 사이트에 제목과 설명이 없었음) | https://www.youtube.com/watch?v=XkE28Nexxhs | oEmbed 404, 삭제되었거나 더 이상 없음 |
| 2016–2024 기본기와 경험을 능력으로 발휘 | 라이브 | 3 | (원래 사이트에 제목과 설명이 없었음) | https://www.youtube.com/watch?v=BNXeFTvVK-g | oEmbed 404, 삭제되었거나 더 이상 없음 |
| 2016–2024 기본기와 경험을 능력으로 발휘 | 라이브 | 4 | (원래 사이트에 제목과 설명이 없었음) | https://www.youtube.com/watch?v=wDtFjP_R0-I | oEmbed 404, 삭제되었거나 더 이상 없음 |

썸네일 주소는 `https://i.ytimg.com/vi/아이디/hqdefault.jpg` 입니다. `content/unavailable.json`의 각 항목 `thumbnail`에 적어 두었습니다.

## 다시 올리는 방법

1. 유튜브에서 영상이 열리는지 확인합니다. 비공개라면 공개로 바꾸거나, 다른 주소로 올렸다면 새 아이디를 확인합니다.
2. `content/unavailable.json`에서 해당 항목의 `entry`를 복사합니다. 아이디가 바뀌었으면 `entry.youtube`를 새 아이디로 고치고 `availability`를 `"ok"`로 바꿉니다.
3. `content/site.json`에서 같은 `eraId`와 `sectionId`의 `items`에 그 객체를 넣습니다. `order`는 빼기 전 그 갈래 안에서의 위치(1부터)이니, 그 자리에 넣으면 원래 순서에 가깝습니다.
4. 저장소 루트에서 `npm run build`를 실행합니다. 첫 화면의 수록 편수와 작업 화면의 표시 개수는 목록을 세어서 나옵니다.
