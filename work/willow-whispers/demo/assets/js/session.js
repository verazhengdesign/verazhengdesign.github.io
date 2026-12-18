/* ==========================================================================
   Willow Whispers - the conversation page
   Sections
     01. Reading the arrival
     02. The meter
     03. The conversation
     04. Ending it
   ========================================================================== */

(function () {
  "use strict";

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  function credits(value) { return value.toFixed(1) + " credits"; }

  function formatClock(totalSeconds) {
    var m = Math.floor(totalSeconds / 60);
    var s = totalSeconds % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* 01. Reading the arrival -------------------------------------------------
     This page is only ever reached from the booking drawer, which hands over
     three things in the query string: who the conversation is with, how many
     minutes were set aside, and the first message if one was written. The
     minutes matter because the refund is computed from them, and the first
     message matters because the visitor already typed it before arriving.

     An unknown id must not silently become the first consultant. The booking
     drawer takes the same line: the entry point is the choice itself. */
  var CONSULTANTS = window.WW_CONSULTANTS || {};

  function fromQuery() {
    var params = new URLSearchParams(window.location.search);
    var id = params.get("consultant");
    var consultant = (id && CONSULTANTS[id]) || null;
    var minutes = parseInt(params.get("minutes"), 10);
    var first = params.get("first");

    return {
      id: consultant ? id : null,
      consultant: consultant,
      minutes: minutes > 0 && minutes <= 120 ? minutes : 20,
      first: first ? first.slice(0, 600) : ""
    };
  }

  var arrival = fromQuery();

  /* Nowhere to go without a consultant. Send the reader back to the list
     rather than showing a conversation with nobody in it. */
  if (!arrival.consultant) {
    window.location.replace("index.html#consultants");
    return;
  }

  var consultant = arrival.consultant;
  var held = consultant.rate * arrival.minutes;

  function paintIdentity() {
    var title = $("[data-session-title]");
    var name = $("[data-session-name]");
    var meta = $("[data-session-meta]");
    var avatar = $("[data-session-avatar]");
    var lede = $("[data-session-lede]");
    var reservedLabel = $("[data-meter-reserved-label]");
    var reserved = $("[data-meter-reserved]");

    if (title) title.textContent = "Talk with " + consultant.name;
    if (name) name.textContent = consultant.name;
    if (meta) meta.textContent = consultant.rate.toFixed(1) + " credits/min";
    if (avatar) { avatar.src = consultant.avatar; avatar.alt = ""; }
    if (lede) lede.textContent = consultant.name + " is here now.";
    if (reservedLabel) {
      reservedLabel.textContent = "Reserved for " + arrival.minutes + " minutes";
    }
    if (reserved) reserved.textContent = credits(held);

    document.title = "Willow Whispers - Talking with " + consultant.name;
  }

  /* 02. The meter -----------------------------------------------------------
     Charged by the minute, so the first minute is charged in full the moment
     the second hand passes it. Showing the running total is the honest
     version of "credits a minute": the visitor can see what is being spent
     rather than discovering it afterwards.

     Held credits act as a ceiling. Once they run out the conversation stops
     on its own, which is what the reserved amount promised. */
  var meterAmount = $("[data-meter-amount]");
  var meter = $("[data-meter]");

  function paintMeter(seconds) {
    if (!meterAmount) return;
    var minutesUsed = Math.floor(seconds / 60);
    var spent = Math.min(held, consultant.rate * minutesUsed);
    meterAmount.textContent = credits(spent);

    if (meter && spent >= held) {
      meter.classList.add("is-spent");
      meterAmount.textContent = credits(held) + " - the reserved minutes are used";
    } else if (meter) {
      meter.classList.remove("is-spent");
    }
    return spent >= held;
  }

  /* 03. The conversation ---------------------------------------------------- */
  var REPLIES = [
    "That sounds like it has been sitting with you for a while. What part of it feels heaviest right now?",
    "You do not have to make it tidy for me. Say it the way it comes out.",
    "It makes sense that you are tired. You have been holding that on your own.",
    "What would it look like if you did not have to decide anything today?"
  ];

  var log = $("[data-chat-log]");
  var form = $("[data-chat-form]");
  var input = $("#chat-input");
  var timerEl = $("[data-chat-timer]");

  var seconds = 0;
  var ticker = null;
  var ended = false;
  var replyTimers = [];

  function bubble(text, dir) {
    if (!log) return null;
    var li = document.createElement("li");
    li.className = "bubble bubble--" + dir;
    li.textContent = text;
    log.appendChild(li);
    log.scrollTop = log.scrollHeight;
    return li;
  }

  /* The visitor's first message was typed in the drawer, before the page
     existed. It arrives here rather than being thrown away and asked for
     again: the greeting bubble makes room for it. */
  function replayFirstMessage() {
    if (!arrival.first) return;

    var greeting = $("[data-chat-greeting]");
    if (greeting) greeting.remove();

    bubble(arrival.first, "out");
    replySoon();
  }

  function replySoon() {
    var timer = window.setTimeout(function () {
      if (ended) return;
      bubble(REPLIES[Math.floor(Math.random() * REPLIES.length)], "in");
    }, 1400);
    replyTimers.push(timer);
  }

  function start() {
    seconds = 0;
    if (timerEl) timerEl.textContent = "00:00";
    paintMeter(0);

    window.clearInterval(ticker);
    ticker = window.setInterval(function () {
      seconds += 1;
      if (timerEl) timerEl.textContent = formatClock(seconds);
      var spentOut = paintMeter(seconds);
      if (spentOut) end(true);
    }, 1000);

    replayFirstMessage();
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (ended || !input) return;
      var text = input.value.trim();
      if (!text) return;
      bubble(text, "out");
      input.value = "";
      replySoon();
    });
  }

  /* 04. Ending it -----------------------------------------------------------
     The receipt is the whole point of charging by the minute: it says what
     was used, what it cost, and what came back, in the numbers from this
     conversation rather than as a policy sentence. */
  function end(byCeiling) {
    if (ended) return;
    ended = true;

    window.clearInterval(ticker);
    ticker = null;
    replyTimers.forEach(function (t) { window.clearTimeout(t); });
    replyTimers = [];

    var usedMinutes = Math.floor(seconds / 60);
    var used = Math.min(held, consultant.rate * usedMinutes);
    var back = Math.max(0, held - used);

    var usedEl = $("[data-ended-used]");
    var chargedEl = $("[data-ended-charged]");
    var backEl = $("[data-ended-back]");
    var noteEl = $("[data-ended-note]");

    if (usedEl) {
      usedEl.textContent = usedMinutes < 1
        ? "Less than a minute"
        : usedMinutes + (usedMinutes === 1 ? " minute" : " minutes");
    }
    if (chargedEl) chargedEl.textContent = credits(used);
    if (backEl) backEl.textContent = credits(back);
    if (noteEl) {
      if (byCeiling) {
        noteEl.textContent = "The " + arrival.minutes + " minutes you reserved are used up, " +
          "so the conversation ended on its own. Nothing further was charged.";
      } else if (usedMinutes < 1) {
        noteEl.textContent = "You ended before the first minute was up, " +
          "so the whole session came back.";
      } else {
        noteEl.textContent = "You were charged for " + usedMinutes + " of the " +
          arrival.minutes + " minutes you set aside. The rest came back.";
      }
    }

    var live = $(".session__inner");
    var receipt = $("[data-session-ended]");
    if (live) live.hidden = true;
    if (receipt) {
      receipt.hidden = false;
      window.scrollTo({ top: 0, behavior: "instant" });
      var heading = receipt.querySelector("h1");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus();
      }
    }
  }

  var endBtn = $("[data-end-session]");
  if (endBtn) endBtn.addEventListener("click", function () { end(false); });

  paintIdentity();
  start();
})();
