// Project article page: project.html?p=<folder>. Data comes from projects.js.
const slug = new URLSearchParams(location.search).get("p");
const pos = Math.max(0, projects.findIndex((p) => p.folder === slug));
const p = projects[pos];
const [bg, ink] = colorWorlds[p.folder] || ["#ffffff", "#000000"];
const src = (file) => `images/${p.folder}/${file}`;
const caption = (file) => (p.captions || {})[file] || "";
const tileLabel = (file) => (p.labels || {})[file] || "";
// Videos (.mp4) play silently on a loop in the gallery, like moving photos; each has a
// matching "-poster.jpg" still that shows while it loads.
const isVideo = (file) => /\.mp4$/i.test(file);
const poster = (file) => src(file.replace(/\.mp4$/i, "-poster.jpg"));

// The page takes on the project's color world (applied with a fade by fade.js).
document.title = `${p.title} — Christian Moy`;

// `pageCover` (optional) is a different cover for this page only, e.g. a wide version of a
// logo; the homepage keeps the 3:4 one in `images`.
document.getElementById("hero-img").src = src(p.pageCover || p.images[0]);
document.getElementById("hero-img").alt = p.title;
document.getElementById("title").textContent = p.title;
document.getElementById("subtitle").textContent = p.tag;

// A title with one very long word (e.g. "TEDxNortheasternLDN") can't wrap, so it
// shrinks just enough to fit its column. Re-checked once fonts load and on resize.
const fitTitle = () => {
  const h = document.getElementById("title");
  h.style.fontSize = "";
  const over = h.scrollWidth / h.clientWidth;
  if (over > 1.01) h.style.fontSize = `${parseFloat(getComputedStyle(h).fontSize) / over * 0.97}px`;
};
fitTitle();
if (document.fonts) document.fonts.ready.then(fitTitle);
addEventListener("resize", fitTitle);

const body = document.getElementById("body");
(descriptions[p.folder] || "").split("\n\n").filter(Boolean).forEach((para) => {
  const el = document.createElement("p");
  el.textContent = para;
  body.appendChild(el);
});

// Optional facts (course, professor, materials), shown as a short list under the write-up.
const details = document.getElementById("details");
(p.details || []).forEach(([term, value]) => {
  const dt = document.createElement("dt");
  const dd = document.createElement("dd");
  dt.textContent = term;
  // A web address becomes a link (e.g. "try it" for a live web project).
  if (/^https?:\/\//.test(value)) {
    const a = document.createElement("a");
    a.href = value;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = value.replace(/^https?:\/\//, "").replace(/\/$/, "") + " ↗";
    dd.appendChild(a);
  } else {
    dd.textContent = value;
  }
  details.append(dt, dd);
});
if (p.details) details.hidden = false;

// Remaining images become the gallery; each opens full-size. A project can split
// them into labeled `sections` (e.g. process vs. the finished piece).
const sections = document.getElementById("sections");
const groups = p.sections || [["process & details", p.images.slice(1)]];
let sideCount = 0;
groups.forEach(([label, files, text, style]) => {
  if (!files.length && !text) return;
  const heading = document.createElement("h2");
  heading.className = "article-label";
  heading.textContent = label;
  // A "side" section puts its words beside its photos (text and photos swap sides from
  // one such section to the next); on narrow screens they stack again.
  const side = style === "side" && text && files.length;
  let textHost = sections;
  let target = sections;
  if (side) {
    const wrap = document.createElement("div");
    wrap.className = sideCount++ % 2 ? "side-by-side flip" : "side-by-side";
    textHost = document.createElement("div");
    textHost.className = "side-text";
    target = document.createElement("div");
    target.className = "side-media";
    wrap.append(heading, textHost, target);
    sections.appendChild(wrap);
  } else {
    sections.appendChild(heading);
  }
  // Optional words for the section (paragraphs split by a blank line, line breaks kept).
  if (text) {
    const body = document.createElement("div");
    body.className = style && !side ? `section-text ${style}` : "section-text";
    text.split("\n\n").forEach((para) => {
      const el = document.createElement("p");
      // Web addresses in section text become links (shown without "https://").
      para.split(/(https?:\/\/[^\s]+[^\s.,;:!?)])/).forEach((part, k) => {
        if (k % 2) {
          const a = document.createElement("a");
          a.href = part;
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent = part.replace(/^https?:\/\//, "").replace(/\/$/, "") + " ↗";
          el.appendChild(a);
        } else if (part) {
          el.appendChild(document.createTextNode(part));
        }
      });
      body.appendChild(el);
    });
    textHost.appendChild(body);
  }
  // Two columns; with an odd count, the last photo sits centered on its own row below.
  // Pairs of cropped photos share the square grid. A pair that includes an uncropped
  // image (a drawing, logo or board, or any photo in a "natural" project) becomes one
  // row of equal height instead, so photos of different shapes still line up.
  const isWhole = (file) => p.fit === "natural" || (p.crop || {})[file] === "whole";
  const paired = files.length % 2 ? files.slice(0, -1) : files;
  const last = files.length % 2 ? files.slice(-1) : [];
  const rows = [];
  for (let k = 0; k < paired.length; k += 2) {
    const pair = paired.slice(k, k + 2);
    const row = pair.some(isWhole);
    const prev = rows[rows.length - 1];
    if (!row && prev && !prev.row) prev.files.push(...pair); // keep square pairs in one grid
    else rows.push({ files: pair, row });
  }
  if (last.length) rows.push({ files: last, single: true });
  // A "line" section puts everything in one equal-height row (e.g. the volleyball reels).
  if (style === "line") rows.splice(0, rows.length, { files, row: true });
  rows.forEach(({ files: group, row, single }) => {
    const natural = row || (single && p.fit === "natural");
    const gallery = document.createElement("div");
    gallery.className = single ? "article-gallery single" : "article-gallery";
    if (natural) gallery.classList.add("natural", single ? "natural-single" : "natural-row");
    if (style === "small") gallery.classList.add("small"); // e.g. phone-shaped reels, kept compact
    if (style === "line") gallery.classList.add("line");
    group.forEach((file) => {
      const i = p.images.indexOf(file);
      // Long videos with sound (`play: { "file.mp4": "click" }`) don't autoplay: they show
      // their poster with player controls and play in place, with sound, when clicked.
      const clickToPlay = isVideo(file) && (p.play || {})[file] === "click";
      const b = document.createElement(clickToPlay ? "div" : "button");
      if (clickToPlay) b.className = "tile";
      const crop = (p.crop || {})[file];
      if (isWhole(file)) b.classList.add("whole");
      const media = clickToPlay
        ? `<video src="${src(file)}" poster="${poster(file)}" controls playsinline preload="none" aria-label="${p.title}, video ${i + 1}"></video>`
        : isVideo(file)
        ? `<video src="${src(file)}" poster="${poster(file)}" muted loop autoplay playsinline preload="metadata" aria-label="${p.title}, video ${i + 1}"></video>`
        : `<img src="${src(file)}" alt="${p.title}, image ${i + 1}" loading="lazy">`;
      b.innerHTML = `${media}${tileLabel(file) ? `<span class="tile-label">${tileLabel(file)}</span>` : ""}${caption(file) ? `<span class="caption">${caption(file)}</span>` : ""}`;
      if (crop && crop !== "whole") b.firstElementChild.style.objectPosition = crop;
      if (natural) {
        // Width in the row is proportional to the photo's shape, so heights match.
        const el = b.firstElementChild;
        const fit = (w, h) => { if (w && h) { b.style.flexGrow = w / h; el.style.aspectRatio = `${w} / ${h}`; } };
        if (clickToPlay) { const img = new Image(); img.onload = () => fit(img.naturalWidth, img.naturalHeight); img.src = poster(file); }
        else if (isVideo(file)) el.addEventListener("loadedmetadata", () => fit(el.videoWidth, el.videoHeight));
        else if (el.complete) fit(el.naturalWidth, el.naturalHeight);
        else el.addEventListener("load", () => fit(el.naturalWidth, el.naturalHeight));
      }
      if (!clickToPlay) b.addEventListener("click", () => openAt(i));
      gallery.appendChild(b);
    });
    target.appendChild(gallery);
  });
});
document.querySelector(".article-hero").addEventListener("click", () => openAt(0));

// Video: a YouTube video shown as its thumbnail with a play button. The player (a
// standard YouTube embed) only loads once someone clicks play. Videos whose owner has
// turned off embedding (`embed: false`) open on YouTube in a new tab instead.
if (p.video && p.video.youtube) {
  const id = p.video.youtube;
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;
  const embed = p.video.embed !== false;
  const heading = document.createElement("h2");
  heading.className = "article-label";
  heading.textContent = p.video.label || "watch";
  const box = document.createElement(embed ? "button" : "a");
  box.className = "yt";
  if (!embed) { box.href = watchUrl; box.target = "_blank"; box.rel = "noopener"; }
  box.setAttribute("aria-label", `${embed ? "Play" : "Watch on YouTube"}: ${p.video.caption || p.title}`);
  box.innerHTML = `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy"><span class="yt-play" aria-hidden="true"></span>`;
  if (embed) box.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    // YouTube needs to know which site embeds the player (else "error 153"), so send the origin.
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1&origin=${encodeURIComponent(location.origin)}`;
    frame.title = p.video.caption || p.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    const holder = document.createElement("div");
    holder.className = "yt";
    holder.appendChild(frame);
    box.replaceWith(holder);
  }, { once: true });
  const caption = document.createElement("p");
  caption.className = "yt-caption";
  caption.innerHTML = `${p.video.caption ? `${p.video.caption.replace(/</g, "&lt;")} · ` : ""}<a href="${watchUrl}" target="_blank" rel="noopener">${embed ? "open on YouTube" : "plays on YouTube"}</a>`;
  const wrap = document.createElement("section");
  wrap.className = "video";
  wrap.append(heading, box, caption);
  sections.appendChild(wrap);
}

// Booklet: a project's original presentation at the end of the page, shown as an open
// book. Each image is a two-page spread; a portrait image (the cover) is a single page
// on the right. Turning flips one page over the spine: the right page going forward,
// the left page going back. Turn with the arrows, by clicking the left or right page,
// with the arrow keys, or by swiping.
if (p.booklet) {
  const files = p.booklet;
  const wrap = document.createElement("section");
  wrap.className = "booklet";
  // A one-line how-to above the book, worded for touch screens or a mouse.
  const touch = matchMedia("(hover: none)").matches;
  const hint = touch
    ? "Tap the right page to turn forward and the left page to go back, or swipe."
    : "Click the right page to turn forward and the left page to go back, or use the arrows below.";
  wrap.innerHTML = `
    <h2 class="article-label">${p.bookletLabel || "the booklet"}</h2>
    <p class="booklet-hint">${hint}</p>
    <div class="booklet-stage" tabindex="0" role="region" aria-label="Booklet: use the arrow keys to turn pages">
      <div class="booklet-half l"></div>
      <div class="booklet-half r"></div>
    </div>
    <div class="booklet-controls">
      <button class="booklet-prev" aria-label="Previous page">&lsaquo;</button>
      <span class="booklet-count"></span>
      <button class="booklet-next" aria-label="Next page">&rsaquo;</button>
    </div>`;
  sections.appendChild(wrap);

  const stage = wrap.querySelector(".booklet-stage");
  const left = wrap.querySelector(".booklet-half.l");
  const right = wrap.querySelector(".booklet-half.r");
  const count = wrap.querySelector(".booklet-count");
  const prevBtn = wrap.querySelector(".booklet-prev");
  const nextBtn = wrap.querySelector(".booklet-next");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const single = files.map(() => false);
  let at = 0;
  let busy = false;

  // Paint one side of a spread onto an element (empty for the blank side of a single page).
  const paint = (el, i, side) => {
    const blank = single[i] && side === "l";
    el.classList.toggle("filled", !blank);
    el.style.backgroundImage = blank ? "" : `url("${src(files[i])}")`;
    el.style.backgroundSize = single[i] ? "100% 100%" : "200% 100%";
    el.style.backgroundPosition = side === "l" ? "left center" : "right center";
  };
  const show = (i) => { paint(left, i, "l"); paint(right, i, "r"); };
  const status = () => {
    count.textContent = `${at + 1} / ${files.length}`;
    prevBtn.disabled = at === 0;
    nextBtn.disabled = at === files.length - 1;
  };

  const turn = (dir) => {
    const to = at + dir;
    if (busy || to < 0 || to >= files.length) return;
    const from = at;
    at = to;
    status();
    if (still) { show(to); return; }
    busy = true;
    // The page that turns: front shows where we are, back shows where we land.
    const leaf = document.createElement("div");
    leaf.className = `booklet-leaf ${dir > 0 ? "forward" : "back"}`;
    leaf.innerHTML = `<div class="front"></div><div class="back"></div>`;
    if (dir > 0) {
      paint(leaf.firstChild, from, "r");
      paint(leaf.lastChild, to, "l");
      paint(right, to, "r"); // revealed under the turning page
    } else {
      paint(leaf.firstChild, from, "l");
      paint(leaf.lastChild, to, "r");
      paint(left, to, "l");
    }
    stage.appendChild(leaf);
    leaf.addEventListener("animationend", () => { show(to); leaf.remove(); busy = false; }, { once: true });
  };

  prevBtn.addEventListener("click", () => turn(-1));
  nextBtn.addEventListener("click", () => turn(1));
  stage.addEventListener("click", (e) => {
    const r = stage.getBoundingClientRect();
    turn(e.clientX - r.left < r.width / 2 ? -1 : 1);
  });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); turn(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); turn(-1); }
  });
  let touchX = null;
  stage.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) turn(dx < 0 ? 1 : -1);
    touchX = null;
  });

  // Load every page up front (they're small) to learn which are single pages, and give
  // the open book the shape of this journal's spreads.
  const sizes = [];
  Promise.all(files.map((f, i) => new Promise((done) => {
    const img = new Image();
    img.onload = () => { single[i] = img.naturalWidth < img.naturalHeight; sizes[i] = [img.naturalWidth, img.naturalHeight]; done(); };
    img.onerror = done;
    img.src = src(f);
  }))).then(() => {
    const spread = sizes.find((s, i) => s && !single[i]);
    if (spread) stage.style.aspectRatio = `${spread[0]} / ${spread[1]}`;
    show(at);
    status();
  });
  status();
}

// Previous / next project links.
const prev = projects[(pos - 1 + projects.length) % projects.length];
const next = projects[(pos + 1) % projects.length];
const prevLink = document.getElementById("prev-link");
const nextLink = document.getElementById("next-link");
prevLink.href = `project.html?p=${prev.folder}`;
prevLink.innerHTML = `<span>previous</span>${prev.title}`;
nextLink.href = `project.html?p=${next.folder}`;
nextLink.innerHTML = `<span>next</span>${next.title}`;

// Lightbox
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const lbVideo = document.getElementById("lb-video");
const lbCount = document.getElementById("lb-count");
const lbCaption = document.getElementById("lb-caption");
lightbox.style.setProperty("--lb-bg", bg);
lightbox.style.setProperty("--lb-ink", ink);
let index = 0;

function openAt(i) {
  index = i;
  show();
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
}

function close() {
  lightbox.hidden = true;
  lbVideo.pause();
  document.body.style.overflow = "";
}

function show() {
  const file = index === 0 && p.pageCover ? p.pageCover : p.images[index];
  const video = isVideo(file);
  lbImg.hidden = video;
  lbVideo.hidden = !video;
  if (video) {
    lbVideo.poster = poster(file);
    lbVideo.src = src(file);
    lbVideo.play().catch(() => {});
  } else {
    lbVideo.pause();
    lbVideo.removeAttribute("src");
    lbImg.src = src(file);
    lbImg.alt = `${p.title}, image ${index + 1}`;
  }
  lbCount.textContent = `${index + 1} / ${p.images.length}`;
  lbCaption.textContent = tileLabel(p.images[index]) || caption(p.images[index]);
}

function step(n) {
  index = (index + n + p.images.length) % p.images.length;
  show();
}

lightbox.querySelector(".lb-close").addEventListener("click", close);
lightbox.querySelector(".lb-prev").addEventListener("click", () => step(-1));
lightbox.querySelector(".lb-next").addEventListener("click", () => step(1));
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) close(); });

document.addEventListener("keydown", (e) => {
  if (lightbox.hidden) return;
  if (e.key === "Escape") close();
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
});

