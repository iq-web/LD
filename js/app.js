/* app.js — CAFFEE DOiT V5 · i18n, theme, intro, smooth scroll, section choreography, journey, roastery, gallery, visit.
   Needs vendor.js (GSAP + ScrollTrigger + Lenis) and data.js. The menu & cart live in menu.js (React + Motion); the 3D tin in tin.js (three.js). */
(function () {
  'use strict';
  var D = window.DOIT, EN = D.en, root = document.documentElement;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lang = root.lang === 'en' ? 'en' : 'ar';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var isRTL = function () { return root.dir === 'rtl'; };
  var mobile = function () { return innerWidth <= 900; };
  function emit(name, detail) { window.dispatchEvent(new CustomEvent(name, { detail: detail })); }

  /* ───────── i18n ───────── */
  function tr(s) { return lang === 'ar' ? s : (EN[s] || EN[s.trim()] || s); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function split(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span class="w">' + esc(w) + '</span>'; }).join(' ');
    return $$('.w', el);
  }
  function applyI18n() {
    $$('[data-t]').forEach(function (el) {
      if (el.dataset.ar == null) el.dataset.ar = el.textContent.trim();
      el.textContent = tr(el.dataset.ar);
      if (el.hasAttribute('data-split')) {
        var ws = split(el);
        if (el.dataset.shown) gsap.set(ws, { opacity: 1, yPercent: 0, rotationX: 0, filter: 'none' });
        else gsap.set(ws, { opacity: 0, yPercent: 80, rotationX: -75, transformPerspective: 900, transformOrigin: '50% 100%', filter: 'blur(10px)' });
      }
    });
    $$('[data-t-attr]').forEach(function (el) {
      el.getAttribute('data-t-attr').split(',').forEach(function (a) {
        var key = 'ar' + a.replace(/[^a-z]/gi, '');
        if (el.dataset[key] == null) el.dataset[key] = el.getAttribute(a) || '';
        el.setAttribute(a, tr(el.dataset[key]));
      });
    });
    $('#langTxt').textContent = lang === 'ar' ? 'EN' : 'ع';
    document.title = lang === 'ar' ? 'CAFFEE DOiT — قهوة مختصة · بغداد' : 'CAFFEE DOiT — Specialty coffee · Baghdad';
  }

  /* ───────── smooth scroll ───────── */
  var lenis = null;
  function initScroll() {
    if (!reduce && window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.075, wheelMultiplier: 0.95, smoothWheel: true, syncTouch: false });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
    window.addEventListener('doit:lock', function (e) {
      if (!lenis) { document.body.style.overflow = e.detail ? 'hidden' : ''; return; }
      e.detail ? lenis.stop() : lenis.start();
    });
  }
  function scrollToY(y, dur) {
    if (lenis) lenis.scrollTo(y, { duration: dur || 1.6, easing: function (t) { return t < .5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2; } });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  function bindLinks() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      if (!id) { e.preventDefault(); return; }
      var t = document.getElementById(id);
      if (!t) return;
      e.preventDefault();
      var y = id === 'top' ? 0 : t.getBoundingClientRect().top + scrollY;
      if (id === 'menu') y -= 0;
      scrollToY(y);
    });
  }

  /* ───────── intro ───────── */
  function loaded() {
    var img = $('.hero__frame img');
    var imgP = img.complete ? Promise.resolve() : new Promise(function (r) { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); });
    var fontP = document.fonts ? document.fonts.ready : Promise.resolve();
    return Promise.race([Promise.all([imgP, fontP]), new Promise(function (r) { setTimeout(r, 5000); })]);
  }
  function runIntro() {
    var intro = $('#intro');
    if (reduce) { intro.remove(); heroIn(true); return; }
    if (lenis) lenis.stop();
    window.scrollTo(0, 0);
    var ready = false; loaded().then(function () { ready = true; });
    var tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
    tl.to('.intro__bar i', { scaleX: .85, duration: 2.1, ease: 'power1.inOut' }, 0)
      .fromTo('.intro__mark', { scale: .86, opacity: 0 }, { scale: 1, opacity: 1, duration: 1, ease: 'expo.out' }, 0)
      .to('.intro__ring', { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, .1)
      .to('.mk-leaf path', { strokeDashoffset: 0, duration: .9, stagger: .14 }, .15)
      .to('.mk-cup path', { strokeDashoffset: 0, duration: .8, stagger: .05 }, .4)
      .to('.mk-leaf path, .mk-cup path', { fillOpacity: 1, strokeOpacity: 0, duration: .7, ease: 'power2.out' }, 1.0)
      .fromTo('.intro__svg .mk-l', { y: 120, opacity: 0 }, { y: 0, opacity: 1, duration: .8, stagger: .08, ease: 'expo.out' }, 1.05)
      .set('.mk-word path', { fillOpacity: 1, strokeOpacity: 0 }, 1.05)
      .to('.intro__brand span', { y: 0, duration: .9, stagger: .035, ease: 'expo.out' }, 1.2)
      .to('.intro__sub', { opacity: 1, duration: .8, ease: 'power2.out' }, 1.45)
      .to('.intro__sheen', { x: '120%', duration: 1.1, ease: 'power2.inOut' }, 1.6)
      .addLabel('exit', 2.45)
      .add(function () {
        if (ready) return;
        tl.pause();
        loaded().then(function () { tl.resume(); });
      }, 'exit-=.01')
      .to('.intro__bar i', { scaleX: 1, duration: .3, ease: 'power2.out' }, 'exit')
      .to('.intro__center', { scale: .92, opacity: 0, filter: 'blur(8px)', duration: .55, ease: 'power3.in' }, 'exit+=.15')
      .to('.intro__panel--a', { yPercent: -101, duration: 1.15, ease: 'expo.inOut' }, 'exit+=.45')
      .to('.intro__panel--b', { yPercent: 101, duration: 1.15, ease: 'expo.inOut' }, 'exit+=.45')
      .add(function () { heroIn(); }, 'exit+=.7')
      .add(function () { intro.remove(); if (lenis) lenis.start(); ST.refresh(); });
  }

  /* ───────── hero ───────── */
  function heroIn(instant) {
    var words = $$('.hero__title .w');
    $$('.hero__title [data-split]').forEach(function (el) { el.dataset.shown = 1; });
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (instant) { gsap.set(words, { opacity: 1, yPercent: 0, rotationX: 0, filter: 'none' }); return; }
    tl.from('.hero__eyebrow', { y: 24, opacity: 0, duration: 1.1 }, 0)
      .to(words, { opacity: 1, yPercent: 0, rotationX: 0, filter: 'blur(0px)', duration: 1.6, stagger: .08 }, .05)
      .from('.hero__lead', { y: 30, opacity: 0, filter: 'blur(8px)', duration: 1.3 }, .3)
      .from('.hero__actions > *', { y: 26, opacity: 0, duration: 1.2, stagger: .08 }, .42)
      .from('#heroFrame', { y: 120, scale: .9, opacity: 0, duration: 1.8 }, .2)
      .from('.hero__stage .chip', { y: 60, scale: .7, opacity: 0, filter: 'blur(10px)', duration: 1.4, stagger: .12 }, .7)
      .from('.hero__scroll', { opacity: 0, duration: 1 }, 1.1);
  }
  function fitHero() {
    var stage = $('.hero__stage'), copy = $('.hero__copy'), frame = $('#heroFrame');
    var top = copy.offsetTop + copy.offsetHeight + (mobile() ? 26 : 36);
    var avail = innerHeight - top;
    var fh = Math.round(Math.max(innerHeight * (mobile() ? .34 : .4), Math.min(avail - innerHeight * .04, mobile() ? 520 : 480)));
    var fb = Math.round(Math.min(innerHeight * .04, avail - fh));
    var fw = mobile() ? innerWidth * .9 : Math.min(innerWidth * .78, 1080);
    stage.style.setProperty('--fh', fh + 'px'); stage.style.setProperty('--fw', fw + 'px'); stage.style.setProperty('--fb', fb + 'px');
    gsap.set(frame, { clearProps: 'width,height,marginBottom,borderRadius' });
  }
  function initHero() {
    var frame = $('#heroFrame');
    fitHero();
    ST.addEventListener('refreshInit', fitHero);
    var tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 1.1, invalidateOnRefresh: true } });
    tl.to('.hero__copy', { y: -90, opacity: 0, scale: .96, ease: 'none', duration: .45 }, 0)
      .to('.hero__scroll', { opacity: 0, duration: .1 }, 0)
      .to('.hero__stage .chip', { y: -140, opacity: 0, ease: 'none', duration: .4, stagger: .04 }, 0)
      .to(frame, { width: '100vw', height: '100vh', marginBottom: 0, borderRadius: 0, ease: 'power2.inOut', duration: .62 }, 0)
      .to('.hero__frame img', { scale: 1, ease: 'none', duration: .62 }, 0)
      .to('.hero__shade', { opacity: 1, duration: .3 }, .45)
      .fromTo('.hero__cap', { y: 40, opacity: 0, filter: 'blur(10px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .3, ease: 'power2.out' }, .58)
      .to({}, { duration: .12 });
    /* pointer parallax on glass chips (uses `translate`, independent from GSAP transforms) */
    if (matchMedia('(pointer:fine)').matches) {
      var chips = $$('.hero__stage .chip');
      var mx = 0, my = 0, cx = 0, cy = 0;
      addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
      gsap.ticker.add(function () {
        cx += (mx - cx) * .06; cy += (my - cy) * .06;
        chips.forEach(function (c) { var d = +c.dataset.depth || 20; c.style.translate = (cx * d * -1.4).toFixed(2) + 'px ' + (cy * d * -1.4).toFixed(2) + 'px'; });
      });
    }
  }

  /* ───────── section cover transitions ───────── */
  function initCovers() {
    var secs = $$('main > .sec').concat([$('.footer')]);
    secs.forEach(function (cur, i) {
      if (!i || !cur.classList.contains('sec--cover')) return;
      var prev = secs[i - 1];
      var veil = document.createElement('i'); veil.className = 'sec__veil'; prev.appendChild(veil);
      var tl = gsap.timeline({ scrollTrigger: { trigger: cur, start: 'top bottom', end: 'top top', scrub: true } });
      tl.fromTo(veil, { opacity: 0 }, { opacity: .55, ease: 'none', immediateRender: false }, 0);
      /* sections holding a pinned element must never get a transform (it would break position:fixed) */
      if (!prev.matches('.journey, .roast')) {
        tl.fromTo(prev, { y: 0, scale: 1 }, { y: function () { return innerHeight * .42; }, scale: .93, transformOrigin: '50% 100%', ease: 'none', immediateRender: false,
          onComplete: null }, 0);
        tl.eventCallback('onUpdate', function () { if (tl.progress() === 0) gsap.set(prev, { clearProps: 'transform' }); });
      }
    });
  }

  /* ───────── reveals, counters ───────── */
  function revealSplit(el) {
    if (el.dataset.shown) return;
    el.dataset.shown = 1;
    gsap.to($$('.w', el), { opacity: 1, yPercent: 0, rotationX: 0, filter: 'blur(0px)', duration: 1.5, stagger: .07, ease: 'expo.out' });
  }
  function initReveals() {
    $$('[data-split]').forEach(function (el) {
      if (el.closest('.hero')) return;
      ST.create({ trigger: el, start: 'top 88%', once: true, onEnter: function () { revealSplit(el); } });
    });
    $$('[data-r]').forEach(function (el) {
      gsap.fromTo(el, { y: 36, opacity: 0, filter: 'blur(8px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    $$('[data-stagger]').forEach(function (box) {
      gsap.fromTo(box.children, { y: 60, opacity: 0, scale: .96, filter: 'blur(10px)' }, {
        y: 0, opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.4, stagger: .1, ease: 'expo.out',
        scrollTrigger: { trigger: box, start: 'top 86%', once: true },
        onComplete: function () { gsap.set(box.children, { clearProps: 'transform,filter' }); }
      });
    });
    $$('[data-count]').forEach(function (el) {
      var to = +el.dataset.count, suf = el.dataset.suffix || '', o = { v: 0 };
      ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () {
        gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v).toLocaleString('en-US') + suf; } });
      } });
    });
    var curve = $('.bcard--b');
    if (curve) ST.create({ trigger: curve, start: 'top 80%', once: true, onEnter: function () { curve.classList.add('is-in'); } });
    /* footer giant letters */
    gsap.fromTo('.footer__giant span', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: .08, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top 85%', end: 'bottom bottom', scrub: 1 } });
    /* scroll progress */
    gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
  }

  /* story: Apple-style word scrub */
  var storyST = null;
  function initStory() {
    if (storyST) storyST.kill();
    var el = $('#storyText span');
    var ws = split(el);
    storyST = gsap.to(ws, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '#storyText', start: 'top 80%', end: 'bottom 45%', scrub: .6 } }).scrollTrigger;
  }

  /* ───────── nav active state ───────── */
  function setActive(key) {
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === key); });
    var pill = $('.nav__pill'), on = $('.nav__links a.on');
    if (!pill) return;
    if (!on) { pill.style.opacity = 0; return; }
    var box = on.parentNode.getBoundingClientRect(), r = on.getBoundingClientRect();
    pill.style.opacity = 1; pill.style.width = r.width + 'px'; pill.style.transform = 'translateX(' + (r.left - box.left) + 'px)';
  }
  var activeKey = 'top';
  function initNav() {
    var map = { details: 'cup' };
    $$('[data-sec]').forEach(function (sec) {
      ST.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: function (s) { if (s.isActive) { activeKey = map[sec.dataset.sec] || sec.dataset.sec; setActive(activeKey); } } });
    });
    addEventListener('resize', function () { setActive(activeKey); });
  }

  /* ───────── journey (horizontal, pinned) ───────── */
  var jST = null;
  function initJourney() {
    var track = $('#jTrack'), panels = $$('.jp', track), n = panels.length;
    var imgs = panels.map(function (p) { return $('img', p); });
    var tabs = $$('.jtabs__list button'), num = $('#jNum'), bar = $('#jBar'), last = -1;
    function dist() { return Math.max(0, track.scrollWidth - track.clientWidth); }
    var tween = gsap.to(track, { x: function () { return (isRTL() ? 1 : -1) * dist(); }, ease: 'none' });
    jST = ST.create({
      trigger: '.journey', start: 'top top', end: function () { return '+=' + Math.max(innerHeight, dist() * 1.15); },
      pin: '.journey__pin', scrub: 1.2, animation: tween, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: function (self) {
        var p = self.progress, f = p * (n - 1), idx = Math.round(f);
        bar.style.transform = 'scaleX(' + p + ')';
        imgs.forEach(function (im, i) { im.style.transform = 'translateX(' + ((i - f) * (isRTL() ? -7 : 7)).toFixed(2) + '%)'; });
        if (idx !== last) {
          last = idx;
          num.textContent = String(idx + 1).padStart(2, '0');
          tabs.forEach(function (t, i) { t.classList.toggle('on', i === idx); });
        }
      }
    });
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { scrollToY(jST.start + (jST.end - jST.start) * (i / (n - 1)) + 1, 1.4); });
    });
    /* gentle snap to the nearest chapter once scrolling settles (done with Lenis, not ScrollTrigger.snap, so they never fight) */
    if (lenis) {
      var timer = null, snapping = false;
      lenis.on('scroll', function () {
        if (snapping) return;
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (!jST.isActive) return;
          var p = jST.progress, k = Math.round(p * (n - 1)) / (n - 1);
          if (Math.abs(p - k) < .004) return;
          snapping = true;
          lenis.scrollTo(jST.start + (jST.end - jST.start) * k, { duration: .9, easing: function (t) { return 1 - Math.pow(1 - t, 3); }, onComplete: function () { snapping = false; } });
          setTimeout(function () { snapping = false; }, 1100);
        }, 220);
      });
    }
  }

  /* ───────── roastery (3D tin) ───────── */
  function initRoastery() {
    var steps = $$('#rSteps li'), line = $('#rLine'), tinEl = $('#tin'), api = null, lastStep = -1;
    function boot() {
      if (api || !window.DOIT_TIN) return;
      try { api = window.DOIT_TIN.mount($('#tinCanvas'), tinEl); } catch (e) { api = null; }
      if (!api) document.body.classList.add('no-webgl');
    }
    ST.create({ trigger: '.roast', start: 'top 180%', once: true, onEnter: boot });
    setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(boot, { timeout: 2000 }); else boot(); }, 3200);
    ST.create({
      trigger: '.roast', start: 'top top', end: '+=300%', pin: '.roast__pin', scrub: 1.4, anticipatePin: 1,
      onUpdate: function (self) {
        var p = self.progress;
        if (api) api.setProgress(p);
        line.style.transform = 'scaleY(' + Math.min(1, p / .82) + ')';
        var s = p < .3 ? 0 : p < .72 ? 1 : 2;
        if (s !== lastStep) { lastStep = s; steps.forEach(function (li, i) { li.classList.toggle('on', i === s); }); }
      }
    });
    gsap.from('.roast__head > *, .rspec', { y: 40, opacity: 0, filter: 'blur(8px)', stagger: .08, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.roast', start: 'top 60%', once: true } });
  }

  /* ───────── tilt (glass 3D) ───────── */
  function initTilt() {
    if (!matchMedia('(pointer:fine)').matches) return;
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ───────── gallery + lightbox ───────── */
  function initGallery() {
    var items = $$('.gi'), lb = $('#lightbox'), img = $('#lbImg'), cap = $('#lbCap'), cur = 0, lastFocus = null;
    function show(i) {
      cur = (i + items.length) % items.length;
      var src = $('img', items[cur]);
      gsap.fromTo(img, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .7, ease: 'expo.out' });
      img.src = src.currentSrc || src.src; img.alt = src.alt; cap.textContent = src.alt;
    }
    function open(i) {
      lastFocus = document.activeElement; lb.hidden = false; show(i);
      gsap.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: .45, ease: 'power2.out' });
      emit('doit:lock', true); $('#lbClose').focus();
    }
    function close() {
      gsap.to(lb, { opacity: 0, duration: .35, ease: 'power2.in', onComplete: function () { lb.hidden = true; emit('doit:lock', false); if (lastFocus) lastFocus.focus(); } });
    }
    items.forEach(function (b, i) { b.addEventListener('click', function () { open(i); }); });
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', function () { show(cur - 1); });
    $('#lbNext').addEventListener('click', function () { show(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(cur + (isRTL() ? -1 : 1));
      if (e.key === 'ArrowLeft') show(cur + (isRTL() ? 1 : -1));
    });
    gsap.fromTo('.visit__bg img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* ───────── visit ───────── */
  function baghdadMinutes() {
    try {
      var p = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: D.hours.tz }).formatToParts(new Date());
      var h = 0, m = 0; p.forEach(function (x) { if (x.type === 'hour') h = +x.value % 24; if (x.type === 'minute') m = +x.value; });
      return h * 60 + m;
    } catch (e) { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  }
  function updateStatus() {
    var m = baghdadMinutes(), open = m >= D.hours.open && m < D.hours.close, t = $('#statusTxt');
    $('#status').classList.toggle('open', open);
    t.dataset.ar = open ? 'مفتوح الآن' : 'مغلق الآن'; t.textContent = tr(t.dataset.ar);
  }
  function initVisit() {
    ['#mapBtn', '#mapCard'].forEach(function (s) { $(s).href = D.map; });
    $('#waBtn').href = 'https://wa.me/' + D.whatsapp;
    $('#instaBtn').href = D.instagram; $('#instaFoot').href = D.instagram;
    updateStatus(); setInterval(updateStatus, 60000);
  }

  /* ───────── theme + language ───────── */
  function initTheme() {
    $('#themeBtn').addEventListener('click', function (e) {
      var next = root.dataset.theme === 'night' ? 'day' : 'night';
      function apply() { root.dataset.theme = next; store.set('doit5-theme', next); emit('doit:theme', next); }
      if (document.startViewTransition && !reduce) {
        var x = e.clientX, y = e.clientY, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        var vt = document.startViewTransition(apply);
        vt.ready.then(function () {
          root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
        });
      } else apply();
    });
  }
  function initLang() {
    var wipe = $('#langwipe');
    $('#langBtn').addEventListener('click', function (e) {
      var r = e.currentTarget.getBoundingClientRect();
      wipe.style.setProperty('--cx', (r.left + r.width / 2) + 'px'); wipe.style.setProperty('--cy', (r.top + r.height / 2) + 'px');
      var tl = gsap.timeline();
      tl.fromTo(wipe, { clipPath: 'circle(0% at var(--cx) var(--cy))' }, { clipPath: 'circle(150% at var(--cx) var(--cy))', duration: reduce ? 0 : .6, ease: 'power3.in' })
        .add(function () {
          lang = lang === 'ar' ? 'en' : 'ar';
          root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr'; store.set('doit5-lang', lang);
          applyI18n(); initStory(); updateStatus(); emit('doit:lang', lang);
          gsap.set('#jTrack', { x: 0 });
          ST.refresh(); setActive(activeKey);
        })
        .fromTo('#langwipe svg', { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .3 }, '<')
        .to(wipe, { clipPath: 'circle(0% at 50% 50%)', duration: reduce ? 0 : .75, ease: 'power3.inOut', delay: .15 });
    });
  }

  /* ───────── cart bridge (menu.js ⇄ nav) ───────── */
  function initCartBridge() {
    var n = $('#bagN');
    $('#bagBtn').addEventListener('click', function () { emit('doit:cart-open'); });
    addEventListener('doit:cart', function (e) {
      var c = e.detail.count;
      n.textContent = c; n.classList.toggle('on', c > 0);
      n.classList.remove('bump'); void n.offsetWidth; if (c > 0) n.classList.add('bump');
    });
    var t = null;
    new ResizeObserver(function () { clearTimeout(t); t = setTimeout(function () { ST.refresh(); }, 250); }).observe($('#menuRoot'));
  }

  /* ───────── velocity marquee ───────── */
  function initMarquee() {
    var rows = $$('.mq__row'); if (!rows.length) return;
    function fill() {
      rows.forEach(function (row) {
        var t = $('.mq__t', row), html = '';
        for (var k = 0; k < 2; k++) D.marquee.forEach(function (w) { html += '<span>' + esc(tr(w)) + '</span><i>✳</i>'; });
        t.innerHTML = html + html;
      });
    }
    fill(); addEventListener('doit:lang', fill);
    var pos = [0, 0], skew = 0;
    gsap.ticker.add(function (t, dt) {
      var v = lenis ? lenis.velocity : 0;
      skew += (gsap.utils.clamp(-10, 10, v * .35) - skew) * .1;
      rows.forEach(function (row, i) {
        var track = $('.mq__t', row), w = track.scrollWidth / 2 || 1, dir = +row.dataset.dir;
        pos[i] -= dir * (0.6 + Math.abs(v) * .5) * (dt / 16.7);
        if (pos[i] <= -w) pos[i] += w;
        if (pos[i] > 0) pos[i] -= w;
        track.style.transform = 'translate3d(' + pos[i].toFixed(1) + 'px,0,0) skewX(' + (-skew * dir).toFixed(2) + 'deg)';
      });
    });
  }

  /* ───────── image curtain reveals ───────── */
  function initClips() {
    $$('[data-clip]').forEach(function (box) {
      var kids = Array.prototype.slice.call(box.children);
      gsap.set(kids, { clipPath: 'inset(100% 0% 0% 0% round 28px)' });
      ST.create({ trigger: box, start: 'top 85%', once: true, onEnter: function () {
        gsap.to(kids, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.5, stagger: .12, ease: 'expo.inOut', onComplete: function () { gsap.set(kids, { clearProps: 'clipPath' }); } });
        gsap.fromTo(kids.map(function (k) { return $('img', k); }).filter(Boolean), { scale: 1.35 }, { scale: 1, duration: 2, stagger: .12, ease: 'expo.out', clearProps: 'transform' });
      } });
    });
  }

  /* ───────── magnetic buttons ───────── */
  function initMagnetic() {
    if (!matchMedia('(pointer:fine)').matches || reduce) return;
    $$('.btn, .nav__cta, .footer__up').forEach(function (b) {
      var qx = gsap.quickTo(b, 'x', { duration: .6, ease: 'power3.out' }), qy = gsap.quickTo(b, 'y', { duration: .6, ease: 'power3.out' });
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * .22); qy((e.clientY - r.top - r.height / 2) * .3); });
      b.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }

  /* ───────── boot ───────── */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  applyI18n();
  initScroll();
  bindLinks();
  initHero();
  initStory();
  initJourney();
  initRoastery();
  initCovers();
  initReveals();
  initNav();
  initTilt();
  initGallery();
  initVisit();
  initTheme();
  initLang();
  initCartBridge();
  initMarquee();
  initClips();
  initMagnetic();
  runIntro();
  window.DOIT_APP = { lenis: lenis, tr: function (s) { return tr(s); }, scrollToY: scrollToY, lang: function () { return lang; } };
  addEventListener('load', function () { ST.refresh(); });
})();
