import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const site = JSON.parse(await readFile(join(root, "content", "site.json"), "utf8"));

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
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap">
<link rel="stylesheet" href="assets/site.css">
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
      ${item("index.html#about", "소개")}
      ${item("index.html#skills", "기술")}
      ${item("index.html#work", "작업")}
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
  const bits = [group.label, item.heading, item.detail, ...(item.caption || [])].filter(Boolean);
  const caption = (item.caption || []).join(" ");
  const thumb = item.type === "youtube"
    ? `<span class="thumb"><img src="https://i.ytimg.com/vi/${esc(item.youtube)}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/thumb-fallback.svg'"><span class="play" aria-hidden="true"></span>${item.availability === "ok" ? "" : `<span class="badge">현재 재생 불가</span>`}</span>`
    : `<span class="thumb">${picture(item.image, item.alt || item.heading, `loading="lazy" decoding="async"`)}</span>`;
  return `<button class="card" type="button" data-era="${esc(era.id)}" data-group="${esc(group.id)}" data-type="${esc(item.type)}" data-youtube="${esc(item.youtube || "")}" data-availability="${esc(item.availability || "ok")}" data-href="${esc(item.href || "")}" data-heading="${esc(item.heading)}" data-detail="${esc(item.detail || "")}" data-caption="${esc(caption)}" data-q="${esc(bits.join(" "))}">
  ${thumb}
  <span class="card-body">
    <span class="card-kicker">${esc(group.label)}</span>
    <span class="card-title">${esc(item.heading)}</span>
    ${item.detail ? `<span class="card-detail">${esc(item.detail)}</span>` : ""}
    ${caption ? `<span class="card-caption">${esc(caption)}</span>` : ""}
  </span>
</button>`;
}

function indexPage() {
  const description = "14년간 동적인 것을 제작해 온 김준서. 뉴미디어, 뮤직비디오, 교육, 강연, 홍보, 게임, 라이브, 전기차 브랜드 영상을 만듭니다.";
  const videoCount = site.eras.reduce((sum, era) => sum + era.groups.reduce((inner, group) => inner + group.items.filter((item) => item.type === "youtube").length, 0), 0);
  const traits = site.traits.map((line) => `<li>${esc(line)}</li>`).join("");
  const essays = site.essays.map((essay) => `<article class="essay" id="${esc(essay.id)}">
    ${essay.kicker ? `<div class="mini">${esc(essay.kicker)}</div>` : ""}
    <h3>${esc(essay.title)}</h3>
    ${essay.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
  </article>`).join("");
  const timeline = site.timeline.map((entry) => `<li>
    <div class="year">${esc(entry.year)}</div>
    <div>
      ${entry.mark ? `<div class="mark">${esc(entry.mark)}</div>` : ""}
      ${entry.items.map((item) => `<p>${esc(item)}</p>`).join("")}
    </div>
  </li>`).join("");
  const skills = site.skills.map((skill) => {
    const levels = skill.levels.map((level) => `<div class="level"><b>${esc(level.name)}</b>${level.tools.map((tool) => `<span class="tool">${esc(tool)}</span>`).join("")}</div>`).join("");
    const video = skill.video ? `<div class="skill-video">
      <button type="button" data-type="youtube" data-youtube="${esc(skill.video.youtube)}" data-availability="${esc(skill.video.availability)}" data-heading="${esc(skill.video.heading)}" data-detail="" data-caption="${esc(skill.video.caption)}">
        <span class="thumb">${picture(skill.video.image, "템플릿을 적용한 편집 화면", "")}<span class="play" aria-hidden="true"></span></span>
      </button>
      <p>${esc(skill.video.caption)}</p>
    </div>` : "";
    return `<article class="skill" id="skill-${esc(skill.id)}">
      <div><div class="skill-no">${esc(skill.no)}</div><h3>${esc(skill.title)}</h3></div>
      <div>
        ${skill.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
        <div class="levels">${levels}</div>
        ${video}
      </div>
    </article>`;
  }).join("");

  const eraButtons = [`<button class="chip" type="button" data-era-filter="all" aria-pressed="true">전체 시기</button>`]
    .concat(site.eras.map((era) => `<button class="chip" type="button" data-era-filter="${esc(era.id)}" aria-pressed="false">${esc(era.label)}</button>`))
    .join("");
  const groupRows = site.eras.map((era) => {
    const chips = [`<button class="chip" type="button" data-group-filter="all" aria-pressed="true">전체</button>`]
      .concat(era.groups.map((group) => `<button class="chip" type="button" data-group-filter="${esc(group.id)}" aria-pressed="false">${esc(group.label)}</button>`))
      .join("");
    return `<div class="chips group-row" data-group-row="${esc(era.id)}" hidden>${chips}</div>`;
  }).join("");

  const eraBlocks = site.eras.map((era) => {
    const groups = era.groups.map((group) => `<div class="group" data-group-block="${esc(group.id)}"${group.id === "stills" ? ` id="presence"` : ""}>
      <h3>${esc(group.label)}</h3>
      ${group.note ? `<p class="group-note">${esc(group.note)}</p>` : ""}
      <div class="grid">${group.items.map((item) => card(era, group, item)).join("")}</div>
    </div>`).join("");
    return `<section class="era" data-era-block="${esc(era.id)}" id="era-${esc(era.id)}">
      <div class="era-head">
        <div class="kicker">${esc(era.kicker)} · ${esc(era.label)}</div>
        <h2>${esc(era.title)}</h2>
        <p class="sub">${esc(era.summary)}</p>
      </div>
      ${groups}
    </section>`;
  }).join("");

  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.profile.nameKo,
    alternateName: site.profile.nameEn,
    email: site.profile.email,
    telephone: site.profile.phoneTel,
    url: site.siteUrl,
    address: {
      "@type": "PostalAddress",
      streetAddress: "55, Yangcheon-ro 55-gil",
      addressLocality: "Gangseo-gu",
      addressRegion: "Seoul",
      addressCountry: "KR",
    },
  };

  return `${head({ title: "김준서 KIM JUNSEO · 영상 포트폴리오", description, path: "/" })}
<body>
${nav("")}
<main id="content">
  <section class="wrap hero" id="top">
    <div>
      <div class="eyebrow">${esc(site.hero.eyebrow)}</div>
      <p class="name-en">${esc(site.profile.nameEn)}</p>
      <h1>${site.hero.lines.map((line) => emph(line, site.hero.emphasis)).join("<br>")}</h1>
      <p class="quote">“${esc(site.hero.quote).replace(esc("존재"), `<a href="#presence">존재</a>`)}”</p>
      <p class="lede">${esc(site.hero.quoteNote)}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#work">작업 보기</a>
        <button class="btn btn-ghost" type="button" data-type="youtube" data-youtube="${esc(site.profile.introVideo.youtube)}" data-availability="${esc(site.profile.introVideo.availability)}" data-heading="${esc(site.profile.introVideo.heading)}" data-detail="" data-caption="첫 화면 배경으로 걸려 있던 인트로 영상입니다.">Branding Intro</button>
        <a class="btn btn-ghost" href="resume.html">한 장 이력서</a>
      </div>
      <p class="lede">수록 영상 ${videoCount}편. 썸네일을 누르면 그 영상만 재생됩니다.</p>
      <ul class="domains">${site.hero.domains.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
    </div>
    <div class="hero-visual">
      ${picture(site.profile.portrait, "카메라를 들고 서 있는 김준서", `fetchpriority="high"`)}
    </div>
  </section>

  <section class="section" id="about">
    <div class="wrap">
      <div class="section-head">
        <div class="kicker">01 · About</div>
        <div>
          <h2>소개</h2>
          <p>자기소개를 읽기 쉽게 문단으로 나눴습니다.</p>
        </div>
      </div>
      <p>${esc(site.traitsLead)}</p>
      <ul class="traits">${traits}</ul>
      <p class="signoff">${esc(site.traitsEnd)}</p>
      <div class="essays">${essays}</div>
    </div>
  </section>

  <section class="section" id="path">
    <div class="wrap">
      <div class="section-head">
        <div class="kicker">02 · Path</div>
        <div>
          <h2>쉬지 않고 달려온 길</h2>
          <p>연도는 원래 연보에서 같은 줄에 있던 글을 기준으로 맞췄습니다. 연도가 비어 있던 줄은 바로 위 해에 붙였습니다.</p>
        </div>
      </div>
      <ol class="timeline">${timeline}</ol>
    </div>
  </section>

  <section class="section" id="skills">
    <div class="wrap">
      <div class="section-head">
        <div class="kicker">03 · Jobskill</div>
        <div>
          <h2>다루는 일</h2>
          <p>촬영, 편집, 연출, 템플릿, 라이브. 수준 표기는 본인이 적어 둔 그대로입니다.</p>
        </div>
      </div>
      ${skills}
    </div>
  </section>

  <section class="section" id="work">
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
      <div class="section-head">
        <div class="kicker">04 · Work</div>
        <div>
          <h2>작업</h2>
          <p>시기와 갈래로 좁힐 수 있습니다. 제목은 원래 캡션이고, 캡션이 없으면 유튜브에 올라온 제목입니다.</p>
          <noscript><p>영상을 재생하려면 자바스크립트가 필요합니다. 제목과 설명은 이 목록에 있습니다.</p></noscript>
        </div>
      </div>
      ${eraBlocks}
    </div>
  </section>

  <section class="section" id="contact">
    <div class="wrap">
      <div class="section-head">
        <div class="kicker">05 · Contact</div>
        <div>
          <h2>연락</h2>
          <p>원래 사이트 하단에 있던 연락처입니다.</p>
        </div>
      </div>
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
          <span>ADDRESS</span>
          <strong>${esc(site.profile.address)}</strong>
        </div>
        <div class="contact-card">
          <span>RESUME</span>
          <strong>한 장으로 인쇄</strong>
          <a class="btn btn-primary" href="resume.html">이력서 열기</a>
        </div>
      </div>
    </div>
  </section>
</main>
${footer()}
<dialog class="lightbox" id="lightbox" aria-label="영상">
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
</dialog>
<script type="application/ld+json">${JSON.stringify(person)}</script>
<script src="assets/site.js"></script>
</body>
</html>
`;
}

function resumePage() {
  const description = "김준서 한 장 이력서. 14년간 영상과 모션 콘텐츠를 제작해 온 기록.";
  const career = site.timeline.filter((entry) => Number(entry.year) >= 2008);
  return `${head({ title: "김준서 이력서 · KIM JUNSEO", description, path: "/resume.html" })}
<body class="resume">
${nav("resume.html")}
<main class="resume-sheet" id="content">
  <div class="kicker">Resume</div>
  <h1>${esc(site.profile.nameKo)}</h1>
  <p class="name-en">${esc(site.profile.nameEn)}</p>
  <p>14년간 동적인 것을 제작해 왔습니다. 당장 필요한 때에, 꼭 필요한 곳에, 필요한 존재로 쓰이고 싶습니다.</p>
  <div class="row-contact">
    <a href="mailto:${esc(site.profile.email)}">${esc(site.profile.email)}</a>
    <a href="tel:${esc(site.profile.phoneTel)}">${esc(site.profile.phone)}</a>
    <span>${esc(site.profile.address)}</span>
  </div>
  <p class="no-print"><button class="btn btn-primary" type="button" onclick="window.print()">인쇄</button> <a class="btn btn-ghost" href="index.html">포트폴리오</a></p>
  <h2>다루는 일</h2>
  <ul>
    ${site.skills.map((skill) => `<li><strong>${esc(skill.title)}.</strong> ${skill.levels.map((level) => `${esc(level.name)} ${level.tools.map(esc).join(", ")}`).join(" · ")}</li>`).join("")}
  </ul>
  <h2>일의 기록</h2>
  <ul>
    ${career.map((entry) => `<li><strong>${esc(entry.year)}${entry.mark ? " · " + esc(entry.mark) : ""}.</strong> ${entry.items.map(esc).join(" ")}</li>`).join("")}
  </ul>
  <h2>작업에서 확인할 수 있는 것</h2>
  <ul>
    <li>뮤직비디오, 예능·음악 콘텐츠, 서울시 홍보 영상, 교육 영상, 콘테스트 수상작.</li>
    <li>뉴미디어 인터뷰·강연. 템플릿으로 반복 제작을 줄인 채널 운영.</li>
    <li>게임 영상팀 LEAD, 라이브와 e스포츠, 뉴욕 원격 TVC.</li>
    <li>전기차 충전 브랜드의 프로덕트 영상, 오너 인터뷰, 다큐멘터리, 거점 PR.</li>
  </ul>
  <p>성장 과정의 앞부분은 포트폴리오 연보에 있습니다. 숫자는 그곳에 적어 둔 것만 옮겼습니다.</p>
</main>
${footer()}
<script src="assets/site.js"></script>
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
<script src="assets/site.js"></script>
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
await writeFile(join(dist, "404.html"), missingPage());
await writeFile(join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${site.siteUrl.replace(/\/$/, "")}/sitemap.xml\n`);
await writeFile(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site.siteUrl.replace(/\/$/, "")}/</loc></url>
  <url><loc>${site.siteUrl.replace(/\/$/, "")}/resume.html</loc></url>
</urlset>
`);
await writeFile(join(dist, ".nojekyll"), "");

const html = await readFile(join(dist, "index.html"), "utf8");
const videos = (html.match(/data-type="youtube"/g) || []).length;
if (!html.includes("김준서") || videos < 100) {
  throw new Error("build output looks incomplete");
}
if (html.includes("cdn.imweb.me")) {
  throw new Error("built site still references imweb");
}
console.log(`built dist · youtube cards ${videos}`);
