/* ==========================================================
   Theme, language and page slide logic
   Page order: 0 = Projets, 1 = About Me, 2 = Contact
   ========================================================== */
(function () {
  var ORDER = ['projets', 'about', 'contact'];
  var DURATION = 200; // ms, keep equal to --slide in style.css

  // Text of the toggles' accessible labels (screen readers)
  var STRINGS = {
    en: { toLight: 'Switch to light theme', toDark: 'Switch to dark theme', lang: 'Switch language to French', nav: 'Main', top: 'Back to top' },
    fr: { toLight: 'Passer au thème clair', toDark: 'Passer au thème sombre', lang: 'Changer la langue en anglais', nav: 'Navigation principale', top: 'Retour en haut' }
  };
  var THEME_COLOR = { dark: '#1E2A2F', light: '#CAD2C5' };

  var root = document.documentElement;
  var current = root.getAttribute('data-page');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var leaving = false;

  function load() {
    var a = null, b = null;
    try { a = JSON.parse(localStorage.getItem('portfolio')); } catch (e) {}
    try { b = JSON.parse(window.name).portfolio; } catch (e) {}
    var best = (b && (!a || b.t >= a.t)) ? b : a;
    return best || {};
  }
  function save() {
    var data = { theme: theme, lang: lang, t: Date.now() };
    try { localStorage.setItem('portfolio', JSON.stringify(data)); } catch (e) {}
    try { window.name = JSON.stringify({ portfolio: data }); } catch (e) {}
  }

  // ---- Step 1: theme and language, applied before the page is painted ----
  // Defaults: dark theme, English. Choices are remembered between pages and visits.
  var saved = load();
  var theme = saved.theme === 'light' ? 'light' : 'dark';
  var lang = saved.lang === 'fr' ? 'fr' : 'en';
  root.setAttribute('data-theme', theme);
  root.setAttribute('lang', lang);

  // ---- Step 2: slide direction ----
  // Next page in the loop (1->2, 2->3, 3->1) = forward, anything else = back.
  function direction(from, to) {
    var diff = (ORDER.indexOf(to) - ORDER.indexOf(from) + ORDER.length) % ORDER.length;
    return diff === 1 ? 'forward' : 'back';
  }

  var from = null;
  try {
    from = sessionStorage.getItem('slideFrom');
    sessionStorage.removeItem('slideFrom');
  } catch (e) {}
  if (ORDER.indexOf(from) === -1 || from === current) from = null;
  if (from && !reduceMotion) root.setAttribute('data-enter', direction(from, current));

  document.addEventListener('DOMContentLoaded', function () {
    var nav = document.querySelector('.nav');
    var indicator = nav.querySelector('.indicator');
    var themeBtn = document.querySelector('.theme-toggle');
    var langBtn = document.querySelector('.lang-toggle');
    var titleEl = document.querySelector('title');
    var descEl = document.querySelector('meta[name="description"]');
    var colorEl = document.querySelector('meta[name="theme-color"]');

    // ---- Back-to-top button (created here, so it exists on all 3 pages) ----
    var topBtn = document.createElement('button');
    topBtn.className = 'to-top';
    topBtn.type = 'button';
    topBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V5M6 11l6-6 6 6"/></svg>';
    document.body.appendChild(topBtn);

    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    function toggleTop() { topBtn.classList.toggle('visible', window.scrollY > 400); }
    window.addEventListener('scroll', toggleTop, { passive: true });
    toggleTop();

    // ---- Nav indicator ----
    function place(key) {
      var link = nav.querySelector('[data-go="' + key + '"]');
      indicator.style.width = link.offsetWidth + 'px';
      indicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    }
    function snap(key) {
      indicator.classList.remove('ready');
      place(key);
      void indicator.offsetWidth; // apply without animating
      indicator.classList.add('ready');
    }

    // ---- Labels that depend on theme/language ----
    function updateLabels() {
      var s = STRINGS[lang];
      themeBtn.setAttribute('aria-label', theme === 'dark' ? s.toLight : s.toDark);
      langBtn.setAttribute('aria-label', s.lang);
      nav.setAttribute('aria-label', s.nav);
      topBtn.setAttribute('aria-label', s.top);
      if (titleEl && titleEl.getAttribute('data-' + lang)) document.title = titleEl.getAttribute('data-' + lang);
      if (descEl && descEl.getAttribute('data-' + lang)) descEl.setAttribute('content', descEl.getAttribute('data-' + lang));
      if (colorEl) colorEl.setAttribute('content', THEME_COLOR[theme]);
    }
    updateLabels();

    themeBtn.addEventListener('click', function () {
      theme = theme === 'dark' ? 'light' : 'dark';
      if (!reduceMotion) {
        root.classList.add('theme-anim');
        setTimeout(function () { root.classList.remove('theme-anim'); }, 450);
      }
      root.setAttribute('data-theme', theme);
      save();
      updateLabels();
    });

    langBtn.addEventListener('click', function () {
      lang = lang === 'en' ? 'fr' : 'en';
      root.setAttribute('lang', lang);
      save();
      updateLabels();
      snap(current); // link widths changed with the language
    });

    // ---- Step 3: the bar under the nav slides from the old link to the new one ----
    snap(from || current);
    if (from) requestAnimationFrame(function () { place(current); });

    window.addEventListener('resize', function () { snap(current); });
    window.addEventListener('load', function () { snap(current); });

    // ---- Videos: the picture is replaced by a YouTube player only on click ----
    function stopVideos(scope) {
      scope.querySelectorAll('.splash-media.is-playing').forEach(function (media) {
        var frame = media.querySelector('iframe');
        if (frame) frame.remove();
        media.classList.remove('is-playing');
      });
    }

    document.querySelectorAll('.splash-media[data-youtube]').forEach(function (media) {
      media.querySelector('.play').addEventListener('click', function () {
        var frame = document.createElement('iframe');
var raw = media.getAttribute('data-youtube');
        var match = raw.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
        var id = match ? match[1] : raw;   // accepts a full YouTube link or just the ID
        frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
        frame.title = 'YouTube video player';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        media.appendChild(frame);
        media.classList.add('is-playing');
      });
    });

    // ---- Project accordions ----
    document.querySelectorAll('.project-title button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var project = btn.closest('.project');
        var open = project.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (!open) stopVideos(project);   // closing a project stops its video
      });
    });

    // ---- Contribution drop-downs ----
    document.querySelectorAll('.contrib-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.contrib-item');
        var open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    
    // ---- Step 4: on click, play the exit animation, remember where we are, navigate ----
    document.querySelectorAll('[data-go]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();

        var target = link.getAttribute('data-go');
        if (target === current || leaving) return;
        if (reduceMotion) { window.location.href = link.href; return; }

        leaving = true;
        try { sessionStorage.setItem('slideFrom', current); } catch (err) {}
        root.setAttribute('data-leave', direction(current, target));
        setTimeout(function () { window.location.href = link.href; }, DURATION);
      });
    });
  });

  // Page restored from the browser cache (Back button): reset the state.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      leaving = false;
      root.removeAttribute('data-leave');
      root.removeAttribute('data-enter');
    }
  });
})();
