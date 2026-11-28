/* ==========================================================================
   pulse / / zero records — app.js
   Small, dependency-free enhancements shared by every page.

   Each feature is a function that looks for its own elements and quietly
   does nothing if they are not on the current page, so one script can be
   loaded everywhere.

   Features
   0. initTheme()       Light / Dark toggle in the header
   1. initNav()         Mobile "Menu" button
   2. initFilters()     Live search on artists / releases / tour
   3. initNewsletter()  Subscribe form feedback
   4. initContactForm() Contact form -> opens the visitor's email app
   5. initLightbox()    Click an artist photo to enlarge it
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     0. Light / dark theme
     A tiny script in each page's <head> applies the saved (or system)
     theme before first paint. This function wires up the header button:
     it flips data-theme on <html> (style.css swaps its colour variables),
     remembers the choice in localStorage, and keeps aria-pressed and the
     label in sync for assistive tech.
     ------------------------------------------------------------------ */
  function initTheme() {
    var root = document.documentElement;
    var button = document.querySelector('.theme-toggle');
    if (!button) return;

    function render() {
      var dark = root.dataset.theme === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.textContent = dark ? 'Light' : 'Dark';
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }

    button.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* private mode: skip saving */ }
      render();
    });

    render();
  }

  /* ------------------------------------------------------------------
     1. Mobile navigation
     The button toggles `data-open` on the <nav>; CSS shows or hides the
     link list from that attribute. aria-expanded keeps screen readers
     in sync, and Escape / outside-click / link-click all close it.
     ------------------------------------------------------------------ */
  function initNav() {
    var nav = document.querySelector('.site-nav');
    if (!nav) return;

    var toggle = nav.querySelector('.site-nav__toggle');
    var links = nav.querySelector('.site-nav__links');

    function setOpen(open) {
      nav.dataset.open = String(open);
      toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', function () {
      setOpen(nav.dataset.open !== 'true');
    });

    document.addEventListener('click', function (event) {
      if (!nav.contains(event.target)) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.focus();
      }
    });

    links.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });
  }

  /* ------------------------------------------------------------------
     2. Live filter
     Any <input data-filter="..."> filters the elements marked
     [data-filter-item] as the visitor types. Matching is a simple,
     case-insensitive "contains" check against each item's text.
       data-filter-label="artist"  -> "3 artists" / "1 artist"
     The count and "no results" message are found by id convention:
       <id>-count and <id>-empty
     ------------------------------------------------------------------ */
  function initFilters() {
    document.querySelectorAll('input[data-filter]').forEach(function (input) {
      var items = Array.from(document.querySelectorAll('[data-filter-item]'));
      var count = document.getElementById(input.id + '-count');
      var empty = document.getElementById(input.id + '-empty');
      var label = input.dataset.filterLabel || 'result';

      function update() {
        var query = input.value.trim().toLocaleLowerCase();
        var shown = 0;

        items.forEach(function (item) {
          var match = item.textContent.toLocaleLowerCase().includes(query);
          item.hidden = !match; // `hidden` is styled in style.css
          if (match) shown += 1;
        });

        if (count) count.textContent = shown + ' ' + label + (shown === 1 ? '' : 's');
        if (empty) empty.style.display = shown ? 'none' : 'block';
      }

      input.addEventListener('input', update);
      update(); // set the initial count
    });
  }

  /* ------------------------------------------------------------------
     3. Newsletter form
     This is a static site, so there is no server to store addresses.
     The form validates the email with the browser's built-in checks and
     shows a friendly confirmation. Swap the marked line for a real
     fetch() call when a mailing-list service is connected.
     ------------------------------------------------------------------ */
  function initNewsletter() {
    document.querySelectorAll('.newsletter__form').forEach(function (form) {
      var email = form.querySelector('input[type="email"]');
      var button = form.querySelector('button[type="submit"]');
      var status = form.parentElement.querySelector('.newsletter__status');
      if (!email || !button || !status) return;

      form.addEventListener('submit', function (event) {
        event.preventDefault();

        if (!email.checkValidity()) {
          email.reportValidity();
          return;
        }

        // TODO: send `email.value` to your mailing-list provider here.
        status.textContent = 'Thanks! Your signup was successful.';
        email.value = '';
        button.textContent = 'Subscribed';
        button.disabled = true;
      });
    });
  }

  /* ------------------------------------------------------------------
     4. Contact form
     Without a backend, the most honest way to make this form work is to
     hand the message to the visitor's own email app via a mailto: link.
     ------------------------------------------------------------------ */
  function initContactForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var status = form.querySelector('.form__status');

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var data = new FormData(form);
      var subject = 'Message from ' + (data.get('name') || 'the website');
      var body = data.get('message') + '\n\n— ' + (data.get('name') || '') + ' <' + data.get('email') + '>';

      window.location.href =
        'mailto:' + form.dataset.to +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      status.textContent = 'Opening your email app…';
    });
  }

  /* ------------------------------------------------------------------
     5. Lightbox
     Buttons marked [data-lightbox] hold a photo. Clicking one copies the
     image into the page's <dialog id="lightbox"> and opens it as a modal
     (which gives us focus trapping and Escape-to-close for free).
     Clicking the dark backdrop closes it too.
     ------------------------------------------------------------------ */
  function initLightbox() {
    var dialog = document.getElementById('lightbox');
    if (!dialog || typeof dialog.showModal !== 'function') return;

    var big = dialog.querySelector('img');

    document.querySelectorAll('[data-lightbox]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var photo = trigger.querySelector('img');
        big.src = photo.currentSrc || photo.src;
        big.alt = photo.alt;
        dialog.showModal();
      });
    });

    dialog.addEventListener('click', function (event) {
      // A click on the <dialog> element itself (not its children) is the backdrop.
      if (event.target === dialog || event.target.closest('.lightbox__close')) dialog.close();
    });
  }

  /* Run everything once the HTML is parsed (script is loaded with `defer`). */
  initTheme();
  initNav();
  initFilters();
  initNewsletter();
  initContactForm();
  initLightbox();
})();
