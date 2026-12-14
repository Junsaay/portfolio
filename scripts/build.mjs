import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const site = JSON.parse(await readFile(join(root, "content", "site.json"), "utf8"));
const version = createHash("sha1")
  .update(await readFile(join(root, "src", "site.css")))
  .update(await readFile(join(root, "src", "site.js")))
  .digest("hex")
  .slice(0, 8);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function emph(line, word) {
  if (!word || !line.includes(word)) return esc(line);
  const index = line.indexOf(word);
  return esc(line.slice(0, index)) + `<em>${esc(word)}</em>` + esc(line.slice(index + word.length));
}

const baseScript = `<script>
(function () {
  var path = location.pathname;
  var base = (path === "/portfolio" || path.indexOf("/portfolio/") === 0) ? "/portfolio/" : "/";
  document.write("<base href=\\"" + base + "\\">");
})();
</script>`;

function head({ title, description, path }) {
  const url = site.siteUrl.replace(/\/$/, "");
  const canonical = url + path;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${baseScript}
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(url + "/assets/og.jpg")}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0c0f">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="assets/apple-touch.png">
<link rel="stylesheet" href="assets/fonts/pretendard.css">
<link rel="stylesheet" href="assets/site.css?v=${version}">
</head>`;
}

function nav(current) {
  const item = (href, label) => {
    const here = current === href ? ` aria-current="page"` : "";
    return `<a href="${href}"${here}>${label}</a>`;
  };
  return `<a class="skip" href="#content">본문으로</a>
<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="index.html">김준서<small>Kim Junseo</small></a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-label="메뉴" data-nav-toggle><span></span></button>
    <nav class="nav-links" data-nav-links>
      ${item("index.html#featured", "대표작")}
      ${item("index.html#career", "경력")}
      ${item("works.html", "전체 작업")}
      ${item("about.html", "소개")}
      ${item("index.html#contact", "연락")}
      ${item("resume.html", "이력서")}
    </nav>
  </div>
</header>`;
}

function footer() {
  return `<footer class="site-footer">
  <div class="wrap">
    <div>© ${new Date().getFullYear()} 김준서</div>
    <div>${esc(site.footerNote)}</div>
  </div>
</footer>`;
}

function picture(image, alt, attrs = "") {
  return `<picture>
  <source srcset="${esc(image.webp)}" type="image/webp">
  <img src="${esc(image.fallback)}" alt="${esc(alt)}" width="${image.width || ""}" height="${image.height || ""}" ${attrs}>
</picture>`;
}

function card(era, group, item) {
  const bits = [group.label, item.series, item.heading, item.detail, ...(item.caption || [])].filter(Boolean);
  const caption = (item.caption || []).join(" ");
  const thumb = item.type === "youtube"
    ? `<span class="thumb"><img src="https://i.ytimg.com/vi/${esc(item.youtube)}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/thumb-fallback.svg'"><span class="play" aria-hidden="true"></span>${item.availability === "ok" ? "" : `<span class="badge">현재 재생 불가</span>`}</span>`
    : `<span class="thumb">${picture(item.image, item.alt || item.heading, `loading="lazy" decoding="async"`)}</span>`;
  return `<button class="card" type="button" data-era="${esc(era.id)}" data-group="${esc(group.id)}" data-type="${esc(item.type)}" data-youtube="${esc(item.youtube || "")}" data-availability="${esc(item.availability || "ok")}" data-href="${esc(item.href || "")}" data-heading="${esc(item.heading)}" data-detail="${esc(item.detail || "")}" data-caption="${esc(caption)}" data-q="${esc(bits.join(" "))}">
  ${thumb}
  <span class="card-body">
    <span class="card-kicker">${esc(item.series || group.label)}</span>
    <span class="card-title">${esc(item.heading)}</span>
    ${item.detail ? `<span class="card-detail">${esc(item.detail)}</span>` : ""}
    ${caption ? `<span class="card-caption">${esc(caption)}</span>` : ""}
  </span>
</button>`;
}

const lightbox = `<dialog class="lightbox" id="lightbox" aria-label="영상">
  <div class="lb">
    <div class="lb-bar">
      <div>
        <button class="icon-btn" type="button" data-prev aria-label="이전 작업">←</button>
        <button class="icon-btn" type="button" data-next aria-label="다음 작업">→</button>
      </div>
      <button class="icon-btn" type="button" data-close aria-label="닫기">×</button>
    </div>
    <div class="lb-stage" data-stage></div>
    <div class="lb-copy" data-meta></div>
  </div>
</dialog>`;

function page({ title, description, path, current, body, extra = "" }) {
  return `${head({ title, description, path })}
<body>
${nav(current)}
<main id="content">
${body}
</main>
${footer()}
${lightbox}
${extra}
<script src="assets/site.js?v=${version}"></script>
</body>
</html>
`;
}

function sectionHead(kicker, title, text) {
  return `<div class="section-head">
        <div class="kicker">${esc(kicker)}</div>
        <div>
          <h2>${esc(title)}</h2>
          ${text ? `<p>${esc(text)}</p>` : ""}
        </div>
      </div>`;
}

function findItem(youtube) {
  for (const era of site.eras) {
    for (const group of era.groups) {
      const item = group.items.find((entry) => entry.youtube === youtube);
      if (item) return { era, group, item };
    }
  }
  throw new Error(`featured video not found: ${youtube}`);
}

function contactSection() {
  return `<section class="section" id="contact">
    <div class="wrap">
      ${sectionHead("Contact", "함께 일하기", "메일이 가장 빠릅니다. 이력서는 한 장으로 정리해 두었습니다.")}
      <div class="contact-grid">
        <div class="contact-card">
          <span>E-MAIL</span>
          <strong><a href="mailto:${esc(site.profile.email)}">${esc(site.profile.email)}</a></strong>
          <button class="btn btn-ghost" type="button" data-copy="${esc(site.profile.email)}">메일 주소 복사</button>
        </div>
        <div class="contact-card">
          <span>MOBILE</span>
          <strong><a href="tel:${esc(site.profile.phoneTel)}">${esc(site.profile.phone)}</a></strong>
          <button class="btn btn-ghost" type="button" data-copy="${esc(site.profile.phone)}">번호 복사</button>
        </div>
        <div class="contact-card">
          <span>RESUME</span>
          <strong>한 장 이력서</strong>
          <a class="btn btn-primary" href="resume.html">이력서 열기</a>
        </div>
      </div>
    </div>
  </section>`;
}

function countVideos() {
  return site.eras.reduce((sum, era) => sum + era.groups.reduce((inner, group) => inner + group.items.filter((item) => item.type === "youtube").length, 0), 0);
}
function countItems() {
  return site.eras.reduce((sum, era) => sum + era.groups.reduce((inner, group) => inner + group.items.length, 0), 0);
}

function indexPage() {
  const h = site.home;
  const description = `${h.role}. ${h.lede.join(" ")}`;
  const stats = h.stats.map((s) => `<li><b>${esc(s.value)}</b><span>${esc(s.label)}</span></li>`).join("");
  const pick = (entry) => {
    const { era, group, item } = findItem(entry.id);
    return card(era, group, { ...item, heading: entry.title || item.heading, series: entry.kicker || item.series, detail: entry.detail ?? item.detail, caption: entry.detail ? [] : item.caption });
  };
  const featuredNow = h.featured.current.map(pick).join("");
  const featuredPast = h.featured.past.map(pick).join("");
  const s25 = site.eras.find((era) => era.channel);
  const r = site.resume;
  const career = r.career.map((c) => `<li class="career-row">
      <div class="career-period">${esc(c.period)}</div>
      <div>
        <h3>${esc(c.company)}</h3>
        <p class="career-title">${esc(c.title)}</p>
        <ul>${c.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
      </div>
    </li>`).join("");
  const facts = `<div class="facts">
        <div><span>학력</span>${r.education.map((e) => `<p>${esc(e.school)} ${esc(e.major)} <small>${esc(e.period)}</small></p>`).join("")}</div>
        <div><span>수상</span>${r.awards.map((a) => `<p>${esc(a.name)} <small>${esc(a.year)}</small></p>`).join("")}</div>
        <div><span>자격</span><p>${r.certs.map(esc).join(" · ")}</p></div>
      </div>`;
  const skills = site.skills.map((s) => `<a class="skill-chip" href="about.html#skill-${esc(s.id)}">${esc(s.title)}</a>`).join("");

  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.profile.nameKo,
    alternateName: site.profile.nameEn,
    jobTitle: h.role,
    email: site.profile.email,
    telephone: site.profile.phoneTel,
    url: site.siteUrl,
  };

  const body = `  <section class="wrap hero home-hero" id="top">
    <div>
      <div class="eyebrow">${h.eyebrow.split(" — ").map((part) => `<span>${esc(part)}</span>`).join(`<span class="dash" aria-hidden="true"> — </span>`)}</div>
      <h1>${esc(site.profile.nameKo)}</h1>
      <p class="name-en">${esc(site.profile.nameEn)}</p>
      <p class="role">${esc(h.role)}</p>
      <p class="current"><span>현재</span>${h.current.map(esc).join("<br>")}</p>
      <p class="lede">${h.lede.map(esc).join("<br>")}</p>
      <ul class="stats">${stats}</ul>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#featured">대표작 보기</a>
        <a class="btn btn-ghost" href="resume.html">한 장 이력서</a>
        <a class="btn btn-ghost" href="#contact">연락하기</a>
      </div>
    </div>
    <div class="hero-visual">
      ${picture(site.profile.portrait, "카메라를 들고 서 있는 김준서", `fetchpriority="high"`)}
    </div>
  </section>

  <section class="section" id="featured">
    <div class="wrap">
      ${sectionHead("Now · WATER", "현재 대표작", "워터(WATER) 마케팅팀에서 기획·연출한 콘텐츠입니다. 썸네일을 누르면 바로 재생됩니다.")}
      <div class="grid grid-now">${featuredNow}</div>
      <div class="featured-past">
        ${sectionHead("Before", "이전 대표작", "라인게임즈, 로커스(sellev.), 이투스교육, HanaProduction 시절 작업입니다.")}
        <div class="grid grid-past">${featuredPast}</div>
      </div>
      <div class="featured-actions">
        <a class="btn btn-primary" href="works.html">전체 작업 ${countItems()}개 보기 →</a>
        ${s25 ? `<a class="btn btn-ghost" href="${esc(s25.channel.url)}" target="_blank" rel="noopener">${esc(s25.channel.label)} ↗</a>` : ""}
      </div>
    </div>
  </section>

  <section class="section" id="career">
    <div class="wrap">
      ${sectionHead("Career", "경력", `${r.total}. 최근 순입니다.`)}
      <ol class="career">${career}</ol>
      ${facts}
      <div class="skill-strip">
        <span>다루는 일</span>
        ${skills}
      </div>
      <p class="about-link"><a href="about.html">자기소개, 연보 전체, 일하는 방식 보기 →</a></p>
    </div>
  </section>

  ${contactSection()}`;

  return page({
    title: "김준서 · 콘텐츠 제작 PD 포트폴리오",
    description,
    path: "/",
    current: "index.html",
    body,
    extra: `<script type="application/ld+json">${JSON.stringify(person)}</script>`,
  });
}

function worksPage() {
  const eraButtons = [`<button class="chip" type="button" data-era-filter="all" aria-pressed="true">전체 시기</button>`]
    .concat(site.eras.map((era) => `<button class="chip" type="button" data-era-filter="${esc(era.id)}" aria-pressed="false">${esc(era.label)}</button>`))
    .join("");
  const groupRows = site.eras.map((era) => {
    const chips = [`<button class="chip" type="button" data-group-filter="all" aria-pressed="true">전체</button>`]
      .concat(era.groups.map((group) => `<button class="chip" type="button" data-group-filter="${esc(group.id)}" aria-pressed="false">${esc(group.label)}</button>`))
      .join("");
    return `<div class="chips group-row" data-group-row="${esc(era.id)}" hidden>${chips}</div>`;
  }).join("");
  const eraBlocks = site.eras.slice().reverse().map((era) => {
    const groups = era.groups.map((group) => `<div class="group" data-group-block="${esc(group.id)}"${group.id === "stills" ? ` id="presence"` : ""}>
      <h3>${esc(group.label)}</h3>
      ${group.note ? `<p class="group-note">${esc(group.note)}</p>` : ""}
      <div class="grid${group.layout === "feature" ? " grid-feature" : ""}">${group.items.map((item) => card(era, group, item)).join("")}</div>
    </div>`).join("");
    return `<section class="era" data-era-block="${esc(era.id)}" id="era-${esc(era.id)}">
      <div class="era-head">
        <div class="kicker">${esc(era.kicker)} · ${esc(era.label)}</div>
        <h2>${esc(era.title)}</h2>
        <p class="sub">${esc(era.summary)}</p>
        ${era.channel ? `<a class="btn btn-primary era-channel" href="${esc(era.channel.url)}" target="_blank" rel="noopener">${esc(era.channel.label)} <span aria-hidden="true">→</span></a>` : ""}
      </div>
      ${groups}
    </section>`;
  }).join("");

  const body = `  <section class="section page-top" id="work">
    <div class="wrap">
      ${sectionHead("Works", "전체 작업", `영상 ${countVideos()}편을 포함한 ${countItems()}개 작업입니다. 최근 작업부터 보이고, 시기와 갈래로 좁힐 수 있습니다.`)}
      <noscript><p>영상을 재생하려면 자바스크립트가 필요합니다. 제목과 설명은 이 목록에 있습니다.</p></noscript>
    </div>
    <div class="work-bar">
      <div class="wrap">
        <div class="chips" role="toolbar" aria-label="시기">${eraButtons}</div>
        ${groupRows}
        <div class="work-meta">
          <label>검색 <input class="search" type="search" data-search placeholder="제목, 역할, 프로젝트" aria-label="작업 검색"></label>
          <span data-count></span>
        </div>
        <p data-empty hidden>해당하는 작업이 없습니다. 다른 단어로 찾아 보세요.</p>
      </div>
    </div>
    <div class="wrap">
      ${eraBlocks}
    </div>
  </section>`;

  return page({
    title: "전체 작업 · 김준서 콘텐츠 제작 PD",
    description: "김준서의 작업 전체. 워터(WATER) 채널, 게임, 브랜디드, 뉴미디어, 뮤직비디오, 교육, 홍보 영상.",
    path: "/works.html",
    current: "works.html",
    body,
  });
}

function aboutPage() {
  const essays = site.essays.map((essay, i) => `<article class="principle" id="${esc(essay.id)}">
    <div class="principle-no">${String(i + 1).padStart(2, "0")}</div>
    <h3>${esc(essay.title)}</h3>
    <p class="principle-sum">${esc(essay.summary)}</p>
    <details>
      <summary>전문 읽기</summary>
      ${essay.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
    </details>
  </article>`).join("");

  const skills = site.skills.map((skill) => {
    const tools = skill.levels.map((level) => level.tools.map((tool) => `<span class="tool">${esc(tool)}</span>`).join("")).join("");
    const video = skill.video ? `<div class="skill-video">
      <button type="button" data-type="youtube" data-youtube="${esc(skill.video.youtube)}" data-availability="${esc(skill.video.availability)}" data-heading="${esc(skill.video.heading)}" data-detail="" data-caption="${esc(skill.video.caption)}">
        <span class="thumb">${picture(skill.video.image, "템플릿을 적용한 편집 화면", "")}<span class="play" aria-hidden="true"></span></span>
      </button>
      <p>${esc(skill.video.caption)}</p>
    </div>` : "";
    return `<div class="skill-row" id="skill-${esc(skill.id)}">
      <h3>${esc(skill.title)}</h3>
      <div>
        <p class="skill-sum">${esc(skill.summary)}</p>
        <div class="skill-tools">${tools}</div>
        <details>
          <summary>자세히</summary>
          ${skill.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
          ${video}
        </details>
      </div>
    </div>`;
  }).join("");

  const traits = site.traits.map((line) => `<li>${esc(line)}</li>`).join("");
  const row = (entry) => `<li>
    <div class="year">${esc(entry.year)}</div>
    <div>
      ${entry.mark ? `<div class="mark">${esc(entry.mark)}</div>` : ""}
      ${entry.items.map((item) => `<p>${esc(item)}</p>`).join("")}
    </div>
  </li>`;
  const early = site.timeline.filter((entry) => Number(entry.year) < 2008).slice().reverse().map(row).join("");
  const career = site.timeline.filter((entry) => Number(entry.year) >= 2008).slice().reverse().map(row).join("");

  const body = `  <section class="wrap about-hero page-top" id="about">
    <div class="kicker">About</div>
    <h1>“${esc(site.hero.quote)}”</h1>
    <p class="lede">${esc(site.hero.quoteNote)}</p>
    <div class="hero-actions">
      <button class="btn btn-ghost" type="button" data-type="youtube" data-youtube="${esc(site.profile.introVideo.youtube)}" data-availability="${esc(site.profile.introVideo.availability)}" data-heading="${esc(site.profile.introVideo.heading)}" data-detail="" data-caption="브랜딩 인트로 영상입니다.">▶ Branding Intro</button>
      <a class="btn btn-ghost" href="resume.html">한 장 이력서</a>
    </div>
  </section>

  <section class="section" id="principles">
    <div class="wrap">
      ${sectionHead("Principles", "일하는 방식", "")}
      <div class="principles">${essays}</div>
    </div>
  </section>

  <section class="section" id="skills">
    <div class="wrap">
      ${sectionHead("Jobskill", "다루는 일", "")}
      <div class="skill-rows">${skills}</div>
    </div>
  </section>

  <section class="section" id="person">
    <div class="wrap">
      ${sectionHead("Person", "이런 사람입니다", "")}
      <ul class="keywords">${traits}</ul>
    </div>
  </section>

  <section class="section" id="path">
    <div class="wrap">
      ${sectionHead("Path", "쉬지 않고 달려온 길", "")}
      <div class="chips path-sort" role="group" aria-label="정렬">
        <button class="chip" type="button" data-path-sort="new" aria-pressed="true">최신순</button>
        <button class="chip" type="button" data-path-sort="old" aria-pressed="false">과거순</button>
      </div>
      <div data-path-list>
        <ol class="timeline" data-path-main>${career}</ol>
        <details class="early" data-path-early>
          <summary>그 전, 방송 현장 옆에서 자란 시절 (1993–2007)</summary>
          <ol class="timeline">${early}</ol>
        </details>
      </div>
    </div>
  </section>`;

  return page({
    title: "소개 · 김준서 콘텐츠 제작 PD",
    description: "김준서의 일하는 방식, 다루는 일, 연보.",
    path: "/about.html",
    current: "about.html",
    body,
  });
}

function span(period) {
  const [rawFrom, rawTo] = period.split("–").map((part) => part.trim());
  const now = new Date();
  const parse = (text, end) => {
    const [y, m] = text.split(".").map(Number);
    return { y, m: m || (end ? 12 : 1) };
  };
  const current = /재직|현재/.test(rawTo);
  const a = parse(rawFrom, false);
  const b = current ? { y: now.getFullYear(), m: now.getMonth() + 1 } : parse(rawTo, true);
  const months = (b.y - a.y) * 12 + (b.m - a.m) + 1;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const length = [years ? `${years}년` : "", rest ? `${rest}개월` : ""].filter(Boolean).join(" ");
  return { from: rawFrom, to: current ? "현재" : rawTo, length };
}

function resumePage() {
  const r = site.resume;
  const description = `김준서 이력서. ${r.headline}. 콘텐츠 제작 경력 ${r.total}.`;
  return `${head({ title: "이력서 · 김준서 콘텐츠 제작 PD", description, path: "/resume.html" })}
<body class="resume">
${nav("resume.html")}
<main class="resume-sheet" id="content">
  <div class="kicker">Resume</div>
  <h1>${esc(site.profile.nameKo)}</h1>
  <p class="name-en">${esc(site.profile.nameEn)}</p>
  <p><strong>${esc(r.headline)}</strong><br>${site.home.current.map(esc).join("<br>")}</p>
  <dl class="rs-contact">
    <div><dt>E-mail</dt><dd><a href="mailto:${esc(site.profile.email)}">${esc(site.profile.email)}</a></dd></div>
    <div><dt>Mobile</dt><dd><a href="tel:${esc(site.profile.phoneTel)}">${esc(site.profile.phone)}</a></dd></div>
  </dl>
  <p class="no-print"><button class="btn btn-primary" type="button" onclick="window.print()">인쇄</button> <a class="btn btn-ghost" href="index.html">포트폴리오</a></p>
  <ul class="rs-stats">${site.home.stats.map((s) => `<li><b>${esc(s.value)}</b><span>${esc(s.label)}</span></li>`).join("")}</ul>

  <h2>경력 <small>${esc(r.total)}</small></h2>
  <ol class="rs-list">
    ${r.career.map((c) => {
      const { from, to, length } = span(c.period);
      return `<li class="rs-row${to === "현재" ? " is-now" : ""}">
      <div class="rs-when"><b>${esc(from)} – ${esc(to)}</b><span>${esc(length)}</span></div>
      <div class="rs-what">
        <h3>${esc(c.company)}</h3>
        <p class="rs-role">${esc(c.title)}</p>
        <ul>${c.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
      </div>
    </li>`;
    }).join("")}
  </ol>

  <h2>학력</h2>
  <ol class="rs-list">
    ${r.education.map((e) => `<li class="rs-row"><div class="rs-when"><b>${esc(e.period.replace(" – ", " – "))}</b></div><div class="rs-what"><h3>${esc(e.school)}</h3><p class="rs-role">${esc(e.major)}</p></div></li>`).join("")}
  </ol>

  <h2>수상</h2>
  <ol class="rs-list">
    ${r.awards.map((a) => `<li class="rs-row"><div class="rs-when"><b>${esc(a.year)}</b></div><div class="rs-what"><h3>${esc(a.name)}</h3></div></li>`).join("")}
  </ol>

  <h2>자격 · 도구</h2>
  <div class="rs-tags">
    ${r.certs.map((c) => `<span class="tool is-cert">${esc(c)}</span>`).join("")}
    ${r.tools.map((t) => `<span class="tool">${esc(t)}</span>`).join("")}
  </div>
</main>
${footer()}
<script src="assets/site.js?v=${version}"></script>
</body>
</html>`;
}

function missingPage() {
  const description = "요청한 페이지를 찾지 못했습니다. 김준서 포트폴리오 첫 화면으로 돌아갑니다.";
  return `${head({ title: "페이지를 찾지 못했습니다 · 김준서", description, path: "/404.html" })}
<body>
${nav("")}
<main class="wrap miss" id="content">
  <div class="kicker">404</div>
  <h1>없는 주소입니다.</h1>
  <p class="lede">링크가 오래되었거나 주소가 잘못된 것 같습니다.</p>
  <p><a class="btn btn-primary" href="index.html">포트폴리오로</a></p>
</main>
${footer()}
<script src="assets/site.js?v=${version}"></script>
</body>
</html>`;
}

await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, "assets"), { recursive: true });
await cp(join(root, "assets"), join(dist, "assets"), { recursive: true });
await cp(join(root, "src", "site.css"), join(dist, "assets", "site.css"));
await cp(join(root, "src", "site.js"), join(dist, "assets", "site.js"));
await writeFile(join(dist, "index.html"), indexPage());
await writeFile(join(dist, "resume.html"), resumePage());
await writeFile(join(dist, "works.html"), worksPage());
await writeFile(join(dist, "about.html"), aboutPage());
await writeFile(join(dist, "404.html"), missingPage());
await writeFile(join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${site.siteUrl.replace(/\/$/, "")}/sitemap.xml\n`);
await writeFile(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site.siteUrl.replace(/\/$/, "")}/</loc></url>
  <url><loc>${site.siteUrl.replace(/\/$/, "")}/works.html</loc></url>
  <url><loc>${site.siteUrl.replace(/\/$/, "")}/about.html</loc></url>
  <url><loc>${site.siteUrl.replace(/\/$/, "")}/resume.html</loc></url>
</urlset>
`);
await writeFile(join(dist, ".nojekyll"), "");

const html = await readFile(join(dist, "works.html"), "utf8");
const videos = (html.match(/data-type="youtube"/g) || []).length;
if (!html.includes("김준서") || videos < 100) {
  throw new Error("build output looks incomplete");
}
if (html.includes("cdn.imweb.me")) {
  throw new Error("built site still references imweb");
}
console.log(`built dist · youtube cards ${videos}`);
