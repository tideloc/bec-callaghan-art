/* Bec Callaghan Art — "Shoreline". Vanilla JS: nav, reveal, lightbox, enquiry forms. */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* ---------------------------------------------------------------- nav */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  function closeNav() {
    if (!nav) return;
    nav.classList.remove('open');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeNav();
    });
  }

  /* ------------------------------------------------------------- reveal */
  var groups = document.querySelectorAll('.reveal');

  function stagger(root) {
    Array.prototype.forEach.call(root ? [root] : groups, function (group) {
      var kids = group.querySelectorAll('.card, .strip-item, .steps li, .contact-card');
      Array.prototype.forEach.call(kids, function (kid, i) {
        kid.style.setProperty('--i', i % 4);
      });
    });
  }
  stagger();

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });

    Array.prototype.forEach.call(groups, function (g) { io.observe(g); });
  } else {
    Array.prototype.forEach.call(groups, function (g) { g.classList.add('is-in'); });
  }

  /* ---------------------------------------------------------- lightbox */
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-cap');
  var lbNote = document.getElementById('lb-note');
  var lbClose = document.getElementById('lb-close');
  var lastFocus = null;

  function openLightbox(btn) {
    var thumb = btn.querySelector('img');
    if (!lb || !lbImg || !thumb) return;
    lastFocus = btn;
    lbImg.src = btn.getAttribute('data-full');
    lbImg.alt = thumb.getAttribute('alt') || '';
    if (lbCap) lbCap.innerHTML = btn.getAttribute('data-cap') || '';
    // What the artist wrote about this painting, shown in the larger view.
    if (lbNote) {
      var note = btn.getAttribute('data-note') || '';
      lbNote.textContent = note;
      lbNote.hidden = !note;
    }
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  /* Bound again by live.js whenever it swaps the cards for the artist's
     current ones, so a painting she added this morning still opens large. */
  function bindCards(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('.card-img'), function (btn) {
      if (btn.getAttribute('data-bound')) return;
      btn.setAttribute('data-bound', '1');
      btn.addEventListener('click', function () { openLightbox(btn); });
    });
  }
  bindCards();

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lb) {
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('lb-figure')) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeLightbox(); closeNav(); }
    if (e.key === 'Tab' && lb && !lb.hidden && lbClose) { e.preventDefault(); lbClose.focus(); }
  });

  /* ------------------------------------------------------------- forms */
  /* The contact and commission forms are emailed to Bec by the Tideloc CRM
     (reply goes straight to the sender), with a copy logged in her account. */
  var ENQUIRY = 'https://crm.tideloc.com.au/api/portal/site/bec-callaghan-art/enquiry';
  var FORM_NAMES = { 'contact-form': 'Contact page', 'commission-form': 'Commission request' };

  function sendEnquiry(form) {
    var data = { form: FORM_NAMES[form.id] || 'Website form', page: location.href };
    Array.prototype.forEach.call(form.querySelectorAll('input, select, textarea'), function (input) {
      if (!input.name || input.name === 'join_list') return;
      data[input.name] = input.value.trim();
    });
    var optIn = form.querySelector('input[name="join_list"]');
    if (optIn && optIn.checked) data.mailing_list = 'Yes, ticked the box to join';
    return fetch(ENQUIRY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || 'send failed');
        return j;
      });
    });
  }

  function fieldOf(input) { return input.closest('.field'); }

  Array.prototype.forEach.call(document.querySelectorAll('.enquiry-form'), function (form) {
    var thanks = document.getElementById(form.getAttribute('data-thanks') || '');
    var thanksHead = thanks ? thanks.querySelector('[data-thanks-head]') : null;
    var thanksLine = thanks ? thanks.querySelector('[data-thanks-line]') : null;
    var errorBox = form.querySelector('[data-form-error]');
    var resetBtn = thanks ? thanks.querySelector('[data-form-reset]') : null;
    var headDefault = thanksHead ? thanksHead.textContent : '';

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var required = form.querySelectorAll('[required]');
      var bad = [];

      Array.prototype.forEach.call(required, function (input) {
        var wrap = fieldOf(input);
        var value = input.value.trim();
        var ok = value.length > 0;
        if (ok && input.type === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        if (wrap) wrap.classList.toggle('invalid', !ok);
        input.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok) bad.push(input);
      });

      if (bad.length) {
        if (errorBox) {
          errorBox.textContent = bad.length === 1
            ? 'One field still needs filling in.'
            : bad.length + ' fields still need filling in.';
          errorBox.hidden = false;
        }
        bad[0].focus();
        return;
      }

      if (errorBox) errorBox.hidden = true;

      var submitBtn = form.querySelector('button[type="submit"]');
      var submitText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }
      sendEnquiry(form).then(function () {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitText; }
        sent();
      }).catch(function () {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitText; }
        if (errorBox) {
          errorBox.textContent = 'Sorry, that didn’t send. Please try again, or email beccallag3@gmail.com.';
          errorBox.hidden = false;
        }
      });
    });

    function sent() {
      var nameField = form.querySelector('input[name="name"]');
      var emailField = form.querySelector('input[name="email"]');
      var name = nameField ? nameField.value.trim().split(' ')[0] : '';
      var email = emailField ? emailField.value.trim() : '';

      if (thanksLine && email) {
        thanksLine.textContent = 'Bec will reply to ' + email +
          '. If it’s urgent, call 0451 255 626.';
      }
      if (thanksHead && name) {
        thanksHead.textContent = headDefault.replace('Thanks', 'Thanks ' + name);
      }

      // Ticked "Join my mailing list": add them to her list as the form goes.
      var optIn = form.querySelector('input[name="join_list"]');
      if (optIn && optIn.checked && thanks) {
        var joinedLine = thanks.querySelector('[data-thanks-joined]');
        if (!joinedLine) {
          joinedLine = document.createElement('p');
          joinedLine.setAttribute('data-thanks-joined', '');
          joinedLine.className = 'thanks-joined';
          (thanksLine && thanksLine.parentNode ? thanksLine.parentNode : thanks).insertBefore(joinedLine, thanksLine ? thanksLine.nextSibling : null);
        }
        joinedLine.textContent = 'Adding you to the mailing list…';
        sendSignup(form, 'contact-form').then(function (res) {
          signupState.joined = true; rememberSignup(signupState);
          joinedLine.textContent = 'You’re on the mailing list too. ';
          if (res.code) {
            var code = document.createElement('span');
            code.className = 'join-code';
            code.textContent = res.code;
            joinedLine.appendChild(document.createTextNode('Your code: '));
            joinedLine.appendChild(code);
          }
        }).catch(function () {
          joinedLine.textContent = 'We couldn’t add you to the mailing list just now. Tick the box again another time, or use the link at the bottom of the page.';
        });
      }

      form.hidden = true;
      if (thanks) {
        thanks.hidden = false;
        thanks.focus();
      }
    }

    Array.prototype.forEach.call(form.querySelectorAll('input, textarea, select'), function (input) {
      input.addEventListener('input', function () {
        var wrap = fieldOf(input);
        if (wrap) wrap.classList.remove('invalid');
        input.removeAttribute('aria-invalid');
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        if (thanks) { thanks.hidden = true; var jl = thanks.querySelector('[data-thanks-joined]'); if (jl) jl.remove(); }
        if (thanksHead) thanksHead.textContent = headDefault;
        form.hidden = false;
        var first = form.querySelector('input, textarea, select');
        if (first) first.focus();
      });
    }
  });
  /* ------------------------------------------------------ mailing list */
  /* Bec, 22 Sep 2026: "a join my mailing list pop up". It waits until someone
     has shown some interest (20 seconds, or half a page scrolled), shows once,
     and stays away for 30 days if it's closed. Anything with
     [data-open-signup] opens it on demand. Sign-ups are stored on Bec's list
     in her portal, where she can download them for her newsletter tool. */
  var SIGNUP_KEY = 'bca-signup';
  var signupState = (function () { try { return JSON.parse(localStorage.getItem(SIGNUP_KEY) || '{}'); } catch (e) { return {}; } })();
  function rememberSignup(state) { try { localStorage.setItem(SIGNUP_KEY, JSON.stringify(state)); } catch (e) {} }

  var signup = document.createElement('div');
  signup.className = 'signup';
  signup.hidden = true;
  signup.innerHTML =
    '<div class="signup-panel" role="dialog" aria-modal="true" aria-labelledby="signup-head">' +
      '<button type="button" class="signup-close" aria-label="Close">&times;</button>' +
      '<p class="eyebrow">Stay in touch</p>' +
      '<h2 class="h3" id="signup-head" data-signup-heading>Join my mailing list</h2>' +
      '<span class="rule" aria-hidden="true"></span>' +
      '<p class="signup-line" data-signup-message>New paintings, print releases and studio news, straight from the studio. A few emails a year, and never spam.</p>' +
      '<p class="signup-offer" data-signup-offer hidden></p>' +
      '<form class="signup-form" novalidate>' +
        '<label class="signup-field"><span>First name</span><input type="text" name="name" autocomplete="given-name"></label>' +
        '<label class="signup-field"><span>Email</span><input type="email" name="email" autocomplete="email" required></label>' +
        '<input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<p class="signup-error" hidden>Please enter your email address.</p>' +
        '<button type="submit" class="btn" data-signup-button>Join the list</button>' +
      '</form>' +
      '<div class="signup-thanks" hidden tabindex="-1"><p class="signup-thanks-head">You&rsquo;re on the list</p><p class="signup-line" data-signup-thanks>Thank you. Bec will be in touch when there&rsquo;s something new.</p><p class="signup-code" hidden>Your code <span></span></p></div>' +
    '</div>';
  document.body.appendChild(signup);

  var signupForm = signup.querySelector('.signup-form');
  var signupEmail = signup.querySelector('input[name=email]');
  var signupError = signup.querySelector('.signup-error');
  var signupThanks = signup.querySelector('.signup-thanks');
  var signupLastFocus = null;
  var signupSource = 'popup';

  function openSignup(source) {
    signupSource = source || 'popup';
    if (!signup.hidden) return;
    signupLastFocus = document.activeElement;
    signup.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { signup.classList.add('is-open'); });
    setTimeout(function () { (signupThanks.hidden ? signupEmail : signupThanks).focus(); }, 60);
  }
  function closeSignup() {
    if (signup.hidden) return;
    signup.classList.remove('is-open');
    signup.hidden = true;
    document.body.style.overflow = '';
    if (!signupState.joined) { signupState.dismissedAt = Date.now(); rememberSignup(signupState); }
    if (signupLastFocus && signupLastFocus.focus) signupLastFocus.focus();
  }
  signup.querySelector('.signup-close').addEventListener('click', closeSignup);
  signup.addEventListener('click', function (e) { if (e.target === signup) closeSignup(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSignup(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-open-signup]'), function (el) {
    el.addEventListener('click', function (e) { e.preventDefault(); openSignup('footer'); });
  });

  /* Sign-ups go to Bec's list in her portal (Tideloc CRM). */
  var SUBSCRIBE = 'https://crm.tideloc.com.au/api/portal/site/bec-callaghan-art/subscribe';
  function sendSignup(form, source) {
    var email = (form.querySelector('input[name=email]') || {}).value || '';
    var name = (form.querySelector('input[name=name]') || {}).value || '';
    var trap = (form.querySelector('input[name=website]') || {}).value || '';
    return fetch(SUBSCRIBE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), name: name.trim(), source: source, page: location.pathname, website: trap })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
        return j;
      });
    });
  }
  var EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  signupForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = signupForm.querySelector('button[type=submit]');
    if (!EMAIL_OK.test(signupEmail.value.trim())) { signupError.textContent = 'Please enter your email address.'; signupError.hidden = false; signupEmail.focus(); return; }
    signupError.hidden = true;
    btn.disabled = true; btn.textContent = 'Joining…';
    sendSignup(signupForm, signupSource).then(function (res) {
      signupState.joined = true; rememberSignup(signupState);
      showReward(signupThanks, res);
      signupForm.hidden = true;
      signupThanks.hidden = false;
      signupThanks.focus();
    }).catch(function (err) {
      signupError.textContent = err.message || 'Something went wrong. Please try again.';
      signupError.hidden = false;
    }).then(function () { btn.disabled = false; btn.textContent = signupWords.button; });
  });

  // The Home band and the Contact page form.
  Array.prototype.forEach.call(document.querySelectorAll('form[data-signup]'), function (form) {
    var msg = form.querySelector('.join-msg');
    var btn = form.querySelector('button[type=submit]');
    var emailInput = form.querySelector('input[name=email]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!EMAIL_OK.test(emailInput.value.trim())) { msg.textContent = 'Please enter your email address.'; msg.className = 'join-msg is-error'; emailInput.focus(); return; }
      btn.disabled = true; btn.textContent = 'Joining…'; msg.textContent = ''; msg.className = 'join-msg';
      sendSignup(form, form.getAttribute('data-signup')).then(function (res) {
        signupState.joined = true; rememberSignup(signupState);
        form.reset();
        msg.textContent = 'You’re on the list. ' + (res.thanks || 'Thank you.');
        if (res.code) {
          var code = document.createElement('span');
          code.className = 'join-code';
          code.textContent = res.code;
          msg.appendChild(document.createTextNode(' Your code: '));
          msg.appendChild(code);
        }
        msg.className = 'join-msg is-done';
      }).catch(function (err) {
        msg.textContent = err.message || 'Something went wrong. Please try again.';
        msg.className = 'join-msg is-error';
      }).then(function () { btn.disabled = false; btn.textContent = signupWords.button; });
    });
  });

  /* Her wording, from the portal (live.js calls configureSignup). */
  var signupWords = { button: 'Join the list' };
  function showReward(panel, res) {
    var t = panel.querySelector('[data-signup-thanks]');
    if (t && res.thanks) t.textContent = res.thanks;
    var c = panel.querySelector('.signup-code');
    if (c) { c.hidden = !res.code; if (res.code) c.querySelector('span').textContent = res.code; }
  }
  function configureSignup(ml) {
    if (!ml) return;
    signupWords.button = ml.button || signupWords.button;
    var set = function (sel, text) { Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) { if (text) el.textContent = text; }); };
    set('[data-signup-heading]', ml.heading);
    set('[data-signup-message]', ml.message);
    set('[data-signup-button]', ml.button);
    Array.prototype.forEach.call(document.querySelectorAll('[data-signup-offer]'), function (el) {
      el.hidden = !(ml.offer && ml.offer.text);
      if (ml.offer && ml.offer.text) el.textContent = ml.offer.text;
    });
    startOffer(ml.popup !== false, ml.delaySeconds || 20);
  }

  // Offer it once: not to someone who joined, and not within 30 days of a close.
  var THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  var mayOffer = !signupState.joined && !(signupState.dismissedAt && Date.now() - signupState.dismissedAt < THIRTY_DAYS);
  var offerStarted = false;
  function startOffer(enabled, delaySeconds) {
    if (offerStarted) return;
    offerStarted = true;
    // The Contact page asks with a tick box on the enquiry form instead.
    if (document.body.getAttribute('data-page') === 'contact') return;
    if (!enabled || !mayOffer) return;
    var offered = false;
    var offer = function () {
      if (offered) return;
      // never on top of an open painting or the menu
      if ((lb && !lb.hidden) || (nav && nav.classList.contains('open'))) return;
      offered = true;
      window.removeEventListener('scroll', onScroll);
      openSignup('popup');
    };
    var onScroll = function () {
      var depth = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
      if (depth > 0.5) offer();
    };
    setTimeout(offer, delaySeconds * 1000);
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  // If her settings never arrive (offline, feed down), fall back to the defaults.
  setTimeout(function () { startOffer(true, 20); }, 6000);
  // ?signup=open shows it straight away (handy when checking a change).
  if (/[?&]signup=open\b/.test(location.search)) setTimeout(function () { openSignup('popup'); }, 400);

  window.BCA = { bindCards: bindCards, stagger: stagger, configureSignup: configureSignup };
})();
