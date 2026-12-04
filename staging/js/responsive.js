/* ==========================================================================
   Fukurō — responsive.js (sans dépendance)
   1. Menu burger            5. Lecture progressive (accordéons, listes longues)
   2. Sélecteur de langue    6. Équipe (onglets desktop, « En savoir plus » mobile)
   3. Carrousels (points)    7. Formulaires (démo : pas d'envoi)
   4. Titres longs (§ 2.3)
   Tout le contenu reste lisible sans JavaScript.
   ========================================================================== */
(function () {
  'use strict';
  var DESKTOP = window.matchMedia('(min-width: 900px)');
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* 1. MENU BURGER (§ 5.1) --------------------------------------------- */
  var header = document.querySelector('[data-header]');
  var burger = document.querySelector('[data-burger]');
  if (header && burger) {
    var label = burger.querySelector('[data-burger-label]');
    var setMenu = function (open, restoreFocus) {
      header.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      label.textContent = open ? burger.dataset.labelClose : burger.dataset.labelOpen;
      document.body.classList.toggle('menu-open', open);
      if (open) header.style.setProperty('--nav-top', header.getBoundingClientRect().bottom + 'px');
      if (!open && restoreFocus) burger.focus();
    };
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('is-open')) setMenu(false, true);
    });
    $$('#site-nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    DESKTOP.addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* 2. SÉLECTEUR DE LANGUE (desktop) : fermeture au clic extérieur / Échap */
  $$('[data-lang-dd]').forEach(function (dd) {
    document.addEventListener('click', function (e) { if (dd.open && !dd.contains(e.target)) dd.open = false; });
    dd.addEventListener('keydown', function (e) { if (e.key === 'Escape') { dd.open = false; dd.querySelector('summary').focus(); } });
  });

  /* 3. CARROUSELS : points (§ 5.2) et flèches de .carousel--keep -------- */
  $$('[data-carousel]').forEach(function (car) {
    var items = Array.prototype.slice.call(car.children);
    if (items.length < 2) return;
    var dots = document.createElement('div');
    dots.className = 'dots';
    dots.setAttribute('aria-hidden', 'true');
    items.forEach(function () { dots.appendChild(document.createElement('span')); });
    car.insertAdjacentElement('afterend', dots);
    var ticking = false;
    var update = function () {
      ticking = false;
      var max = car.scrollWidth - car.clientWidth;
      var idx = 0, best = Infinity;
      var start = car.getBoundingClientRect().left + parseFloat(getComputedStyle(car).scrollPaddingLeft || 0);
      items.forEach(function (it, i) {
        var d = Math.abs(it.getBoundingClientRect().left - start);
        if (d < best) { best = d; idx = i; }
      });
      if (car.scrollLeft >= max - 2 && max > 0) idx = items.length - 1;
      Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('is-active', i === idx); });
      var nav = car.id && document.querySelector('[data-carousel-nav="' + car.id + '"]');
      if (nav) {
        nav.querySelector('[data-dir="-1"]').disabled = car.scrollLeft <= 2;
        nav.querySelector('[data-dir="1"]').disabled = car.scrollLeft >= max - 2;
      }
    };
    car.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
    var nav = car.id && document.querySelector('[data-carousel-nav="' + car.id + '"]');
    if (nav) {
      $$('[data-dir]', nav).forEach(function (b) {
        b.addEventListener('click', function () {
          var step = items[0].getBoundingClientRect().width + parseFloat(getComputedStyle(car).columnGap || 24);
          car.scrollBy({ left: Number(b.dataset.dir) * step, behavior: 'smooth' });
        });
      });
    }
  });

  /* 4. TITRES LONGS (§ 2.3) -------------------------------------------- */
  var RULES = { h1: [60, 90], h2: [50, 70] };
  var FLOOR = { h1: 24, h2: 20, h3: 18 };
  var titles = $$('.h1, .h2').filter(function (t) { return t.dataset.fit !== 'off'; });
  titles.forEach(function (t) {
    var kind = t.classList.contains('h1') ? 'h1' : 'h2';
    var n = t.textContent.replace(/\s+/g, ' ').trim().length;
    t.classList.toggle('is-long', n > RULES[kind][0] && n <= RULES[kind][1]);
    t.classList.toggle('is-xlong', n > RULES[kind][1]);
    t.dataset.kind = kind;
  });
  /* Les titres de cartes (h3) n'ont pas de classes « long », mais profitent de la 2e sécurité */
  $$('.h3, .card--step__title, .notion__title, .pj-name').forEach(function (t) {
    if (t.dataset.fit !== 'off') { t.dataset.kind = 'h3'; titles.push(t); }
  });
  /* 2e sécurité : un mot qui dépasse → on baisse la taille pixel par pixel jusqu'au plancher */
  var fit = function () {
    titles.forEach(function (t) {
      t.style.fontSize = '';
      if (!t.offsetWidth) return;
      t.classList.add('is-measuring');
      var size = parseFloat(getComputedStyle(t).fontSize);
      var floor = FLOOR[t.dataset.kind];
      var guard = 0;
      while (t.scrollWidth > t.clientWidth + 1 && size > floor && guard++ < 80) {
        size -= 1;
        t.style.fontSize = size + 'px';
      }
      t.classList.remove('is-measuring');
    });
  };
  var fitTimer;
  var refit = function () { clearTimeout(fitTimer); fitTimer = setTimeout(fit, 120); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); else fit();
  window.addEventListener('resize', refit);

  /* 5. LECTURE PROGRESSIVE (§ 5.3) ------------------------------------- */
  /* .m-acc et .m-more : ouverts en desktop ; en mobile, seuls [data-m-open] restent ouverts */
  var syncAcc = function () {
    var desk = DESKTOP.matches;
    $$('details.m-acc, details.m-more').forEach(function (d) {
      d.open = desk || d.hasAttribute('data-m-open');
    });
  };
  syncAcc();
  DESKTOP.addEventListener('change', syncAcc);
  /* Ouvre l'accordéon qui contient la cible d'une ancre (#s7…) */
  var openTarget = function () {
    var el = location.hash && document.getElementById(location.hash.slice(1));
    if (el && el.tagName === 'DETAILS') el.open = true;
  };
  window.addEventListener('hashchange', openTarget);
  openTarget();

  /* Listes longues : 3 éléments + « Voir la suite (n) » en mobile */
  $$('.m-list').forEach(function (list) {
    var hidden = list.children.length - 3;
    if (hidden < 1) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'm-list__more';
    b.setAttribute('aria-expanded', 'false');
    var txt = list.dataset.more || 'Voir la suite';
    var less = list.dataset.less || 'Réduire';
    b.textContent = txt + ' (' + hidden + ')';
    b.addEventListener('click', function () {
      var exp = list.classList.toggle('is-expanded');
      b.setAttribute('aria-expanded', String(exp));
      b.textContent = exp ? less : txt + ' (' + hidden + ')';
    });
    list.insertAdjacentElement('afterend', b);
  });

  /* 6. ÉQUIPE : onglets en desktop, carrousel de fiches en mobile ------- */
  $$('[data-team]').forEach(function (team) {
    var tabs = $$('[role="tab"]', team);
    var panels = $$('.tm-panel', team);
    var select = function (i, focus) {
      tabs.forEach(function (t, j) {
        t.setAttribute('aria-selected', String(i === j));
        t.tabIndex = i === j ? 0 : -1;
      });
      panels.forEach(function (p, j) { p.classList.toggle('is-on', i === j); });
      if (focus) tabs[i].focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length;
        if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); select((i + 1) % n, true); }
        if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); select((i - 1 + n) % n, true); }
        if (k === 'Home') { e.preventDefault(); select(0, true); }
        if (k === 'End') { e.preventDefault(); select(n - 1, true); }
      });
    });
    select(0);
  });

  /* 6 bis. LIEN VERS LA PAGE EN COURS (menu, logo) : retour en haut de page au lieu de recharger */
  var bare = function (u) { return u.split('#')[0].replace(/index\.html$/, ''); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.getAttribute('href').indexOf('#') !== -1 || a.target === '_blank') return;
    if (bare(a.href) !== bare(location.href)) return;
    e.preventDefault();
    if (header && header.classList.contains('is-open')) burger.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
  });

  /* 6 ter. BOUTONS D'OFFRE : présélection de l'offre dans le formulaire #contact */
  $$('[data-offer]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sel = document.querySelector('#contact select[name="offer"]');
      if (sel && sel.querySelector('option[value="' + b.dataset.offer + '"]')) sel.value = b.dataset.offer;
    });
  });

  /* 6 quater. PARCOURS DE L'ÉQUIPE : 1er point visible, « En savoir plus » déroule la suite (sans JS : tout est visible) */
  $$('.member__toggle').forEach(function (b) {
    var list = document.getElementById(b.getAttribute('aria-controls'));
    var label = b.querySelector('span');
    var set = function (open) {
      list.classList.toggle('is-collapsed', !open);
      b.setAttribute('aria-expanded', String(open));
      label.textContent = open ? b.dataset.less : b.dataset.more;
    };
    b.hidden = false;
    set(false);
    b.addEventListener('click', function () { set(b.getAttribute('aria-expanded') !== 'true'); });
  });

  /* 6 quinquies. ÉQUIPE EN MOBILE : fiches de même hauteur (calée sur le 1er point de parcours
     de la 1re fiche), bouton « En savoir plus » qui déroule le reste. Sans JS : tout est visible. */
  $$('[data-team]').forEach(function (team) {
    var car = team.querySelector('.tm-panels');
    var panels = $$('.tm-panel', team);
    if (!car || !panels.length) return;
    var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
    var MORE = en ? 'Read more' : 'En savoir plus';
    var LESS = en ? 'Show less' : 'Réduire';
    var CHEV = '<svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var items = panels.map(function (p, i) {
      var list = p.querySelector('.parcours');
      if (!list) return null;
      if (!list.id) list.id = (p.id || 'tm-p-' + (i + 1)) + '-parcours';
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tm-more';
      b.setAttribute('aria-controls', list.id);
      b.setAttribute('aria-expanded', 'false');
      b.innerHTML = '<span>' + MORE + '</span>' + CHEV;
      list.insertAdjacentElement('afterend', b);
      var item = { p: p, list: list, b: b, open: false };
      b.addEventListener('click', function () {
        item.open = !item.open;
        apply(item);
        if (!item.open) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      return item;
    }).filter(Boolean);
    var apply = function (it) {
      var mobile = !DESKTOP.matches;
      it.p.classList.toggle('is-clamped', mobile && !it.open);
      it.b.setAttribute('aria-expanded', String(it.open));
      it.b.querySelector('span').textContent = it.open ? LESS : MORE;
    };
    var layout = function () {
      if (DESKTOP.matches) {
        items.forEach(function (it) { it.p.classList.remove('is-clamped'); });
        return;
      }
      /* Hauteur de référence : 1re fiche avec son seul 1er point de parcours (+ bouton + LinkedIn) */
      var ref = items[0];
      ref.p.classList.remove('is-clamped');
      ref.b.hidden = false;
      ref.p.classList.add('is-measuring');
      /* + 40 px : le 1er point reste net, le début du 2e apparaît sous le fondu */
      car.style.setProperty('--tm-h', Math.ceil(ref.p.getBoundingClientRect().height + 40) + 'px');
      ref.p.classList.remove('is-measuring');
      items.forEach(function (it) {
        it.p.classList.add('is-clamped');
        var cut = it.list.scrollHeight > it.list.clientHeight + 2;
        it.list.classList.toggle('is-cut', cut);
        it.b.hidden = !cut && !it.open;
        apply(it);
      });
    };
    var queued = false;
    var later = function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; layout(); });
    };
    layout();
    window.addEventListener('resize', later);
    DESKTOP.addEventListener('change', later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  });

  /* 7. FORMULAIRES — envoi vers Google Apps Script (adresse dans l'attribut action, voir src/config.mjs)
     Sans attribut action (aperçu de recette) : message de confirmation sans envoi. */
  $$('[data-form]').forEach(function (form) {
    var ok = form.querySelector('.form__ok');
    var err = form.querySelector('.form__err');
    var btn = form.querySelector('[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fields = $$('input, textarea, select', form).filter(function (f) { return f.type !== 'hidden' && f.name !== 'website'; });
      fields.forEach(function (f) { f.removeAttribute('aria-invalid'); });
      var invalid = fields.filter(function (f) { return !f.checkValidity(); });
      if (invalid.length) {
        invalid.forEach(function (f) { f.setAttribute('aria-invalid', 'true'); });
        invalid[0].focus();
        if (invalid[0].reportValidity) invalid[0].reportValidity();
        return;
      }
      if (ok) ok.hidden = true;
      if (err) err.hidden = true;
      var done = function () {
        form.reset();
        if (ok) { ok.hidden = false; ok.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      };
      var endpoint = form.getAttribute('action');
      if (!endpoint) { done(); return; }          /* aperçu : pas d'envoi */
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = btn.dataset.sending || label;
      /* « no-cors » : Google Apps Script n'autorise pas la lecture de sa réponse depuis un autre site.
         L'envoi est considéré comme réussi dès que la requête part ; erreur réseau → message d'erreur. */
      var data = new FormData(form);
      var sel = form.querySelector('select[name="offer"]');
      if (sel && sel.value) data.set('offer', sel.options[sel.selectedIndex].text);   /* libellé lisible dans l'e-mail */
      fetch(endpoint, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(data) })
        .then(done)
        .catch(function () { if (err) { err.hidden = false; err.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });
})();
