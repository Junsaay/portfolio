# 김준서 포트폴리오

15년 넘게 영상과 모션을 만들어 온 김준서의 정적 포트폴리오입니다. 채용 담당자가 누구인지, 무엇을 할 수 있는지, 어떤 작업을 했는지 바로 볼 수 있게 다시 구성했습니다.

영상은 카드로만 보여주고, 눌렀을 때만 유튜브 영상을 띄웁니다. 이미지 원본은 저장소 안에 두어서 아임웹을 끊어도 사이트가 유지됩니다.

## 콘텐츠 고치는 법

글과 작품 목록은 `content/site.json` 한 파일에 있습니다. 고친 뒤 아래 명령으로 사이트를 다시 만듭니다.

```bash
npm run build
```

결과물은 `dist/` 입니다.

### 영상 하나 추가

해당 시기의 `groups` 안 `items` 배열에 객체를 하나 넣습니다. 시기는 `eras` 안의 `s1`(~2016), `s2`(2016–2023), `s25`(2023–)입니다.

```json
{
  "id": "s25-product-06",
  "type": "youtube",
  "youtube": "영상ID",
  "availability": "ok",
  "heading": "카드에 보일 제목",
  "detail": "",
  "caption": ["역할이나 한 줄 설명"]
}
```

2024– 시기의 `series` 그룹은 `"layout": "feature"`로 큰 카드로 보입니다. 첫 카드가 가로 전체를 차지합니다. 카드 위 작은 글씨는 항목의 `series` 값(없으면 그룹 이름)입니다. 시즌 상단 채널 버튼은 해당 시기의 `channel.url`을 씁니다.

`youtube` 값은 주소 `https://www.youtube.com/watch?v=` 뒤의 아이디입니다. 캡션이 없으면 `caption`을 `[]`로 두면 됩니다. 지금 열리지 않는 영상은 사이트에 올리지 않고 `content/unavailable.json`에 모아 두었습니다. 다시 넣는 방법은 `UNAVAILABLE_VIDEOS.md`를 보세요.

이미지나 외부 링크 카드는 `type`을 `"image"` 또는 `"link"`로 하고, `image`에 `webp`와 `fallback` 경로를 적습니다. 새 이미지는 `assets/images/`에 WebP와 JPEG(또는 PNG)를 함께 넣습니다.

홈 첫 화면의 직함·소개·핵심 숫자·대표작·경력 요약은 `home`에 있습니다. 대표작은 `home.featured`에 유튜브 ID를 순서대로 적으면 됩니다.

소개 문장, 연보, 기술, 연락처도 같은 파일의 `hero`, `essays`, `timeline`, `skills`, `profile`에 있습니다.

사이트를 다른 주소에 연결하면 `siteUrl`을 그 주소로 바꿉니다. 공유 미리보기(OG)와 사이트맵이 이 값을 씁니다. 끝에 슬래시는 붙이지 않습니다.

```json
"siteUrl": "https://example.com"
```

## 로컬에서 보기

```bash
npm run build
python3 -m http.server 4173 --directory dist
```

브라우저에서 `http://127.0.0.1:4173` 을 엽니다.

## Cloudflare Pages

저장소를 연결한 뒤 이렇게 맞춥니다.

| 항목 | 값 |
| --- | --- |
| 프레임워크 | None |
| 빌드 명령 | `npm run build` |
| 빌드 출력 디렉터리 | `dist` |
| 루트 디렉터리 | `/` (비워 둠) |
| Node | 22 |

환경 변수는 필요 없습니다. 배포가 끝나면 `siteUrl`을 실제 주소로 바꾸고 다시 배포하면 공유 이미지가 그 주소를 가리킵니다.

### 나중에 도메인 연결

1. Cloudflare에 도메인을 넣고, Pages 프로젝트의 **Custom domains**에서 그 도메인을 추가합니다.
2. Cloudflare가 안내하는 CNAME(또는 루트 도메인이면 권장 레코드)을 DNS에 넣습니다.
3. `content/site.json`의 `siteUrl`을 `https://사용할도메인`으로 바꾼 뒤 푸시합니다.

자산 경로는 도메인 루트와 GitHub Pages의 `/portfolio/` 양쪽에서 동작합니다. 주소가 `/portfolio`로 시작하면 그 하위 경로를 기준으로 잡고, 그 외에는 사이트 루트를 기준으로 잡습니다.

## GitHub Pages (예비)

워크플로는 `.github/workflows/pages.yml` 입니다. `main`에 푸시되면 `npm run build`를 실행하고 `dist`를 GitHub Pages로 배포합니다. 공개 주소는 `https://junsaay.github.io/portfolio/` 입니다.

저장소에서 한 번만 직접 켜야 합니다.

1. GitHub 저장소 **Settings → Pages**
2. **Build and deployment**의 Source를 **GitHub Actions**로 선택

이 설정 없이는 워크플로가 성공해도 페이지 주소가 생기지 않을 수 있습니다.

## 구성

- `content/site.json` — 편집하는 원본
- `src/site.css`, `src/site.js` — 화면과 라이트박스, 필터, 복사 버튼
- `scripts/build.mjs` — `dist` 생성. 별도 패키지 설치는 필요 없습니다.
- `assets/images/` — 초상과 스틸. WebP와 JPEG 폴백
- `index.html` — 홈. 첫 화면(직함·핵심 숫자), 대표작 6편, 경력 요약, 연락
- `works.html` — 전체 작업. 시기·갈래 필터와 검색
- `about.html` — 자기소개, 에세이, 다루는 일, 연보
- `resume.html` — 인쇄용 한 장 이력서
- `404.html` — 없는 주소

작업 화면에서는 시기와 갈래로 좁힐 수 있고, 제목으로 찾을 수 있습니다. 라이트박스에서는 Esc로 닫고, 왼쪽·오른쪽 화살표로 앞뒤 작업을 봅니다. 메일과 전화번호는 복사 버튼이 있습니다.
