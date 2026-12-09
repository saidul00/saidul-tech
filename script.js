(function () {
  'use strict';

  var STORAGE_KEY = 'theme';
  var root = document.documentElement;
  var themeToggle = document.getElementById('theme-toggle');
  var metaThemeColor = document.getElementById('meta-theme-color');
  var copyBtn = document.getElementById('copy-email-btn');
  var copyLabel = document.getElementById('copy-email-label');
  var scrollRange = document.getElementById('scroll-range');
  var sliderFill = document.getElementById('slider-fill');
  var sliderThumb = document.getElementById('slider-thumb');
  var sliderTicks = document.getElementById('slider-ticks');
  var sliderSectionLabel = document.getElementById('slider-section-label');
  var headerProgressBar = document.getElementById('header-progress-bar');
  var copyResetTimer = null;
  var isScrubbing = false;

  var SECTIONS = [
    { id: 'top', label: 'Intro' },
    { id: 'projects', label: 'Projects' },
    { id: 'experience', label: 'Experience' },
    { id: 'contact', label: 'Contact' }
  ];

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

  function fallbackCopyText(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    var copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (e) {
      copied = false;
    }
    document.body.removeChild(textarea);
    return copied;
  }

  function showCopiedState() {
    if (!copyBtn || !copyLabel) return;
    copyBtn.classList.add('is-copied');
    copyLabel.textContent = 'Copied!';

    if (copyResetTimer) {
      window.clearTimeout(copyResetTimer);
    }

    copyResetTimer = window.setTimeout(function () {
      copyBtn.classList.remove('is-copied');
      copyLabel.textContent = 'Copy Email';
    }, 2000);
  }

  function initCopyEmail() {
    if (!copyBtn) return;

    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      if (!email) return;

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(showCopiedState).catch(function () {
          if (fallbackCopyText(email)) {
            showCopiedState();
          }
        });
      } else if (fallbackCopyText(email)) {
        showCopiedState();
      }
    });
  }

  function getMaxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function getSectionStops() {
    var maxScroll = getMaxScroll();
    return SECTIONS.map(function (section, index) {
      var el = document.getElementById(section.id);
      var top = 0;
      if (el && index > 0) {
        top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 88);
      }
      var pct = maxScroll > 0 ? Math.min(100, Math.max(0, (top / maxScroll) * 100)) : 0;
      return {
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
      tick.style.left = stop.pct + '%';
      tick.setAttribute('data-pct', String(stop.pct));
      sliderTicks.appendChild(tick);
    });
  }

  function syncScrollSlider() {
    if (!scrollRange || !sliderFill || !sliderThumb || !sliderSectionLabel) return;

    var maxScroll = getMaxScroll();
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
    var pct = progress * 100;

    if (!isScrubbing) {
      scrollRange.value = String(Math.round(progress * 1000));
    }

    sliderFill.style.width = pct.toFixed(2) + '%';
    sliderThumb.style.left = pct.toFixed(2) + '%';

    if (headerProgressBar) {
      headerProgressBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    }

    var stops = getSectionStops();
    var activeLabel = stops[0].label;
    var triggerY = scrollY + window.innerHeight * 0.28;

    if (maxScroll > 0 && scrollY >= maxScroll - 24) {
      activeLabel = stops[stops.length - 1].label;
    } else {
      for (var i = 0; i < stops.length; i++) {
        if (triggerY >= stops[i].top) {
          activeLabel = stops[i].label;
        }
      }
    }

    if (sliderSectionLabel.textContent !== activeLabel) {
      sliderSectionLabel.textContent = activeLabel;
      scrollRange.setAttribute('aria-valuetext', activeLabel);
    }

    if (sliderTicks) {
      var ticks = sliderTicks.querySelectorAll('.slider-tick');
      ticks.forEach(function (tick) {
        var tickPct = parseFloat(tick.getAttribute('data-pct') || '0');
        tick.classList.toggle('is-passed', pct + 0.5 >= tickPct);
      });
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
        syncScrollSlider();
      });
    }

    function updateLayout() {
      renderTicks(getSectionStops());
      syncScrollSlider();
    }

    scrollRange.addEventListener('input', function () {
      isScrubbing = true;
      var maxScroll = getMaxScroll();
      var targetY = (Number(scrollRange.value) / 1000) * maxScroll;
      window.scrollTo({ top: targetY, behavior: 'auto' });
      syncScrollSlider();
    });

    scrollRange.addEventListener('change', function () {
      isScrubbing = false;
      syncScrollSlider();
    });

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', updateLayout, { passive: true });
    window.addEventListener('load', updateLayout);

    updateLayout();
  }

  initTheme();
  initCopyEmail();
  initScrollSlider();
})();
