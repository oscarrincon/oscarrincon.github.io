// Mobile menu
const header = document.querySelector('.site-header');
const toggle = document.querySelector('.menu-toggle');
if (toggle) {
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('menu-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
}

// Reveal on scroll
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('is-visible'));
}

// Lightweight YouTube: load the player only when clicked
document.querySelectorAll('[data-youtube]').forEach((box) => {
  const btn = box.querySelector('.play');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const id = box.getAttribute('data-youtube');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    iframe.title = 'Interview from the future';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    box.classList.add('is-playing');
    box.replaceChildren(iframe);
  });
});

// Carousel arrows
document.querySelectorAll('.carousel').forEach((c) => {
  const track = c.querySelector('.carousel__track');
  const step = () => (track.querySelector('img')?.offsetWidth || 300) + 20;
  c.querySelector('.carousel__btn--prev')?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  c.querySelector('.carousel__btn--next')?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
});

// ---------- Effects: count-up numbers + image parallax ----------
// Final values stay in the HTML; nothing runs with "reduce motion".
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('fx');

  const ease = (t) => 1 - Math.pow(2, -10 * t);
  const run = (dur, frame, done) => {
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      frame(ease(p));
      if (p < 1) requestAnimationFrame(tick); else done();
    };
    requestAnimationFrame(tick);
  };

  // Counters: "+18%", "+20 pts", "-80%", "20+", "0" (counts down from 12), "20%→5%" (counts down)
  const counters = new Map();
  document.querySelectorAll('.metric .v, .card__stats .v').forEach((el) => {
    const final = el.textContent.trim();
    let m = final.match(/^(\d+)(%?)\s*→\s*(\d+)(%?)$/);
    if (m) {
      counters.set(el, { final, from: +m[1], to: +m[3], render: (n) => `${m[1]}${m[2]}→${n}${m[4]}` });
      return;
    }
    m = final.match(/^([^\d]*)(\d+)(.*)$/);
    if (!m || +m[2] === 1) return;
    const to = +m[2];
    counters.set(el, { final, from: to === 0 ? 12 : 0, to, render: (n) => `${m[1]}${n}${m[3]}` });
  });
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const c = counters.get(e.target);
      run(1500,
        (k) => { e.target.textContent = c.render(Math.round(c.from + (c.to - c.from) * k)); },
        () => { e.target.textContent = c.final; });
    });
  }, { threshold: 0.6 });
  counters.forEach((_, el) => cio.observe(el));

  // Parallax: project images drift inside their frame while scrolling
  const imgs = [...document.querySelectorAll('.card__media img')];
  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    imgs.forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      const y = Math.max(-6, Math.min(6, p * -7));
      img.style.setProperty('--py', `${y.toFixed(2)}%`);
    });
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();

// ---------- Lightbox: click a carousel image to expand it ----------
(() => {
  const sets = [...document.querySelectorAll('.carousel__track')];
  if (!sets.length || typeof HTMLDialogElement === 'undefined') return;

  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', 'Image viewer');
  dlg.innerHTML = `
    <figure class="lightbox__fig"><img alt=""><figcaption class="lightbox__count"></figcaption></figure>
    <button class="lightbox__btn lightbox__close" type="button" aria-label="Close">
      <svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6 6 18" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></button>
    <button class="lightbox__btn lightbox__prev" type="button" aria-label="Previous image">
      <svg viewBox="0 0 40 40" width="40" height="40"><path fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M22.5 12.5 15 20l7.5 7.5"/></svg></button>
    <button class="lightbox__btn lightbox__next" type="button" aria-label="Next image">
      <svg viewBox="0 0 40 40" width="40" height="40"><path fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.5 12.5 25 20l-7.5 7.5"/></svg></button>`;
  document.body.appendChild(dlg);
  const big = dlg.querySelector('img');
  const count = dlg.querySelector('.lightbox__count');
  let list = [], idx = 0, opener = null;

  const show = (i) => {
    idx = (i + list.length) % list.length;
    big.src = list[idx].currentSrc || list[idx].src;
    big.alt = list[idx].alt;
    count.textContent = `${idx + 1} / ${list.length}`;
    dlg.classList.toggle('is-single', list.length < 2);
  };
  const open = (imgs, i, el) => {
    list = imgs; opener = el; show(i);
    dlg.showModal();
    document.documentElement.classList.add('lightbox-open');
    window.lenis?.stop();
  };
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('lightbox-open');
    window.lenis?.start();
    big.removeAttribute('src');
    opener?.focus();
  });

  dlg.querySelector('.lightbox__close').addEventListener('click', () => dlg.close());
  dlg.querySelector('.lightbox__prev').addEventListener('click', () => show(idx - 1));
  dlg.querySelector('.lightbox__next').addEventListener('click', () => show(idx + 1));
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.classList.contains('lightbox__fig')) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  // Swipe on touch screens
  let x0 = null;
  dlg.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  });

  sets.forEach((track) => {
    const imgs = [...track.querySelectorAll('img')];
    imgs.forEach((img, i) => {
      img.classList.add('is-zoomable');
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `Expand: ${img.alt}`);
      img.addEventListener('click', () => open(imgs, i, img));
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(imgs, i, img); }
      });
    });
  });
})();

// ---------- Smooth (inertia) scrolling with Lenis ----------
// Mouse wheel / trackpad only; phones keep native scrolling; off with "reduce motion".
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;
  const s = document.createElement('script');
  s.src = '/assets/js/lenis.min.js';
  s.onload = () => {
    if (typeof window.Lenis !== 'function') return;
    window.lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, anchors: true, autoRaf: true });
  };
  document.head.appendChild(s);
})();
