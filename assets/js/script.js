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

  let current    = 0;
  let startX     = 0;
  let startY     = 0;
  let isDragging = false;
  let dragDeltaX = 0;

  const TOTAL = slides.length;

  function goTo(index, animate = true) {
    current = clamp(index, 0, TOTAL - 1);

    if (!animate) {
      track.style.transition = 'none';
    } else {
      track.style.transition = 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)';
    }

    track.style.transform = `translateX(-${current * 100}%)`;

    // Update dots
    dots.forEach((d, i) => {
      const isActive = i === current;
      d.classList.toggle('active', isActive);
      d.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
  }

  function next() { goTo(current === TOTAL - 1 ? 0 : current + 1); }
  function prev() { goTo(current === 0 ? TOTAL - 1 : current - 1); }

  // Touch / drag swipe
  function onTouchStart(e) {
    startX     = e.touches[0].clientX;
    startY     = e.touches[0].clientY;
    isDragging = true;
    dragDeltaX = 0;
    track.style.transition = 'none';
  }

  function onTouchMove(e) {
    if (!isDragging) return;
    dragDeltaX = e.touches[0].clientX - startX;
    const dragDeltaY = e.touches[0].clientY - startY;

    // If mostly vertical, don't interfere with page scroll
    if (Math.abs(dragDeltaY) > Math.abs(dragDeltaX) && Math.abs(dragDeltaX) < 10) {
      isDragging = false;
      return;
    }

    // Move track
    const base = current * 100;
    const offset = (dragDeltaX / (wrapper.offsetWidth || 375)) * 100;
    track.style.transform = `translateX(calc(-${base}% + ${dragDeltaX}px))`;
  }

  function onTouchEnd() {
    if (!isDragging) return;
    isDragging = false;

    const SWIPE_THRESHOLD = 50;
    if (dragDeltaX < -SWIPE_THRESHOLD) {
      next();
    } else if (dragDeltaX > SWIPE_THRESHOLD) {
      prev();
    } else {
      goTo(current); // snap back
    }
    setTimeout(() => { dragDeltaX = 0; }, 50);
  }

  // Auto-advance every 9s (paused when hovering or reading comic lightbox)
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

    // Dot navigation
    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => { goTo(i); resetAuto(); });
    });

    // Touch swipe on the wrapper + pause while reading on hover
    if (wrapper) {
      wrapper.addEventListener('touchstart', onTouchStart, { passive: true });
      wrapper.addEventListener('touchmove',  onTouchMove,  { passive: true });
      wrapper.addEventListener('touchend',   onTouchEnd,   { passive: true });
      wrapper.addEventListener('mouseenter', () => clearInterval(autoTimer));
      wrapper.addEventListener('mouseleave', () => startAuto());
    }

    // Keyboard navigation
    wrapper && wrapper.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft')  { prev(); resetAuto(); }
      if (e.key === 'ArrowRight') { next(); resetAuto(); }
    });

    goTo(0, false);
    startAuto();
  }

  return { init, pauseAuto, resumeAuto, isDraggingMoved: () => Math.abs(dragDeltaX) > 10 };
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
    modal.setAttribute('aria-label', 'Comic chapter reader');
    modal.innerHTML = `
      <button type="button" class="comic-lightbox-close" aria-label="Close comic reader">✕</button>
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
    modalImg.alt = alt || 'Story comic';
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
    $$('.slide-comic-container').forEach(box => {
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
   7d. GEOGRAPHICAL JOURNEY MAP (DEOGHAR → SALEM)
   ═══════════════════════════════════════════════════════════ */
const JourneyMap = (() => {
  const track      = $('#journeyTrack');
  const sticky     = $('#journeySticky');
  const camera     = $('#journeyCamera');
  const routeGuide = $('#journeyRouteGuide');
  const maskPath   = $('#journeyRouteMaskPath');
  const traveler   = $('#journeyTraveler');
  const florals    = $('#journeyFlorals');
  const scrollHint = $('#journeyScrollHint');
  const progFill   = $('#journeyProgressFill');
  const stepDots   = $$('.journey-step-dot');
  const stages     = $$('.journey-stage-copy');
  const deogharPin = $('#pinDeogharGlow');
  const salemPin   = $('#pinSalemGlow');

  let totalLen = 0;
  let lastStage = -1;
  let rafPending = false;

  // Coordinates inside viewBox 0 0 360 440
  const DEOGHAR = { x: 220.9, y: 195.9 };
  const SALEM   = { x: 131.2, y: 345.3 };
  const CENTER  = { x: 180, y: 220 };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t) {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  function setStage(idx) {
    if (idx === lastStage) return;
    lastStage = idx;
    stages.forEach((el, i) => el.classList.toggle('active', i === idx));
    stepDots.forEach((el, i) => el.classList.toggle('active', i <= idx));
  }

  function render(p) {
    if (!camera || !routeGuide || !maskPath) return;

    // 1. Update top progress bar & scroll hint
    if (progFill) progFill.style.width = `${(p * 100).toFixed(1)}%`;
    if (scrollHint) scrollHint.classList.toggle('hidden', p > 0.06);

    // 2. Route reveal progress (0 -> 1 across p = 0.14 .. 0.80)
    const routeRaw  = clamp((p - 0.14) / 0.66, 0, 1);
    const routeProg = smoothstep(routeRaw);

    if (totalLen > 0) {
      maskPath.style.strokeDashoffset = (totalLen * (1 - routeProg)).toFixed(2);
    }

    // 3. Move golden traveller marker along the exact Bezier route
    let pt = DEOGHAR;
    if (totalLen > 0) {
      pt = routeGuide.getPointAtLength(routeProg * totalLen);
    }
    if (traveler) {
      traveler.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`);
      const showTraveler = routeProg > 0.015 && routeProg < 0.985;
      traveler.style.opacity = showTraveler ? '1' : '0';
    }

    // 4. Synchronized camera pan & zoom across 3 phases
    let focusX = DEOGHAR.x;
    let focusY = DEOGHAR.y;
    let scale  = 1.62;

    if (p <= 0.18) {
      // Phase 1: Focus on Deoghar, Jharkhand
      const t = smoothstep(p / 0.18);
      focusX = lerp(DEOGHAR.x - 10, DEOGHAR.x - 14, t);
      focusY = lerp(DEOGHAR.y + 4, DEOGHAR.y + 10, t);
      scale  = lerp(1.68, 1.48, t);
    } else if (p <= 0.78) {
      // Phase 2: Pull slightly wider & pan smoothly south following the traveler
      const t = (p - 0.18) / 0.60;
      const zoomDip = Math.sin(t * Math.PI); // pulls out mid-journey so India route shines
      focusX = lerp(pt.x, CENTER.x + 8, zoomDip * 0.45);
      focusY = lerp(pt.y, CENTER.y + 35, zoomDip * 0.25);
      scale  = lerp(1.48, 1.56, t) - (zoomDip * 0.30);
    } else {
      // Phase 3: Zoom smoothly into Salem, Tamil Nadu
      const t = smoothstep((p - 0.78) / 0.22);
      focusX = lerp(SALEM.x + 6, SALEM.x + 4, t);
      focusY = lerp(SALEM.y - 12, SALEM.y - 8, t);
      scale  = lerp(1.56, 1.84, t);
    }

    const tx = CENTER.x - focusX * scale;
    const ty = CENTER.y - focusY * scale;
    camera.setAttribute('transform', `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(3)})`);

    // 5. Floating decorative florals & city highlights
    if (florals) {
      const floralVis = clamp(Math.sin(routeProg * Math.PI) * 1.15, 0, 0.95);
      const driftY = (0.5 - routeProg) * 16;
      florals.style.opacity = floralVis.toFixed(2);
      florals.setAttribute('transform', `translate(0, ${driftY.toFixed(2)})`);
    }

    if (deogharPin) {
      deogharPin.style.opacity = p < 0.30 ? '1' : '0.45';
    }
    if (salemPin) {
      salemPin.style.opacity = p > 0.72 ? '1' : '0.35';
    }

    // 6. Stage story caption cross-fade
    if (p < 0.22) {
      setStage(0);
    } else if (p < 0.78) {
      setStage(1);
    } else {
      setStage(2);
    }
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
    if (!track || !camera || !routeGuide || !maskPath) return;

    totalLen = routeGuide.getTotalLength();
    maskPath.style.strokeDasharray  = `${totalLen} ${totalLen}`;
    maskPath.style.strokeDashoffset = `${totalLen}`;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      // Show completed journey map cleanly without scroll lock
      maskPath.style.strokeDashoffset = '0';
      camera.setAttribute('transform', 'translate(0, 0) scale(1)');
      if (progFill) progFill.style.width = '100%';
      if (scrollHint) scrollHint.classList.add('hidden');
      if (traveler) traveler.style.opacity = '0';
      setStage(2);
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
