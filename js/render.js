(function () {
  "use strict";
  const D = window.SITE_DATA;
  const $ = (id) => document.getElementById(id);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Header / identity
  $("navBrand").textContent = D.profile.name;
  (function renderIdentity() {
    const wrap = $("identity");
    const portrait = el("div", "portrait");
    const mono = () => { portrait.textContent = ""; portrait.appendChild(el("span", "portrait__mono", "AK")); };
    const img = new Image();
    img.alt = "Portrait of " + D.profile.name;
    img.onload = () => { portrait.textContent = ""; portrait.appendChild(img); };
    img.onerror = mono;
    mono();
    img.src = D.profile.photo;

    const info = el("div");
    info.appendChild(el("h1", "identity__name", D.profile.name));
    info.appendChild(el("p", "identity__title", D.profile.title));
    const contact = el("div", "contact");
    D.profile.links.forEach((l) => {
      const a = el("a", "", l.label);
      a.href = l.url;
      if (/^https?:/.test(l.url)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      contact.appendChild(a);
    });
    info.appendChild(contact);
    wrap.append(portrait, ...Array.from(info.children));
  })();

  // About Me
  if (D.about && $("aboutBody")) {
    D.about.forEach((para) => $("aboutBody").appendChild(el("p", "", para)));
  }

  // Bold author names
  function authorsNode(text) {
    const p = el("p", "row__authors");
    text.split(/(Aditya V\. Kulkarni\*?)/).forEach((part) => {
      if (!part) return;
      if (/^Aditya V\. Kulkarni\*?$/.test(part)) p.appendChild(el("strong", "", part));
      else p.appendChild(document.createTextNode(part));
    });
    return p;
  }

  // Publications + filters
  let active = D.publicationTypes[0].key;
  function renderPubs() {
    const filters = $("filters");
    filters.textContent = "";
    const tabs = D.publicationTypes.map((t) => ({
      key: t.key,
      label: t.label,
      n: D.publications.filter((p) => p.type === t.key).length
    }));
    tabs.forEach((t) => {
      const b = el("button", "filter" + (t.key === active ? " is-active" : ""));
      b.type = "button"; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", t.key === active);
      b.append(t.label + " (");
      b.appendChild(el("span", "filter__count", String(t.n)));
      b.append(")");
      b.addEventListener("click", () => { active = t.key; renderPubs(); });
      filters.appendChild(b);
    });

    const list = $("pubList");
    list.textContent = "";
    D.publications.filter((p) => p.type === active).forEach((p, idx) => {
      const row = el("article", "row row--anim");
      row.style.setProperty("--i", idx);
      row.appendChild(el("div", "row__year", p.year));
      const body = el("div");
      body.appendChild(authorsNode(p.authors));
      const titleEl = el("p", "row__title");
      if (p.paper) {
        const a = el("a", "row__title-link", p.title);
        a.href = p.paper;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        titleEl.appendChild(a);
      } else {
        titleEl.textContent = p.title;
      }
      body.appendChild(titleEl);
      body.appendChild(el("p", "row__venue", p.venue));
      const chips = el("div", "chips");
      [["paper", "Paper"], ["code", "Code"], ["poster", "Poster"]].forEach(([k, label]) => {
        if (!p[k]) return;
        const a = el("a", "chip", label);
        a.href = p[k]; a.target = "_blank"; a.rel = "noopener noreferrer";
        chips.appendChild(a);
      });
      if (chips.children.length) body.appendChild(chips);
      row.appendChild(body);
      list.appendChild(row);
    });
  }
  renderPubs();

  // Awards
  D.awards.forEach((a) => {
    const row = el("article", "row row--award");
    row.appendChild(el("div", "row__year", a.year));
    row.appendChild(el("p", "row__text", a.text));
    $("awardList").appendChild(row);
  });

  // Experience
  D.experience.forEach((x) => {
    const row = el("article", "row row--exp");
    const left = el("div", "row__dates", x.dates);
    left.appendChild(el("span", "row__loc", x.location));
    const right = el("div");
    right.appendChild(el("h3", "row__role", x.title));
    right.appendChild(el("p", "row__company", x.company));
    if (x.summary) right.appendChild(el("p", "row__summary", x.summary));
    if (x.bullets && x.bullets.length) {
      const ul = el("ul", "bullets");
      x.bullets.forEach((b) => ul.appendChild(el("li", "", b)));
      right.appendChild(ul);
    }
    row.append(left, right);
    $("expList").appendChild(row);
  });

  // Education
  if (D.education && $("eduList")) {
    D.education.forEach((ed) => {
      const row = el("article", "row row--exp");
      const left = el("div", "row__dates", ed.dates);
      left.appendChild(el("span", "row__loc", ed.location));
      const right = el("div");
      right.appendChild(el("h3", "row__role", ed.school));
      right.appendChild(el("p", "row__company", ed.degree));
      row.append(left, right);
      $("eduList").appendChild(row);
    });
  }

  // Fun (borderless diagonal overlapping photography mini-hero + Instagram link)
  if (D.fun) {
    if ($("funIntro") && D.fun.paragraphs) {
      D.fun.paragraphs.forEach((para) => $("funIntro").appendChild(el("p", "", para)));
    }
    if ($("funGallery")) {
      const host = $("funGallery");
      if (D.fun.gallery && D.fun.gallery.length) {
        const items = D.fun.gallery.slice(0, 3);
        const stage = el("div", "photo-stage" + (items.length === 3 ? " photo-stage--3" : ""));
        const posNames = items.length === 3 ? ["left", "mid", "right"] : ["left", "right"];
        items.forEach((item, idx) => {
          const pos = posNames[idx] || "right";
          const layer = el("div", "photo-layer photo-layer--" + pos);
          const fig = el("figure", "photo-slice photo-slice--" + pos);
          const media = el("div", "photo-slice__media");
          const placeholder = () => {
            media.textContent = "";
            fig.classList.add("is-placeholder");
            media.appendChild(el("span", "photo-slice__ph", item.src ? "Add " + item.src : "Photo coming soon"));
          };
          if (item.src) {
            const img = document.createElement("img");
            img.alt = item.alt || item.location || "Photograph";
            img.loading = "lazy";
            img.onerror = placeholder;
            img.src = item.src;
            media.appendChild(img);
          } else {
            placeholder();
          }
          fig.appendChild(media);
          layer.appendChild(fig);
          stage.appendChild(layer);
        });
        host.appendChild(stage);
      }
      if (D.fun.instagram && D.fun.instagram.url) {
        const more = el("div", "photo-hero__more");
        const label = (D.fun.instagram.prompt ? D.fun.instagram.prompt + " — " : "") + (D.fun.instagram.handle || "Instagram") + " \u2197";
        const a = el("a", "photo-hero__link", label);
        a.href = D.fun.instagram.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        more.appendChild(a);
        host.appendChild(more);
      }
    }
  }

  // Active nav highlighting
  const links = Array.from(document.querySelectorAll(".nav__links a"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id));
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll("main section").forEach((s) => io.observe(s));
  }
})();

