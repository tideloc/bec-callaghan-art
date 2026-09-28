/*
 * Bec's own content, straight from her portal.
 *
 * The page is built and complete on its own: everything below only REPLACES
 * what's already there, and any failure — offline, feed down, a shape it
 * doesn't recognise — leaves the built page exactly as it was. Nothing here
 * ever empties a section it can't refill.
 *
 * ?preview=<token> asks the feed for her unpublished draft (30-minute token
 * minted by the portal), so "Preview draft" shows the real pages.
 */
(function () {
  'use strict';

  // Her live portal content (revision 1 was reviewed from a snapshot, then
  // its content went into her portal on 27 Sep 2026).
  var FEED = 'https://crm.tideloc.com.au/api/portal/site/bec-callaghan-art';
  var LIVE_FEED = 'https://crm.tideloc.com.au/api/portal/site/bec-callaghan-art';
  var token = new URLSearchParams(window.location.search).get('preview');
  var page = document.body.getAttribute('data-page') || 'home';

  load(token)
    .then(function (d) {
      // A preview token only lasts half an hour. Once it's stale, show what's
      // published rather than dropping back to the built-in placeholder.
      if (d === 'expired') { token = null; return load(null); }
      return d;
    })
    .then(function (d) { if (d && d !== 'expired') apply(d); })
    .catch(function () { /* the built page stands on its own */ });

  function load(tk) {
    var remote = /^https?:/.test(FEED);
    return fetch(FEED + (remote && tk ? '?preview=' + encodeURIComponent(tk) : ''), { cache: tk || !remote ? 'no-store' : 'default' })
      .then(function (r) {
        if (r.status === 403 && tk) return 'expired';
        return r.ok ? r.json() : null;
      });
  }

  function set(el, text) { if (el && text) el.textContent = text; }
  function each(list, fn) { Array.prototype.forEach.call(list || [], fn); }
  function live(name) { return document.querySelector('[data-live="' + name + '"]'); }

  function apply(d) {
    // Review copy: everything else comes from the snapshot; Instagram is read
    // live from her portal so the strip behaves exactly as it will for real.
    if (!/^https?:/.test(FEED) && d.artworks) {
      fetch(LIVE_FEED).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (live) {
          if (!live) return;
          if (live.artworks !== undefined) instagram(live.artworks ? live.artworks.instagram : null);
          signupSettings(live.mailingList);
        })
        .catch(function () {});
      d = JSON.parse(JSON.stringify(d));
      d.artworks.instagram = undefined;
    }
    if (/^https?:/.test(FEED)) signupSettings(d.mailingList);
    announcement(d.announcement);
    contact(d.contact, d.social);
    var art = d.artworks;
    if (!art) return;
    hero(art);
    galleries(art);
    printSizes(art.printSizes);
    commissions(art);
    if (art.instagram !== undefined) instagram(art.instagram);
    if (token) previewBadge();
  }

  /* ---------------------------------------------------- the big picture */
  function hero(art) {
    var img = document.querySelector('.hero-img');
    var pick = art.heroes && art.heroes[page];
    if (!img) return;
    if (!pick || !pick.url) return;                 // she turned it off: keep the built one
    img.src = pick.large || pick.url;
    img.removeAttribute('srcset');
    if (pick.title) img.alt = pick.title;
  }

  /* ------------------------------------------------------- her paintings */
  function caption(item, art, kind) {
    if (item.title) return item.title;
    if (kind === 'commissions') return 'Commissioned painting';
    if (kind === 'prints') return 'Fine art print';
    return item.medium || 'Original oil on canvas';
  }

  function priceLine(item, art, kind) {
    if (kind === 'commissions') return 'Commissioned piece';
    if (kind === 'prints') {
      var sizes = art.printSizes || [];
      return sizes.length ? sizes.map(function (s) { return s.label + ' ' + s.price; }).join(' \u00b7 ') : 'Price on enquiry';
    }
    // Bec's wording for a painting that has gone to a new home.
    if (item.status === 'sold') return 'Sold out';
    if (item.status === 'not_for_sale') return 'Not for sale';
    return (item.price || 'Price on enquiry') + (item.status === 'reserved' ? ' \u00b7 Reserved' : '');
  }

  function card(item, art, kind, wide) {
    var fig = document.createElement('figure');
    var sold = kind === 'originals' && item.status === 'sold';
    fig.className = 'card' + (sold ? ' is-sold' : '');
    var name = caption(item, art, kind);
    // The canvas size belongs to the original; on the prints page the sizes are A4 and A3.
    var detail = kind === 'prints' ? '' : (item.size || '');
    var price = priceLine(item, art, kind);

    var holder = document.createElement(art.lightbox ? 'button' : 'span');
    holder.className = 'card-img' + (wide ? ' wide' : '');
    if (art.lightbox) {
      holder.type = 'button';
      holder.setAttribute('data-full', item.large || item.url);
      holder.setAttribute('data-cap', [name, item.size, price].filter(Boolean).join(' \u00b7 '));
      if (item.note) holder.setAttribute('data-note', item.note);
    }
    var img = document.createElement('img');
    img.src = item.thumb || item.url;
    img.loading = 'lazy';
    img.alt = item.title ? item.title + ', oil painting by Bec Callaghan' : 'Oil painting by Bec Callaghan';
    holder.appendChild(img);
    if (sold) {
      var tag = document.createElement('span');
      tag.className = 'sold-tag';
      tag.textContent = 'Sold out';
      holder.appendChild(tag);
    }

    var figcap = document.createElement('figcaption');
    var nameEl = document.createElement('span');
    nameEl.className = item.title ? 'card-name' : 'cap';
    nameEl.textContent = name;
    figcap.appendChild(nameEl);
    if (detail) {
      var sizeEl = document.createElement('span');
      sizeEl.className = 'card-size';
      sizeEl.textContent = detail;
      figcap.appendChild(sizeEl);
    }
    // An unnamed commission already reads "Commissioned painting"; don't say it twice.
    if (!(kind === 'commissions' && !item.title)) {
      var priceEl = document.createElement('span');
      priceEl.className = 'price';
      priceEl.textContent = price;
      figcap.appendChild(priceEl);
    }

    fig.appendChild(holder);
    fig.appendChild(figcap);
    return fig;
  }

  function galleries(art) {
    ['originals', 'commissions', 'prints'].forEach(function (kind) {
      var grid = live(kind);
      var items = art[kind];
      // No grid on this page, or she has nothing on that page yet: leave the
      // built cards alone rather than showing a hole.
      if (!grid || !items || !items.length) return;
      var limit = parseInt(grid.getAttribute('data-limit') || '0', 10);
      var show = limit > 0 ? items.slice(0, limit) : items;
      var wide = !!grid.querySelector('.card-img.wide');
      grid.innerHTML = '';
      show.forEach(function (item) { grid.appendChild(card(item, art, kind, wide)); });
      refresh(grid);
    });
  }

  /* --------------------------------------------------- prints and prices */
  function printSizes(sizes) {
    var grid = live('printsizes');
    if (!grid || !sizes || !sizes.length) return;
    var cards = grid.querySelectorAll('.card');
    each(cards, function (c, i) {
      var size = sizes[i];
      var cap = c.querySelector('.cap');
      var price = c.querySelector('.price');
      // More cards than sizes she sells: take the spare ones away.
      if (!size) { c.remove(); return; }
      if (cap) cap.textContent = size.label;
      if (price) price.textContent = size.price ? 'From ' + size.price : 'Price on enquiry';
      var btn = c.querySelector('.card-img');
      if (btn) btn.setAttribute('data-cap', size.label + (size.price ? ' · from ' + size.price : ''));
    });
  }

  /* ------------------------------------------------------- commissions */
  function commissions(art) {
    var note = document.querySelector('[data-live="commissions-note"]');
    if (note) {
      note.textContent = art.commissionsNote || (art.commissionsOpen ? '' : 'Commissions are closed for now.');
      note.hidden = !note.textContent;
    }
    if (art.commissionsOpen === false) {
      each(document.querySelectorAll('.nav-cta'), function (a) { a.textContent = 'Get in touch'; a.href = '/contact'; });
    }
  }

  /* --------------------------------------------------------- Instagram */
  function instagram(ig) {
    var strips = document.querySelectorAll('section.ig');
    // Switched off in her portal: no strip, and no "follow me" heading either.
    if (!ig) { each(strips, function (sec) { sec.hidden = true; }); return; }
    each(strips, function (sec) { sec.hidden = false; });
    if (ig.handle) {
      each(document.querySelectorAll('a[href*="instagram.com"]'), function (a) { a.href = ig.url; });
      set(document.querySelector('.ig-head a'), '@' + ig.handle);
    }
    // Connected (Behold, fetched and cached by the CRM): her latest posts.
    // Not connected yet: the six paintings built into the page stay.
    var posts = (ig.posts || []).slice(0, 6);
    if (!posts.length) return;
    each(document.querySelectorAll('.ig-strip'), function (ul) {
      ul.innerHTML = '';
      posts.forEach(function (p) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = p.url; a.target = '_blank'; a.rel = 'noopener';
        var img = document.createElement('img');
        img.src = p.image; img.loading = 'lazy';
        img.alt = p.alt || 'A post from Bec Callaghan Art on Instagram';
        a.appendChild(img); li.appendChild(a); ul.appendChild(li);
      });
    });
  }

  /* ------------------------------------------- announcement and contact */
  function announcement(a) {
    if (!a || !a.enabled || !a.text) return;
    if (document.querySelector('.site-note')) return;
    var bar = document.createElement('div');
    bar.className = 'site-note';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'background:#1f2a33;color:#fff;text-align:center;padding:10px 16px;font-size:.82rem;letter-spacing:.04em';
    bar.textContent = a.text;
    if (a.link) {
      var link = document.createElement('a');
      link.href = a.link;
      link.textContent = ' Read more';
      link.style.cssText = 'color:#fff;text-decoration:underline';
      bar.appendChild(link);
    }
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function contact(c, social) {
    if (!c) return;
    if (c.email) each(document.querySelectorAll('a[href^="mailto:"]'), function (a) {
      a.href = 'mailto:' + c.email;
      if (a.textContent.indexOf('@') > -1) a.textContent = c.email;
    });
    if (c.phone) each(document.querySelectorAll('a[href^="tel:"]'), function (a) {
      a.href = 'tel:' + c.phone.replace(/[^\d+]/g, '');
      if (/[\d]/.test(a.textContent)) a.textContent = c.phone;
    });
    if (social && social.facebook) each(document.querySelectorAll('a[href*="facebook.com"]'), function (a) { a.href = social.facebook; });
  }

  /* The sign-up pop-up and sections say what she wrote in her portal. */
  function signupSettings(ml) {
    if (ml && window.BCA && window.BCA.configureSignup) window.BCA.configureSignup(ml);
  }

  /* ------------------------------------------------------- preview mark */
  function previewBadge() {
    if (document.querySelector('.preview-flag')) return;
    var flag = document.createElement('div');
    flag.className = 'preview-flag';
    flag.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:999;background:#b45309;color:#fff;padding:9px 18px;border-radius:999px;font-size:.8rem;letter-spacing:.04em;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    flag.textContent = 'Preview of your unpublished draft';
    document.body.appendChild(flag);
  }

  /* Cards built here need the same click-to-enlarge and fade-in as the rest. */
  function refresh(scope) {
    if (!window.BCA) return;
    window.BCA.stagger(scope.closest('.reveal') || scope);
    window.BCA.bindCards(scope);
  }
})();
