/* ==========================================================================
   Astoria Roofing: faq.html
   Loads after js/astoria.js (which keeps one answer open per topic list).
     1. Live search over the questions and answers
     2. Topic rail: click jumps to a topic, the active topic follows the
        reader (sidebar on desktop, sticky chip row on tablets and phones)
   ========================================================================== */
(function () {
  'use strict';

  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var groups = $$('.ar-fq-group');
  if (!groups.length) return;
  var rail = document.querySelector('.ar-fq-rail');
  var railLinks = rail ? $$('a[href^="#"]', rail) : [];
  var CHIPS = window.matchMedia('(max-width: 63.99rem)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var updateRail = function () {};
  function linkFor(id) { return railLinks.filter(function (a) { return a.getAttribute('href') === '#' + id; })[0]; }


  /* 1. Live search ----------------------------------------------------------
     Hides questions that don't match, hides empty topics (and dims them in the
     rail), and opens only the first match on the page. */
  var search = document.getElementById('faq-search');
  if (search) {
    var status = document.querySelector('[data-faq-status]');
    var empty = document.querySelector('[data-faq-empty]');
    var defaultStatus = status ? status.textContent : '';
    var timer;
    var norm = function (s) { return s.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim(); };

    var runSearch = function () {
      var q = norm(search.value), matches = 0, opened = false;
      groups.forEach(function (group) {
        var inGroup = 0;
        $$('details', group).forEach(function (d) {
          var hit = !q || norm(d.textContent).indexOf(q) !== -1;
          d.hidden = !hit;
          if (q) {
            d.open = hit && !opened;
            if (hit) opened = true;
          }
          if (hit) inGroup++;
        });
        group.hidden = inGroup === 0;
        matches += inGroup;
        var link = linkFor(group.id);
        if (link) link.parentNode.classList.toggle('is-empty', inGroup === 0);
      });
      if (empty) empty.hidden = matches !== 0;
      if (status) {
        var term = search.value.trim();
        status.textContent = !q ? defaultStatus
          : matches === 0 ? 'No questions match “' + term + '”'
          : matches + (matches === 1 ? ' question matches' : ' questions match') + ' “' + term + '”';
      }
      updateRail();
    };

    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(runSearch, 120); });
    search.addEventListener('search', runSearch);
    search.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      runSearch();
      var first = groups.filter(function (g) { return !g.hidden; })[0];
      if (first) goTo(first);
    });
    var clear = document.querySelector('[data-faq-clear]');
    if (clear) clear.addEventListener('click', function () { search.value = ''; runSearch(); search.focus(); });
  }


  /* 2. Topic rail -----------------------------------------------------------
     Active topic = the last visible group whose heading has passed a line just
     under the sticky header (or under the sticky chip row). A click scrolls to
     the topic and holds that choice until the scroll ends, so the highlight
     doesn't flicker through the topics in between. */
  var activeId = null;
  var lockUntil = 0;

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    railLinks.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) {
        a.setAttribute('aria-current', 'true');
        // Chip row: keep the active topic in view inside the scroller.
        var list = a.closest('.ar-fq-rail__list');
        if (list && list.scrollWidth > list.clientWidth) {
          list.scrollTo({ left: a.parentNode.offsetLeft - 16, behavior: reduce.matches ? 'auto' : 'smooth' });
        }
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  function goTo(group) {
    lockUntil = Date.now() + 1200;
    setActive(group.id);
    group.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    var title = group.querySelector('.ar-fq-group__title');
    if (title) {
      title.setAttribute('tabindex', '-1');
      title.focus({ preventScroll: true });
    }
    if (window.history && history.replaceState) history.replaceState(null, '', '#' + group.id);
  }

  if (rail && railLinks.length) {
    var ticking = false;
    updateRail = function () {
      ticking = false;
      if (Date.now() < lockUntil) return;
      var railBox = rail.getBoundingClientRect();
      var line = CHIPS.matches && railBox.bottom > 0 ? railBox.bottom + 24 : window.innerHeight * 0.3;
      var visible = groups.filter(function (g) { return !g.hidden; });
      var current = null;
      visible.forEach(function (g) { if (g.getBoundingClientRect().top <= line) current = g.id; });
      if (!current && visible[0]) current = visible[0].id;
      if (current) setActive(current);
    };

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateRail); }
    }, { passive: true });
    window.addEventListener('scrollend', function () { lockUntil = 0; updateRail(); });
    window.addEventListener('resize', updateRail);
    railLinks.forEach(function (a) {
      a.addEventListener('click', function (event) {
        var group = document.getElementById(a.getAttribute('href').slice(1));
        if (!group || group.hidden) return;
        event.preventDefault();
        goTo(group);
      });
    });
    updateRail();
  }
}());
