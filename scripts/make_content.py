#!/usr/bin/env python3
"""One-shot builder for content/site.json from the scraped imweb galleries."""
import json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
extracted = json.load(open("/tmp/extracted.json", encoding="utf-8"))
yt = json.load(open("/tmp/yt_titles.json", encoding="utf-8"))

def clean_text(s):
    s = s.replace("\u200b", "").replace("\xa0", " ")
    s = s.replace("김범진. 전지안", "김범진, 전지안")
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()

def caption_lines(s):
    lines = []
    for part in s.split("\n"):
        t = clean_text(part)
        if t and t != "-":
            lines.append(t)
    return lines

def yt_title(vid):
    info = yt.get(vid) or {}
    if not info.get("ok"):
        return ""
    return clean_text(info.get("title") or "")

def availability(vid):
    info = yt.get(vid) or {}
    if info.get("ok"):
        return "ok"
    err = info.get("error") or ""
    if "404" in err:
        return "missing"
    return "unavailable"

def norm(s):
    return re.sub(r"[\s'\"“”‘’.,·|/\\-]+", "", (s or "")).lower()

def dims(rel):
    path = ROOT / rel
    if not path.exists():
        return None, None
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=width,height", "-of", "csv=p=0", str(path)],
        text=True,
    ).strip()
    w, h = out.split(",")
    return int(w), int(h)

def picture(stem):
    webp = f"assets/images/{stem}.webp"
    fallback = f"assets/images/{stem}.jpg"
    w, h = dims(webp)
    return {"webp": webp, "fallback": fallback, "width": w, "height": h}

GROUPS = {
    "s1": [
        {"id": "contents", "label": "콘텐츠", "original": "CONTENTS", "note": "", "a": 0, "b": 15},
        {"id": "pr", "label": "PR", "original": "PR", "note": "", "a": 15, "b": 23},
        {"id": "entertainment", "label": "엔터테인먼트", "original": "ENTERTAINMENT", "note": "", "a": 23, "b": 30},
        {"id": "edu", "label": "교육", "original": "EDU",
         "note": "유료 교육 영상은 업로드할 수 없습니다. 26개월 근속하며 100여 편을 제작했습니다.",
         "a": 30, "b": 39},
        {"id": "contest", "label": "콘테스트", "original": "CONTEST", "note": "", "a": 39, "b": 42},
    ],
    "s2": [
        {"id": "tvc", "label": "TVC", "original": "TVC", "note": "비공식 클립입니다. 원문 표기: Unofficial Clip.", "a": 0, "b": 3},
        {"id": "social", "label": "사회공헌", "original": "사회공헌 프로젝트", "note": "", "a": 3, "b": 7},
        {"id": "newmedia", "label": "뉴미디어", "original": "NEWMEDIA CONTENTS",
         "note": "전체 콘텐츠의 90%에 템플릿을 사용했습니다. 현재도 해당 채널 콘텐츠에 그 템플릿이 쓰이고 있습니다. 약 300여 편 이상.",
         "a": 7, "b": 29},
        {"id": "election", "label": "장미대선", "original": "장미대선 투표독려 프로젝트",
         "note": "맡겨주세요, 뽑아주세요, 나에게 투표란?",
         "a": 29, "b": 33},
        {"id": "withus", "label": "위더스 영화제", "original": "제2회 위더스 장애인 인권 영화제",
         "note": "첫 관악구 × 민간 협작 사회공헌 영화제 영상.",
         "a": 33, "b": 37},
        {"id": "game", "label": "게임", "original": "GAME",
         "note": "인게임 영상과 대외비 프로젝트는 제외했습니다. 영상팀 LEAD로 2021년 300여 편, 2022년 500여 편(40% 이상 성장)의 프로젝트와 사내외 콘텐츠 제작을 이끌었습니다.",
         "a": 37, "b": 53},
        {"id": "live", "label": "라이브", "original": "LIVE (+E SPORTS)",
         "note": "세팅, 제작, 진행, 후작업 전체를 총괄했습니다.",
         "a": 53, "b": 57},
        {"id": "etc", "label": "기타", "original": "ETC", "note": "출연.", "a": 57, "b": 58},
    ],
    "s25": [
        {"id": "product", "label": "프로덕트", "original": "Product Video", "note": "인하우스 제작. 원문 표기: Created in-house.", "a": 0, "b": 5},
        {"id": "trip", "label": "출장", "original": "Business Trip", "note": "Shanghai. Shanghai Auto Show 2025.", "a": 5, "b": 6},
        {"id": "documentary", "label": "롱폼 다큐멘터리", "original": "Long-form Documentary", "note": "인하우스 제작.", "a": 6, "b": 10},
        {"id": "interview", "label": "오너 인터뷰", "original": "EV OWNER INTERVIEW", "note": "인하우스 제작.", "a": 10, "b": 19},
        {"id": "landmark", "label": "랜드마크 PR", "original": "LANDMARK PR", "note": "인하우스 제작.", "a": 19, "b": 29},
        {"id": "collab", "label": "협업", "original": "Collaboration", "note": "인하우스 제작.", "a": 29, "b": 30},
        {"id": "exhibition", "label": "전시", "original": "Exhibition Coverage", "note": "인하우스 제작.", "a": 30, "b": 32},
    ],
}

IMAGE_OVERRIDES = {
    # s2 flat indexes
    ("s2", 32): {
        "type": "image",
        "stem": "rose",
        "heading": "0509 장미 프로젝트",
        "caption": ["‘0509 장미 프로젝트’는 무소속·무협찬·노개런티로 투표 독려 콘텐츠를 만들자는 취지에 공감한 다양한 분들이 함께 했습니다."],
        "alt": "0509 장미 프로젝트 소개 카드",
    },
    ("s2", 36): {
        "type": "image",
        "stem": "withus",
        "heading": "제2회 위더스 관악 장애인 인권 영화제",
        "caption": [],
        "alt": "제2회 위더스 관악 장애인 인권 영화제 영상 화면",
    },
    ("s2", 37): {
        "type": "link",
        "stem": "qk",
        "heading": "퀀텀나이츠 메인 루틴 영상",
        "caption": [],
        "href": "https://qk.line.games/",
        "alt": "퀀텀나이츠 메인 화면",
    },
}

STILLS = [
    ("still-01", None),
    ("still-02", None),
    ("still-03", None),
    ("still-04", None),
    ("still-05", None),
    ("still-06", None),
    ("still-07", None),
    ("still-08", None),
    ("still-09", None),
    ("still-10", None),
]

def build_item(era, group, index, raw):
    key = (era, index)
    override = IMAGE_OVERRIDES.get(key)
    site_title = clean_text(raw.get("title") or "")
    lines = caption_lines(raw.get("caption") or "")
    vid = raw.get("youtube") or ""
    ytitle = yt_title(vid) if vid else ""
    if override:
        item = {
            "id": f"{era}-{group['id']}-{index+1:02d}",
            "type": override["type"],
            "heading": override["heading"],
            "detail": "",
            "caption": override["caption"],
            "alt": override["alt"],
            "image": picture(override["stem"]),
        }
        if override["type"] == "link":
            item["href"] = override["href"]
        return item

    shared = False
    return {
        "id": f"{era}-{group['id']}-{index+1:02d}",
        "type": "youtube",
        "youtube": vid,
        "availability": availability(vid) if vid else "missing",
        "siteTitle": site_title,
        "youtubeTitle": ytitle,
        "caption": lines,
        "_shared_probe": site_title,
    }

def finalize_group(era, group, raw_items):
    chunk = raw_items[group["a"]:group["b"]]
    drafts = [build_item(era, group, group["a"] + i, raw) for i, raw in enumerate(chunk)]
    counts = {}
    for d in drafts:
        t = d.get("_shared_probe") or d.get("siteTitle") or ""
        if t:
            counts[t] = counts.get(t, 0) + 1
    items = []
    for d in drafts:
        if d.get("type") != "youtube":
            d.pop("_shared_probe", None)
            items.append(d)
            continue
        site_title = d.pop("siteTitle")
        ytitle = d.pop("youtubeTitle")
        d.pop("_shared_probe", None)
        shared = bool(site_title) and counts.get(site_title, 0) > 1
        if not site_title and not ytitle:
            heading = "제목을 확인하지 못한 영상"
            detail = ""
        elif shared and ytitle:
            heading = ytitle
            detail = site_title if norm(site_title) != norm(ytitle) else ""
        elif site_title and ytitle and norm(site_title) != norm(ytitle):
            heading = site_title
            detail = ytitle
        else:
            heading = site_title or ytitle
            detail = ""
        if detail and (norm(detail) in norm(heading) or norm(heading) in norm(detail)):
            # keep the longer string as the heading
            if len(detail) > len(heading):
                heading, detail = detail, ""
            else:
                detail = ""
        d["heading"] = heading
        d["detail"] = detail
        items.append(d)
    return {
        "id": group["id"],
        "label": group["label"],
        "original": group["original"],
        "note": group["note"],
        "items": items,
    }

eras = []
era_meta = [
    ("s1", "~2016", "SEASON 1", "기본기와 경험 쌓기", "2016년 이전. 촬영, 연출, 편집의 기본기를 쌓던 시기입니다."),
    ("s2", "2016–2023", "SEASON 2", "기본기와 경험을 능력으로 발휘", "2016년부터 2023년. 뉴미디어, 게임, 라이브로 역할을 넓힌 시기입니다."),
    ("s25", "2023–", "SEASON 2.5", "미래산업에 대비하기, AI", "BRITE ENERGY PARTNERS 전기차 충전 사업 부문. 인하우스에서 브랜드 영상을 만듭니다."),
]
for eid, label, kicker, title, summary in era_meta:
    eras.append({
        "id": eid,
        "label": label,
        "kicker": kicker,
        "title": title,
        "summary": summary,
        "groups": [finalize_group(eid, g, extracted["items"][eid]) for g in GROUPS[eid]],
    })

# Hidden /aboutus gallery, appended to season 2.5 in original order.
about_raw = extracted["items"]["about"]
still_i = 0
about_items = []
for i, raw in enumerate(about_raw):
    if raw.get("youtube"):
        vid = raw["youtube"]
        ytitle = yt_title(vid)
        about_items.append({
            "id": f"s25-stills-{i+1:02d}",
            "type": "youtube",
            "youtube": vid,
            "availability": availability(vid),
            "heading": ytitle or "제목을 확인하지 못한 영상",
            "detail": "",
            "caption": [],
        })
    else:
        stem = STILLS[still_i][0]
        still_i += 1
        about_items.append({
            "id": f"s25-stills-{i+1:02d}",
            "type": "image",
            "heading": "스틸",
            "detail": "",
            "caption": [],
            "alt": "메뉴에 없던 갤러리의 스틸",
            "image": picture(stem),
        })

eras[2]["groups"].append({
    "id": "stills",
    "label": "스틸",
    "original": "aboutus",
    "note": "본문의 ‘존재’에 연결되어 있던, 메뉴에는 없는 갤러리입니다. 개별 캡션은 원본에 없었습니다.",
    "items": about_items,
})

portrait = picture("portrait")
# webp may be the alpha version; dimensions from webp
template = picture("template")

site = {
    "siteUrl": "https://junsaay.github.io/portfolio",
    "profile": {
        "nameKo": "김준서",
        "nameEn": "KIM JUNSEO",
        "email": "gimgoonim@naver.com",
        "phone": "010-8989-6222",
        "phoneTel": "+821089896222",
        "address": "55, Yangcheon-ro 55-gil, Gangseo-gu, Seoul, Republic of Korea",
        "portrait": portrait,
        "introVideo": {
            "youtube": "LQK70SGCFaw",
            "heading": "Branding Intro",
            "availability": availability("LQK70SGCFaw"),
        },
    },
    "hero": {
        "eyebrow": "Motion · Video · 15+ years",
        "lines": ["안녕하세요.", "15년 넘게 동적인 것을 제작해 온", "김준서입니다."],
        "emphasis": "동적인 것",
        "quote": "당장 필요한 때에, 꼭 필요한 곳에, 필요한 존재",
        "quoteNote": "제 가치가 더해지면 더 빛날 수 있는 곳에 사용되었으면 합니다.",
        "domains": ["뉴미디어", "뮤직비디오", "교육", "강연", "홍보", "인테리어", "카라이프", "게임", "라이브"],
    },
    "traitsLead": "안녕하세요,",
    "traits": [
        "사소한 곳에서 아이디어를 많이 얻고",
        "공상하는 것을 좋아하고",
        "큰 그림을 중요시 여기고",
        "성취욕이 강하고",
        "이해를 중시하고",
        "존중을 중시하고",
        "배려를 중시하고",
        "자전거를 탔고",
        "게임 대회도 나가 보았고",
        "Sheer Driving Pleasure!",
        "손재주를 필요로 하는 모든 것을 좋아하고",
        "한때는 수학을 매우 잘했고",
        "문화생활에 돈과 시간을 아끼지 않고",
        "부끄럼을 타지 않고",
        "인터넷 방송도 해봤고",
        "TV에 나온 적도 있고",
        "IT 기기를 좋아하고",
        "직구도 잘하고",
        "컴퓨터도 잘 다루고",
        "사람을 너~무 좋아하는",
    ],
    "traitsEnd": "김준서입니다.",
    "essays": [
        {
            "id": "forest",
            "title": "나무보다 숲을 보다",
            "paragraphs": [
                "뉴미디어 콘텐츠, 뮤직비디오, 교육, 강연, 홍보, 인테리어, 카라이프, 게임, 라이브 콘텐츠까지. 저는 다양한 분야의 콘텐츠를 경험해 왔습니다.",
                "누군가는 이것을 두고 한 분야에 대한 깊이가 부족하다고 말할 수도 있습니다. 틀린 말은 아닙니다. 한 분야만 파고든 전문가에 비하면 저는 더 넓은 길을 걸어왔습니다.",
                "하지만 다양한 분야를 경험하며 얻은 것은 단순한 경력의 개수가 아니었습니다. 기획자와 디자이너, 촬영감독과 편집자, 마케터와 클라이언트가 어떤 생각으로 움직이는지 이해하게 되었고, 각 분야를 연결하며 프로젝트 전체를 바라보는 시야를 갖게 되었습니다.",
                "저는 나무 한 그루를 키우는 것도 중요하지만, 숲 전체를 이해하고 조성할 수 있는 능력 역시 중요하다고 생각합니다. 그래서 지금도 새로운 분야를 만나는 것을 두려워하지 않습니다. 모든 경험은 결국 더 넓은 숲을 만드는 자양분이 된다고 믿기 때문입니다.",
            ],
        },
        {
            "id": "experience",
            "title": "기술은 살 수 있지만, 경험은 살 수 없습니다",
            "paragraphs": [
                "제가 일을 배우던 시절에는 선배와 선임의 등을 보며 배웠습니다. 어깨너머로 보고, 실수하며 혼나고, 현장에서 부딪히며 익히는 것이 당연했습니다.",
                "지금은 다릅니다. 유튜브와 온라인 강의, 수많은 커뮤니티와 AI까지. 누구나 원하는 기술을 쉽게 접할 수 있고, 과거보다 훨씬 짧은 시간 안에 습득할 수 있는 시대가 되었습니다. 좋은 일입니다.",
                "하지만 기술을 아는 것과 기술을 활용하는 것은 다른 이야기라고 생각합니다. 예상치 못한 문제를 해결하는 능력, 현장에서 순간적으로 판단하는 임기응변, 사람과 사람 사이에서 만들어지는 신뢰와 관계. 이런 것들은 매뉴얼로 배울 수 없습니다. 오랜 시간 수많은 상황을 경험하고, 실패와 성공을 반복하며 얻어지는 것들입니다.",
                "기술은 돈으로 살 수 있습니다. 하지만 경험은 시간과 노력으로만 얻을 수 있습니다.",
            ],
        },
        {
            "id": "template",
            "title": "반복을 자동화하는 방법",
            "kicker": "FCP X & MOTION",
            "paragraphs": [
                "템플릿을 만들어 보셨나요? 템플릿의 가장 큰 목적은 더 빠르고 효율적으로 작업하기 위함입니다. 하지만 제가 템플릿을 만들기 시작한 이유는 단순히 편집 시간을 줄이기 위해서만은 아니었습니다.",
                "Final Cut Pro를 사용하던 시절, Adobe 계열에는 수많은 템플릿이 존재했지만 FCP X와 Motion은 상황이 달랐습니다. 국내 자료는 거의 찾기 어려웠고, Motion 관련 문의를 보내면 Apple 본사에서 영어로 답변이 올 정도였습니다. 필요한 것이 없으면 직접 만들어야 했습니다.",
                "그 과정에서 단순히 효과 하나를 구현하는 것이 아니라, 사용자는 어떤 순서로 조작하는지, 어떤 기능이 직관적인지, 어떤 구조가 가장 빠른지 고민하게 되었습니다.",
                "템플릿을 만든다는 것은 결국 작업 프로세스를 설계하는 일이라고 생각합니다. 편집 시간을 단축하는 것은 결과일 뿐입니다. 그보다 더 중요한 것은 반복되는 작업을 정리하고, 복잡한 과정을 단순하게 만들고, 누구나 쉽게 사용할 수 있는 형태로 구조화하는 능력입니다.",
                "저는 그 과정 자체를 즐깁니다.",
            ],
        },
        {
            "id": "change",
            "title": "변화는 늘 일상이었습니다",
            "paragraphs": [
                "뉴미디어 콘텐츠를 시작한 이후, 짧은 시간 동안 수많은 변화를 경험했습니다. 플랫폼은 끊임없이 바뀌고, 트렌드는 빠르게 생성되고 사라집니다. 어제의 정답이 오늘의 정답이 아닐 때도 많고, 익숙했던 방식이 더 이상 통하지 않는 경우도 있습니다.",
                "그 과정 속에서 저는 변화 자체를 특별한 상황이 아닌, 업무의 일부로 받아들이게 되었습니다. 새로운 환경과 업무 방식에 빠르게 적응하는 능력은 불필요한 혼란과 피로를 줄이고, 변화 속에서도 꾸준히 결과를 만들어 내는 힘이라고 생각합니다.",
                "그래서 저는 변화에 대응하기보다, 변화와 함께 일하는 사람에 가깝습니다.",
            ],
        },
        {
            "id": "quit",
            "title": "‘도저히 못하겠습니다’",
            "paragraphs": [
                "제가 첫 직장을 그만두며 했던 말입니다. 그 이후로는 단 한 번도 ‘못하겠다’는 말을 하지 않았습니다.",
                "‘네가 나가서 뭘 할 수 있겠냐’는 말에는 보란 듯이 PD가 되었고, ‘이건 안 해보셨을 텐데요’라는 말에는 보란 듯이 결과로 증명했습니다.",
                "돌이켜보면 저는 특별히 대단한 사람이 아니었습니다. 다만 한 가지는 분명했습니다. 어렵고 힘들 수는 있어도, 포기하지는 않는다는 것.",
                "그래서 지금도 생각합니다. 어렵고 힘들 뿐이지, 나는 반드시 해냅니다.",
            ],
        },
        {
            "id": "value",
            "title": "‘가치 있는 사람이 되어라’",
            "paragraphs": [
                "‘가치’라는 단어의 의미를 어렴풋이 알기 시작했을 무렵, 제가 가장 존경하는 분께 들었던 말씀입니다. 지금도 제가 가장 멋있다고 생각하는 가치관입니다.",
                "“너는 어디에나 속하게 될 것이다. 그리고 그 어디에 속하든, 가치 있는 사람이 되어야 한단다. 그래야 항상 사랑받고, 항상 인정받을 수 있단다.”",
                "아버지 말씀.",
            ],
        },
        {
            "id": "remote",
            "title": "리모컨의 버튼을 다 눌러보던 5살",
            "paragraphs": [
                "다섯 살 아이의 눈에는 TV 리모컨도 결코 단순한 물건이 아니었습니다. 저는 밤새도록 모든 버튼을 눌러 보며 “이 버튼은 왜 있는 걸까?”, “누르면 무엇이 달라질까?”를 확인하곤 했습니다.",
                "그 습관은 지금도 크게 달라지지 않았습니다. 편집 툴을 처음 배울 때는 모든 기능을 눌러 봤고, 모든 효과를 적용해 봤습니다. 카메라를 처음 만졌을 때는 모든 메뉴를 들어가 봤고, 장비를 받으면 가능한 모든 기능을 직접 시연해 봤습니다.",
                "남들이 자주 쓰는 기능을 익히는 것보다, 그 도구가 가진 가능성의 범위를 먼저 알고 싶었습니다. 그래서 저는 모든 기능을 직접 확인하고, 모든 한계를 경험해 본 뒤에야 ‘이제 이 도구를 제대로 활용할 수 있겠다’라고 생각합니다.",
                "기계는 언제든 리셋할 수 있습니다. 그래서 저는 망가질까 두려워하기보다, 끝까지 눌러 보고, 끝까지 이해해 보는 쪽을 선택했습니다. 기계는 언제든 리셋이 되니까.",
            ],
        },
    ],
    "timeline": [
        {"year": "1993", "items": ["MBC 폭풍의 계절 세트장에 방문하여 도지원 씨의 싸인을 받다."]},
        {"year": "1997", "items": ["크리스마스 방송을 가시던 아버지의 촬영장에 따라가다."]},
        {"year": "2000", "items": ["출근하시다 무릎을 다치신 아버지를 대신하여 방송을 마무리하다."]},
        {"year": "2002", "items": [
            "생에 첫 디지털카메라를 갖다. SONY DSC-U10.",
            "수능이 끝나고 친구들과 2002년 제16대 대통령 선거 방송 알바를 하다.",
        ]},
        {"year": "2003", "items": [
            "KBS 1월 1일 새해 뉴스를 위해 지리산에 오르다.",
            "생에 처음으로 청와대 춘추관에 가보다. (뉴스)",
        ]},
        {"year": "2004", "items": [
            "대학 진학 후 두 번째 디지털카메라를 갖고 사진 동아리 활동을 하다. SONY DSC-V1.",
            "군 입대를 앞두고 KBS 불멸의 이순신 보조출연을 하다. 수군 3번.",
            "정보과장님과 훈련계획 PPT에 영상과 파워포인트 애니메이션을 넣다.",
            "전역 후 복학하기 전까지 아버지의 방송일을 돕다.",
        ]},
        {"year": "2005", "items": ["생에 처음으로 청와대 본관에 가보다. (뉴스)"]},
        {"year": "2007", "items": ["졸업을 앞두고 로이터에 원서를 넣었으나 실패를 맛보았다."]},
        {"year": "2008", "mark": "시즌 1", "items": [
            "예능 PD를 꿈꾸며 예능 프로덕션에 조연출로 입사하였다. ‘마음은 이미 PD가 된 것만 같았다.’",
            "생에 처음 ‘도저히 못하겠다’고 하였다.",
        ]},
        {"year": "2009", "items": ["vDSLR의 시작. Canon 5D Mark II를 구입하다."]},
        {"year": "2010", "items": [
            "서울시와 일본의 합작 영상에 PD로서 첫 작품을 맡았다.",
            "1년 동안 총 8부작의 첫 작품을 마무리하였다.",
            "힙합 크루 ‘프리스타일 타운’의 아트디렉터로 합류하다.",
        ]},
        {"year": "2011", "items": [
            "LOEN TV(현 1theK)와 엔터테인먼트 콘텐츠를 함께하다.",
            "생에 첫 뮤직비디오를 제작하다.",
        ]},
        {"year": "2012", "items": [
            "MLB 영상 콘테스트에 대상을 수상하다.",
            "필리핀과 중국에서 뮤직비디오를 제작하다.",
            "29초 영화제에 출품하여 최우수상을 수상하다.",
        ]},
        {"year": "2013", "items": [
            "충주시와 함께 국악단 × 택견 전수관의 콘텐츠를 제작하다.",
            "인도 지사에 파견되어 40여 일 동안 현지 직원에게 촬영과 편집을 교육하다.",
            "스튜디오 부조종실과 지미집을 운용하다. 그리고 첫 직함을 얻다. [대리]",
        ]},
        {"year": "2015", "mark": "시즌 2", "items": [
            "인생의 전환점인 뉴미디어 콘텐츠를 시작하다.",
            "직접 만든 템플릿으로 콘텐츠를 제작하기 시작하다.",
        ]},
        {"year": "2016", "items": [
            "이두희 님의 인터뷰 영상이 100만 조회수를 넘다.",
            "나이키와 콘텐츠를 협업하다.",
            "중앙선거관리위원회와 투표 독려 캠페인을 함께하다.",
        ]},
        {"year": "2017", "items": [
            "나이키와 두 번째 콘텐츠를 협업하다.",
            "홍콩에서 홍콩의 셀럽들과 글로벌 인터뷰 콘텐츠를 제작하다.",
            "첫 강연 콘텐츠를 제작하다. 무려 내가 만든 공간에서.",
            "첫 게임 콘텐츠 제작에 참여하다.",
        ]},
        {"year": "2018", "items": [
            "다큐멘터리에 최초로 DI(Digital Intermediate) 작업을 진행하다.",
            "Twitch TV 플랫폼에서 방송을 시작하다. 1달 만에 포기하다.",
            "EXIT 한 회사의 대표직을 임시로 맡다.",
            "사내이사 직함을 내려놓고 원래의 자리로 돌아가다.",
            "덕업일치를 이룰 수 있는 회사에 입사하다.",
        ]},
        {"year": "2019", "items": ["처음으로 영상팀을 직접 세팅하다."]},
        {"year": "2020", "items": [
            "정식으로 LEAD가 되다.",
            "생에 첫 라이브 콘텐츠를 성공적으로 제작하다.",
            "라이브 게임 대회의 성공적인 개최를 이어가다.",
        ]},
        {"year": "2021", "items": [
            "콘텐츠에 직접 출연하다.",
            "콘텐츠 Narr.으로 내 목소리를 처음 입혀 보다.",
            "사내 스튜디오를 세팅하다.",
            "TVC를 뉴욕 현지 제작팀과 원격으로 연출, 제작하다.",
            "전기차 충전 사업을 하는 회사에서 새 도전을 이어가다.",
            "나무13과 함께 첫 화보 촬영을 진행하다.",
        ]},
        {"year": "2022", "items": [
            "인하우스에서 첫 프로덕트 영상을 제작하다.",
            "브랜드의 이야기를 영상으로 설명하는 법을 배우다.",
        ]},
        {"year": "2023", "items": [
            "처음으로 장기 프로젝트 다큐멘터리를 완주하다.",
            "상해 모터쇼에 가보다.",
            "중국의 전기차 산업을 직접 보다.",
        ]},
        {"year": "2024", "items": [
            "출장의 기록을 콘텐츠로 남기다.",
            "장기 프로젝트 다큐멘터리의 두 번째 이야기를 제작하다.",
        ]},
        {"year": "2025", "items": ["업계 최초라는 말을 목표로 콘텐츠를 만들기 시작하다."]},
    ],
    "skills": [
        {
            "id": "camera",
            "no": "01",
            "title": "촬영",
            "paragraphs": [
                "중학교 3학년 때부터 조명감독이셨던 아버지의 일터를 자주 따라다녔습니다. 자연스럽게 촬영이나 조명 등에 관심을 갖게 되었습니다.",
                "고등학교 때 디지털 카메라를 처음 접하여 앵글에 대한 이해도를 높였고, 대학교 때 본격적으로 사진을 취미로 시작하였습니다.",
                "구도와 화각 등에 대해 공부를 많이 하였고 광고를 전공하였지만, 방송과 촬영 수업을 들으며 이론적인 것을 습득하고 영상(대체로 영화)을 분석하는 취미 같은 버릇이 생겼습니다. 촬영이나 연출, 혹은 편집이나 후반 작업을 어떻게 했을까 하는 궁금증을 해결하는 재미를 느낍니다.",
                "직접 분석하고, 직접 해 보면서, 나라면 어떻게 했을까에 대한 해결과 R&D를 통해 체득합니다.",
            ],
            "levels": [
                {"name": "MASTER", "tools": ["vDSLR", "6mm", "Canon", "Blackmagic", "DJI"]},
            ],
        },
        {
            "id": "edit",
            "no": "02",
            "title": "편집",
            "paragraphs": [
                "Adobe Premiere Pro와 Final Cut Pro를 모두 사용합니다. Adobe After Effects 운용 능력의 약점을 템플릿과 편집 기술로 보완합니다.",
                "Adobe Premiere Pro는 많은 소스가 투입되어야 하는 콘텐츠에 사용하지만, 안정성이 아직 부족합니다. Final Cut Pro는 루틴화된 콘텐츠에 사용하며 안정성이 좋지만, 템플릿 활용 범위가 좁습니다. Adobe After Effects는 모션 디자인을 직접 할 수는 없지만, 템플릿의 활용이나 장면 합성은 가능합니다.",
                "MOTION은 생소하지만 Adobe After Effects와 유사한 제작 툴로, 모션 작업에도 쓸 수 있고 Final Cut Pro의 템플릿을 만드는 용도로 활용합니다. MOTION으로 영상의 템플릿을 만들면 제작 시간이 최소 2.5배에서 최대 4배까지 줄어드는 것을, 4개의 기획과 총 300여 편의 콘텐츠를 만들며 확인하였습니다.",
            ],
            "levels": [
                {"name": "MASTER", "tools": ["Final Cut Pro", "Adobe Premiere Pro"]},
                {"name": "INTERMEDIATE", "tools": ["MOTION", "Adobe Photoshop"]},
                {"name": "BEGINNER", "tools": ["Adobe After Effects"]},
            ],
        },
        {
            "id": "direct",
            "no": "03",
            "title": "연출",
            "paragraphs": [
                "영상의 기본은 장르와 상관없이 기본기에 있다는 고집이 있습니다.",
                "요즘엔 카메라의 수평 맞추는 방법도 모르는 것 같은데 다짜고짜 카메라를 들고 찍습니다. (기술 용어: Handheld) 많은 콘텐츠 제작자들이 오디오의 지향성만 알아도 수음 퀄리티를 높일 수 있습니다. 햇빛이나 인위적인 빛을 흰 종이나 판으로 반사해 얼굴에만 주어도 디테일이 살아납니다. 모든 편집 프로그램의 기본 단축키는 작업에 용이하지 않습니다. 거의 모든 제작자가 그것을 인지하지 못합니다. 후배들에게 처음 영상을 가르칠 땐 단축키부터 바꿔 줍니다.",
                "이 모든 것에 고집이 생길 수 있었던 것은, 첫 선임 PD님이 영화 출신 PD셨고 첫 직장의 프로젝트가 드라마 형식의 예능이었기 때문입니다. 연출, 촬영, 오디오, 심지어 미술까지 고려해야 했습니다.",
                "당연히 기본기를 알아야 삼위일체로 영상이 만들어졌고, 자연스럽게 모든 기본기가 체득되어 지금의 고집이 되었습니다.",
            ],
            "levels": [
                {"name": "MASTER", "tools": ["타협점 있는 고집"]},
            ],
        },
        {
            "id": "templates",
            "no": "04",
            "title": "전문화된 템플릿 제작",
            "paragraphs": [
                "일반적인 제작 환경은 기획, 촬영과 연출, 편집, 후반 작업(디자인), OUTPUT 순으로 진행됩니다. 매 작업마다 후반 작업이 필요하기 때문에 후반 인력과 시간이 소모됩니다.",
                "기획과 디자인을 템플릿으로 먼저 만든 뒤 촬영과 연출, 편집, OUTPUT으로 진행하면, 기획 단계에서 정한 톤앤매너가 유지되고 후반 작업의 인력과 시간을 아낄 수 있습니다.",
                "실제로 그 방식으로 수백여 편의 콘텐츠를 만들면서 톤앤매너를 일정하게 유지했고, 안정적으로 콘텐츠를 계속 공급할 수 있는 환경을 만들었습니다.",
                "그리고 저의 템플릿은 제가 퇴사한 뒤로도 계속 쓰이며 영상이 만들어지고 있음을 보았습니다.",
            ],
            "levels": [
                {"name": "MASTER", "tools": ["MOTION (Template)"]},
            ],
            "video": {
                "youtube": "g8w7yIkgjjY",
                "heading": "Template",
                "availability": availability("g8w7yIkgjjY"),
                "image": template,
                "caption": "잡스킬 페이지에 붙어 있던 템플릿 예시 영상입니다.",
            },
        },
        {
            "id": "live",
            "no": "05",
            "title": "라이브 스트리밍",
            "paragraphs": [
                "방송의 생방송과 다를 바 없는 라이브를 앞두고, 얕은 준비로 시작하고 싶지 않았습니다.",
                "처음 라이브 프로젝트를 맡았을 때, 앞으로 더 중요해질 라이브 환경을 깊이 있게 시작하고 싶었습니다. 상급자의 동의를 얻어 현업에서 라이브를 운용하시는 감독님들을 직접 컨택해 조언을 받았고, 현장에 나가 배웠습니다. 밤늦게까지 세팅하고 연습하고 복습했습니다.",
                "처음 진행한 라이브에서 환경 구성, 3옵저버, 1MC, 2프로그램 모니터링, 4채널 오디오, 크로마키 합성, 진행, 후편집을 맡아 마쳤습니다.",
                "이후 대회를 세 번 더 열었고, 각각 5회차, 3회차, 1회차도 마쳤습니다.",
            ],
            "levels": [
                {"name": "MASTER", "tools": ["vMIX", "LIVE", "Chromakey", "동시송출"]},
            ],
        },
    ],
    "eras": eras,
    "footerNote": "본 사이트는 개인 포트폴리오이며 상업적 목적이 아닙니다. 사용된 일부 이미지와 글꼴에는 별도의 출처가 있습니다.",
}

out = ROOT / "content" / "site.json"
out.write_text(json.dumps(site, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

videos = 0
images = 0
unknown = 0
for era in eras:
    for g in era["groups"]:
        for it in g["items"]:
            if it["type"] == "youtube":
                videos += 1
                if it["heading"] == "제목을 확인하지 못한 영상":
                    unknown += 1
            else:
                images += 1
print(f"wrote {out} videos={videos} images={images} unknown_titles={unknown}")
