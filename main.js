// Behaviour for the invitation. CSS owns every resting position; GSAP only scrubs between
// them while the reader scrolls. Settings (endpoint, KakaoPay links) live in config.js.
(() => {
  const cfg = window.WEDDING || {};
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ── Opening: the folder sheets slide away and the hero print is lifted out ── */
  function opening() {
    const stage = $(".opening .stage");
    if (!stage || !hasGsap) return;
    const hero = $(".print--hero", stage);
    const sheets = [".sheet--front", ".sheet--sky", ".sheet--dusk", ".sheet--kraft"].map((s) => $(s, stage));

    if (reduceMotion) {
      gsap.set([...sheets, ".snap", ".cue", ".cover-meta"], { autoAlpha: 0 });
      gsap.set(hero, { rotation: -2 });
      return;
    }

    // Tucked in the folder, only the print's top quarter shows above the sheets.
    const tuckedY = () => stage.clientHeight * 0.17 - hero.offsetTop - hero.offsetHeight * 0.09;
    const away = () => stage.clientHeight * 1.05;

    gsap.set([".end-title", ".end-info"], { autoAlpha: 0, y: 14 });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: ".opening", start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
    });

    tl.to([".cue", ".cover-meta"], { autoAlpha: 0, duration: 0.08 }, 0);
    // front sheet first and fastest; the deeper sheets follow, each a beat later
    sheets.forEach((sheet, i) => {
      tl.to(sheet, { y: away, rotation: i % 2 ? -1.2 : 1.2, duration: 0.46 - i * 0.02, ease: "power2.in" }, 0.05 + i * 0.05);
    });
    tl.to(".snap", { y: () => -stage.clientHeight * 0.32, x: 40, rotation: 16, autoAlpha: 0, duration: 0.4 }, 0.16)
      .fromTo(hero,
        { x: 22, y: tuckedY, rotation: -6, scale: 0.82 },
        { x: 0, y: 0, rotation: -2, scale: 1, duration: 0.5, ease: "power2.inOut" }, 0.14)
      .to(".end-title", { autoAlpha: 1, y: 0, duration: 0.2, ease: "power2.out" }, 0.6)
      .to(".end-info", { autoAlpha: 1, y: 0, duration: 0.2, ease: "power2.out" }, 0.68)
      .to({}, { duration: 0.12 });
  }

  /* ── The route: one dashed line, drawn exactly as far as the reader has read ── */
  function route() {
    const box = $("[data-route]");
    if (!box) return;
    const svg = $(".route__svg", box);
    const ghost = $(".route__ghost", svg);
    const line = $(".route__line", svg);
    const clip = $(".route__clip", svg);
    const stops = $$(".stop", box);
    let pinYs = [];

    // Pins sit on each print's inner top corner. Between two pins the line runs down the empty
    // gutter beside one print and crosses over in the gap above the next, so it never runs under text.
    function build() {
      const r = box.getBoundingClientRect();
      const w = r.width;
      const pins = stops.map((stop) => {
        const p = $(".stop__pin", stop).getBoundingClientRect();
        return { x: p.left + p.width / 2 - r.left, y: p.top + p.height / 2 - r.top, left: stop.classList.contains("stop--left") };
      });
      pinYs = pins.map((p) => p.y);
      const gutter = 12;
      let d = `M${w / 2} 0C${w / 2} ${pins[0].y * 0.6} ${pins[0].x} ${pins[0].y * 0.4} ${pins[0].x} ${pins[0].y}`;
      for (let i = 0; i < pins.length - 1; i += 1) {
        const a = pins[i];
        const b = pins[i + 1];
        const dy = b.y - a.y;
        const out = a.left ? w - gutter : gutter;
        const into = a.left ? gutter : w - gutter;
        const bend = a.left ? 36 : -36;
        // hug the outer gutter straight away, then cross over late, in the gap above the next print
        d += `C${a.x + bend} ${a.y} ${out} ${a.y + dy * 0.18} ${out} ${a.y + dy * 0.5}`;
        d += `C${out} ${a.y + dy * 0.9} ${into} ${b.y - dy * 0.08} ${b.x} ${b.y}`;
      }
      svg.setAttribute("viewBox", `0 0 ${w} ${r.height}`);
      ghost.setAttribute("d", d);
      line.setAttribute("d", d);
      draw();
    }

    // The line's tip follows a reading line 62% down the screen.
    function draw() {
      const r = box.getBoundingClientRect();
      const tip = reduceMotion ? r.height : Math.max(0, Math.min(r.height, window.innerHeight * 0.62 - r.top));
      clip.setAttribute("height", tip);
      stops.forEach((stop, i) => stop.classList.toggle("is-reached", pinYs[i] <= tip + 1));
    }

    // photos or drawn stamps for the stops; ?story=… in the address previews without editing config.js
    const story = new URLSearchParams(window.location.search).get("story") || cfg.story;
    if (story === "photo" || story === "drawn") box.dataset.story = story;

    if (!reduceMotion) box.classList.add("is-live");
    build();
    if (hasGsap) {
      ScrollTrigger.create({ trigger: box, start: "top bottom", end: "bottom top", onUpdate: draw, onRefresh: build });
    } else {
      window.addEventListener("scroll", draw, { passive: true });
      window.addEventListener("resize", build);
    }
  }

  /* ── Sri Lanka: a drawn night sky (deterministic, so it looks the same for everyone) ── */
  function stars() {
    const sky = $("[data-stars]");
    if (!sky) return;
    let seed = 1601;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const ns = "http://www.w3.org/2000/svg";
    const add = (tag, attrs) => {
      const el = document.createElementNS(ns, tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      sky.appendChild(el);
    };
    for (let i = 0; i < 90; i += 1) {
      // a loose band from lower-left to upper-right, like the Milky Way
      const t = rand();
      const band = i < 50;
      const x = band ? t * 200 : rand() * 200;
      const y = band ? 130 - t * 110 + (rand() - 0.5) * 34 : rand() * 150;
      add("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: (0.25 + rand() * 0.75).toFixed(2), opacity: (0.35 + rand() * 0.65).toFixed(2) });
    }
    [[38, 34, 4.5], [150, 22, 3.5], [118, 70, 5.5], [70, 104, 3]].forEach(([x, y, s]) => {
      const k = s * 0.18;
      add("path", { d: `M${x} ${y - s}Q${x + k} ${y - k} ${x + s} ${y}Q${x + k} ${y + k} ${x} ${y + s}Q${x - k} ${y + k} ${x - s} ${y}Q${x - k} ${y - k} ${x} ${y - s}Z` });
    });
  }

  /* ── The day: January 2027, Sunday first, the 16th marked ── */
  function calendar() {
    const grid = $(".calendar__grid");
    if (!grid) return;
    const cell = (text, cls) => {
      const el = document.createElement("span");
      el.textContent = text;
      if (cls) el.className = cls;
      grid.appendChild(el);
      return el;
    };
    "일월화수목금토".split("").forEach((d) => cell(d, "is-weekday"));
    const first = new Date(Date.UTC(2027, 0, 1)).getUTCDay();
    for (let i = 0; i < first; i += 1) cell("");
    for (let day = 1; day <= 31; day += 1) {
      const el = cell(String(day), day === 16 ? "is-day" : "");
      if (day === 16) {
        el.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 16 16"><path d="M8 1.5Q8.9 7.1 14.5 8Q8.9 8.9 8 14.5Q7.1 8.9 1.5 8Q7.1 7.1 8 1.5Z"/></svg>');
      }
    }

    const out = $("[data-countdown]");
    if (out) {
      // count whole days in Korea time, so the number flips at midnight in Seoul
      const kstDay = (ms) => {
        const d = new Date(ms + 9 * 3600e3);
        return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      };
      const days = Math.round((kstDay(new Date(cfg.date || "2027-01-16T11:00:00+09:00").getTime()) - kstDay(Date.now())) / 864e5);
      if (days > 0) out.innerHTML = `결혼식까지 <strong>${days}일</strong> 남았습니다.`;
      else if (days === 0) out.innerHTML = "<strong>오늘</strong>, 두 사람이 결혼합니다.";
      else out.innerHTML = `두 사람이 부부가 된 지 <strong>${-days}일</strong> 지났습니다.`;
    }

    if (hasGsap && !reduceMotion) {
      // a nod to the coming-soon card: it lands tilted, then settles square
      gsap.fromTo(".calendar", { rotation: -8, y: 36 }, {
        rotation: 0, y: 0, ease: "none",
        scrollTrigger: { trigger: ".calendar", start: "top bottom", end: "center 62%", scrub: 0.6 },
      });
    }
  }

  /* ── Gallery: two columns drifting at different speeds, tap for the lightbox ── */
  const PHOTOS = [
    ["g01", 506, 760, "하얀 스튜디오 벽 앞에 나란히 선 두 사람"],
    ["g02", 506, 760, "하늘색 문틈으로 얼굴을 내민 두 사람"],
    ["g03", 506, 760, "꽃다발을 사이에 두고 마주 보며 웃는 두 사람"],
    ["g04", 506, 760, "노을 진 잔디밭에서 입맞추는 두 사람"],
    ["g05", 506, 760, "드레스 자락을 펼치고 앉은 신부"],
    ["g06", 506, 760, "밤의 다리 위, 붉은 장미를 든 두 사람의 입맞춤"],
    ["g07", 760, 506, "베일을 쓴 신부와 창가에 선 신랑"],
    ["g08", 506, 760, "햇살 아래 두 손으로 만든 하트"],
    ["g09", 506, 760, "청바지 차림으로 벽에 기대 앉은 두 사람"],
    ["g10", 506, 760, "해 질 녘 공원을 걷는 두 사람"],
    ["g11", 506, 760, "창가에 앉아 마주 보는 두 사람, 흑백"],
    ["g12", 506, 760, "꽃다발을 들고 바닥에 앉아 입맞추는 두 사람"],
    ["g13", 506, 760, "노을 아래 잔디밭을 뛰어가는 두 사람"],
    ["g14", 506, 760, "거울 속에 비친 두 사람"],
    ["g15", 760, 506, "꽃다발 너머로 웃는 두 사람"],
    ["g16", 506, 760, "밤의 다리 난간에 나란히 앉은 두 사람"],
    ["g17", 506, 760, "꽃다발을 머리에 인 신랑과 웃는 신부"],
    ["g18", 506, 760, "꽃무늬 커튼 앞 소파에 앉은 두 사람"],
    ["g19", 506, 760, "노을 속에서 신부를 들어 올린 신랑"],
    ["g20", 506, 760, "베일을 늘어뜨린 신부와 신랑, 흑백"],
    ["g21", 506, 760, "노을 진 들판에 선 두 사람"],
    ["g22", 506, 760, "햇빛을 받으며 선 신랑"],
  ];
  const FIRST_SHOWN = 10;

  function gallery() {
    const root = $("[data-gallery]");
    if (!root) return;
    const cols = $$(".gallery__col", root);
    const heights = [0, 0];
    const shots = PHOTOS.map(([id, w, h, alt], i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "shot";
      btn.dataset.index = String(i);
      btn.setAttribute("aria-label", `${alt} 크게 보기`);
      const img = document.createElement("img");
      img.src = `assets/gallery/${id}-s.jpg`;
      img.alt = "";
      img.width = w;
      img.height = h;
      img.loading = "lazy";
      img.decoding = "async";
      btn.appendChild(img);
      if (i >= FIRST_SHOWN) btn.hidden = true;
      // keep the two columns roughly even by height
      const col = heights[0] <= heights[1] ? 0 : 1;
      heights[col] += h / w;
      cols[col].appendChild(btn);
      btn.addEventListener("click", () => lightbox.open(i, btn));
      return btn;
    });

    const more = $("[data-gallery-more]");
    if (more) {
      more.addEventListener("click", () => {
        shots.forEach((s) => { s.hidden = false; });
        more.remove();
        if (hasGsap) ScrollTrigger.refresh();
      });
    }

    if (hasGsap && !reduceMotion) {
      gsap.fromTo(cols[0], { y: 24 }, { y: -24, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.fromTo(cols[1], { y: 64 }, { y: -64, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true } });
    }
  }

  const lightbox = (() => {
    const box = $("[data-lightbox]");
    const img = $(".lightbox__img", box);
    const count = $("[data-lightbox-count]", box);
    const close = $("[data-lightbox-close]", box);
    let index = 0;
    let opener = null;
    let touchX = null;

    function show(i) {
      index = (i + PHOTOS.length) % PHOTOS.length;
      const [id, , , alt] = PHOTOS[index];
      img.src = `assets/gallery/${id}.jpg`;
      img.alt = alt;
      count.textContent = `${index + 1} / ${PHOTOS.length}`;
    }

    function open(i, from) {
      opener = from;
      show(i);
      box.hidden = false;
      document.documentElement.style.overflow = "hidden";
      close.focus();
    }

    function shut() {
      box.hidden = true;
      document.documentElement.style.overflow = "";
      if (opener) opener.focus();
    }

    close.addEventListener("click", shut);
    $$("[data-lightbox-step]", box).forEach((b) => b.addEventListener("click", () => show(index + Number(b.dataset.lightboxStep))));
    box.addEventListener("keydown", (e) => {
      if (e.key === "Escape") shut();
      else if (e.key === "ArrowRight") show(index + 1);
      else if (e.key === "ArrowLeft") show(index - 1);
      else if (e.key === "Tab") {
        // keep focus inside the dialog
        const focusables = $$("button", box);
        const at = focusables.indexOf(document.activeElement);
        const next = (at + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length;
        focusables[next].focus();
        e.preventDefault();
      }
    });
    box.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      touchX = null;
    });
    return { open };
  })();

  /* ── Looping clips play only while on screen, and anyone can stop them ── */
  function loops() {
    const videos = $$("video.loop");
    const play = (v) => {
      if (v.preload === "none") v.preload = "auto";
      const p = v.play();
      if (p) p.catch(() => {});
    };
    const setToggle = (btn, paused) => {
      btn.classList.toggle("is-paused", paused);
      btn.setAttribute("aria-label", paused ? "영상 재생하기" : "영상 멈추기");
    };

    videos.forEach((v) => {
      const btn = $("[data-loop-toggle]", v.parentElement);
      // with reduced motion nothing starts on its own; the button is how you start it
      if (reduceMotion) v.dataset.held = "true";
      setToggle(btn, v.dataset.held === "true");
      btn.addEventListener("click", () => {
        const hold = v.dataset.held !== "true";
        v.dataset.held = String(hold);
        if (hold) v.pause();
        else play(v);
        setToggle(btn, hold);
      });
    });

    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting && target.dataset.held !== "true") play(target);
        else if (!isIntersecting) target.pause();
      });
    }, { threshold: 0.25 });
    videos.forEach((v) => io.observe(v));
  }

  /* ── Copy (its effect is invisible, so it is the one thing that gets a toast) ── */
  const toast = (() => {
    const el = $("[data-toast]");
    let timer = 0;
    return (msg) => {
      el.textContent = msg;
      el.classList.add("is-on");
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove("is-on"), 2200);
    };
  })();

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    }
  }

  function copyButtons() {
    $$("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        toast((await copy(btn.dataset.copy)) ? "주소를 복사했습니다." : "복사하지 못했습니다. 길게 눌러 직접 복사해 주세요.");
      });
    });
    const url = $("[data-copy-url]");
    if (url) {
      url.addEventListener("click", async () => {
        toast((await copy(window.location.href.split("#")[0])) ? "청첩장 주소를 복사했습니다." : "복사하지 못했습니다.");
      });
    }
  }

  // Opens the guest's Toss app on its send screen with this account filled in.
  // Not a scheme Toss documents, so it stays off unless config.js `tossFromAccount` is true.
  function tossFromAccount(account) {
    const [bank, number] = account.split(" ");
    return `supertoss://send?amount=0&bank=${encodeURIComponent(bank)}&accountNo=${number}&origin=qr`;
  }

  function accounts() {
    $$(".account").forEach((row) => {
      const actions = document.createElement("div");
      actions.className = "account__actions";
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "button button--small";
      copyBtn.textContent = "복사";
      copyBtn.setAttribute("aria-label", `${row.querySelector(".account__who").textContent.trim()} 계좌번호 복사`);
      copyBtn.addEventListener("click", async () => {
        toast((await copy(row.dataset.account)) ? "계좌번호를 복사했습니다." : "복사하지 못했습니다. 길게 눌러 직접 복사해 주세요.");
      });
      actions.appendChild(copyBtn);
      const payLink = (href, text) => {
        const link = document.createElement("a");
        link.className = "button button--small";
        link.href = href;
        link.textContent = text;
        if (href.startsWith("http")) {
          link.target = "_blank";
          link.rel = "noopener";
        }
        actions.appendChild(link);
      };
      const kakao = (cfg.kakaoPay || {})[row.dataset.pay];
      if (kakao) payLink(kakao, "카카오페이");
      const toss = (cfg.toss || {})[row.dataset.pay] || (cfg.tossFromAccount ? tossFromAccount(row.dataset.account) : "");
      if (toss) payLink(toss, "토스");
      if (actions.children.length > 1) row.classList.add("account--stacked");
      row.appendChild(actions);
    });
  }

  /* ── RSVP + guestbook: posted to the couple's Google Sheet (see 설정 안내.md) ── */
  async function send(data) {
    if (!cfg.endpoint) throw new Error("no-endpoint");
    const res = await fetch(cfg.endpoint, { method: "POST", body: new URLSearchParams(data) });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || "failed");
    return json;
  }

  function failMessage(err) {
    return err.message === "no-endpoint"
      ? "아직 받을 준비를 하고 있습니다. 조금 뒤에 다시 찾아와 주세요."
      : "보내지 못했습니다. 인터넷 연결을 확인하고 한 번 더 눌러 주세요.";
  }

  function markInvalid(el, bad) {
    if (bad) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  }

  function rsvp() {
    const form = $('[data-form="rsvp"]');
    if (!form) return;
    const status = $("[data-status]", form);
    const more = $("[data-when-attending]", form);
    const count = form.elements.count;
    const countOut = form.elements.countOut;
    const submit = $('button[type="submit"]', form);

    form.addEventListener("change", (e) => {
      if (e.target.name === "attend") more.hidden = e.target.value !== "참석";
      if (e.target.type === "radio") markInvalid(e.target.closest(".choices"), false);
    });

    $$("[data-step]", form).forEach((b) => {
      b.addEventListener("click", () => {
        const n = Math.min(10, Math.max(1, Number(count.value) + Number(b.dataset.step)));
        count.value = String(n);
        countOut.value = String(n);
        $$("[data-step]", form).forEach((s) => { s.disabled = (s.dataset.step === "-1" && n === 1) || (s.dataset.step === "1" && n === 10); });
      });
    });
    $('[data-step="-1"]', form).disabled = true;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const side = form.elements.side.value;
      const name = form.elements.name.value.trim();
      const attend = form.elements.attend.value;
      markInvalid(form.elements.side[0].closest(".choices"), !side);
      markInvalid(form.elements.name, !name);
      markInvalid(form.elements.attend[0].closest(".choices"), !attend);
      // name the first gap in plain words, and put the cursor there
      const gap = !side
        ? ["신랑측인지 신부측인지 골라 주세요.", form.elements.side[0]]
        : !name
          ? ["성함을 적어 주세요.", form.elements.name]
          : !attend
            ? ["참석하시는지 골라 주세요.", form.elements.attend[0]]
            : null;
      if (gap) {
        status.textContent = gap[0];
        gap[1].focus();
        return;
      }
      if (form.elements.website.value) { form.classList.add("is-done"); return; }

      submit.setAttribute("aria-busy", "true");
      submit.disabled = true;
      submit.textContent = "보내는 중…";
      status.textContent = "";
      try {
        await send({
          type: "rsvp", side, name, attend,
          count: attend === "참석" ? count.value : "0",
          meal: attend === "참석" ? (form.elements.meal.value || "미정") : "",
        });
        form.classList.add("is-done");
        status.textContent = attend === "참석"
          ? `${name} 님, 알려 주셔서 감사합니다. 그날 기쁜 마음으로 기다리겠습니다.`
          : `${name} 님, 마음 전해 주셔서 감사합니다.`;
      } catch (err) {
        status.textContent = failMessage(err);
      } finally {
        submit.removeAttribute("aria-busy");
        submit.disabled = false;
        submit.textContent = "참석 의사 보내기";
      }
    });
  }

  const NOTES_SHOWN = 6;

  function noteEl({ name, message, date }) {
    const li = document.createElement("li");
    li.className = "note";
    const msg = document.createElement("p");
    msg.className = "note__message";
    msg.textContent = message;
    const meta = document.createElement("p");
    meta.className = "note__meta";
    const who = document.createElement("span");
    who.textContent = `From ${name}`;
    const when = document.createElement("span");
    when.className = "label";
    when.textContent = date || "";
    meta.append(who, when);
    li.append(msg, meta);
    return li;
  }

  function guestbook() {
    const form = $('[data-form="guestbook"]');
    const list = $("[data-notes]");
    const more = $("[data-notes-more]");
    if (!form || !list) return;
    const status = $("[data-status]", form);
    const submit = $('button[type="submit"]', form);

    const empty = () => {
      if (list.children.length) return;
      const li = document.createElement("li");
      li.className = "notes__empty";
      li.textContent = "첫 번째 축하를 남겨 주세요.";
      const hint = document.createElement("span");
      hint.className = "notes__hint";
      hint.append("남겨 주신 축하 메시지는", document.createElement("br"), "모두가 함께 볼 수 있어요.");
      li.appendChild(hint);
      list.appendChild(li);
    };

    function render(entries) {
      list.textContent = "";
      entries.forEach((entry, i) => {
        const li = noteEl(entry);
        if (i >= NOTES_SHOWN) li.hidden = true;
        list.appendChild(li);
      });
      more.hidden = entries.length <= NOTES_SHOWN;
      empty();
    }

    more.addEventListener("click", () => {
      $$(".note", list).forEach((n) => { n.hidden = false; });
      more.hidden = true;
      if (hasGsap) ScrollTrigger.refresh();
    });

    if (cfg.endpoint) {
      fetch(`${cfg.endpoint}?type=guestbook`)
        .then((r) => r.json())
        .then((json) => render(json.entries || []))
        .catch(() => empty())
        .finally(() => hasGsap && ScrollTrigger.refresh());
    } else {
      empty();
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = form.elements.name.value.trim();
      const message = form.elements.message.value.trim();
      markInvalid(form.elements.name, !name);
      markInvalid(form.elements.message, !message);
      if (!name || !message) {
        status.textContent = !name ? "이름을 적어 주세요." : "남기실 말을 적어 주세요.";
        (!name ? form.elements.name : form.elements.message).focus();
        return;
      }
      if (form.elements.website.value) { form.reset(); return; }

      submit.setAttribute("aria-busy", "true");
      submit.disabled = true;
      submit.textContent = "남기는 중…";
      status.textContent = "";
      try {
        const json = await send({ type: "guestbook", name, message });
        const placeholder = $(".notes__empty", list);
        if (placeholder) placeholder.remove();
        list.prepend(noteEl({ name, message, date: json.date || "" }));
        form.reset();
        status.textContent = "남겨 주셔서 감사합니다.";
        if (hasGsap) ScrollTrigger.refresh();
      } catch (err) {
        status.textContent = failMessage(err);
      } finally {
        submit.removeAttribute("aria-busy");
        submit.disabled = false;
        submit.textContent = "남기기";
      }
    });
  }

  /* ── A few pieces settle in once as they arrive (not every section — the folders already move) ── */
  function reveals() {
    if (!hasGsap || reduceMotion) return;
    $$("[data-reveal]").forEach((el) => {
      gsap.from(el, { y: 28, autoAlpha: 0, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 86%", once: true } });
    });
  }

  opening();
  stars();
  calendar();
  gallery();
  route();
  loops();
  copyButtons();
  accounts();
  rsvp();
  guestbook();
  reveals();

  if (hasGsap) {
    window.addEventListener("load", () => ScrollTrigger.refresh());
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
})();
