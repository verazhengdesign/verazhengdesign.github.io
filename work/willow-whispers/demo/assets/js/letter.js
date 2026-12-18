/* ==========================================================================
   Willow Whispers - written consultations
   Sections
     01. Storage
     02. The order form
     03. Buying credits
     04. The readings list
   ========================================================================== */

(function () {
  "use strict";

  var CONSULTANTS = window.WW_CONSULTANTS || {};

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  function credits(value) { return value.toFixed(2) + " credits"; }
  function price(value) { return value.toFixed(1) + " credits"; }

  var READING_COST = 20;
  var ANSWER_HOURS = 48;
  var MIN_CHARS = 40;

  var STORE = "ww-letter-v1";

  /* 01. Storage ------------------------------------------------------------
     There is no backend. A draft survives a reload because a person who has
     just written three paragraphs should not lose them to a refresh, so it
     goes in localStorage. The balance and the readings go there too, for the
     same reason: they are the page's own state and nothing else can restore
     them. All of it is placeholder, and all of it moves to the server. */

  function load() {
    try {
      var raw = window.localStorage.getItem(STORE);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function save(data) {
    try { window.localStorage.setItem(STORE, JSON.stringify(data)); }
    catch (e) { /* private mode; the page still works for this visit */ }
  }

  var seeded = load() || {
    balance: 0,
    drafts: {},
    readings: [
      /* PLACEHOLDER. Two finished readings, so the list has a shape before
         anything is ordered. The text is deliberately generic: a seed that
         reads like a real reading invites the question of whose private
         conversation it is, and there is nobody it could belong to. */
      {
        id: "r1",
        consultant: "isabel",
        question: "This is a placeholder question, standing in for one a visitor would have written.",
        answer: "This is a placeholder answer. It stands in for the reply a consultant would write, so the page has something of the right shape to show before anything has been ordered.\n\nIt runs to a couple of paragraphs because a real answer does, and because the folded and unfolded states both need enough text to be judged on.\n\nNothing here is a real reading, and nothing here belongs to anyone.",
        ordered: Date.now() - 1000 * 60 * 60 * 24 * 9,
        answered: Date.now() - 1000 * 60 * 60 * 24 * 8,
        review: null
      },
      {
        id: "r2",
        consultant: "trudy",
        question: "Another placeholder question, shorter than the first one.",
        answer: "A shorter placeholder answer, so the list shows two different lengths rather than two copies of the same shape.\n\nThis is where a real reading would sit.",
        ordered: Date.now() - 1000 * 60 * 60 * 24 * 26,
        answered: Date.now() - 1000 * 60 * 60 * 24 * 25,
        review: null
      }
    ]
  };

  /* A review used to be a bare string. Normalise it to a rating plus text so
     a review saved by an earlier visit still reads correctly beside the new
     star control. */
  if (!seeded.readings) seeded.readings = [];
  if (!seeded.drafts) seeded.drafts = {};
  seeded.readings.forEach(function (reading) {
    if (typeof reading.review === "string") {
      reading.review = { rating: 0, text: reading.review };
    }
  });

  var state = {
    id: null,
    text: "",
    saveTimer: null
  };

  var readingsFilter = { query: "", consultant: "all", reviewed: "all" };

  function persist() { save(seeded); }

  function currentConsultant() { return CONSULTANTS[state.id] || null; }

  function draftKey() { return state.id + "::" + (state.text.trim() ? "open" : "empty"); }

  /* 02. The order form ----------------------------------------------------- */

  function renderReaderPick() {
    var list = $("[data-reader-pick]");
    if (!list) return;
    list.innerHTML = Object.keys(CONSULTANTS).map(function (id) {
      var c = CONSULTANTS[id];
      var status = c.status === "online" ? "Online now"
                 : c.status === "busy" ? "Back at " + (c.backAt || "")
                 : "Offline";
      return '<li><button class="rchip" type="button" data-pick="' + id + '"' +
        ' aria-pressed="' + (id === state.id) + '">' +
        '<img class="avatar" src="' + c.avatar + '" alt="" width="44" height="44">' +
        '<span class="rchip__meta">' +
          '<span class="rchip__name">' + c.name + '</span>' +
          '<span class="rchip__spec">' + c.focus + ' · ' + READING_COST + ' credits a reading</span>' +
        '</span>' +
        '<span class="status status--' + c.status + '">' +
          '<span class="dot" aria-hidden="true"></span>' + status +
        '</span></button></li>';
    }).join("");
  }

  function renderWho() {
    var c = currentConsultant();
    if (!c) return;

    var set = function (sel, value) {
      var el = $(sel);
      if (el) el.textContent = value;
    };

    var av = $("[data-letter-avatar]");
    if (av) av.src = c.avatar;
    var whoAv = $("[data-who-avatar]");
    if (whoAv) whoAv.src = "assets/img/portrait-" + state.id + ".webp";

    set("[data-letter-name]", c.name);
    set("[data-letter-spec]", c.focus + " · " + READING_COST + " credits a reading");
    set("[data-letter-status-label]", c.status === "online" ? "Online now"
      : c.status === "busy" ? "Back at " + (c.backAt || "") : "Offline");
    var st = $("[data-letter-status]");
    if (st) st.className = "status status--" + c.status;

    set("[data-who-name]", c.name);
    set("[data-who-role]", c.role);
    set("[data-who-pitch]", c.pitch);
    set("[data-who-language]", c.language);
    set("[data-who-years]", c.years + " years");
    set("[data-who-gender]", c.gender);
    set("[data-who-price]", price(READING_COST));
    set("[data-who-where]", c.city + " (" + zoneShort(c.timezone) + ")");

    var link = $("[data-who-link]");
    if (link) {
      link.href = "consultant.html?id=" + state.id;
      link.textContent = "Read more about " + c.name;
    }
  }

  function zoneShort(zone) {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone, timeZoneName: "short"
      }).formatToParts(new Date());
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === "timeZoneName") return parts[i].value;
      }
    } catch (e) { /* fall through */ }
    return zone;
  }

  function renderMoney() {
    var bal = $("[data-letter-balance]");
    if (bal) bal.textContent = credits(seeded.balance);

    var priceEl = $("[data-letter-price]");
    if (priceEl) priceEl.textContent = price(READING_COST);

    var short = seeded.balance < READING_COST;
    var topup = $("[data-letter-topup]");
    if (topup) topup.hidden = !short;

    var shortEl = $("[data-letter-short]");
    if (shortEl) shortEl.textContent = credits(READING_COST - seeded.balance) + " short.";

    var order = $("[data-letter-order]");
    if (order) {
      /* The button is only about the text. Running out of credits is not a
         reason to disable it: the visitor is told what they need and offered
         the packages right there, which is a better answer than a dead button
         with no explanation. */
      order.disabled = state.text.trim().length < MIN_CHARS;
      order.textContent = short ? "Order with credits" : "Order with credits";
    }

    var countEl = $("[data-letter-count]");
    if (countEl) countEl.textContent = String(state.text.length);
  }

  function setMessage(text) {
    var el = $("[data-letter-msg]");
    if (el) el.textContent = text;
  }

  function renderDraft() {
    var box = $("[data-letter-text]");
    if (box && box.value !== state.text) box.value = state.text;
    renderMoney();
  }

  function pickReader(id) {
    if (!CONSULTANTS[id] || id === state.id) return;
    /* Each reader keeps their own draft, because a question written for one
       person is not the same question for another. */
    state.id = id;
    state.text = seeded.drafts[id] || "";
    renderReaderPick();
    renderWho();
    renderDraft();
    setMessage("");
    updateUrl();
  }

  function updateUrl() {
    try {
      var url = new URL(window.location.href);
      if (url.searchParams.get("id") !== state.id) {
        url.searchParams.set("id", state.id);
        window.history.replaceState({}, "", url);
      }
    } catch (e) { /* history is a nicety */ }
  }

  function keepDraft(silent) {
    if (state.text.trim()) seeded.drafts[state.id] = state.text;
    else delete seeded.drafts[state.id];
    persist();
    if (!silent) setMessage("Draft saved on this device.");
  }

  function order() {
    if (state.text.trim().length < MIN_CHARS) {
      setMessage("A little more, and your consultant will have something to answer.");
      return;
    }
    if (seeded.balance < READING_COST) {
      setMessage("You need " + credits(READING_COST - seeded.balance) + " more to order this.");
      var topup = $("[data-letter-topup]");
      if (topup) {
        topup.hidden = false;
        topup.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    seeded.balance -= READING_COST;
    seeded.readings.unshift({
      id: "r" + Date.now(),
      consultant: state.id,
      question: state.text.trim(),
      answer: null,
      ordered: Date.now(),
      answered: null,
      review: null
    });
    state.text = "";
    delete seeded.drafts[state.id];
    persist();

    renderDraft();
    renderReadings();
    setMessage("Ordered. " + currentConsultant().name + " has 48 hours to answer.");
    var readings = $(".readings");
    if (readings) readings.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* 03. Buying credits -----------------------------------------------------
     The packages here are the ones the pricing section sells. Buying one
     tops up the balance in place rather than sending the visitor through the
     signup drawer, because they are already mid-order and the drawer would
     lose the question they just wrote. */

  function buy(amount) {
    seeded.balance += amount;
    persist();
    renderMoney();
    renderDraft();
    setMessage(credits(amount) + " added. Your balance is " + credits(seeded.balance) + ".");
  }

  /* 04. The readings list -------------------------------------------------- */

  function hoursLeft(reading) {
    if (!reading.ordered) return 0;
    return (reading.ordered + ANSWER_HOURS * 3600000 - Date.now()) / 3600000;
  }

  function sortedReadings() {
    return seeded.readings.slice().sort(function (a, b) {
      return b.ordered - a.ordered;
    });
  }

  function pendingReadings() {
    return sortedReadings().filter(function (reading) { return !reading.answer; });
  }

  function answeredReadings() {
    return sortedReadings().filter(function (reading) { return !!reading.answer; });
  }

  function readingById(id) {
    return seeded.readings.filter(function (reading) {
      return reading.id === id;
    })[0] || null;
  }

  function hasReview(reading) {
    return !!(reading.review &&
      ((reading.review.rating && Number(reading.review.rating) > 0) ||
       (reading.review.text && reading.review.text.trim())));
  }

  function reviewRating(reading) {
    return reading.review && reading.review.rating ? Number(reading.review.rating) : 0;
  }

  function reviewText(reading) {
    return reading.review && reading.review.text ? reading.review.text : "";
  }

  function starMarkup(rating) {
    var value = Math.max(0, Math.min(5, parseInt(rating, 10) || 0));
    var out = '<span class="stars" role="img" aria-label="Rated ' + value + ' out of 5 stars">';
    for (var i = 1; i <= 5; i += 1) {
      out += '<span class="stars__star' + (i <= value ? " is-on" : "") +
             '" aria-hidden="true">★</span>';
    }
    return out + "</span>";
  }

  function reviewFormMarkup(reading) {
    var id = reading.id;
    var stars = "";
    for (var i = 1; i <= 5; i += 1) {
      stars += '<button class="rating__star" type="button" role="radio" aria-checked="false"' +
        ' data-rating-value="' + i + '" aria-label="' + i + ' star' +
        (i === 1 ? "" : "s") + '">★</button>';
    }
    return '<form class="reading__reviewform" data-review-form="' + id + '" data-rating="0" hidden>' +
      '<fieldset class="rating">' +
        '<legend class="field__label">Your rating</legend>' +
        '<div class="rating__stars" role="radiogroup" aria-label="Star rating" data-rating-stars>' +
          stars +
        '</div>' +
        '<p class="rating__hint" data-rating-label>Choose a rating</p>' +
      '</fieldset>' +
      '<label class="field__label" for="review-' + id + '">Your review ' +
        '<span class="field__hint">optional</span></label>' +
      '<textarea class="input input--area" id="review-' + id + '" rows="3" maxlength="280"' +
        ' placeholder="What did this reading give you?"></textarea>' +
      '<p class="field__error" data-review-error role="alert"></p>' +
      '<div class="reading__reviewacts">' +
        '<button class="btn btn--primary btn--sm" type="submit">Send review</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-review-cancel="' + id + '">Cancel</button>' +
      '</div>' +
    '</form>';
  }

  function setRating(form, value) {
    var rating = Math.max(0, Math.min(5, parseInt(value, 10) || 0));
    form.setAttribute("data-rating", String(rating));
    $$(".rating__star", form).forEach(function (star, i) {
      star.classList.toggle("is-on", i < rating);
      star.setAttribute("aria-checked", String(i + 1 === rating));
      /* One tab stop for the group, as a radio group expects. The arrow keys
         move and select within it. With no rating yet, the first star is it. */
      star.setAttribute("tabindex", i + 1 === (rating || 1) ? "0" : "-1");
    });
    var label = $("[data-rating-label]", form);
    if (label) label.textContent = rating ? rating + " of 5" : "Choose a rating";
    var error = $("[data-review-error]", form);
    if (error && rating) error.textContent = "";
  }

  function renderDraftRow(item) {
    var consultant = CONSULTANTS[item.consultant] || { name: item.consultant };
    var panel = "draft-panel-" + item.consultant;
    /* The actions sit outside the panel and are always visible. They are the
       two things a draft is for, so hiding them behind the fold would make
       the row look like a record rather than something to act on. */
    return '<li class="reading reading--draft" data-draft="' + item.consultant + '">' +
      '<div class="reading__row">' +
        '<button class="reading__trigger" type="button" aria-expanded="false"' +
          ' aria-controls="' + panel + '">' +
          '<span class="reading__head-text">' +
            '<span class="reading__kind">Draft · not sent</span>' +
            '<span class="reading__summary">Question for ' + escapeHtml(consultant.name) + '</span>' +
          '</span>' +
        '</button>' +
        '<div class="reading__acts">' +
          '<button class="btn btn--primary btn--sm" type="button" data-continue="' + item.consultant + '">Continue</button>' +
          '<button class="btn btn--ghost btn--sm" type="button" data-discard="' + item.consultant + '">Discard</button>' +
        '</div>' +
      '</div>' +
      '<div class="reading__panel" id="' + panel + '" hidden>' +
        '<p class="reading__question">' + escapeHtml(item.text) + '</p>' +
      '</div>' +
    '</li>';
  }

  function renderPendingRow(item) {
    var consultant = CONSULTANTS[item.consultant] || { name: item.consultant };
    var left = hoursLeft(item);
    var status = left > 0 ? Math.ceil(left) + " hours left" : "Past the 48-hour window";
    var panel = "reading-panel-" + item.id;
    return '<li class="reading" data-reading="' + item.id + '">' +
      '<div class="reading__row">' +
        '<button class="reading__trigger" type="button" aria-expanded="false"' +
          ' aria-controls="' + panel + '">' +
          '<span class="reading__head-text">' +
            '<span class="reading__kind">' + status + '</span>' +
            '<span class="reading__summary">' + escapeHtml(consultant.name) +
              ' · ' + dateShort(item.ordered) + '</span>' +
          '</span>' +
        '</button>' +
      '</div>' +
      '<div class="reading__panel" id="' + panel + '" hidden>' +
        '<p class="reading__question">' + escapeHtml(item.question) + '</p>' +
        '<p class="reading__waiting">Your consultant is writing. The answer will appear here, and the credits come back on their own if it does not arrive in time.</p>' +
      '</div>' +
    '</li>';
  }

  function renderCompletedRow(item) {
    var consultant = CONSULTANTS[item.consultant] || { name: item.consultant };
    var reviewed = hasReview(item);
    var rating = reviewRating(item);
    var text = reviewText(item);
    var panel = "reading-panel-" + item.id;
    var acts = '<button class="btn btn--ghost btn--sm" type="button" data-again="' +
               item.id + '">Ask again</button>';

    if (reviewed) {
      acts = '<span class="reading__review">' +
        (rating ? starMarkup(rating) : "") +
        (text ? '<span class="reading__review-text">' + escapeHtml(text) + '</span>' : "") +
        '</span>' + acts;
    } else {
      acts = '<button class="btn btn--ghost btn--sm" type="button" data-review="' +
             item.id + '">Write a review</button>' + acts;
    }

    var reviewBlock = reviewed
      ? '<div class="reading__yourreview">' +
          '<p class="reading__yourreview-label">Your review</p>' +
          (rating ? starMarkup(rating) : "") +
          (text ? '<p class="reading__yourreview-text">' +
            escapeHtml(text).replace(/\n/g, "<br>") + '</p>' : "") +
        '</div>'
      : reviewFormMarkup(item);

    /* The whole row opens it: no plus, no separate control. Collapsed it names
       the reading and nothing more; the question is what the visitor wrote and
       may be open on a shared screen, and the answer is one press away. */
    return '<li class="reading" data-reading="' + item.id + '">' +
      '<div class="reading__row">' +
        '<button class="reading__trigger" type="button" aria-expanded="false"' +
          ' aria-controls="' + panel + '">' +
          '<span class="reading__head-text">' +
            '<span class="reading__kind">Answered</span>' +
            '<span class="reading__summary">' + escapeHtml(consultant.name) +
              ' · ' + dateShort(item.ordered) + '</span>' +
          '</span>' +
        '</button>' +
        '<div class="reading__acts">' + acts + '</div>' +
      '</div>' +
      '<div class="reading__panel" id="' + panel + '" hidden>' +
        '<p class="reading__question">' + escapeHtml(item.question) + '</p>' +
        '<p class="reading__answer">' +
          escapeHtml(item.answer).replace(/\n/g, "<br>") + '</p>' +
        reviewBlock +
      '</div>' +
    '</li>';
  }

  function renderDrafts() {
    var list = $("[data-drafts-list]");
    var section = $("[data-drafts-section]");
    var count = $("[data-drafts-count]");
    if (!list || !section) return;
    var items = visibleDrafts();
    section.hidden = items.length === 0;
    list.innerHTML = items.map(renderDraftRow).join("");
    if (count) {
      count.textContent = items.length
        ? items.length + " draft" + (items.length === 1 ? "" : "s")
        : "";
    }
  }

  function renderPending() {
    var list = $("[data-pending-list]");
    var section = $("[data-pending-section]");
    var count = $("[data-pending-count]");
    if (!list || !section) return;
    var items = pendingReadings();
    section.hidden = items.length === 0;
    list.innerHTML = items.map(renderPendingRow).join("");
    if (count) {
      count.textContent = items.length
        ? items.length + " waiting"
        : "";
    }
  }

  function matchesReadingsFilter(reading) {
    var query = readingsFilter.query.trim().toLowerCase();
    if (query) {
      var consultant = CONSULTANTS[reading.consultant];
      var haystack = [
        reading.question,
        reading.answer,
        hasReview(reading) ? reviewText(reading) : "",
        consultant ? consultant.name : "",
        dateShort(reading.ordered)
      ].join(" ").toLowerCase();
      if (haystack.indexOf(query) === -1) return false;
    }
    if (readingsFilter.consultant !== "all" &&
        reading.consultant !== readingsFilter.consultant) return false;
    if (readingsFilter.reviewed === "reviewed" && !hasReview(reading)) return false;
    if (readingsFilter.reviewed === "unreviewed" && hasReview(reading)) return false;
    return true;
  }

  function renderCompleted() {
    var list = $("[data-readings-list]");
    var empty = $("[data-readings-empty]");
    var noresults = $("[data-readings-noresults]");
    var count = $("[data-readings-count]");
    var tools = $("[data-readings-tools]");
    if (!list) return;

    var all = answeredReadings();
    var filtered = all.filter(matchesReadingsFilter);

    if (tools) tools.hidden = all.length === 0;
    if (count) {
      count.textContent = all.length
        ? (filtered.length === all.length
            ? all.length + " answered"
            : filtered.length + " of " + all.length + " shown")
        : "";
    }
    if (empty) empty.hidden = all.length > 0;
    if (noresults) noresults.hidden = !(all.length > 0 && filtered.length === 0);
    list.hidden = filtered.length === 0;
    list.innerHTML = filtered.map(renderCompletedRow).join("");
  }

  function renderReadings() {
    renderDrafts();
    renderPending();
    renderCompleted();
  }

  function renderFilterOptions() {
    var select = $("[data-readings-consultant]");
    if (!select) return;
    var options = ['<option value="all">All consultants</option>'];
    Object.keys(CONSULTANTS).forEach(function (id) {
      options.push('<option value="' + id + '">' +
        escapeHtml(CONSULTANTS[id].name) + '</option>');
    });
    select.innerHTML = options.join("");
    select.value = readingsFilter.consultant === "all" ||
                   CONSULTANTS[readingsFilter.consultant]
      ? readingsFilter.consultant : "all";
  }

  function scrollToEl(el, block) {
    if (!el) return;
    var reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: block || "center" });
  }

  function focusAfterScroll(el) {
    if (!el) return;
    var reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(function () { el.focus(); }, reduce ? 0 : 380);
  }

  function dateShort(stamp) {
    if (!stamp) return "";
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric", month: "short", year: "numeric"
    }).format(new Date(stamp));
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function visibleDrafts() {
    return Object.keys(seeded.drafts)
      .filter(function (id) { return seeded.drafts[id] && seeded.drafts[id].trim(); })
      .map(function (id) { return { consultant: id, text: seeded.drafts[id] }; });
  }

  /* 05. Wiring ------------------------------------------------------------- */

  function init() {
    var params = new URLSearchParams(window.location.search);
    var wanted = params.get("id");
    var ids = Object.keys(CONSULTANTS);
    state.id = CONSULTANTS[wanted] ? wanted : ids[0];
    state.text = seeded.drafts[state.id] || "";

    renderReaderPick();
    renderWho();
    renderDraft();
    renderFilterOptions();
    renderReadings();

    var pickList = $("[data-reader-pick]");
    if (pickList) {
      pickList.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-pick]");
        if (btn) pickReader(btn.getAttribute("data-pick"));
      });
    }

    var box = $("[data-letter-text]");
    if (box) {
      box.addEventListener("input", function () {
        state.text = box.value;
        renderMoney();
        /* Autosave quietly a moment after typing stops. A draft that only
           survives an explicit button press is a draft people lose. */
        window.clearTimeout(state.saveTimer);
        state.saveTimer = window.setTimeout(function () {
          keepDraft(true);
          /* Only the drafts section changes here. Rebuilding the completed
             list would close a review the visitor had just opened. */
          renderDrafts();
        }, 700);
      });
    }

    var saveBtn = $("[data-letter-save]");
    if (saveBtn) {
      saveBtn.addEventListener("click", function () {
        keepDraft(false);
        renderDrafts();
      });
    }

    var orderBtn = $("[data-letter-order]");
    if (orderBtn) orderBtn.addEventListener("click", order);

    $$("[data-buy-credits]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        buy(parseInt(btn.getAttribute("data-buy-credits"), 10));
      });
    });

    var searchField = $("[data-readings-search]");
    if (searchField) {
      searchField.addEventListener("input", function () {
        readingsFilter.query = searchField.value;
        renderCompleted();
      });
    }

    var consultantFilter = $("[data-readings-consultant]");
    if (consultantFilter) {
      consultantFilter.addEventListener("change", function () {
        readingsFilter.consultant = consultantFilter.value;
        renderCompleted();
      });
    }

    var reviewFilter = $("[data-readings-review]");
    if (reviewFilter) {
      reviewFilter.addEventListener("change", function () {
        readingsFilter.reviewed = reviewFilter.value;
        renderCompleted();
      });
    }

    var readingsRoot = $("[data-readings-root]");
    if (readingsRoot) {
      readingsRoot.addEventListener("click", function (e) {
        /* The trigger is the whole collapsed row, and it toggles before the
           action handlers run, so opening a row never also fires a button
           inside it. */
        var trigger = e.target.closest(".reading__trigger");
        if (trigger) {
          var panel = document.getElementById(trigger.getAttribute("aria-controls"));
          var open = trigger.getAttribute("aria-expanded") === "true";
          trigger.setAttribute("aria-expanded", String(!open));
          if (panel) panel.hidden = open;
          return;
        }

        var star = e.target.closest("[data-rating-value]");
        if (star) {
          var starForm = star.closest("[data-review-form]");
          if (starForm) {
            setRating(starForm, parseInt(star.getAttribute("data-rating-value"), 10));
          }
          return;
        }

        var cont = e.target.closest("[data-continue]");
        if (cont) {
          var continueId = cont.getAttribute("data-continue");
          if (!seeded.drafts[continueId]) return;
          state.id = continueId;
          state.text = seeded.drafts[continueId];
          renderReaderPick();
          renderWho();
          renderDraft();
          scrollToEl($(".letter__order"), "start");
          focusAfterScroll($("[data-letter-text]"));
          return;
        }

        var discard = e.target.closest("[data-discard]");
        if (discard) {
          var discardId = discard.getAttribute("data-discard");
          delete seeded.drafts[discardId];
          persist();
          if (discardId === state.id) {
            state.text = "";
            renderDraft();
          }
          renderReadings();
          return;
        }

        var reviewBtn = e.target.closest("[data-review]");
        if (reviewBtn) {
          var reviewId = reviewBtn.getAttribute("data-review");
          var readingItem = readingById(reviewId);
          if (!readingItem) return;
          var row = readingsRoot.querySelector('[data-reading="' + reviewId + '"]');
          if (!row) return;
          var rowTrigger = row.querySelector(".reading__trigger");
          var rowPanel = document.getElementById(rowTrigger.getAttribute("aria-controls"));
          /* Opening the review also opens the reading, because the form sits
             under the answer the review is about. */
          rowTrigger.setAttribute("aria-expanded", "true");
          if (rowPanel) rowPanel.hidden = false;
          var reviewForm = row.querySelector("[data-review-form]");
          if (!reviewForm) return;
          reviewForm.hidden = false;
          setRating(reviewForm, 0);
          scrollToEl(reviewForm);
          focusAfterScroll(reviewForm.querySelector(".rating__star"));
          return;
        }

        var cancel = e.target.closest("[data-review-cancel]");
        if (cancel) {
          var cancelId = cancel.getAttribute("data-review-cancel");
          var cancelForm = readingsRoot.querySelector('[data-review-form="' + cancelId + '"]');
          if (cancelForm) {
            cancelForm.hidden = true;
            setRating(cancelForm, 0);
            var cancelText = cancelForm.querySelector("textarea");
            if (cancelText) cancelText.value = "";
            var cancelError = cancelForm.querySelector("[data-review-error]");
            if (cancelError) cancelError.textContent = "";
          }
          return;
        }

        var again = e.target.closest("[data-again]");
        if (again) {
          var againReading = readingById(again.getAttribute("data-again"));
          if (!againReading) return;
          state.id = againReading.consultant;
          state.text = "";
          renderReaderPick();
          renderWho();
          renderDraft();
          scrollToEl($(".letter__order"), "start");
          focusAfterScroll($("[data-letter-text]"));
        }
      });

      readingsRoot.addEventListener("keydown", function (e) {
        var star = e.target.closest(".rating__star");
        if (!star) return;
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        var form = star.closest("[data-review-form]");
        if (!form) return;
        var stars = $$(".rating__star", form);
        var index = stars.indexOf(star);
        var next = e.key === "ArrowRight"
          ? Math.min(stars.length - 1, index + 1)
          : Math.max(0, index - 1);
        setRating(form, next + 1);
        stars[next].focus();
      });

      readingsRoot.addEventListener("submit", function (e) {
        var form = e.target.closest("[data-review-form]");
        if (!form) return;
        e.preventDefault();
        var target = readingById(form.getAttribute("data-review-form"));
        if (!target) return;
        var rating = parseInt(form.getAttribute("data-rating"), 10) || 0;
        var textarea = form.querySelector("textarea");
        var text = textarea ? textarea.value.trim() : "";
        var error = form.querySelector("[data-review-error]");
        if (!rating) {
          if (error) error.textContent = "Choose a star rating first.";
          var firstStar = form.querySelector(".rating__star");
          if (firstStar) firstStar.focus();
          return;
        }
        target.review = { rating: rating, text: text };
        persist();
        renderReadings();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
