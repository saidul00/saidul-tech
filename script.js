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

  function initProjectInteractions() {
    var grid = document.getElementById('projects-grid');
    if (!grid) return;

    var cards = Array.prototype.slice.call(grid.querySelectorAll('.project-card'));
    var preview = document.getElementById('project-preview');
    var previewTitle = document.getElementById('preview-title');
    var previewFlow = document.getElementById('preview-flow');

    var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    if (!canHover) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var targetX = 0;
    var targetY = 0;
    var currentX = 0;
    var currentY = 0;
    var isPreviewVisible = false;
    var previewRafId = null;

    function clampPreviewPosition(clientX, clientY) {
      if (!preview) return { x: clientX + 18, y: clientY + 18 };
      var rect = preview.getBoundingClientRect();
      var width = rect.width || 280;
      var height = rect.height || 56;
      var pad = 12;
      var nextX = clientX + 18;
      var nextY = clientY + 18;

      if (nextX + width + pad > window.innerWidth) {
        nextX = Math.max(pad, clientX - width - 18);
      }
      if (nextY + height + pad > window.innerHeight) {
        nextY = Math.max(pad, clientY - height - 18);
      }
      return { x: nextX, y: nextY };
    }

    function stepPreview() {
      if (!preview || !isPreviewVisible) {
        previewRafId = null;
        return;
      }

      if (reduceMotion) {
        currentX = targetX;
        currentY = targetY;
      } else {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;
      }

      preview.style.setProperty('--px', currentX.toFixed(1) + 'px');
      preview.style.setProperty('--py', currentY.toFixed(1) + 'px');

      if (!reduceMotion && (Math.abs(targetX - currentX) > 0.25 || Math.abs(targetY - currentY) > 0.25)) {
        previewRafId = window.requestAnimationFrame(stepPreview);
      } else {
        previewRafId = null;
      }
    }

    function ensurePreviewLoop() {
      if (!previewRafId && isPreviewVisible) {
        previewRafId = window.requestAnimationFrame(stepPreview);
      }
    }

    grid.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      grid.classList.add('is-tracking');

      cards.forEach(function (card) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', (event.clientX - rect.left).toFixed(1) + 'px');
        card.style.setProperty('--mouse-y', (event.clientY - rect.top).toFixed(1) + 'px');
      });

      if (isPreviewVisible) {
        var pos = clampPreviewPosition(event.clientX, event.clientY);
        targetX = pos.x;
        targetY = pos.y;
        ensurePreviewLoop();
      }
    });

    grid.addEventListener('pointerleave', function () {
      grid.classList.remove('is-tracking');
      isPreviewVisible = false;
      if (preview) {
        preview.classList.remove('is-visible');
      }
      cards.forEach(function (card) {
        card.classList.remove('is-animating');
        card.style.removeProperty('--mouse-x');
        card.style.removeProperty('--mouse-y');
      });
    });

    cards.forEach(function (card) {
      card.addEventListener('mouseenter', function (event) {
        card.classList.remove('is-animating');
        void card.offsetWidth;
        card.classList.add('is-animating');

        if (preview && previewTitle && previewFlow && !reduceMotion) {
          previewTitle.textContent = card.getAttribute('data-preview-title') || '';
          previewFlow.textContent = card.getAttribute('data-preview-flow') || '';
          var pos = clampPreviewPosition(event.clientX, event.clientY);
          targetX = pos.x;
          targetY = pos.y;
          if (!isPreviewVisible) {
            currentX = pos.x;
            currentY = pos.y;
            preview.style.setProperty('--px', currentX.toFixed(1) + 'px');
            preview.style.setProperty('--py', currentY.toFixed(1) + 'px');
          }
          isPreviewVisible = true;
          preview.classList.add('is-visible');
          ensurePreviewLoop();
        }
      });

      card.addEventListener('mouseleave', function () {
        card.classList.remove('is-animating');
        if (preview) {
          isPreviewVisible = false;
          preview.classList.remove('is-visible');
        }
      });

      card.addEventListener('focusin', function () {
        card.classList.remove('is-animating');
        void card.offsetWidth;
        card.classList.add('is-animating');
      });

      card.addEventListener('focusout', function (event) {
        if (!card.contains(event.relatedTarget)) {
          card.classList.remove('is-animating');
        }
      });
    });
  }

  initTheme();
  initScrollSlider();
  initProjectInteractions();
})();
