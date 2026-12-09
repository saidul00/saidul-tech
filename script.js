(function () {
  'use strict';

  var STORAGE_KEY = 'theme';
  var root = document.documentElement;
  var themeToggle = document.getElementById('theme-toggle');
  var metaThemeColor = document.getElementById('meta-theme-color');
  var copyBtn = document.getElementById('copy-email-btn');
  var copyLabel = document.getElementById('copy-email-label');
  var copyResetTimer = null;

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

  initTheme();
  initCopyEmail();
})();
