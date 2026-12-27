// 吉川柚希 ポートフォリオの動き。どれも JS が無くても読めるように、見た目の初期状態は CSS 側で持っている。
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── 方眼のマス：画面の幅を --cols 等分して、マスと作品タイルの大きさをそろえる ──
  const sizeGrid = () => {
    const cols = parseInt(getComputedStyle(root).getPropertyValue("--cols"), 10) || 12;
    root.style.setProperty("--g", `${document.body.clientWidth / cols}px`);
  };
  sizeGrid();
  addEventListener("resize", sizeGrid);

  // ── マーカー：ページの一番上のキャッチだけ、開いたときに左から引く ──
  // スクロールのたびに動かすと、何ページも見るうちに繰り返しになって邪魔になる（NN/g「Scroll-Triggered Text Animations Delay Users」）。
  // ほかのマーカーは最初から引いてある（CSS）。
  setTimeout(() => document.querySelectorAll(".hero .mk, .work-hero .mk").forEach((el) => el.classList.add("on")), 200);

  // ── 読んだ量のバー ──
  const bar = document.querySelector(".progress");
  if (bar) {
    const upd = () => {
      const max = root.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    };
    addEventListener("scroll", upd, { passive: true });
    upd();
  }

  // ── いまの場所に印をつける：作品ページの目次と、トップのメニューで同じ仕組みを使う ──
  const spy = (links, onPick) => {
    const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
    const secs = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    if (!secs.length) return;
    const pick = () => {
      const line = innerHeight * 0.35;
      let cur = null;
      secs.forEach((s) => { if (s.getBoundingClientRect().top < line) cur = s; });
      links.forEach((a) => a.removeAttribute("aria-current"));
      if (!cur) return;
      const a = byId.get(cur.id);
      a.setAttribute("aria-current", "true");
      if (onPick) onPick(a);
    };
    addEventListener("scroll", pick, { passive: true });
    pick();
  };
  const tocLinks = [...document.querySelectorAll(".toc a")];
  if (tocLinks.length) {
    spy(tocLinks, (a) => {
      document.querySelectorAll(".sec.is-current").forEach((x) => x.classList.remove("is-current"));
      document.getElementById(a.hash.slice(1))?.classList.add("is-current");
      // スマホの横並びの目次では、印のついた項目を見える位置へ
      const ol = a.closest("ol");
      if (ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: a.offsetLeft - 24, behavior: reduce ? "auto" : "smooth" });
    });
  }
  const navLinks = [...document.querySelectorAll('.site-nav ul a[href^="#"]')];
  if (navLinks.length) spy(navLinks);

  // ── ページの先頭へ：長いページの右下に、文字つきで置く（NN/g「Back-to-Top Button Design Guidelines」） ──
  if (root.scrollHeight > innerHeight * 4) {
    const top = document.createElement("a");
    top.className = "to-top";
    top.href = "#";
    top.innerHTML = '<span class="ico ico-up" aria-hidden="true"></span>ページの先頭へ';
    top.addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); document.querySelector(".site-nav .home")?.focus({ preventScroll: true }); });
    document.body.append(top);
    const show = () => top.classList.toggle("show", scrollY > innerHeight * 1.5);
    addEventListener("scroll", show, { passive: true });
    show();
  }

  // ── YouTube：押したときに初めて読み込む ──
  // サイトに置いた mp4 も、YouTube と同じ見た目にする。押すまで読み込まない
  document.querySelectorAll(".yt[data-src]").forEach((box) => {
    box.style.backgroundImage = `url(${box.dataset.poster})`;
    box.querySelector(".play").addEventListener("click", () => {
      const v = document.createElement("video");
      v.src = box.dataset.src;
      v.poster = box.dataset.poster;
      v.controls = true;
      v.playsInline = true;
      v.setAttribute("aria-label", box.dataset.title || "紹介映像");
      box.replaceChildren(v);
      v.focus();
      v.play().catch(() => {});
    });
  });
  document.querySelectorAll(".yt[data-id]").forEach((box) => {
    const id = box.dataset.id;
    box.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`;
    box.querySelector(".play").addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
      f.title = box.dataset.title || "YouTube";
      f.allow = "autoplay; encrypted-media; picture-in-picture";
      f.allowFullscreen = true;
      box.replaceChildren(f);
    });
  });

  // ── ループ動画：見えているあいだだけ再生し、どの動画にも同じ「一時停止」ボタンを付ける ──
  // 自動で始まり 5 秒を超えて動くものには、止める仕組みが要る（WCAG 2.2 SC 2.2.2）。動きを減らす設定のときは最初から止めておく。
  document.querySelectorAll("video[data-loop]").forEach((v) => {
    const wrap = document.createElement("div");
    wrap.className = "vwrap";
    v.replaceWith(wrap);
    wrap.append(v);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vctl";
    wrap.append(btn);
    let paused = reduce;   // 利用者が止めたら、見えても再生しない
    const label = () => {
      btn.innerHTML = paused
        ? '<span class="ico ico-play" aria-hidden="true"></span>再生'
        : '<span class="ico ico-pause" aria-hidden="true"></span>一時停止';
      btn.setAttribute("aria-label", paused ? "動画を再生" : "動画を一時停止");
    };
    btn.addEventListener("click", () => { paused = !paused; paused ? v.pause() : v.play().catch(() => {}); label(); });
    label();
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !paused) v.play().catch(() => {}); else v.pause();
    }, { threshold: 0.4 }).observe(v);
  });

  // ── トップの作品カード：マウスを乗せると動画を流す（タッチ端末では見えたら流す） ──
  document.querySelectorAll(".work-card .media video").forEach((v) => {
    const media = v.parentElement, card = v.closest(".work-card");
    const play = () => { if (reduce) return; v.play().then(() => media.classList.add("playing")).catch(() => {}); };
    const stop = () => { v.pause(); media.classList.remove("playing"); };
    if (matchMedia("(hover: hover)").matches) {
      card.addEventListener("pointerenter", play);
      card.addEventListener("pointerleave", stop);
      card.addEventListener("focus", play);
      card.addEventListener("blur", stop);
    } else {
      new IntersectionObserver(([en]) => (en.isIntersecting ? play() : stop()), { threshold: 0.7 }).observe(v);
    }
  });

  // ── 写真をクリックで大きく。ページの中の写真を前後に送れる（← → キーでも） ──
  const zoomables = [...document.querySelectorAll("main img.zoomable, .work-hero img.zoomable")];
  if (zoomables.length) {
    const dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", "写真の拡大表示");
    const mkBtn = (cls, label, icon) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = cls; b.setAttribute("aria-label", label);
      if (icon) { const i = document.createElement("span"); i.className = `ico ${icon}`; i.setAttribute("aria-hidden", "true"); b.append(i); }
      else b.textContent = label;
      return b;
    };
    const close = mkBtn("lb-close", "閉じる");
    const prev = mkBtn("lb-nav lb-prev", "前の写真", "ico-left");
    const next = mkBtn("lb-nav lb-next", "次の写真", "ico-right");
    const big = new Image(), cap = document.createElement("p"), count = document.createElement("span");
    count.className = "lb-count";
    dlg.append(close, prev, next, big, cap);
    document.body.append(dlg);
    let idx = 0;
    const show = (i) => {
      idx = (i + zoomables.length) % zoomables.length;
      const img = zoomables[idx];
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      count.textContent = `${idx + 1} / ${zoomables.length}　`;
      cap.replaceChildren(count, document.createTextNode(img.alt));
    };
    prev.addEventListener("click", (e) => { e.stopPropagation(); show(idx - 1); });
    next.addEventListener("click", (e) => { e.stopPropagation(); show(idx + 1); });
    close.addEventListener("click", () => dlg.close());
    big.addEventListener("click", (e) => { e.stopPropagation(); show(idx + 1); });
    dlg.addEventListener("click", () => dlg.close());
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(idx - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(idx + 1); }
    });
    zoomables.forEach((img, i) => {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      const open = () => { show(i); dlg.showModal(); };
      img.addEventListener("click", open);
      img.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }

  // ── メールアドレスをコピー ──
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        const label = btn.querySelector("span:last-child") || btn;
        const t = label.textContent;
        label.textContent = "コピーしました";
        setTimeout(() => (label.textContent = t), 1600);
      } catch { location.href = `mailto:${btn.dataset.copy}`; }
    });
  });
})();
