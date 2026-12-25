/**
 * script.js — Subash & Manisha Wedding Invitation
 * Vanilla JS: Envelope, Audio, Countdown, Scratch Card, Carousel, Scroll Animations
 */

'use strict';

/* ═══════════════════════════════════════════════════════════
   UTILITY HELPERS
   ═══════════════════════════════════════════════════════════ */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/** Clamp a number between min and max */
const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

/** Get pointer position (mouse or touch) relative to an element */
function getPointerPos(e, el) {
  const rect = el.getBoundingClientRect();
  const src  = e.touches ? e.touches[0] : e;
  return {
    x: src.clientX - rect.left,
    y: src.clientY - rect.top
  };
}

/* ═══════════════════════════════════════════════════════════
   1. ENVELOPE INTERACTION
   ═══════════════════════════════════════════════════════════ */
const EnvelopeModule = (() => {
  const overlay   = $('#envelope-overlay');
  const seal      = $('#waxSeal');
  const cardMain  = $('#invitationCard');
  const audioToggle = $('#audioToggle');

  let opened = false;

  function openEnvelope() {
    if (opened) return;
    opened = true;

    // 1. Trigger audio unlock (required by iOS Safari / Android Chrome policy)
    AudioModule.tryPlay();

    // Start hero video playback
    const heroVid = $('#heroVideo');
    if (heroVid) {
      heroVid.play().catch(() => {});
    }

    // 2. Stage 1 & 2: Animate seal lift/break, then envelope opening
    overlay.classList.add('opening');

    // 3. Reveal invitation content
    setTimeout(() => {
      overlay.classList.add('hidden');
      cardMain.removeAttribute('aria-hidden');
      cardMain.setAttribute('aria-live', 'polite');
      audioToggle.classList.add('visible');
      ScrollAnimations.init();
      Countdown.init();
      ScrollDiscovery.showTrack();
      JourneyMap.refresh();
    }, 900);

    // 4. Remove from DOM flow
    setTimeout(() => {
      overlay.style.display = 'none';
    }, 1650);
  }

  function init() {
    if (!overlay) return;

    // Make the entire seal clickable / tappable
    const tapTarget = seal || overlay;
    tapTarget.addEventListener('click', openEnvelope, { once: true });
    tapTarget.addEventListener('touchend', (e) => {
      e.preventDefault();
      openEnvelope();
    }, { once: true, passive: false });

    // Keyboard accessibility
    seal && seal.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openEnvelope();
      }
    });
  }

  return { init };
})();

/* ═══════════════════════════════════════════════════════════
   2. AUDIO MODULE
   ═══════════════════════════════════════════════════════════ */
const AudioModule = (() => {
  const audio  = $('#wedding-music');
  const btn    = $('#audioToggle');
  const icon   = $('#audioIcon');
  let isPlaying = false;

  function updateUI() {
    if (isPlaying) {
      icon.textContent = '♫';
      btn.classList.add('playing');
      btn.setAttribute('aria-label', 'Pause wedding music');
      btn.title = 'Pause music';
    } else {
      icon.textContent = '♪';
      btn.classList.remove('playing');
      btn.setAttribute('aria-label', 'Play wedding music');
      btn.title = 'Play music';
    }
  }

  function tryPlay() {
    if (!audio) return;
    audio.volume = 0.5;
    const promise = audio.play();
    if (promise !== undefined) {
      promise
        .then(() => {
          isPlaying = true;
          updateUI();
        })
        .catch(() => {
          // Autoplay blocked — user must interact manually
          isPlaying = false;
          updateUI();
        });
    }
  }

  function toggle() {
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      isPlaying = false;
    } else {
      audio.volume = 0.5;
      audio.play().then(() => {
        isPlaying = true;
        updateUI();
      }).catch(() => {});
      isPlaying = true; // optimistic
    }
    updateUI();
  }

  function init() {
    if (!btn) return;
    btn.addEventListener('click', toggle);
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      toggle();
    }, { passive: false });

    if (audio) {
      audio.addEventListener('pause', () => { isPlaying = false; updateUI(); });
      audio.addEventListener('play',  () => { isPlaying = true;  updateUI(); });
    }
  }

  return { init, tryPlay };
})();

/* ═══════════════════════════════════════════════════════════
   3. COUNTDOWN TIMER
   ═══════════════════════════════════════════════════════════ */
const Countdown = (() => {
  // Muhurtham: February 10, 2027 at 04:30 AM IST (UTC+5:30)
  const TARGET = new Date('2027-02-10T04:30:00+05:30').getTime();

  const els = {
    days:  $('#cntDays'),
    hours: $('#cntHours'),
    mins:  $('#cntMins'),
    secs:  $('#cntSecs'),
  };

  let timerId = null;

  function pad(n) { return String(n).padStart(2, '0'); }

  function tick() {
    const now  = Date.now();
    const diff = TARGET - now;

    if (diff <= 0) {
      // Wedding day!
      if (els.days)  els.days.textContent  = '00';
      if (els.hours) els.hours.textContent = '00';
      if (els.mins)  els.mins.textContent  = '00';
      if (els.secs)  els.secs.textContent  = '🎊';
      if (timerId) { clearInterval(timerId); timerId = null; }
      return;
    }

    const days  = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins  = Math.floor((diff % 3600000)  / 60000);
    const secs  = Math.floor((diff % 60000)    / 1000);

    if (els.days)  els.days.textContent  = pad(days);
    if (els.hours) els.hours.textContent = pad(hours);
    if (els.mins)  els.mins.textContent  = pad(mins);
    if (els.secs)  els.secs.textContent  = pad(secs);
  }

  function init() {
    tick();
    if (!timerId) {
      timerId = setInterval(tick, 1000);
    }
  }

  return { init };
})();

/* ═══════════════════════════════════════════════════════════
   4. FALLING PETALS REVEAL
   ═══════════════════════════════════════════════════════════ */
const PetalsReveal = (() => {
  const container = $('#heartsCard');
  const btn       = $('#scratchHint');
  const veil      = $('#petalsVeil');
  const petalsLayer = $('#petalsLayer');

  let revealed = false;

  function createPetals() {
    if (!petalsLayer) return;
    petalsLayer.innerHTML = '';

    const types = ['purple', 'rose', 'gold', 'lotus', 'amber', 'jasmine'];
    const count = 36;

    for (let i = 0; i < count; i++) {
      const petal = document.createElement('div');
      const type = types[i % types.length];
      petal.className = `petal petal--${type}`;

      // Distribute across the veil card
      const left = ((i * 5.7) % 92 + 2).toFixed(1);
      const top = ((i * 7.3) % 88 + 3).toFixed(1);
      const delay = ((i * 0.04) % 1.2).toFixed(2);
      const duration = (2.2 + (i % 6) * 0.25).toFixed(2);
      const drift = (((i % 2 === 0 ? 1 : -1) * (35 + (i % 4) * 20))).toFixed(0) + 'px';
      const scale = (0.75 + (i % 5) * 0.12).toFixed(2);
      const rot = (i * 41) % 360;

      petal.style.left = `${left}%`;
      petal.style.top = `${top}%`;
      petal.style.setProperty('--delay', `${delay}s`);
      petal.style.setProperty('--duration', `${duration}s`);
      petal.style.setProperty('--drift', drift);
      petal.style.setProperty('--scale', scale);
      petal.style.setProperty('--rot', `${rot}deg`);

      petalsLayer.appendChild(petal);
    }
  }

  function triggerReveal() {
    if (revealed) return;
    revealed = true;

    if (container) container.classList.add('revealed');
    if (veil) veil.classList.add('falling');
    if (btn) {
      btn.classList.add('revealed');
      btn.setAttribute('aria-expanded', 'true');
    }

    setTimeout(() => {
      if (veil) veil.style.display = 'none';
      if (btn) btn.style.display = 'none';
    }, 2800);
  }

  function init() {
    createPetals();

    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerReveal();
      });
      btn.addEventListener('touchend', (e) => {
        e.stopPropagation();
        e.preventDefault();
        triggerReveal();
      }, { passive: false });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerReveal();
        }
      });
    }
  }

  return { init, triggerReveal };
})();

/* ═══════════════════════════════════════════════════════════
   5. STORY CAROUSEL
   ═══════════════════════════════════════════════════════════ */
const StoryCarousel = (() => {
  const wrapper  = $('#storyCarousel');
  const track    = $('#carouselTrack');
  const prevBtn  = $('#prevSlide');
  const nextBtn  = $('#nextSlide');
  const dotsEl   = $('#carouselDots');
  const slides   = $$('.story-slide');
  const dots     = $$('.dot', dotsEl);

  let current      = 0;
  let isMouseDown  = false;
  let startMouseX  = 0;
  let startScroll  = 0;
  let dragMoved    = 0;
  let scrollRaf    = null;

  const TOTAL = slides.length;

  function setDots(index) {
    current = clamp(index, 0, TOTAL - 1);
    dots.forEach((d, i) => {
      const isActive = i === current;
      d.classList.toggle('active', isActive);
      d.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
  }

  function goTo(index, animate = true) {
    const targetIdx = clamp(index, 0, TOTAL - 1);
    setDots(targetIdx);
    const slide = slides[targetIdx];
    if (!track || !slide) return;

    const targetLeft = targetIdx === 0
      ? 0
      : Math.max(0, slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2);

    track.scrollTo({
      left: targetLeft,
      behavior: animate ? 'smooth' : 'auto'
    });
  }

  function next() { goTo(current === TOTAL - 1 ? 0 : current + 1); }
  function prev() { goTo(current === 0 ? TOTAL - 1 : current - 1); }

  function syncActiveFromScroll() {
    scrollRaf = null;
    if (!track || track.clientWidth === 0) return;
    const viewportCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = current;
    let minDist = Infinity;
    slides.forEach((slide, i) => {
      const center = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(center - viewportCenter);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    });
    if (closestIdx !== current) setDots(closestIdx);
  }

  function onMouseDown(e) {
    if (e.button !== 0 || !track) return;
    isMouseDown = true;
    startMouseX = e.pageX;
    startScroll = track.scrollLeft;
    dragMoved   = 0;
    track.classList.add('is-dragging');
    clearInterval(autoTimer);
  }

  function onMouseMove(e) {
    if (!isMouseDown || !track) return;
    const dx = e.pageX - startMouseX;
    dragMoved = Math.max(dragMoved, Math.abs(dx));
    if (dragMoved > 4) e.preventDefault();
    track.scrollLeft = startScroll - dx;
  }

  function onMouseUp() {
    if (!isMouseDown || !track) return;
    isMouseDown = false;
    track.classList.remove('is-dragging');
    syncActiveFromScroll();
    goTo(current, true);
    resetAuto();
    setTimeout(() => { dragMoved = 0; }, 80);
  }

  // Auto-advance every 9s (paused while hovering, swiping, or viewing lightbox)
  let autoTimer;
  let paused = false;
  function startAuto() {
    if (paused) return;
    clearInterval(autoTimer);
    autoTimer = setInterval(next, 9000);
  }
  function pauseAuto() {
    paused = true;
    clearInterval(autoTimer);
  }
  function resumeAuto() {
    paused = false;
    startAuto();
  }
  function resetAuto() {
    clearInterval(autoTimer);
    startAuto();
  }

  function init() {
    if (!track || slides.length === 0) return;

    prevBtn && prevBtn.addEventListener('click', () => { prev(); resetAuto(); });
    nextBtn && nextBtn.addEventListener('click', () => { next(); resetAuto(); });

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => { goTo(i); resetAuto(); });
    });

    track.addEventListener('scroll', () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(syncActiveFromScroll);
    }, { passive: true });

    track.addEventListener('touchstart', () => { clearInterval(autoTimer); }, { passive: true });
    track.addEventListener('touchend', () => { resetAuto(); }, { passive: true });

    track.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    if (wrapper) {
      wrapper.addEventListener('mouseenter', () => clearInterval(autoTimer));
      wrapper.addEventListener('mouseleave', () => startAuto());
      wrapper.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft')  { prev(); resetAuto(); }
        if (e.key === 'ArrowRight') { next(); resetAuto(); }
      });
    }

    goTo(0, false);
    startAuto();
  }

  return { init, pauseAuto, resumeAuto, isDraggingMoved: () => dragMoved > 8 };
})();

/* ═══════════════════════════════════════════════════════════
   5b. COMIC LIGHTBOX READER (TAP TO ZOOM)
   ═══════════════════════════════════════════════════════════ */
const ComicLightbox = (() => {
  let modal, modalImg, closeBtn;

  function ensureModal() {
    if (modal) return;
    modal = document.createElement('div');
    modal.id = 'comicLightbox';
    modal.className = 'comic-lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Story photo viewer');
    modal.innerHTML = `
      <button type="button" class="comic-lightbox-close" aria-label="Close photo viewer">✕</button>
      <div class="comic-lightbox-scroll">
        <img class="comic-lightbox-img" src="" alt="" />
      </div>
    `;
    document.body.appendChild(modal);
    modalImg = modal.querySelector('.comic-lightbox-img');
    closeBtn = modal.querySelector('.comic-lightbox-close');

    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.classList.contains('comic-lightbox-scroll')) {
        close();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        close();
      }
    });
  }

  function open(src, alt) {
    ensureModal();
    modalImg.src = src;
    modalImg.alt = alt || 'Our Story photo';
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    StoryCarousel.pauseAuto && StoryCarousel.pauseAuto();
  }

  function close() {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
    StoryCarousel.resumeAuto && StoryCarousel.resumeAuto();
  }

  function init() {
    $$('.slide-comic-container, .slide-photo-container').forEach(box => {
      box.addEventListener('click', () => {
        if (StoryCarousel.isDraggingMoved && StoryCarousel.isDraggingMoved()) return;
        const img = box.querySelector('.story-comic-img');
        if (!img || img.style.display === 'none' || !img.complete || img.naturalWidth === 0) return;
        open(img.src, img.alt);
      });
    });
  }

  return { init };
})();

/* ═══════════════════════════════════════════════════════════
   6. SCROLL-TRIGGERED REVEAL ANIMATIONS
   ═══════════════════════════════════════════════════════════ */
const ScrollAnimations = (() => {
  let observer;

  function init() {
    if (!('IntersectionObserver' in window)) {
      // Fallback: show everything
      $$('.reveal, .reveal-left, .reveal-right').forEach(el => {
        el.classList.add('visible');
      });
      return;
    }

    observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px -60px 0px',
      threshold: 0.1,
    });

    $$('.reveal, .reveal-left, .reveal-right').forEach(el => observer.observe(el));
  }

  return { init };
})();

/* ═══════════════════════════════════════════════════════════
   7. SCROLL-TO-TOP BUTTON
   ═══════════════════════════════════════════════════════════ */
const ScrollTop = (() => {
  const btn = $('#scrollTop');

  function init() {
    if (!btn) return;

    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, { passive: false });
  }

  return { init };
})();

/* ═══════════════════════════════════════════════════════════
   7b. SCROLL DISCOVERY & PROGRESS
   ═══════════════════════════════════════════════════════════ */
const ScrollDiscovery = (() => {
  const indicator     = $('#heroScrollIndicator');
  const progressTrack = $('#scrollProgressTrack');
  const progressBar   = $('#scrollProgressBar');

  function update() {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    // Disappear indicator gracefully as soon as visitor scrolls
    if (indicator) {
      indicator.classList.toggle('faded', scrollY > 40);
    }

    // Update vertical champagne-gold progress line
    if (progressBar && docHeight > 0) {
      const progress = Math.min(100, Math.max(0, (scrollY / docHeight) * 100));
      progressBar.style.height = `${progress.toFixed(1)}%`;
    }
  }

  function scrollToNext() {
    const nextTarget = $('#familySection') || $('.family-section') || $('#familyDivider');
    if (!nextTarget) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextTarget.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  function showTrack() {
    if (progressTrack) {
      progressTrack.classList.add('active');
    }
  }

  function init() {
    if (indicator) {
      indicator.addEventListener('click', (e) => {
        e.preventDefault();
        scrollToNext();
      });

      indicator.addEventListener('touchend', (e) => {
        e.preventDefault();
        scrollToNext();
      }, { passive: false });

      indicator.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          scrollToNext();
        }
      });
    }

    let scrollPending = false;
    function scheduleUpdate() {
      if (scrollPending) return;
      scrollPending = true;
      requestAnimationFrame(() => {
        scrollPending = false;
        update();
      });
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    update();
  }

  return { init, showTrack };
})();

/* ═══════════════════════════════════════════════════════════
   7c. TRAVEL GUIDE ACCORDION & MODE TABS
   ═══════════════════════════════════════════════════════════ */
const TravelGuide = (() => {
  const card   = $('#travelCard');
  const toggle = $('#travelToggle');
  const panel  = $('#travelPanel');

  function switchTab(targetTab) {
    if (!card) return;
    const tabs  = $$('.travel-tab', card);
    const panes = $$('.travel-pane', card);
    const mode  = targetTab.dataset.travelTab;

    tabs.forEach(t => {
      const active = t === targetTab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    panes.forEach(p => {
      p.classList.toggle('active', p.dataset.travelPane === mode);
    });
  }

  function init() {
    if (!card || !toggle || !panel) return;

    toggle.addEventListener('click', () => {
      const isOpen = card.classList.toggle('open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      panel.hidden = !isOpen;
    });

    $$('.travel-tab', card).forEach(tab => {
      tab.addEventListener('click', () => switchTab(tab));
    });
  }

  return { init };
})();
/* ═══════════════════════════════════════════════════════════
   7d. GEOGRAPHICAL JOURNEY MAP (SALEM → DEOGHAR BY V-STROM)
   ═══════════════════════════════════════════════════════════ */
const JourneyMap = (() => {
  const track         = $('#journeyTrack');
  const sticky        = $('#journeySticky');
  const mapCamera     = $('#mapCamera');
  const routeGhost    = $('#routeGhost');
  const routeActive   = $('#routeActive');
  const dreamArc      = $('#dreamArc');
  const waypointLayer = $('#waypointDotsLayer');
  const arrivalHalo   = $('#arrivalHalo');
  const mapBikeGroup  = $('#mapBikeGroup');
  const mapBikeOrient = $('#mapBikeOrient');
  const spinRear      = $('#spinRear');
  const spinFront     = $('#spinFront');
  const markerSalem   = $('#markerSalem');
  const markerDeoghar = $('#markerDeoghar');
  const odometerKm    = $('#odometerKm');
  const odometerReg   = $('#odometerRegion');
  const scrollHint    = $('#journeyScrollHint');
  const progFill      = $('#journeyProgressFill');
  const stepDots      = $$('.journey-step-dot');
  const stages        = $$('.journey-stage-copy');

  const WAYPOINTS = [
    { name: 'Salem',         state: 'Tamil Nadu',     x: 351.1, y: 942.4 },
    { name: 'Dharmapuri',    state: 'Tamil Nadu',     x: 351.2, y: 927.1 },
    { name: 'Krishnagiri',   state: 'Tamil Nadu',     x: 353.0, y: 914.0 },
    { name: 'Vellore',       state: 'Tamil Nadu',     x: 382.5, y: 901.0 },
    { name: 'Chittoor',      state: 'Andhra Pradesh', x: 381.4, y: 891.1 },
    { name: 'Tirupati',      state: 'Andhra Pradesh', x: 391.6, y: 877.5 },
    { name: 'Nellore',       state: 'Andhra Pradesh', x: 409.8, y: 850.6 },
    { name: 'Ongole',        state: 'Andhra Pradesh', x: 411.9, y: 815.4 },
    { name: 'Vijayawada',    state: 'Andhra Pradesh', x: 431.0, y: 782.0 },
    { name: 'Rajahmundry',   state: 'Andhra Pradesh', x: 468.1, y: 765.5 },
    { name: 'Visakhapatnam', state: 'Andhra Pradesh', x: 513.4, y: 742.4 },
    { name: 'Srikakulam',    state: 'Andhra Pradesh', x: 535.1, y: 721.9 },
    { name: 'Berhampur',     state: 'Odisha',         x: 563.9, y: 687.4 },
    { name: 'Bhubaneswar',   state: 'Odisha',         x: 596.9, y: 654.0 },
    { name: 'Cuttack',       state: 'Odisha',         x: 598.8, y: 648.3 },
    { name: 'Balasore',      state: 'Odisha',         x: 631.8, y: 612.9 },
    { name: 'Kharagpur',     state: 'West Bengal',    x: 642.1, y: 583.4 },
    { name: 'Durgapur',      state: 'West Bengal',    x: 644.6, y: 542.5 },
    { name: 'Asansol',       state: 'West Bengal',    x: 633.5, y: 536.7 },
    { name: 'Jamtara',       state: 'Jharkhand',      x: 628.3, y: 527.1 },
    { name: 'Deoghar',       state: 'Jharkhand',      x: 625.0, y: 508.6 }
  ];
  const TOTAL_KM = 2085;
  const featuredStops = ['Tirupati', 'Vijayawada', 'Visakhapatnam', 'Bhubaneswar', 'Kharagpur', 'Asansol'];

  let totalLen   = 0;
  let lastStage  = -1;
  let rafPending = false;
  let stopNodes  = [];

  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const smooth = (t) => t * t * (3 - 2 * t);
  const easeInOutCubic = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function buildSmoothPath(pts, tension = 0.22) {
    if (!pts.length) return '';
    let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = p1.y + (p2.y - p0.y) * tension;
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = p2.y - (p3.y - p1.y) * tension;
      d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function getRegionInfo(t) {
    if (t < 0.12) return 'Tamil Nadu · NH 44';
    if (t < 0.44) return 'Andhra Pradesh · NH 16';
    if (t < 0.74) return 'Odisha · NH 16';
    if (t < 0.91) return 'West Bengal · NH 19';
    return 'Jharkhand · NH 114A';
  }

  function setStage(idx) {
    if (idx === lastStage) return;
    lastStage = idx;
    stages.forEach((el, i) => el.classList.toggle('active', i === idx));
    const stepIdx = idx === 0 ? 0 : idx <= 2 ? 1 : 2;
    stepDots.forEach((el, i) => el.classList.toggle('active', i <= stepIdx));
  }

  function render(p) {
    if (!mapCamera || !routeActive || totalLen <= 0) return;

    if (progFill) progFill.style.width = `${(p * 100).toFixed(1)}%`;
    if (scrollHint) scrollHint.classList.toggle('hidden', p > 0.06);

    const salem   = WAYPOINTS[0];
    const deoghar = WAYPOINTS[WAYPOINTS.length - 1];

    // 1. Motorcycle progress along NH44/NH16/NH114A (Salem -> Deoghar)
    const travelRaw = invLerp(0.10, 0.80, p);
    const travelT   = easeInOutCubic(travelRaw);
    const dist      = travelT * totalLen;
    routeActive.style.strokeDashoffset = (totalLen - dist).toFixed(2);

    const pt       = routeActive.getPointAtLength(dist);
    const aheadPt  = routeActive.getPointAtLength(Math.min(totalLen, dist + 6));
    const behindPt = routeActive.getPointAtLength(Math.max(0, dist - 6));

    // Upright motorcycle lean matching highway gradient
    const angleDeg = Math.atan2(aheadPt.y - behindPt.y, aheadPt.x - behindPt.x) * (180 / Math.PI);
    const settleFactor = 1 - smooth(invLerp(0.84, 1.0, travelRaw));
    let tilt = clamp(angleDeg * 0.45, -24, 14) * (0.25 + 0.75 * settleFactor);
    if (travelRaw < 0.02) tilt = 0;

    const bikeScale = lerp(1.06, 0.88, smooth(invLerp(0.14, 0.34, p)));
    if (mapBikeGroup) mapBikeGroup.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
    if (mapBikeOrient) mapBikeOrient.setAttribute('transform', `rotate(${tilt.toFixed(2)}) scale(${bikeScale.toFixed(3)})`);

    const wheelDeg = dist * 8.5;
    if (spinRear) spinRear.setAttribute('transform', `translate(80,151) rotate(${wheelDeg.toFixed(1)})`);
    if (spinFront) spinFront.setAttribute('transform', `translate(285,149) rotate(${(wheelDeg * 0.93).toFixed(1)})`);

    // 2. Odometer & Region indicator
    if (odometerKm) odometerKm.textContent = `${Math.round(travelT * TOTAL_KM).toLocaleString('en-IN')} km`;
    if (odometerReg) {
      odometerReg.textContent = p < 0.10 ? 'Salem, Tamil Nadu' : p > 0.81 ? 'Deoghar, Jharkhand' : getRegionInfo(travelT);
    }

    // 3. Reveal milestone cities + fade dream arc
    stopNodes.forEach((st) => {
      const reveal = smooth(invLerp(st.frac - 0.12, st.frac - 0.02, travelT));
      const fadeLate = 1 - smooth(invLerp(0.89, 0.97, p)) * 0.35;
      st.el.style.opacity = (reveal * fadeLate).toFixed(3);
    });
    if (dreamArc) {
      dreamArc.style.opacity = ((1 - smooth(invLerp(0.10, 0.28, p))) * 0.95).toFixed(3);
    }

    // 4. Arrival golden bloom at Deoghar
    const arrive = smooth(invLerp(0.73, 0.83, p));
    if (arrivalHalo) {
      arrivalHalo.setAttribute('r', (arrive * 66).toFixed(1));
      arrivalHalo.setAttribute('opacity', (arrive * (1 - smooth(invLerp(0.92, 1.0, p)) * 0.35)).toFixed(3));
    }

    // 5. Smooth camera pan & zoom across India (viewBox 1000 x 1132.3)
    const viewCx = 500;
    const viewCy = 566.15;
    const overviewFx = 492;
    const overviewFy = 640;
    const overviewScale = 0.93;

    let targetFx, targetFy, targetScale;
    if (p < 0.12) {
      targetFx = overviewFx;
      targetFy = overviewFy;
      targetScale = overviewScale;
    } else if (p < 0.78) {
      const followBlend = smooth(invLerp(0.12, 0.25, p));
      const zoomMid = lerp(1.55, 1.82, smooth(invLerp(0.22, 0.56, p)));
      targetFx = lerp(overviewFx, pt.x - 10, followBlend);
      targetFy = lerp(overviewFy, pt.y + 10, followBlend);
      targetScale = lerp(overviewScale, zoomMid, followBlend);
    } else if (p < 0.89) {
      const destBlend = smooth(invLerp(0.78, 0.86, p));
      targetFx = lerp(pt.x - 10, deoghar.x - 12, destBlend);
      targetFy = lerp(pt.y + 10, deoghar.y + 20, destBlend);
      targetScale = lerp(1.82, 1.60, destBlend);
    } else {
      const outBlend = smooth(invLerp(0.89, 0.98, p));
      targetFx = lerp(deoghar.x - 12, 495, outBlend);
      targetFy = lerp(deoghar.y + 20, 632, outBlend);
      targetScale = lerp(1.60, 0.95, outBlend);
    }

    mapCamera.setAttribute(
      'transform',
      `translate(${viewCx.toFixed(1)}, ${viewCy.toFixed(1)}) scale(${targetScale.toFixed(4)}) translate(${(-targetFx).toFixed(1)}, ${(-targetFy).toFixed(1)})`
    );

    if (markerDeoghar) {
      markerDeoghar.setAttribute('transform', `translate(${deoghar.x}, ${deoghar.y}) scale(${(1 + arrive * 0.22).toFixed(3)})`);
    }
    if (markerSalem) {
      markerSalem.style.opacity = (1 - smooth(invLerp(0.55, 0.72, p)) * 0.28).toFixed(3);
    }

    // 6. Stage story copy transitions
    if (p < 0.20) setStage(0);
    else if (p < 0.48) setStage(1);
    else if (p < 0.78) setStage(2);
    else setStage(3);
  }

  function updateFromScroll() {
    if (!track || !sticky) return;
    const rect    = track.getBoundingClientRect();
    const stickyH = sticky.offsetHeight || window.innerHeight || 700;
    const travel  = Math.max(1, track.offsetHeight - stickyH);
    const p       = clamp(-rect.top / travel, 0, 1);
    render(p);
  }

  function scheduleUpdate() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      updateFromScroll();
    });
  }

  function init() {
    if (!track || !mapCamera || !routeGhost || !routeActive) return;

    const routePathStr = buildSmoothPath(WAYPOINTS, 0.22);
    routeGhost.setAttribute('d', routePathStr);
    routeActive.setAttribute('d', routePathStr);

    const salem   = WAYPOINTS[0];
    const deoghar = WAYPOINTS[WAYPOINTS.length - 1];
    if (dreamArc) {
      dreamArc.setAttribute('d', `M ${salem.x},${salem.y} Q ${salem.x - 18},${(salem.y + deoghar.y) * 0.5 - 24} ${deoghar.x},${deoghar.y}`);
    }

    // Build milestone waypoint pins once
    const svgNS = 'http://www.w3.org/2000/svg';
    stopNodes = [];
    if (waypointLayer) {
      waypointLayer.innerHTML = '';
      WAYPOINTS.forEach((wp) => {
        if (!featuredStops.includes(wp.name)) return;
        const g = document.createElementNS(svgNS, 'g');
        g.setAttribute('transform', `translate(${wp.x},${wp.y})`);
        g.style.opacity = '0';
        const c = document.createElementNS(svgNS, 'circle');
        c.setAttribute('r', '4');
        c.setAttribute('fill', '#fae08c');
        c.setAttribute('stroke', '#1a0a28');
        c.setAttribute('stroke-width', '1.4');
        const t = document.createElementNS(svgNS, 'text');
        t.textContent = wp.name;
        const onRight = wp.name === 'Visakhapatnam' || wp.name === 'Bhubaneswar' || wp.name === 'Tirupati';
        t.setAttribute('x', onRight ? '10' : '-10');
        t.setAttribute('y', '4');
        t.setAttribute('text-anchor', onRight ? 'start' : 'end');
        t.setAttribute('font-family', 'Cormorant Garamond, Georgia, serif');
        t.setAttribute('font-style', 'italic');
        t.setAttribute('font-size', '14');
        t.setAttribute('font-weight', '600');
        t.setAttribute('fill', 'rgba(247, 235, 212, 0.92)');
        t.setAttribute('paint-order', 'stroke');
        t.setAttribute('stroke', 'rgba(18, 8, 28, 0.94)');
        t.setAttribute('stroke-width', '3.5');
        g.appendChild(c);
        g.appendChild(t);
        waypointLayer.appendChild(g);
        stopNodes.push({ el: g, x: wp.x, y: wp.y, frac: 0 });
      });
    }

    totalLen = routeActive.getTotalLength();
    routeActive.style.strokeDasharray  = `${totalLen} ${totalLen}`;
    routeActive.style.strokeDashoffset = `${totalLen}`;

    stopNodes.forEach((st) => {
      let bestDist = Infinity, bestL = 0;
      for (let i = 0; i <= 240; i++) {
        const l = (i / 240) * totalLen;
        const pt = routeActive.getPointAtLength(l);
        const d = Math.hypot(pt.x - st.x, pt.y - st.y);
        if (d < bestDist) { bestDist = d; bestL = l; }
      }
      st.frac = bestL / totalLen;
    });

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      render(1);
      return;
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    updateFromScroll();
  }

  return { init, refresh: updateFromScroll };
})();
/* ═══════════════════════════════════════════════════════════
   8. APPLY REVEAL CLASSES TO SECTIONS
   ═══════════════════════════════════════════════════════════ */
function applyRevealClasses() {
  const revealMap = [
    ['.hero-section .vedic-verse',       'reveal'],
    ['.hero-section .vedic-sub',         'reveal'],
    ['.hero-section .hero-logo-wrapper', 'reveal'],
    ['.hero-section .event-meta',        'reveal'],
    ['.hero-section .countdown-container','reveal'],
    ['.family-section .section-header',  'reveal'],
    ['.groom-card',                      'reveal-left'],
    ['.family-connector',                'reveal'],
    ['.bride-card',                      'reveal-right'],
    ['.schedule-section .section-header','reveal'],
    ['.mini-calendar',                   'reveal'],
    ['.timeline-item',                   'reveal'],
    ['.schedule-actions',                'reveal'],
    ['.venue-card',                      'reveal'],
    ['.travel-card',                     'reveal'],
    ['.scratch-section .section-header', 'reveal'],
    ['.scratch-container',               'reveal'],
    ['.story-section .section-header',   'reveal'],
    ['.carousel-wrapper',                'reveal'],
    ['.invitation-footer',               'reveal'],
  ];

  revealMap.forEach(([selector, cls]) => {
    $$(selector).forEach(el => el.classList.add(cls));
  });
}

/* ═══════════════════════════════════════════════════════════
   9. INIT ON DOM READY
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  // Apply reveal classes before observer starts
  applyRevealClasses();

  // Initialize modules that don't need envelope opening
  AudioModule.init();
  ScrollTop.init();
  PetalsReveal.init();
  StoryCarousel.init();
  ComicLightbox.init();
  ScrollDiscovery.init();
  TravelGuide.init();
  JourneyMap.init();

  // Envelope opens everything else
  EnvelopeModule.init();

  // If user visits without overlay (e.g. direct link)
  // check after 5s if envelope was closed
  setTimeout(() => {
    const overlay = $('#envelope-overlay');
    if (overlay && !overlay.classList.contains('hidden')) {
      // Still showing — that's fine, waiting for user
    } else {
      ScrollAnimations.init();
      Countdown.init();
      ScrollDiscovery.showTrack();
      JourneyMap.refresh();
    }
  }, 5100);
});

/* ═══════════════════════════════════════════════════════════
   10. HANDLE VISIBILITY CHANGE (pause audio on tab switch)
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('visibilitychange', () => {
  const audio = $('#wedding-music');
  if (!audio) return;
  if (document.hidden) {
    audio.pause();
  }
  // Don't auto-resume — let user decide
});

/* ═══════════════════════════════════════════════════════════
   12. PAGE LOAD PROGRESS (optional subtle effect)
   ═══════════════════════════════════════════════════════════ */
window.addEventListener('load', () => {
  document.body.classList.add('loaded');
});
