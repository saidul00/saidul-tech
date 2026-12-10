(function () {
  'use strict';

  var STORAGE_KEY = 'theme';
  var root = document.documentElement;
  var themeToggle = document.getElementById('theme-toggle');
  var metaThemeColor = document.getElementById('meta-theme-color');
  var scrollSlider = document.querySelector('.scroll-slider');
  var scrollRange = document.getElementById('scroll-range');
  var sliderFill = document.getElementById('slider-fill');
  var sliderThumb = document.getElementById('slider-thumb');
  var sliderTicks = document.getElementById('slider-ticks');
  var sliderSectionLabel = document.getElementById('slider-section-label');

  var SECTIONS = [
    { id: 'top', label: 'Intro' },
    { id: 'projects', label: 'Projects' },
    { id: 'experience', label: 'Experience' },
    { id: 'contact', label: 'Contact' }
  ];

  var activeIndex = 0;
  var jumpLockTimer = null;
  var isProgrammaticJump = false;

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    var isLight = theme === 'light';

    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(isLight));
      themeToggle.setAttribute(
        'aria-label',
        isLight ? 'Switch to dark mode' : 'Switch to light mode'
      );
    }

    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', isLight ? '#fafafa' : '#0a0a0b');
    }
  }

  function initTheme() {
    var current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    applyTheme(current);

    if (!themeToggle) return;
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {
        // Ignore storage errors in restricted browsing contexts.
      }
    });
  }

  function getMaxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function getSectionStops() {
    var maxScroll = getMaxScroll();
    var lastIndex = SECTIONS.length - 1;

    return SECTIONS.map(function (section, index) {
      var el = document.getElementById(section.id);
      var top = 0;
      if (el && index > 0) {
        top = Math.min(maxScroll, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 82));
      }
      var pct = lastIndex > 0 ? (index / lastIndex) * 100 : 0;
      return {
        index: index,
        id: section.id,
        label: section.label,
        top: top,
        pct: pct
      };
    });
  }

  function renderTicks(stops) {
    if (!sliderTicks) return;
    sliderTicks.innerHTML = '';
    stops.forEach(function (stop) {
      var tick = document.createElement('span');
      tick.className = 'slider-tick';
      tick.style.left = stop.pct.toFixed(2) + '%';
      tick.setAttribute('data-index', String(stop.index));
      sliderTicks.appendChild(tick);
    });
  }

  function triggerRubberSnap(direction) {
    if (sliderThumb) {
      sliderThumb.classList.remove('is-snapping');
      void sliderThumb.offsetWidth;
      sliderThumb.classList.add('is-snapping');
    }

    if (sliderSectionLabel) {
      sliderSectionLabel.classList.remove('is-snapping');
      void sliderSectionLabel.offsetWidth;
      sliderSectionLabel.classList.add('is-snapping');
    }

    if (scrollSlider && direction !== 0) {
      scrollSlider.classList.remove('is-snapping-down', 'is-snapping-up');
      void scrollSlider.offsetWidth;
      scrollSlider.classList.add(direction > 0 ? 'is-snapping-down' : 'is-snapping-up');
    }
  }

  function setSliderToIndex(nextIndex, stops, animate) {
    if (!scrollRange || !sliderFill || !sliderThumb || !sliderSectionLabel) return;

    var clamped = Math.min(stops.length - 1, Math.max(0, nextIndex));
    var stop = stops[clamped];
    var direction = clamped - activeIndex;
    activeIndex = clamped;

    scrollRange.value = String(clamped);
    scrollRange.setAttribute('aria-valuetext', stop.label);

    sliderFill.style.width = stop.pct.toFixed(2) + '%';
    sliderThumb.style.left = stop.pct.toFixed(2) + '%';

    if (sliderSectionLabel.textContent !== stop.label) {
      sliderSectionLabel.textContent = stop.label;
    }

    if (sliderTicks) {
      var ticks = sliderTicks.querySelectorAll('.slider-tick');
      ticks.forEach(function (tick) {
        var idx = Number(tick.getAttribute('data-index'));
        tick.classList.toggle('is-passed', idx <= clamped);
        tick.classList.toggle('is-active', idx === clamped);
      });
    }

    if (animate && direction !== 0) {
      triggerRubberSnap(direction);
    }
  }

  function detectActiveIndex(stops) {
    var maxScroll = getMaxScroll();
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var triggerY = scrollY + window.innerHeight * 0.28;

    if (maxScroll > 0 && scrollY >= maxScroll - 24) {
      return stops.length - 1;
    }

    var detected = 0;
    for (var i = 0; i < stops.length; i++) {
      if (triggerY >= stops[i].top) {
        detected = i;
      }
    }
    return detected;
  }

  function syncFromScroll() {
    if (isProgrammaticJump) return;
    var stops = getSectionStops();
    var nextIndex = detectActiveIndex(stops);
    if (nextIndex !== activeIndex) {
      setSliderToIndex(nextIndex, stops, true);
    }
  }

  function initScrollSlider() {
    if (!scrollRange) return;

    var rafPending = false;
    function scheduleSync() {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(function () {
        rafPending = false;
        syncFromScroll();
      });
    }

    function updateLayout() {
      var stops = getSectionStops();
      renderTicks(stops);
      var current = detectActiveIndex(stops);
      setSliderToIndex(current, stops, false);
    }

    scrollRange.addEventListener('input', function () {
      var stops = getSectionStops();
      var targetIndex = Number(scrollRange.value);
      var targetStop = stops[targetIndex];
      if (!targetStop) return;

      isProgrammaticJump = true;
      if (jumpLockTimer) {
        window.clearTimeout(jumpLockTimer);
      }
      jumpLockTimer = window.setTimeout(function () {
        isProgrammaticJump = false;
      }, 700);

      setSliderToIndex(targetIndex, stops, targetIndex !== activeIndex);
      window.scrollTo({ top: targetStop.top, behavior: 'smooth' });
    });

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', updateLayout, { passive: true });
    window.addEventListener('load', updateLayout);

    updateLayout();
  }

  function initProjectAnimations() {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));
    if (!cards.length) return;

    var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasScrolled = (window.scrollY || window.pageYOffset || 0) > 8;
    var visibleSet = new Set();
    var juggleTimer = null;

    var JUGGLE_FRAMES = [
      'https://ex4mple.c0m/bl9g/2x6/a',
      'ex9m.c0/b7k/2q4/x9K',
      'x7p.co/9kQ2mP',
      '.../aQ4vL8',
      '.../zT7nR3',
      '.../mP3wK9',
      '.../cV8jQ2',
      '.../9xK4bL'
    ];

    function stopUrlJuggle(card) {
      var urlDisplay = card.querySelector('.url-display');
      if (!urlDisplay) return;
      if (juggleTimer) {
        window.clearTimeout(juggleTimer);
        juggleTimer = null;
      }
      urlDisplay.classList.remove('is-juggling', 'is-shortened');
      urlDisplay.textContent = urlDisplay.getAttribute('data-long') || '';
    }

    function startUrlJuggle(card) {
      var urlDisplay = card.querySelector('.url-display');
      if (!urlDisplay) return;

      stopUrlJuggle(card);
      var shortText = urlDisplay.getAttribute('data-short') || '.../fkF8LK';

      if (reduceMotion) {
        urlDisplay.textContent = shortText;
        urlDisplay.classList.add('is-shortened');
        return;
      }

      urlDisplay.classList.add('is-juggling');
      var step = 0;

      function nextFrame() {
        if (!card.classList.contains('is-playing')) return;
        if (step < JUGGLE_FRAMES.length) {
          urlDisplay.textContent = JUGGLE_FRAMES[step];
          step += 1;
          juggleTimer = window.setTimeout(nextFrame, 65);
        } else {
          urlDisplay.classList.remove('is-juggling');
          void urlDisplay.offsetWidth;
          urlDisplay.textContent = shortText;
          urlDisplay.classList.add('is-shortened');
          juggleTimer = null;
        }
      }

      juggleTimer = window.setTimeout(nextFrame, 75);
    }

    function playCard(card) {
      if (card.classList.contains('is-playing')) {
        card.classList.remove('is-playing');
        void card.offsetWidth;
      }
      card.classList.add('is-playing');
      startUrlJuggle(card);
    }

    function resetCard(card) {
      card.classList.remove('is-playing');
      stopUrlJuggle(card);
    }

    if (canHover) {
      cards.forEach(function (card) {
        card.addEventListener('mouseenter', function () {
          playCard(card);
        });
        card.addEventListener('mouseleave', function () {
          resetCard(card);
        });
        card.addEventListener('focusin', function () {
          playCard(card);
        });
        card.addEventListener('focusout', function (event) {
          if (!card.contains(event.relatedTarget)) {
            resetCard(card);
          }
        });
      });
    }

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            var card = entry.target;
            if (entry.isIntersecting) {
              visibleSet.add(card);
              if (hasScrolled) {
                playCard(card);
              }
            } else {
              visibleSet.delete(card);
              resetCard(card);
            }
          });
        },
        { threshold: 0.35 }
      );

      cards.forEach(function (card) {
        observer.observe(card);
      });
    }

    function onFirstScroll() {
      if ((window.scrollY || window.pageYOffset || 0) <= 4) return;
      hasScrolled = true;
      visibleSet.forEach(function (card) {
        if (!card.classList.contains('is-playing')) {
          playCard(card);
        }
      });
      window.removeEventListener('scroll', onFirstScroll);
    }

    if (!hasScrolled) {
      window.addEventListener('scroll', onFirstScroll, { passive: true });
    }
  }

  function initCursorGlow() {
    var glow = document.getElementById('cursor-glow');
    if (!glow) return;

    var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || reduceMotion) return;

    var targetX = 0;
    var targetY = 0;
    var rafId = null;

    function updateGlow() {
      rafId = null;
      glow.style.setProperty('--cursor-x', targetX.toFixed(1) + 'px');
      glow.style.setProperty('--cursor-y', targetY.toFixed(1) + 'px');
    }

    document.addEventListener(
      'pointermove',
      function (event) {
        if (event.pointerType === 'touch') return;
        targetX = event.clientX;
        targetY = event.clientY;
        glow.classList.add('is-active');
        if (!rafId) {
          rafId = window.requestAnimationFrame(updateGlow);
        }
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', function () {
      glow.classList.remove('is-active');
    });
  }

  initTheme();
  initScrollSlider();
  initProjectAnimations();
  initCursorGlow();
})();
