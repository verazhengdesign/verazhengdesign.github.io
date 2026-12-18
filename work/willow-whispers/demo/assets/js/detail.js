/* Consultant detail page.
   Reads ?id= from the address, fills the page from the same CONSULTANTS data
   the homepage uses, and points the three actions at that person so nothing
   on this page can book the wrong consultant.

   The drawer itself lives in main.js; this file only decides who it is about.
   Loaded after main.js, so its boot has already attached the handlers. */
(function () {
  "use strict";

  var CONSULTANTS = window.WW_CONSULTANTS;
  var openDrawer = window.WW_OPEN_DRAWER;
  var openProfile = window.WW_OPEN_PROFILE;

  var QUOTES = {
    isabel: { text: "I came in with a knot in my chest and no words for it. Twenty minutes later I had words. I left lighter than I have felt in months.",
              by: "Nora, 34" },
    zach:   { text: "He read the whole situation back to me in a way I could actually use. No drama, no vagueness.",
              by: "Priya, 29" },
    trudy:  { text: "I did not expect to hear from my grandmother. I have carried that afternoon with me since.",
              by: "Aoife, 41" },
    clarke: { text: "I came off the call feeling like I had put something heavy down. It stayed that way for days.",
              by: "Tom, 36" }
  };

  function idFromAddress() {
    var match = /[?&]id=([^&]+)/.exec(window.location.search);
    var id = match ? decodeURIComponent(match[1]).toLowerCase() : "isabel";
    return CONSULTANTS[id] ? id : "isabel";
  }

  function fill(id) {
    var c = CONSULTANTS[id];
    var quote = QUOTES[id] || QUOTES.isabel;

    document.title = "Willow Whispers - " + c.name;

    var set = function (sel, value) {
      var el = document.querySelector(sel);
      if (el) el.textContent = value;
    };

    set("[data-crumb-name]", c.name);
    set("[data-detail-name]", c.name);
    set("[data-detail-focus]", c.focus);
    set("[data-detail-pitch]", c.pitch);
    set("[data-detail-language]", c.language || "English");
    set("[data-detail-years]", (c.years || 8) + " years");
    set("[data-detail-intro]", c.intro || c.pitch);
    set("[data-detail-approach]", c.approach || "");
    set("[data-detail-gender]", c.gender || "");
    set("[data-detail-quote]", '"' + quote.text + '"');
    set("[data-detail-quote-by]", quote.by);

    /* The disciplines the card shows in one line are the same list the detail
       page can show as tags, and the situations become the "what to expect"
       list rather than being repeated in prose. */
    var skillEl = document.querySelector("[data-detail-skill]");
    if (skillEl && c.skill) skillEl.textContent = c.skill;

    var helpsEl = document.querySelector("[data-detail-helps]");
    if (helpsEl && c.helps) {
      helpsEl.innerHTML = c.helps.map(function (h) {
        return "<li>" + h + "</li>";
      }).join("");
    }

    var avatar = document.querySelector("[data-detail-avatar]");
    if (avatar) {
      avatar.src = c.avatar;
      avatar.alt = c.name;
    }

    var status = document.querySelector("[data-detail-status]");
    if (status) {
      var label = c.status === "online" ? "Available now"
                : c.status === "busy" ? "In a session · back at " + (c.backAt || "")
                : "Offline";
      status.innerHTML = '<span class="status status--' + c.status +
        '"><span class="dot" aria-hidden="true"></span>' + label + "</span>";
    }

    /* The primary action is whatever is actually possible right now. Asking
       someone to press "Chat now" when the consultant is away is the fastest
       way to lose them. */
    var chatBtn = document.querySelector("[data-detail-chat]");
    if (chatBtn) {
      var online = c.status === "online";
      chatBtn.textContent = online ? "Chat now" : "Notify me when free";
      chatBtn.setAttribute("data-detail-mode", online ? "book" : "notify");
      chatBtn.className = online ? "btn btn--primary btn--block"
                                 : "btn btn--ghost btn--block";
    }
  }

  function bindActions(id) {
    var chatBtn = document.querySelector("[data-detail-chat]");
    if (chatBtn) {
      chatBtn.addEventListener("click", function () {
        var mode = chatBtn.getAttribute("data-detail-mode") === "notify" ? "notify" : "book";
        openDrawer({ mode: mode, consultantId: id, opener: chatBtn });
      });
    }

    var sessionBtn = document.querySelector("[data-detail-session]");
    if (sessionBtn) {
      /* Booking is a page now, not a drawer step: it needs the week strip, a
         timezone and the appointments list, none of which fit in a panel. The
         id carries the reader the visitor was already looking at. */
      sessionBtn.addEventListener("click", function () {
        window.location.href = "book.html?id=" + encodeURIComponent(id);
      });
    }

    var letterBtn = document.querySelector("[data-detail-letter]");
    if (letterBtn) {
      letterBtn.addEventListener("click", function () {
        window.location.href = "letter.html?id=" + encodeURIComponent(id);
      });
    }

    /* No header rewrite needed: the nav carries sign-in only, so every entry
       into the drawer on this page already names this consultant. */
  }

  function boot() {
    if (!CONSULTANTS || !openDrawer) return;
    var id = idFromAddress();
    fill(id);
    bindActions(id);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
