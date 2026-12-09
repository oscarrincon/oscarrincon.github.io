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
