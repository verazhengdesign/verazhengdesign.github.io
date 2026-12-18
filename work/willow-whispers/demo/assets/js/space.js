/* ==========================================================================
   Willow Whispers - client space
   Sections
     01. Account state
     02. Profile drawer
     03. Profile details
     04. Password
     05. Close account
     06. Messages
     07. Credits
   ========================================================================== */

(function () {
  "use strict";

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  var STORE = "ww-space-v1";
  var SESSION_STORE = "ww-session-v1";

  function detectedZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Toronto";
    } catch (e) {
      return "America/Toronto";
    }
  }

  var DEFAULTS = {
    balance: 200,
    profile: {
      username: "Isa",
      email: "isa@example.com",
      gender: "",
      phone: "",
      birthday: "",
      timezone: detectedZone(),
      headshot: ""
    }
  };

  var CONSULTANTS = window.WW_CONSULTANTS || {};

  /* PLACEHOLDER. Three conversations so the history, filters and review form
     have something of the right shape to show before the account endpoint
     exists. Replace with the server's conversation records. */
  var DEMO_CONVERSATIONS = [
    {
      id: "c1",
      type: "chat",
      consultant: "isabel",
      title: "A decision I keep circling",
      date: "2026-11-28T20:15:00",
      credits: 60,
      minutes: 20,
      transcript: [
        { from: "you", text: "I keep going over the same decision and landing in the same place." },
        { from: "isabel", text: "When a decision keeps returning, it is usually because one part of you has already chosen and another part has not been heard yet." },
        { from: "you", text: "I think I know which part I am avoiding." },
        { from: "isabel", text: "Then start there. You do not have to decide tonight. You only have to stop pretending that part is not in the room." }
      ],
      review: {
        rating: 5,
        text: "She put words around something I had been carrying for months."
      }
    },
    {
      id: "c2",
      type: "written",
      consultant: "trudy",
      title: "A question about my grandmother",
      date: "2026-11-12T09:40:00",
      credits: 20,
      question: "My grandmother has been gone four years and I still reach for the phone. Is she near me, or am I only remembering?",
      answer: "Reaching for the phone is not a failure of acceptance. It is the hand remembering a habit that love built, and four years is not a long time for a hand.\n\nWhat I can say is that the reaching itself is a kind of contact. You are allowed to stop treating it as a symptom of not being over it.",
      review: null
    },
    {
      id: "c3",
      type: "chat",
      consultant: "zach",
      title: "The same story, playing again",
      date: "2026-10-30T18:05:00",
      credits: 90,
      minutes: 30,
      transcript: [
        { from: "you", text: "The same thing keeps happening at work and I cannot tell if it is them or me." },
        { from: "zach", text: "Tell me what happens just before it starts. Not the argument. The moment before it." },
        { from: "you", text: "I go quiet. I stop asking for what I need." },
        { from: "zach", text: "There it is. The pattern is not the conflict. The pattern is the silence that comes first." }
      ],
      review: null
    }
  ];

  function money(value) {
    return Number(value || 0).toFixed(2);
  }

  function load() {
    try {
      var raw = window.localStorage.getItem(STORE);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function loadSession() {
    try {
      var raw = window.localStorage.getItem(SESSION_STORE);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveSession(session) {
    try {
      window.localStorage.setItem(SESSION_STORE, JSON.stringify(session));
    } catch (e) { /* private mode */ }
  }

  function save() {
    try {
      window.localStorage.setItem(STORE, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  var stored = load() || {};
  var session = loadSession();
  var savedProfile = stored.profile || {};

  var state = {
    balance: typeof stored.balance === "number" ? stored.balance : DEFAULTS.balance,
    profile: {
      username: session && session.name
        ? session.name
        : (savedProfile.username || DEFAULTS.profile.username),
      email: session && session.email
        ? session.email
        : (savedProfile.email || DEFAULTS.profile.email),
      gender: savedProfile.gender || "",
      phone: savedProfile.phone || "",
      birthday: savedProfile.birthday || "",
      timezone: savedProfile.timezone || DEFAULTS.profile.timezone,
      headshot: savedProfile.headshot ||
        (session && session.headshot ? session.headshot : "")
    },
    conversations: Array.isArray(stored.conversations)
      ? stored.conversations
      : DEMO_CONVERSATIONS,
    /* PLACEHOLDER. One purchase row so the table has a shape before the
       account endpoint exists. Replace with the real purchase history. */
    purchases: Array.isArray(stored.purchases)
      ? stored.purchases
      : [{
          date: "2026-11-25T10:00:00",
          credits: 200,
          amount: 150,
          price: 0.75
        }]
  };

  var PACKAGE_PRICES = {
    25: 1.00,
    100: 0.80,
    200: 0.75
  };

  var menuChip = null;
  var menuChipDefault = "";

  function persist() { return save(); }

  /* 01. Account state ------------------------------------------------------ */

  function paintAvatar(initialEl, imageEl) {
    if (!initialEl || !imageEl) return;
    if (state.profile.headshot) {
      imageEl.src = state.profile.headshot;
      imageEl.hidden = false;
      initialEl.hidden = true;
    } else {
      imageEl.hidden = true;
      initialEl.hidden = false;
      initialEl.textContent = state.profile.username.charAt(0).toUpperCase() || "?";
    }
  }

  function paintMenu() {
    var name = $(".account-menu__name");
    if (name) name.textContent = state.profile.username;

    var identityName = $(".account-menu__identity-name");
    if (identityName) identityName.textContent = state.profile.username;

    var identityEmail = $(".account-menu__identity-email");
    if (identityEmail) identityEmail.textContent = state.profile.email;

    if (menuChip) {
      menuChip.innerHTML = state.profile.headshot
        ? '<img src="' + state.profile.headshot + '" alt="">'
        : menuChipDefault;
    }
  }

  function paintAccount() {
    var credits = $("[data-space-credits]");
    if (credits) credits.textContent = money(state.balance);

    var name = $("[data-space-name]");
    if (name) name.textContent = state.profile.username;

    var closeCredits = $("[data-close-credits]");
    if (closeCredits) closeCredits.textContent = money(state.balance) + " credits";

    paintAvatar($("[data-headshot-initial]"), $("[data-headshot-image]"));
    paintMenu();
  }

  /* 02. Profile drawer ----------------------------------------------------- */

  function initProfileDrawer() {
    var drawer = $("#profile-drawer");
    if (!drawer) return;

    var openers = $$("[data-profile-open]");
    var closers = $$("[data-profile-close]");
    var lastFocused = null;

    function focusable() {
      return $$(
        'a[href], button:not([disabled]):not([hidden]), input:not([disabled]):not([type="hidden"]), ' +
        'select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        drawer
      ).filter(function (el) {
        return el.offsetParent !== null || el === document.activeElement;
      });
    }

    function open() {
      lastFocused = document.activeElement;
      drawer.hidden = false;
      document.body.classList.add("is-locked");
      window.setTimeout(function () {
        var first = $("#space-username") || focusable()[0];
        if (first) first.focus();
      }, 40);
    }

    function close() {
      if (drawer.hidden) return;
      drawer.hidden = true;
      document.body.classList.remove("is-locked");
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    openers.forEach(function (btn) {
      btn.addEventListener("click", open);
    });
    closers.forEach(function (btn) {
      btn.addEventListener("click", close);
    });

    window.addEventListener("ww:edit-profile", open);

    if (window.location.hash === "#edit-profile") {
      open();
      try {
        window.history.replaceState({}, "", window.location.pathname + window.location.search);
      } catch (e) { /* history is a nicety */ }
    }

    document.addEventListener("keydown", function (e) {
      if (drawer.hidden) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;

      var items = focusable();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* 03. Profile details ---------------------------------------------------- */

  function initProfile() {
    var form = $("[data-profile-form]");
    if (!form) return;

    var username = $("#space-username");
    var email = $("#space-email");
    var gender = $("#space-gender");
    var phone = $("#space-phone");
    var birthday = $("#space-birthday");
    var timezone = $("#space-timezone");
    var error = $("[data-profile-error]");
    var status = $("[data-profile-status]");

    if (username) username.value = state.profile.username;
    if (email) email.value = state.profile.email;
    if (gender) gender.value = state.profile.gender;
    if (phone) phone.value = state.profile.phone;
    if (birthday) birthday.value = state.profile.birthday;

    if (timezone) {
      /* If the browser's own zone is not in the short list, add it once so the
         required control can still show the visitor's real zone. */
      var hasZone = Array.prototype.some.call(timezone.options, function (option) {
        return option.value === state.profile.timezone;
      });
      if (!hasZone) {
        var option = document.createElement("option");
        option.value = state.profile.timezone;
        option.textContent = state.profile.timezone;
        timezone.appendChild(option);
      }
      timezone.value = state.profile.timezone;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (status) status.textContent = "";

      if (!username.value.trim()) {
        username.setAttribute("aria-invalid", "true");
        if (error) error.textContent = "A display name is required.";
        username.focus();
        return;
      }
      username.removeAttribute("aria-invalid");

      if (!timezone.value) {
        timezone.setAttribute("aria-invalid", "true");
        if (error) error.textContent = "Choose a time zone.";
        timezone.focus();
        return;
      }
      timezone.removeAttribute("aria-invalid");
      if (error) error.textContent = "";

      state.profile.username = username.value.trim();
      state.profile.email = email.value.trim();
      state.profile.gender = gender ? gender.value : "";
      state.profile.phone = phone ? phone.value.trim() : "";
      state.profile.birthday = birthday ? birthday.value : "";
      state.profile.timezone = timezone.value;
      persist();
      saveSession({
        name: state.profile.username,
        email: state.profile.email,
        headshot: state.profile.headshot
      });
      paintAccount();
      if (status) status.textContent = "Profile saved.";
    });
  }

  function initHeadshot() {
    var input = $("[data-headshot]");
    if (!input) return;

    var error = $("[data-headshot-error]");
    var status = $("[data-profile-status]");

    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (error) error.textContent = "";

      if (!/^image\//.test(file.type)) {
        if (error) error.textContent = "Choose a JPG or PNG image.";
        input.value = "";
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        if (error) error.textContent = "Choose an image under 2MB.";
        input.value = "";
        return;
      }

      var reader = new FileReader();
      reader.onload = function () {
        state.profile.headshot = String(reader.result);
        var saved = persist();
        saveSession({
          name: state.profile.username,
          email: state.profile.email,
          headshot: state.profile.headshot
        });
        paintAccount();
        if (!saved) {
          if (error) error.textContent = "The image is too large to save in this browser. It will show for this visit.";
        } else if (status) {
          status.textContent = "Headshot updated.";
        }
      };
      reader.readAsDataURL(file);
    });
  }

  /* 04. Password ----------------------------------------------------------- */

  function initPassword() {
    var toggle = $("[data-password-toggle]");
    var panel = $("#space-password-panel");
    var form = $("[data-password-form]");
    if (!toggle || !panel || !form) return;

    var next = $("#space-new-password");
    var confirm = $("#space-confirm-password");
    var error = $("[data-password-error]");
    var status = $("[data-password-status]");

    toggle.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open && next) next.focus();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (status) status.textContent = "";

      if (next.value.length < 8) {
        next.setAttribute("aria-invalid", "true");
        if (error) error.textContent = "Use at least 8 characters.";
        next.focus();
        return;
      }
      next.removeAttribute("aria-invalid");

      if (next.value !== confirm.value) {
        confirm.setAttribute("aria-invalid", "true");
        if (error) error.textContent = "The two passwords do not match.";
        confirm.focus();
        return;
      }
      confirm.removeAttribute("aria-invalid");
      if (error) error.textContent = "";

      form.reset();
      if (status) status.textContent = "Password updated.";
    });
  }

  /* 05. Close account ------------------------------------------------------ */

  function initCloseAccount() {
    var toggle = $("[data-close-toggle]");
    var panel = $("[data-close-panel]");
    var ack = $("[data-close-ack]");
    var confirm = $("[data-close-confirm]");
    var cancel = $("[data-close-cancel]");
    var status = $("[data-close-status]");
    if (!toggle || !panel || !ack || !confirm) return;

    function reset() {
      ack.checked = false;
      confirm.disabled = true;
      confirm.textContent = "Close my account";
      if (cancel) cancel.textContent = "Keep my account";
      if (status) status.textContent = "";
    }

    toggle.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open) {
        reset();
        ack.focus();
      }
    });

    ack.addEventListener("change", function () {
      confirm.disabled = !ack.checked;
    });

    confirm.addEventListener("click", function () {
      if (!ack.checked) return;
      confirm.disabled = true;
      if (status) {
        status.textContent = "Your account has been closed. Signing you out…";
      }
      try {
        window.localStorage.removeItem(SESSION_STORE);
        window.localStorage.removeItem(STORE);
      } catch (e) { /* ignore */ }
      window.setTimeout(function () {
        window.location.href = "index.html";
      }, 900);
    });

    if (cancel) {
      cancel.addEventListener("click", function () {
        panel.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        reset();
      });
    }
  }

  /* 06. Messages ----------------------------------------------------------- */

  function initMessages() {
    var toggle = $("[data-contact-toggle]");
    var panel = $("[data-contact-panel]");
    var form = $("[data-space-contact]");

    if (toggle && panel) {
      toggle.addEventListener("click", function () {
        var open = panel.hidden;
        panel.hidden = !open;
        toggle.setAttribute("aria-expanded", String(open));
        if (open) {
          var box = $("#space-message");
          if (box) box.focus();
        }
      });
    }

    if (!form) return;

    var message = $("#space-message");
    var error = $("[data-contact-error]");
    var status = $("[data-contact-status]");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (status) status.textContent = "";

      if (!message.value.trim() || message.value.trim().length < 10) {
        message.setAttribute("aria-invalid", "true");
        if (error) error.textContent = "A sentence or two is enough.";
        message.focus();
        return;
      }

      message.removeAttribute("aria-invalid");
      if (error) error.textContent = "";
      form.reset();
      if (status) {
        status.textContent = "Message sent. We will reply to " +
          state.profile.email + ".";
      }
    });
  }

  /* 07. Credits ------------------------------------------------------------ */

  function purchaseDate(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(date);
  }

  function renderPurchases() {
    var list = $("[data-purchase-list]");
    if (!list) return;

    list.innerHTML = state.purchases.map(function (purchase) {
      return '<li class="purchase-row">' +
        '<span data-label="Purchase date">' + purchaseDate(purchase.date) + '</span>' +
        '<span data-label="Credits purchased">' + Number(purchase.credits || 0).toFixed(2) + '</span>' +
        '<span data-label="Amount paid">$' + Number(purchase.amount || 0).toFixed(2) + '</span>' +
        '<span data-label="Price per credit">$' + Number(purchase.price || 0).toFixed(2) + '</span>' +
      '</li>';
    }).join("");
  }

  function initCredits() {
    var status = $("[data-credits-status]");

    $$("[data-buy-inline]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var amount = parseInt(btn.getAttribute("data-buy-credits"), 10);
        if (!amount) return;
        var price = PACKAGE_PRICES[amount] || 1.00;
        state.balance += amount;
        state.purchases.unshift({
          date: new Date().toISOString(),
          credits: amount,
          amount: amount * price,
          price: price
        });
        persist();
        paintAccount();
        renderPurchases();
        if (status) {
          status.textContent = amount + " credits added. Your balance is " +
            money(state.balance) + " credits.";
        }
      });
    });
  }

  /* 08. Conversations ------------------------------------------------------ */

  var convFilter = {
    query: "",
    consultant: "all",
    type: "all"
  };

  var currentConversation = null;

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function consultantFor(id) {
    return CONSULTANTS[id] || {
      name: id,
      avatar: "assets/img/avatar-" + id + ".webp"
    };
  }

  function conversationById(id) {
    return state.conversations.filter(function (conv) {
      return conv.id === id;
    })[0] || null;
  }

  function hasConversationReview(conv) {
    return !!(conv.review &&
      ((conv.review.rating && Number(conv.review.rating) > 0) ||
       (conv.review.text && conv.review.text.trim())));
  }

  function conversationStars(rating) {
    var value = Math.max(0, Math.min(5, parseInt(rating, 10) || 0));
    var out = '<span class="stars" role="img" aria-label="Rated ' + value + ' out of 5 stars">';
    for (var i = 1; i <= 5; i += 1) {
      out += '<span class="stars__star' + (i <= value ? " is-on" : "") +
             '" aria-hidden="true">★</span>';
    }
    return out + "</span>";
  }

  function conversationDate(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  function typeLabel(conv) {
    return conv.type === "written" ? "Written" : "Chat";
  }

  function conversationHaystack(conv) {
    var parts = [
      conv.title,
      typeLabel(conv),
      conversationDate(conv.date),
      consultantFor(conv.consultant).name,
      conv.question,
      conv.answer,
      conv.review && conv.review.text
    ];
    (conv.transcript || []).forEach(function (line) {
      parts.push(line.text);
    });
    return parts.join(" ").toLowerCase();
  }

  function conversationMatches(conv) {
    if (convFilter.query && conversationHaystack(conv).indexOf(convFilter.query) === -1) {
      return false;
    }
    if (convFilter.consultant !== "all" && conv.consultant !== convFilter.consultant) {
      return false;
    }
    if (convFilter.type !== "all" && conv.type !== convFilter.type) {
      return false;
    }
    return true;
  }

  function conversationRowMarkup(conv) {
    var consultant = consultantFor(conv.consultant);
    var reviewed = hasConversationReview(conv);
    var actions =
      '<button class="btn btn--ghost btn--sm" type="button" data-conv-view="' + conv.id + '">View details</button>';
    if (reviewed) {
      actions += '<button class="btn btn--primary btn--sm" type="button" data-conv-review-view="' +
                 conv.id + '">View review</button>';
    } else {
      actions += '<button class="btn btn--primary btn--sm" type="button" data-conv-write="' +
                 conv.id + '">Write review</button>';
    }

    return '<li class="conv-row" data-conv-id="' + conv.id + '">' +
      '<div class="conv-conversation">' +
        '<span class="conv-type conv-type--' + conv.type + '">' + typeLabel(conv) + '</span>' +
        '<span class="conv-title">' + escapeHtml(conv.title) + '</span>' +
      '</div>' +
      '<div class="conv-consultant">' +
        '<img src="' + consultant.avatar + '" alt="" width="28" height="28">' +
        '<span>' + escapeHtml(consultant.name) + '</span>' +
      '</div>' +
      '<div class="conv-date">' + conversationDate(conv.date) + '</div>' +
      '<div class="conv-credits">' + Number(conv.credits || 0).toFixed(1) + ' credits</div>' +
      '<div class="conv-actions">' + actions + '</div>' +
    '</li>';
  }

  function renderConversations() {
    var list = $("[data-conv-list]");
    var table = $("[data-conv-table]");
    var tools = $("[data-conv-tools]");
    var empty = $("[data-conv-empty]");
    var noresults = $("[data-conv-noresults]");
    if (!list) return;

    if (!state.conversations.length) {
      if (tools) tools.hidden = true;
      if (table) table.hidden = true;
      if (empty) empty.hidden = false;
      if (noresults) noresults.hidden = true;
      list.innerHTML = "";
      return;
    }

    var filtered = state.conversations.filter(conversationMatches);
    if (tools) tools.hidden = false;
    if (empty) empty.hidden = true;
    if (table) table.hidden = filtered.length === 0;
    if (noresults) noresults.hidden = filtered.length > 0;
    list.innerHTML = filtered.map(conversationRowMarkup).join("");
  }

  function populateConversationFilters() {
    var select = $("[data-conv-consultant]");
    if (!select) return;

    var ids = Object.keys(CONSULTANTS);
    if (!ids.length) {
      ids = state.conversations.map(function (conv) { return conv.consultant; })
        .filter(function (id, i, all) { return all.indexOf(id) === i; });
    }

    var options = ['<option value="all">All consultants</option>'];
    ids.forEach(function (id) {
      options.push('<option value="' + id + '">' +
        escapeHtml(consultantFor(id).name) + '</option>');
    });
    select.innerHTML = options.join("");
    select.value = "all";
  }

  function conversationReviewMarkup(conv) {
    if (hasConversationReview(conv)) {
      return '<p class="conv-review__label">Your review</p>' +
        conversationStars(conv.review.rating) +
        (conv.review.text
          ? '<p class="conv-review__text">' + escapeHtml(conv.review.text) + '</p>'
          : "");
    }

    var stars = "";
    for (var i = 1; i <= 5; i += 1) {
      stars += '<button class="rating__star" type="button" role="radio" aria-checked="false"' +
        ' data-conv-star="' + i + '" aria-label="' + i + ' star' +
        (i === 1 ? "" : "s") + '">★</button>';
    }

    return '<p class="conv-review__label">Write a review</p>' +
      '<form class="conv-review__form" data-conv-review-form="' + conv.id + '" data-conv-rating="0" novalidate>' +
        '<div class="rating">' +
          '<span class="field__label">Your rating</span>' +
          '<div class="rating__stars" role="radiogroup" aria-label="Star rating">' + stars + '</div>' +
          '<p class="rating__hint" data-conv-rating-label>Choose a rating</p>' +
        '</div>' +
        '<label class="field__label" for="conv-review-text">Your review ' +
          '<span class="field__hint">optional</span></label>' +
        '<textarea class="input input--area" id="conv-review-text" rows="3" maxlength="280"' +
          ' placeholder="What did this conversation give you?"></textarea>' +
        '<p class="field__error" data-conv-review-error role="alert"></p>' +
        '<div class="conv-review__actions">' +
          '<button class="btn btn--primary btn--sm" type="submit">Send review</button>' +
        '</div>' +
        '<p class="conv-review__status" data-conv-review-status role="status"></p>' +
      '</form>';
  }

  function setConversationRating(form, value) {
    var rating = Math.max(0, Math.min(5, parseInt(value, 10) || 0));
    form.setAttribute("data-conv-rating", String(rating));
    $$(".rating__star", form).forEach(function (star, i) {
      star.classList.toggle("is-on", i < rating);
      star.setAttribute("aria-checked", String(i + 1 === rating));
      star.setAttribute("tabindex", i + 1 === (rating || 1) ? "0" : "-1");
    });
    var label = $("[data-conv-rating-label]", form);
    if (label) label.textContent = rating ? rating + " of 5" : "Choose a rating";
    var error = $("[data-conv-review-error]", form);
    if (error && rating) error.textContent = "";
  }

  function renderConversationDetail(conv) {
    var title = $("#conv-drawer-title");
    var meta = $("[data-conv-meta]");
    var detail = $("[data-conv-detail]");
    var review = $("[data-conv-review]");
    if (!title || !meta || !detail || !review) return;

    var consultant = consultantFor(conv.consultant);
    title.textContent = (conv.type === "written" ? "Written with " : "Chat with ") +
      consultant.name;
    meta.textContent = conversationDate(conv.date) + " · " +
      Number(conv.credits || 0).toFixed(1) + " credits";

    if (conv.type === "written") {
      detail.innerHTML =
        '<p class="conv-detail__label">Your question</p>' +
        '<p class="conv-detail__text">' + escapeHtml(conv.question).replace(/\n/g, "<br>") + '</p>' +
        '<p class="conv-detail__label">' + escapeHtml(consultant.name) + "’s answer</p>" +
        '<p class="conv-detail__text">' + escapeHtml(conv.answer).replace(/\n/g, "<br>") + '</p>';
    } else {
      detail.innerHTML =
        '<p class="conv-detail__label">Conversation</p>' +
        '<div class="conv-transcript">' +
          (conv.transcript || []).map(function (line) {
            return '<p class="bubble bubble--' +
              (line.from === "you" ? "out" : "in") + '">' +
              escapeHtml(line.text) + '</p>';
          }).join("") +
        '</div>';
    }

    review.innerHTML = conversationReviewMarkup(conv);
  }

  function initConversationDrawer() {
    var drawer = $("#conversation-drawer");
    if (!drawer) return;

    var closers = $$("[data-conv-close]", drawer);
    var lastFocused = null;

    function focusable() {
      return $$(
        'a[href], button:not([disabled]):not([hidden]), input:not([disabled]):not([type="hidden"]), ' +
        'select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        drawer
      ).filter(function (el) {
        return el.offsetParent !== null || el === document.activeElement;
      });
    }

    function close() {
      if (drawer.hidden) return;
      drawer.hidden = true;
      document.body.classList.remove("is-locked");
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    function open(id, mode) {
      var conv = conversationById(id);
      if (!conv) return;

      var profileDrawer = $("#profile-drawer");
      if (profileDrawer) profileDrawer.hidden = true;

      currentConversation = conv;
      renderConversationDetail(conv);
      lastFocused = document.activeElement;
      drawer.hidden = false;
      document.body.classList.add("is-locked");

      window.setTimeout(function () {
        if (mode === "write") {
          var form = $("[data-conv-review-form]", drawer);
          if (form) {
            var firstStar = $(".rating__star", form);
            form.scrollIntoView({ behavior: "smooth", block: "center" });
            if (firstStar) firstStar.focus();
            return;
          }
        }
        if (mode === "review") {
          var review = $(".conv-review", drawer);
          if (review) {
            review.scrollIntoView({ behavior: "smooth", block: "center" });
            var label = $(".conv-review__label", review);
            if (label) {
              label.setAttribute("tabindex", "-1");
              label.focus();
            }
            return;
          }
        }
        var closeBtn = $("button[data-conv-close]", drawer);
        if (closeBtn) closeBtn.focus();
      }, 60);
    }

    closers.forEach(function (btn) {
      btn.addEventListener("click", close);
    });

    document.addEventListener("keydown", function (e) {
      if (drawer.hidden) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;

      var items = focusable();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    drawer.addEventListener("click", function (e) {
      var star = e.target.closest("[data-conv-star]");
      if (!star) return;
      var form = star.closest("[data-conv-review-form]");
      if (form) setConversationRating(form, star.getAttribute("data-conv-star"));
    });

    drawer.addEventListener("keydown", function (e) {
      var star = e.target.closest(".rating__star");
      if (!star) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      var form = star.closest("[data-conv-review-form]");
      if (!form) return;
      var stars = $$(".rating__star", form);
      var index = stars.indexOf(star);
      var next = e.key === "ArrowRight"
        ? Math.min(stars.length - 1, index + 1)
        : Math.max(0, index - 1);
      setConversationRating(form, next + 1);
      stars[next].focus();
    });

    drawer.addEventListener("submit", function (e) {
      var form = e.target.closest("[data-conv-review-form]");
      if (!form) return;
      e.preventDefault();

      var conv = conversationById(form.getAttribute("data-conv-review-form"));
      if (!conv) return;
      var rating = parseInt(form.getAttribute("data-conv-rating"), 10) || 0;
      var textarea = form.querySelector("textarea");
      var text = textarea ? textarea.value.trim() : "";
      var error = form.querySelector("[data-conv-review-error]");
      if (!rating) {
        if (error) error.textContent = "Choose a star rating first.";
        var firstStar = form.querySelector(".rating__star");
        if (firstStar) firstStar.focus();
        return;
      }

      conv.review = { rating: rating, text: text };
      persist();
      renderConversations();
      renderConversationDetail(conv);
    });

    return { open: open, close: close };
  }

  function initConversations() {
    var list = $("[data-conv-list]");
    if (!list) return;

    populateConversationFilters();

    var search = $("[data-conv-search]");
    if (search) {
      search.addEventListener("input", function () {
        convFilter.query = search.value.trim().toLowerCase();
        renderConversations();
      });
    }

    var consultantFilter = $("[data-conv-consultant]");
    if (consultantFilter) {
      consultantFilter.addEventListener("change", function () {
        convFilter.consultant = consultantFilter.value;
        renderConversations();
      });
    }

    var typeFilter = $("[data-conv-type]");
    if (typeFilter) {
      typeFilter.addEventListener("change", function () {
        convFilter.type = typeFilter.value;
        renderConversations();
      });
    }

    list.addEventListener("click", function (e) {
      var view = e.target.closest("[data-conv-view]");
      if (view) {
        var drawer = initConversationDrawerReturn();
        if (drawer) drawer.open(view.getAttribute("data-conv-view"), null);
        return;
      }
      var write = e.target.closest("[data-conv-write]");
      if (write) {
        var drawer2 = initConversationDrawerReturn();
        if (drawer2) drawer2.open(write.getAttribute("data-conv-write"), "write");
        return;
      }
      var viewReview = e.target.closest("[data-conv-review-view]");
      if (viewReview) {
        var drawer3 = initConversationDrawerReturn();
        if (drawer3) drawer3.open(viewReview.getAttribute("data-conv-review-view"), "review");
      }
    });

    renderConversations();
  }

  /* The drawer is initialised once; this keeps the click handlers and the
     drawer controller in one place. */
  var conversationDrawerController = null;
  function initConversationDrawerReturn() {
    if (!conversationDrawerController) {
      conversationDrawerController = initConversationDrawer();
    }
    return conversationDrawerController;
  }

  function boot() {
    menuChip = $(".account-menu .avatar-chip");
    menuChipDefault = menuChip ? menuChip.innerHTML : "";
    paintAccount();
    initProfile();
    initHeadshot();
    initPassword();
    initCloseAccount();
    initMessages();
    initCredits();
    renderPurchases();
    initProfileDrawer();
    initConversationDrawerReturn();
    initConversations();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
