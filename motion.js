// Motion layer. Loaded after script.js on every page; each feature
// checks that its elements exist, so it's safe to include anywhere.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const root = document.documentElement;

  /* ---------- Hero name: split into letters ---------- */
  const h1 = document.querySelector('.hero h1');
  if (h1 && !h1.querySelector('.char')) {
    const text = h1.textContent.trim();
    h1.setAttribute('aria-label', text);
    h1.textContent = '';
    let ci = 0;
    text.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { h1.appendChild(document.createTextNode(' ')); return; }
      const word = document.createElement('span');
      word.className = 'word';
      word.setAttribute('aria-hidden', 'true');
      [...part].forEach(ch => {
        const s = document.createElement('span');
        s.className = 'char';
        s.style.setProperty('--c', ci++);
        s.textContent = ch;
        word.appendChild(s);
      });
      h1.appendChild(word);
    });
    // Give every letter a slice of the same gradient so the name reads as one piece
    const bg = getComputedStyle(h1).backgroundImage;
    h1.style.backgroundImage = 'none';
    const paintGradient = () => {
      // offsetLeft/Top ignore transforms, so this is correct even mid-animation
      const w = h1.clientWidth;
      const h = h1.clientHeight;
      h1.querySelectorAll('.char').forEach(c => {
        c.style.backgroundImage = bg;
        c.style.backgroundRepeat = 'no-repeat';
        c.style.backgroundSize = `${w}px ${h}px`;
        c.style.backgroundPosition = `${-(c.offsetLeft - h1.offsetLeft)}px ${-(c.offsetTop - h1.offsetTop)}px`;
      });
    };
    paintGradient();
    window.addEventListener('resize', paintGradient);
    document.fonts && document.fonts.ready.then(paintGradient);
  }

  /* ---------- Hero: staged entrance ---------- */
  const markLoaded = () => requestAnimationFrame(() => root.classList.add('is-loaded'));
  if (document.readyState === 'complete') markLoaded();
  else window.addEventListener('load', markLoaded);
  setTimeout(markLoaded, 1500); // never wait forever on a slow asset

  /* ---------- Hero: rotating role line ---------- */
  const rot = document.querySelector('.rotator');
  if (rot) {
    const words = rot.dataset.words.split('|');
    let i = 0;
    const word = document.createElement('span');
    word.className = 'rot-word';
    word.textContent = words[0];
    rot.textContent = '';
    rot.appendChild(word);
    if (!reduce) {
      const type = (target, done) => {
        let n = word.textContent.length;
        const erase = setInterval(() => {
          word.textContent = word.textContent.slice(0, --n);
          if (n <= 0) {
            clearInterval(erase);
            let k = 0;
            const write = setInterval(() => {
              word.textContent = target.slice(0, ++k);
              if (k >= target.length) { clearInterval(write); done(); }
            }, 55);
          }
        }, 28);
      };
      const cycle = () => {
        setTimeout(() => {
          if (document.hidden) return cycle();
          i = (i + 1) % words.length;
          type(words[i], cycle);
        }, 2400);
      };
      setTimeout(cycle, 1400);
    }
  }

  /* ---------- Section headings: wrap words for the masked rise ---------- */
  document.querySelectorAll('.section-head h2').forEach(h2 => {
    if (h2.querySelector('.w')) return;
    const words = h2.textContent.trim().split(/\s+/);
    h2.setAttribute('aria-label', h2.textContent.trim());
    h2.innerHTML = words
      .map((w, i) => `<span class="w" aria-hidden="true" style="--wi:${i}"><span>${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`)
      .join(' ');
  });

  /* ---------- Skill pills: index for the cascade ---------- */
  document.querySelectorAll('.skill-card .pills').forEach(group => {
    [...group.children].forEach((p, i) => p.style.setProperty('--pi', i));
  });

  /* ---------- Experience: scroll-drawn timeline ---------- */
  const timeline = document.querySelector('.timeline');
  if (timeline) {
    timeline.classList.add('has-rail');
    const fill = document.createElement('div');
    fill.className = 'timeline-fill';
    timeline.prepend(fill);
    const dots = [...timeline.querySelectorAll('.job')].map(job => {
      const d = document.createElement('span');
      d.className = 'tl-dot';
      job.prepend(d);
      return d;
    });
    let queued = false;
    const update = () => {
      queued = false;
      const r = timeline.getBoundingClientRect();
      const anchor = window.innerHeight * 0.6;
      const p = Math.max(0, Math.min(1, (anchor - r.top) / r.height));
      fill.style.setProperty('--tl', reduce ? 1 : p.toFixed(4));
      dots.forEach(d => {
        d.classList.toggle('lit', d.getBoundingClientRect().top < anchor);
      });
    };
    window.addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- Hero: fade and lift the hero as you scroll away ---------- */
  const heroContent = document.querySelector('.hero .hero-content');
  if (heroContent && !reduce) {
    let queued = false;
    const onScroll = () => {
      queued = false;
      const y = window.scrollY;
      const h = window.innerHeight;
      const t = Math.min(1, y / (h * 0.7));
      heroContent.style.opacity = (1 - t * 0.9).toFixed(3);
      heroContent.style.translate = `0 ${(-y * 0.18).toFixed(1)}px`;
      heroContent.style.scale = (1 - t * 0.04).toFixed(4);
    };
    window.addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
  }

  if (reduce) return; // everything below is purely decorative motion

  /* ---------- Hero: neural-network canvas ---------- */
  document.querySelectorAll('canvas.hero-net').forEach(canvas => {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const colors = ['77,163,255', '203,124,232', '120,140,255'];
    let w = 0, h = 0, dpr = 1, nodes = [], running = false, raf = 0;
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(80, Math.max(28, (w * h) / 16000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 0.8,
        c: colors[(Math.random() * colors.length) | 0],
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const LINK = 140;
    const frame = (t) => {
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < -20) n.x = w + 20; if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20; if (n.y > h + 20) n.y = -20;
        const dx = mouse.x - n.x, dy = mouse.y - n.y;
        const md = Math.hypot(dx, dy);
        if (md < 180) { n.x += dx * 0.0025; n.y += dy * 0.0025; }
      }
      for (let a = 0; a < nodes.length; a++) {
        const A = nodes[a];
        for (let b = a + 1; b < nodes.length; b++) {
          const B = nodes[b];
          const d = Math.hypot(A.x - B.x, A.y - B.y);
          if (d < LINK) {
            ctx.strokeStyle = `rgba(${A.c},${(1 - d / LINK) * 0.28})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
          }
        }
        const md = Math.hypot(mouse.x - A.x, mouse.y - A.y);
        if (md < 180) {
          ctx.strokeStyle = `rgba(203,124,232,${(1 - md / 180) * 0.45})`;
          ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
      for (const n of nodes) {
        const pulse = 0.55 + 0.45 * Math.sin(t / 900 + n.phase);
        ctx.fillStyle = `rgba(${n.c},${0.5 + pulse * 0.4})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (0.85 + pulse * 0.3), 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!running) { running = true; raf = requestAnimationFrame(frame); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    resize();
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    // Only animate while the hero is on screen and the tab is visible
    new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop()))
      .observe(host);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (host.getBoundingClientRect().bottom > 0) start();
    });
    requestAnimationFrame(() => canvas.classList.add('ready'));
  });

  if (!finePointer) return; // the rest is pointer-driven

  /* ---------- 3D tilt + glare on cards ---------- */
  document.querySelectorAll('.stat-card, .ai-card').forEach(card => {
    card.classList.add('tilt');
    const glare = document.createElement('span');
    glare.className = 'glare';
    card.appendChild(glare);
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.classList.add('is-tilting');
      card.style.setProperty('--ry', `${((px - 0.5) * 8).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${((0.5 - py) * 8).toFixed(2)}deg`);
      card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });

  /* ---------- Magnetic buttons ---------- */
  document.querySelectorAll('.btn, .nav-cta, .scroll-cue').forEach(btn => {
    btn.classList.add('magnetic');
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * 0.25;
      const y = (e.clientY - (r.top + r.height / 2)) * 0.35;
      btn.classList.add('is-pulling');
      btn.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.classList.remove('is-pulling');
      btn.style.translate = '0 0';
    });
  });

  /* ---------- Soft cursor glow ---------- */
  const glow = document.createElement('div');
  glow.className = 'cursor-glow';
  document.body.appendChild(glow);
  let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, glowRaf = 0;
  const follow = () => {
    gx += (tx - gx) * 0.12;
    gy += (ty - gy) * 0.12;
    glow.style.transform = `translate(${gx.toFixed(1)}px, ${gy.toFixed(1)}px)`;
    glowRaf = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(follow) : 0;
  };
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    glow.classList.add('on');
    if (!glowRaf) glowRaf = requestAnimationFrame(follow);
  }, { passive: true });
  document.addEventListener('pointerleave', () => glow.classList.remove('on'));
})();
