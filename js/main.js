/* ==========================================================
   SAYED · cinematic portfolio  –  js/main.js
   Vanilla JS + GSAP + ScrollTrigger (+ ScrollToPlugin for nav clicks).

   1. CAMERA   One fixed portrait (IMAGE 2). Scroll position is mapped to a list of
               camera keyframes (zoom + framing). The portrait is only ever moved
               and scaled UNIFORMLY, so it can never stretch or deform.
   2. HERO     Sticky shot: wide portrait → dolly-in → close-up with three cards.
   3. REVEALS  Content slides in from its own side, scrubbed to scroll, so
               scrolling backwards plays everything in reverse.
   4. NAV      Capsule pill, smooth scrolling, progress bar.

   Layout modes mirror the CSS: "wide" (laptop/desktop) and "stack" (phone/tablet portrait).
   ========================================================== */
(() => {
  'use strict';

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;

  const el = {
    stage: $('#stage'), probe: $('#vh-probe'), frame: $('#frame'), portrait: $('#portrait'),
    bgB: $('.bg-b'), glow: $('.glow'),
    scrimL: $('.scrim-l'), scrimR: $('.scrim-r'), scrimB: $('.scrim-b'),
    hero: $('#home'), copy: $('.hero-copy'), idWrap: $('.id-wrap'), idCard: $('.id-card'),
    cards: $$('.card'), hint: $('.hint'),
    scenes: $$('.scene'),
    nav: $('#nav'), capsule: $('.capsule'), pill: $('.pill'), links: $$('.capsule a'), bar: $('.progress i')
  };

  const wideMQ   = matchMedia('(min-aspect-ratio: 11/10) and (min-width: 900px)');
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const AR = 1024 / 1535;                       // natural width / height of IMAGE 2. Change if you swap the portrait.

  /* Focus points inside the portrait, as fractions of the image */
  const FACE = { px: 0.52, py: 0.17 };
  const FEET = { px: 0.50, py: 1.00 };

  /* =========================================================
     1. CAMERA
     A shot = { h, px, py, fx, fy, sl, sr, sb, dark }
       h        portrait height in viewport-heights (the zoom)
       px, py   point inside the image that the camera looks at
       fx, fy   where that point sits on screen (fractions of the viewport)
       sl/sr/sb left / right / bottom readability scrim (0 to 1)
       dark     how far the background has shifted to the darker red
     ========================================================= */
  const shot = (h, focus, fx, fy, extra) => Object.assign({ h, px: focus.px, py: focus.py, fx, fy, sl: 0, sr: 0, sb: 0, dark: 0 }, extra);

  const SHOTS = {
    wide: {
      hero:     shot(0.94, FEET, 0.55, 1.00),
      close:    shot(2.00, FACE, 0.50, 0.42, { dark: 0.15 }),
      pan:      shot(2.18, FACE, 0.535, 0.43, { dark: 0.25 }),
      about:    [shot(1.25, FACE, 0.73, 0.30, { sl: 1, dark: 0.5 }),  shot(1.36, FACE, 0.745, 0.31, { sl: 1, dark: 0.55 })],
      skills:   [shot(1.55, FACE, 0.26, 0.36, { sr: 1, dark: 0.7 }),  shot(1.68, FACE, 0.25, 0.37, { sr: 1, dark: 0.75 })],
      projects: [shot(1.10, FACE, 0.77, 0.27, { sl: 1, dark: 0.8 }),  shot(1.34, FACE, 0.79, 0.30, { sl: 1, dark: 0.85 })],
      journey:  [shot(1.42, FACE, 0.27, 0.31, { sr: 1, dark: 0.85 }), shot(1.54, FACE, 0.285, 0.33, { sr: 1, dark: 0.85 })],
      contact:  [shot(1.14, FACE, 0.73, 0.27, { sl: 1, dark: 0.7 }),  shot(1.04, FACE, 0.71, 0.25, { sl: 1, dark: 0.6 })]
    },
    stack: {
      hero:     shot(0.58, FEET, 0.40, 1.00),
      close:    shot(1.05, FACE, 0.50, 0.27, { sb: 0.5, dark: 0.15 }),
      pan:      shot(1.12, FACE, 0.53, 0.28, { sb: 0.6, dark: 0.25 }),
      about:    [shot(0.90, FACE, 0.58, 0.20, { sb: 1, dark: 0.5 }),  shot(1.00, FACE, 0.61, 0.21, { sb: 1, dark: 0.55 })],
      skills:   [shot(1.12, FACE, 0.40, 0.23, { sb: 1, dark: 0.7 }),  shot(1.20, FACE, 0.37, 0.24, { sb: 1, dark: 0.75 })],
      projects: [shot(0.88, FACE, 0.60, 0.19, { sb: 1, dark: 0.8 }),  shot(1.04, FACE, 0.63, 0.21, { sb: 1, dark: 0.85 })],
      journey:  [shot(1.10, FACE, 0.41, 0.22, { sb: 1, dark: 0.85 }), shot(1.18, FACE, 0.44, 0.23, { sb: 1, dark: 0.85 })],
      contact:  [shot(0.94, FACE, 0.56, 0.20, { sb: 1, dark: 0.7 }),  shot(0.86, FACE, 0.50, 0.19, { sb: 1, dark: 0.6 })]
    }
  };
  const KEYS = ['h', 'px', 'py', 'fx', 'fy', 'sl', 'sr', 'sb', 'dark'];

  /* Zoom variation while the camera travels from one section to the next.
     One number per move, in page order: About→Skills, Skills→Projects, Projects→Journey, Journey→Contact.
     Above 1 = the camera punches IN as it crosses, below 1 = it pulls OUT. 1 = plain glide. */
  const TRAVEL = {
    wide:  [0.76, 1.30, 0.80, 1.24],
    stack: [1.20, 0.90, 1.24, 0.92]
  };

  let VW = 1, VH = 1, baseH = 1, keyframes = [];
  const cam = Object.assign({}, SHOTS[wideMQ.matches ? 'wide' : 'stack'].hero);   // what is on screen right now
  const intro = { k: 1.1 };                                                       // opening push, settles to 1
  const ease = gsap.parseEase('sine.inOut');

  // On narrow "wide" screens, ease the zoom down so the portrait never crowds the content
  const fitK = () => (wideMQ.matches ? gsap.utils.clamp(0.72, 1, (VW / VH) / 1.5) : 1);

  /* Draw the camera: translate + ONE uniform scale. Width always follows height × AR. */
  function render() {
    const H = cam.h * VH * fitK() * intro.k, W = H * AR;
    const x = cam.fx * VW - cam.px * W;
    let y = cam.fy * VH - cam.py * H;
    if (y + H < VH) y = VH - H;                 // the cropped bottom edge of the photo never floats above the screen edge
    el.portrait.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${(H / baseH).toFixed(5)})`;
    el.glow.style.transform = `translate(${(x + W * 0.5).toFixed(1)}px,${(y + H * 0.3).toFixed(1)}px)`;
    el.scrimL.style.opacity = cam.sl.toFixed(3);
    el.scrimR.style.opacity = cam.sr.toFixed(3);
    el.scrimB.style.opacity = cam.sb.toFixed(3);
    el.bgB.style.opacity = cam.dark.toFixed(3);
  }

  /* Where each shot sits on the scroll axis (re-measured on every refresh/resize) */
  function measure() {
    VW = root.clientWidth;
    VH = el.probe.offsetHeight || window.innerHeight;
    baseH = el.portrait.offsetHeight || VH;
    const mode = wideMQ.matches ? 'wide' : 'stack';
    const S = SHOTS[mode];
    let move = -1;                              // index of the section-to-section move
    const span = el.hero.offsetHeight - VH;     // scroll distance of the sticky hero
    const kf = [
      { y: 0, s: S.hero }, { y: 0.05 * span, s: S.hero },
      { y: 0.42 * span, s: S.close }, { y: 0.86 * span, s: S.pan }
    ];
    el.scenes.forEach((sc) => {
      const pair = S[sc.id]; if (!pair) return;
      const top = sc.offsetTop, bottom = top + sc.offsetHeight;
      const arrive = Math.max(kf[kf.length - 1].y + 1, top - 0.35 * VH);   // framed as the section settles in
      const leave  = Math.max(arrive + 1, bottom - 1.15 * VH);             // slow drift until the next one approaches
      const zoom = move >= 0 ? TRAVEL[mode][move] : 0; move++;
      kf.push({ y: arrive, s: pair[0], zoom }, { y: leave, s: pair[1] });
    });
    keyframes = kf;
  }

  function targetAt(y) {
    const kf = keyframes;
    if (y <= kf[0].y) return kf[0].s;
    for (let i = 1; i < kf.length; i++) {
      if (y <= kf[i].y) {
        const a = kf[i - 1], b = kf[i], raw = (y - a.y) / (b.y - a.y || 1), t = ease(raw);
        const o = {};
        KEYS.forEach((k) => { o[k] = a.s[k] + (b.s[k] - a.s[k]) * t; });
        if (b.zoom && !reduceMQ.matches) {
          // smooth bell: no zoom change at either end, full variation mid-travel
          const bell = Math.pow(Math.sin(Math.PI * raw), 2);
          let h = o.h * (1 + (b.zoom - 1) * bell);
          // a pull-out never goes so far that the photo's cropped bottom edge would show
          if (b.zoom < 1) h = Math.min(o.h, Math.max(h, (1 - o.fy) / ((1 - o.py) * fitK()) * 1.02));
          o.h = h;
        }
        return o;
      }
    }
    return kf[kf.length - 1].s;
  }

  /* Follow the scroll with a little inertia, like a camera operator */
  function follow(immediate) {
    const t = targetAt(window.pageYOffset);
    if (immediate) { gsap.killTweensOf(cam); Object.assign(cam, t); render(); return; }
    gsap.to(cam, Object.assign({ duration: reduceMQ.matches ? 0.2 : 0.9, ease: 'power3.out', overwrite: true, onUpdate: render }, t));
  }

  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => { follow(false); el.bar.style.transform = `scaleX(${self.progress.toFixed(4)})`; },
    onRefresh: () => { measure(); follow(true); }
  });

  /* =========================================================
     2. HERO · sticky shot, scrubbed
     ========================================================= */
  const mm = gsap.matchMedia();
  mm.add({ any: '(min-width: 0px)', wide: wideMQ.media, reduce: reduceMQ.media }, (ctx) => {
    const { wide, reduce } = ctx.conditions;
    const far = () => root.clientWidth * (wide ? 0.42 : 1.05);
    const from = [
      { x: () => -far(), y: 0 },
      { x: () => far(), y: 0 },
      wide ? { x: 0, y: () => window.innerHeight * 0.45 } : { x: () => -far(), y: 0 }
    ];

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el.hero, start: 'top top', end: 'bottom bottom', scrub: reduce ? true : 0.8, invalidateOnRefresh: true }
    });

    // Shot 01 → 02: copy leaves to the left, ID card to the right, while the camera pushes in
    tl.to(el.hint, { autoAlpha: 0, duration: 0.04 }, 0.01)
      .to(el.copy, { x: () => -0.35 * root.clientWidth, autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0.04)
      .to(el.idWrap, { x: () => 0.3 * root.clientWidth, rotation: 8, autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0.05);

    // Shot 03: cards slide in around the close-up, hold, then clear the frame for About
    el.cards.forEach((card, i) => {
      tl.fromTo(card, { x: from[i].x, y: from[i].y, autoAlpha: 0 },
        { x: 0, y: 0, autoAlpha: 1, duration: 0.16, ease: 'power3.out' }, 0.34 + i * 0.05)
        .to(card, { x: from[i].x, y: from[i].y, autoAlpha: 0, duration: 0.13, ease: 'power2.in', immediateRender: false }, 0.8 + i * 0.03);
    });
    tl.set({}, {}, 1);                          // timeline length = full hero scroll

    /* =======================================================
       3. REVEALS · scrubbed, side-aware
       ======================================================= */
    el.scenes.forEach((scene) => {
      
      $$('.title span', scene).forEach((span) => {
        gsap.fromTo(span, { yPercent: reduce ? 0 : 108 }, { yPercent: 0, ease: 'power2.out',
          scrollTrigger: { trigger: span.parentNode, start: 'top 94%', end: 'top 66%', scrub: reduce ? true : 0.7 } });
      });

      $$('[data-rv]', scene).forEach((node, i) => {
        if (reduce) return;
        // wide: slide in from the content's own side · stack: alternate left / right
        // elements arrive in turn from the left, the right and the bottom
        const far = wide ? 130 : 70;
        const fromVars = [
          { x: -far, y: 20, autoAlpha: 0, scale: 0.97, rotation: -1.5 },
          { x: far, y: 20, autoAlpha: 0, scale: 0.97, rotation: 1.5 },
          { x: 0, y: wide ? 110 : 80, autoAlpha: 0, scale: 0.93, rotation: 0 }
        ][i % 3];
        gsap.fromTo(node, fromVars, { x: 0, y: 0, autoAlpha: 1, scale: 1, rotation: 0, ease: 'power3.out',
          scrollTrigger: scene.id === 'contact'
            // last section: finish every reveal by the time the page bottom is reached
            ? { trigger: scene, start: () => `top+=${i * 40} 75%`, end: () => `bottom-=${(6 - i) * 30} bottom`, scrub: 0.7, invalidateOnRefresh: true }
            : { trigger: node, start: 'top 97%', end: 'top 70%', scrub: 0.7 } });
      });
    });
  });

  /* =========================================================
     4. NAVIGATION
     ========================================================= */
  function setActive(id) {
    el.links.forEach((a) => {
      const on = a.dataset.nav === id;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      if (on) movePill(a);
    });
  }
  function movePill(a) {
    el.pill.style.width = a.offsetWidth + 'px';
    el.pill.style.transform = `translateX(${a.offsetLeft}px)`;
    // keep the active link visible when the capsule scrolls on very small phones
    const c = el.capsule, over = a.offsetLeft + a.offsetWidth - c.clientWidth + 8;
    c.scrollLeft = a.offsetLeft < c.scrollLeft ? Math.max(0, a.offsetLeft - 8) : Math.max(c.scrollLeft, over);
  }
  const currentLink = () => $('.capsule a[aria-current="page"]') || el.links[0];

  [el.hero, ...el.scenes].forEach((sec) => {
    ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => { if (self.isActive) setActive(sec.id); } });
  });

  function goTo(id) {
    const sec = document.getElementById(id); if (!sec) return;
    // land where the section's content is framed (stack scenes open with a portrait window)
    const pane = $('.pane', sec);
    let y = 0;
    if (id !== 'home') {
      const top = (pane || sec).getBoundingClientRect().top + window.pageYOffset;
      y = Math.max(0, top - (wideMQ.matches ? 0.16 : 0.24) * window.innerHeight);
    }
    const dist = Math.abs(y - window.pageYOffset);
    gsap.to(window, { scrollTo: { y, autoKill: true }, ease: 'power2.inOut', overwrite: true,
      duration: reduceMQ.matches ? 0 : gsap.utils.clamp(0.8, 2.4, dist / 1800) });
  }
  $$('[data-nav]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); goTo(a.dataset.nav);
    history.replaceState(null, '', '#' + a.dataset.nav);
  }));

  /* =========================================================
     START · no loader: the hero is on screen immediately
     ========================================================= */
  function heroIntro() {
    const r = reduceMQ.matches;
    intro.k = r ? 1 : 1.1;
    render();
    gsap.to(el.frame, { opacity: 1, duration: r ? 0.01 : 0.9, ease: 'power1.out' });
    gsap.to(intro, { k: 1, duration: r ? 0.01 : 1.8, ease: 'power3.out', onUpdate: render });
    if (r) return;
    gsap.from($$('.hero-copy > *'), { y: 36, opacity: 0, duration: 1.0, stagger: 0.09, ease: 'power3.out', delay: 0.15 });
    gsap.from(el.idCard, { y: 50, opacity: 0, duration: 1.1, ease: 'power3.out', delay: 0.45 });
    gsap.from(el.nav, { y: -24, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 0.3 });
    gsap.from(el.hint, { opacity: 0, duration: 0.8, delay: 1.2 });
  }

  measure(); follow(true); movePill(currentLink());
  // hero intro plays once the loader finishes
  if (document.getElementById('loader')) window.addEventListener('loader:done', heroIntro, { once: true });
  else heroIntro();

  // Re-measure once everything that affects layout has arrived
  const refresh = () => { ScrollTrigger.refresh(); movePill(currentLink()); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener('load', () => {
    refresh();
    if (location.hash.length > 1) goTo(location.hash.slice(1));
  });
  [wideMQ, reduceMQ].forEach((mq) => mq.addEventListener && mq.addEventListener('change', refresh));
  window.addEventListener('resize', () => { measure(); follow(true); movePill(currentLink()); });
})();
