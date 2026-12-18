/* ==========================================================================
   Willow Whispers - prototype behaviour
   Sections
     01. Data
     02. Helpers
     03. Header and navigation
     04. Availability
     04b. Floating availability dock
     05b. Birthday tarot
     06. Credit packages
     07. Breathing
     08. Booking drawer
     10. Accordion and forms
   ========================================================================== */

(function () {
  "use strict";

  /* 01. Data ---------------------------------------------------------------
     PLACEHOLDER. Replace with a fetch to your consultants endpoint.
     `status` drives the availability dots and the hero counter.
     `themes` drives the topic filters. Rates are per minute.            */
  /* `skill` is the short line of disciplines under the name, which is what a
     visitor scans for. `pitch` is the one sentence that says who this person
     is good with. `intro` and `approach` belong to the detail page: a card
     cannot hold two paragraphs without every card in the row growing to fit
     the longest one. */
  var CONSULTANTS = {
    isabel: { name: "Isabel", rate: 3.0, status: "online", themes: ["relationships", "loss", "unsure"],
             focus: "Intuitive guidance",
             role: "Isabel · Silver Sage",
             backAt: null,
             skill: "Psychic · Medium · Tarot and Angel Cards · Reiki Master",
             pitch: "An Indigenous reader and healer who works with what you already half know.",
             helps: ["A decision you keep circling", "A loss you are still carrying", "Wanting to trust your own knowing"],
             avatar: "assets/img/avatar-isabel.webp",
             years: 8, language: "English", gender: "Female",
             /* A booking page has to know two things the card never did: which
                clock the consultant keeps, and which hours they hold. Times are
                stored as the consultant's own local hours and converted for the
                visitor, because a reader in Auckland and a reader in Toronto
                cannot both mean "20:00" by the same clock. */
             timezone: "America/Toronto",
             city: "Toronto",
             hours: { start: 9, end: 21 },
             daysOff: [0],
             intro: "I am the heart of Willow Whispers. As an Indigenous reader, healer and medium, I offer intuitive guidance filled with peace, honesty and warmth.",
             approach: "My readings help you reconnect with your inner knowing, and with the quiet wisdom that has always been within you. I do not hand you answers. I help you hear the one you already have." },
    zach:   { name: "Zach", rate: 3.0, status: "online", themes: ["work", "decisions", "unsure"],
             focus: "Patterns and direction",
             role: "Zach",
             backAt: null,
             skill: "Tarot · Oracle cards · Energy readings",
             pitch: "Reads the pattern underneath a situation, then says it plainly.",
             helps: ["A situation with no clear shape", "The same story, playing again", "A relationship you cannot read"],
             avatar: "assets/img/avatar-zach.webp",
             years: 10, language: "English, French", gender: "Male",
             timezone: "Europe/Paris",
             city: "Paris",
             hours: { start: 8, end: 20 },
             daysOff: [0],
             intro: "I am a naturally intuitive reader with a grounded approach to spiritual guidance. I work with energy, Tarot and oracle cards, dream symbolism, and pattern recognition.",
             approach: "My readings blend intuition with practicality, so you leave understanding the situation rather than just feeling it. I am told I have a warm presence and a subtle sense of humour. That sounds about right." },
    trudy:  { name: "Trudy", rate: 3.0, status: "busy", themes: ["loss", "family", "unsure"],
             focus: "Spirit and lineage",
             role: "Trudy · Red Painted Horse Woman · Dream Wolf Woman",
             backAt: "18:30",
             skill: "Tarot · Medium · Clairvoyant · Claircognizant · Clairsentient",
             pitch: "A Native Seer carrying a two-hundred-year lineage of medicine healers.",
             helps: ["Hearing from someone who has died", "A recurring dream you cannot read", "Feeling unseen inside your family"],
             avatar: "assets/img/avatar-trudy.webp",
             years: 15, language: "English", gender: "Female",
             timezone: "America/Vancouver",
             city: "Vancouver",
             hours: { start: 10, end: 22 },
             daysOff: [1],
             intro: "I am an Indigenous reader, Reiki healer and Native Seer, known in spirit as Red Painted Horse Woman and Dream Wolf Woman. Fifteen years of Tarot mixed with mediumship.",
             approach: "I carry forward a two-hundred-year lineage of medicine healers and warriors from the Tsilhqot'in and Dakelh Dene peoples. I specialise in prophecy dreams and the full spectrum of Clairs, and I offer readings filled with clarity, healing and sovereignty." },
    clarke: { name: "Clarke", rate: 3.0, status: "offline", themes: ["decisions", "unsure"],
             focus: "Energy healing",
             role: "Clarke",
             backAt: null,
             skill: "Korean Hand Therapy · Long-distance healing",
             pitch: "Works at a distance, through the hands, on what the body has been holding.",
             helps: ["A body that will not settle", "Worry with no obvious cause", "Wanting quiet after a long stretch"],
             avatar: "assets/img/avatar-clarke.webp",
             years: 8, language: "English", gender: "Male",
             timezone: "Asia/Seoul",
             city: "Seoul",
             hours: { start: 13, end: 23 },
             daysOff: [2],
             intro: "I offer long-distance healing through the art of Korean Hand Therapy, a gentle method rooted in energy alignment.",
             approach: "By working with points on the hand I support the body's natural healing flow and emotional balance. My approach blends mindfulness, focus and intention into a calming experience that holds both the physical and the spiritual." }
  };

  /* Three states, named so the difference is visible in the data rather than
     inferred from a status string. "online" answers now, "busy" is with
     someone and will be free at a stated time, "offline" is not working and
     has no time to promise. */
  var STATUS = {
    online:  { label: "Online now",    dot: "online",  canChat: true  },
    busy:    { label: "Back at ",      dot: "busy",    canChat: false },
    offline: { label: "Offline",       dot: "offline", canChat: false }
  };

  function statusLabel(consultant) {
    var meta = STATUS[consultant.status] || STATUS.offline;
    return meta.label + (consultant.status === "busy" && consultant.backAt ? consultant.backAt : "");
  }

  /* 1 credit = $1 at the base rate. A package buys a number of credits at a
     discount, and every reader's per-minute rate is quoted in credits, so the
     balance is the one money concept on the site. */
  var CREDIT_RATE = 3.0;
  var MIN_MINUTES = 5;
  var MAX_MINUTES = 120;

  /* The drawer still suggests a top-up, because that is where the balance is
     actually bought. Those are the three amounts the drawer offers. */
  var MIN_TOPUP = 10;
  var TOPUPS = [25, 50, 100];

  /* 02. Helpers ------------------------------------------------------------ */
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function money(value) { return "$" + value.toFixed(2); }

  /* Credits are always shown with one decimal, so 3.0 never renders as "3". */
  function credits(value) { return value.toFixed(1) + " credits"; }

  function reduceMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
  }


  /* 05b. Birthday tarot -----------------------------------------------------
     Two cards from a birth date, using the method readers actually use:
     add the birth month to the birth day, reduce the total until it is 22
     or lower, and read the result as the Personality card with its digit
     sum as the Soul card. The birth year is deliberately not used.

     The arithmetic is the whole answer, so the same date always produces
     the same pair. Nothing here forecasts: each card names a pattern, and
     the copy says so in both the result and the disclosure.

     Everything below is written for a grade 6 to 8 reader. Short sentences,
     ordinary words, one idea per paragraph. The card text is the only place
     with any weight to it, and it stays under twenty words a line.        */

  /* The twenty-two Major Arcana, numbered as the method counts them. The
     Fool is 0 in the deck but 22 here, because it sits at the end of the
     journey the numbering describes. */
  var MAJOR = [
    { n: 1,  roman: "I",    name: "The Magician",
      meet: "You start things. You would rather have a hand in how they turn out.",
      under: "You want to believe your own effort counts for something.",
      ask: "Where are you waiting for permission you do not need?" },
    { n: 2,  roman: "II",   name: "The High Priestess",
      meet: "You watch before you speak, so people tell you things they did not plan to.",
      under: "You are learning to trust what you know before you can prove it.",
      ask: "What do you already know that you keep asking other people about?" },
    { n: 3,  roman: "III",  name: "The Empress",
      meet: "You make a room feel cared for, and people come to you to be fed.",
      under: "You are learning that you are allowed to be looked after too.",
      ask: "Who takes care of you the way you take care of them?" },
    { n: 4,  roman: "IV",   name: "The Emperor",
      meet: "You like a plan and a clear edge, and people lean on you to hold the line.",
      under: "You are learning to be steady without being hard.",
      ask: "Where has being firm stopped being useful?" },
    { n: 5,  roman: "V",    name: "The Hierophant",
      meet: "You are the one who explains things, and you carry the rules and the stories.",
      under: "You are learning which rules are yours and which were handed to you.",
      ask: "Which of your rules would you choose again today?" },
    { n: 6,  roman: "VI",   name: "The Lovers",
      meet: "You meet the world one close person at a time, and choosing matters to you.",
      under: "You are learning to choose yourself as well.",
      ask: "What would you pick if nobody were watching?" },
    { n: 7,  roman: "VII",  name: "The Chariot",
      meet: "You move. When something is stuck, you are the one who pushes.",
      under: "You are learning the difference between moving and running.",
      ask: "Are you going somewhere, or away from something?" },
    { n: 8,  roman: "VIII", name: "Strength",
      meet: "You stay calm when the room does not, and people lean on that calm.",
      under: "You are learning that soft is not the same as weak.",
      ask: "Where could you be gentler and still be firm?" },
    { n: 9,  roman: "IX",   name: "The Hermit",
      meet: "You need time alone and you take it. You think best away from the noise.",
      under: "You are learning to come back out when the thinking is done.",
      ask: "What would you bring back from the quiet?" },
    { n: 10, roman: "X",    name: "Wheel of Fortune",
      meet: "You notice timing. You can feel a season turning before it turns.",
      under: "You are learning that not everything that happens is your doing.",
      ask: "What are you carrying that was never yours to carry?" },
    { n: 11, roman: "XI",   name: "Justice",
      meet: "You weigh things, and you are usually the one who says what is fair.",
      under: "You are learning to give yourself the fairness you give everyone else.",
      ask: "Would you accept from a friend what you accept from yourself?" },
    { n: 12, roman: "XII",  name: "The Hanged Man",
      meet: "You can hold a question longer than most people can stand to.",
      under: "You are learning that waiting is not the same as being stuck.",
      ask: "What are you waiting for, and who set the date?" },
    { n: 13, roman: "XIII", name: "Death",
      meet: "You end things cleanly. You do not keep a thing alive past its time.",
      under: "You are learning to let an ending hurt without calling it a mistake.",
      ask: "What is already over that you are still tending?" },
    { n: 14, roman: "XIV",  name: "Temperance",
      meet: "You mix things. You find the middle between two strong opinions.",
      under: "You are learning that balance is something you keep doing, not something you reach.",
      ask: "What would half as much of this feel like?" },
    { n: 15, roman: "XV",   name: "The Devil",
      meet: "You see what people are tied to, and you are not easily shocked.",
      under: "You are learning which of your own ties you can put down.",
      ask: "What are you holding because letting go would be a change?" },
    { n: 16, roman: "XVI",  name: "The Tower",
      meet: "You say the true thing, even when it costs the room its comfort.",
      under: "You are learning that what breaks can be built again on purpose.",
      ask: "What would you rebuild the same way if you could?" },
    { n: 17, roman: "XVII", name: "The Star",
      meet: "You give people hope without trying to, and they remember it.",
      under: "You are learning to keep some of that hope for yourself.",
      ask: "What would you say to someone else in your position?" },
    { n: 18, roman: "XVIII",name: "The Moon",
      meet: "You feel things before you can explain them, and your nights are busy.",
      under: "You are learning which of your fears are information and which are weather.",
      ask: "Which part of this is fact, and which part is a feeling?" },
    { n: 19, roman: "XIX",  name: "The Sun",
      meet: "You are easy to be around, and people warm up near you.",
      under: "You are learning that being seen is not the same as being watched.",
      ask: "What would you do if you knew people would be kind about it?" },
    { n: 20, roman: "XX",   name: "Judgement",
      meet: "You call things as you see them, and that includes your own behaviour.",
      under: "You are learning to answer when something calls you, not just to hear it.",
      ask: "What are you being asked to begin that you have only discussed?" },
    { n: 21, roman: "XXI",  name: "The World",
      meet: "You finish things. You like a whole story, with a proper ending.",
      under: "You are learning that a closed circle can open again.",
      ask: "What is finished here, and what are you keeping open out of habit?" },
    { n: 22, roman: "0",    name: "The Fool",
      meet: "You begin. You will step off before the path is fully drawn.",
      under: "You are learning that trust is something you practise, not something you have.",
      ask: "What would you try if it were allowed not to work?" }
  ];

  function majorByNumber(n) {
    for (var i = 0; i < MAJOR.length; i += 1) {
      if (MAJOR[i].n === n) return MAJOR[i];
    }
    return null;
  }

  function digitSum(n) {
    var s = String(n), total = 0;
    for (var i = 0; i < s.length; i += 1) total += parseInt(s.charAt(i), 10);
    return total;
  }

  var BIRTH_MONTHS = ["January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"];

  function parseBirthDate(value) {
    var parts = String(value).split("-");
    if (parts.length !== 3) return null;
    var y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
    if (!y || !m || !d) return null;
    var probe = new Date(y, m - 1, d);
    if (probe.getFullYear() !== y || probe.getMonth() !== m - 1 || probe.getDate() !== d) return null;
    return { date: probe, y: y, m: m, d: d };
  }

  /* Reduce a month plus day total until it sits at 22 or lower. A total of
     22 is kept as 22 rather than folded to 4, because the Fool and the
     Emperor are a pair, not a repeat of a single card. */
  function reduceTo22(total) {
    var steps = [];
    var n = total;
    while (n > 22) {
      steps.push(n);
      n = digitSum(n);
    }
    steps.push(n);
    return { value: n, steps: steps };
  }

  function birthPairFor(value) {
    var parsed = parseBirthDate(value);
    if (!parsed) return null;

    var total = parsed.m + parsed.d;
    var reduced = reduceTo22(total);
    var personalityNum, soulNum, destiny = null;

    if (reduced.value === 19) {
      /* The one total that yields three cards: 19 folds to 10 folds to 1,
         so all three sit in the same chain and all three are read. */
      personalityNum = 19;
      destiny = 10;
      soulNum = 1;
    } else if (reduced.value === 22) {
      personalityNum = 22;
      soulNum = digitSum(22);
    } else if (reduced.value <= 9) {
      /* A single digit is the Soul card, and nine more gives the Personality
         card it reduces back to. */
      personalityNum = reduced.value + 9;
      soulNum = reduced.value;
    } else {
      personalityNum = reduced.value;
      soulNum = digitSum(reduced.value);
    }

    return {
      total: total,
      reduced: reduced,
      personality: majorByNumber(personalityNum),
      soul: majorByNumber(soulNum),
      destiny: destiny === null ? null : majorByNumber(destiny),
      month: BIRTH_MONTHS[parsed.m - 1],
      day: parsed.d
    };
  }

  /* The arithmetic, written out in the same words the disclosure uses on
     the page. Derived from the numbers rather than templated per case, so
     it cannot drift from the result shown above it. */
  function birthMathFor(pair) {
    var parts = [];
    var m = 0;
    for (var i = 0; i < BIRTH_MONTHS.length; i += 1) {
      if (BIRTH_MONTHS[i] === pair.month) m = i + 1;
    }
    parts.push(m + " + " + pair.day + " = " + pair.total + ".");

    for (var s = 0; s < pair.reduced.steps.length - 1; s += 1) {
      var from = pair.reduced.steps[s];
      var to = pair.reduced.steps[s + 1];
      var digits = String(from).split("").join(" + ");
      parts.push("That is above 22, so add the digits: " + digits + " = " + to + ".");
    }

    if (pair.reduced.value === 19) {
      parts.push("Nineteen is the one total that gives three cards. It is " + pair.personality.name +
                 ". Reduce it again for " + pair.destiny.name + ", and once more for " + pair.soul.name + ".");
    } else if (pair.reduced.value === 22) {
      parts.push("Twenty-two is " + pair.personality.name + ". Adding its digits gives 4, " + pair.soul.name + ".");
    } else if (pair.reduced.value <= 9) {
      parts.push("A single digit is below ten, so nine is added to find the Personality card: " +
                 pair.reduced.value + " + 9 = " + pair.personality.n + ", " + pair.personality.name + ".");
      parts.push("Reducing " + pair.personality.n + " brings you back to " + pair.soul.n + ", " + pair.soul.name + ".");
    } else {
      parts.push("That is 22 or lower, so it is your Personality card: " + pair.personality.name + ".");
      var sd = String(pair.reduced.value).split("").join(" + ");
      parts.push("Add its digits for the Soul card: " + sd + " = " + pair.soul.n + ", " + pair.soul.name + ".");
    }
    return parts.join(" ");
  }

  function initBirth() {
    var form = $("[data-birth-form]");
    if (!form) return;

    var intro = $("[data-birth-intro]");
    var stage = $("[data-birth-stage]");
    var input = $("#birth-date", form);
    var errorEl = $("[data-birth-error]", form);
    var eyebrowEl = $("[data-birth-eyebrow]");
    var headingEl = $("[data-birth-heading]");
    var subEl = $("[data-birth-sub]");
    var revealEl = $("[data-birth-reveal]");
    var readingEl = $("[data-birth-reading]");
    var meanEl = $("[data-birth-mean]");
    var saysEl = $("[data-birth-says]");
    var moreEl = $("[data-birth-more]");
    var mathEl = $("[data-birth-math]");
    var againBtn = $("[data-birth-again]");
    var mailForm = $("[data-birth-mail-form]");

    var cards = {
      personality: $('[data-birth-card="personality"]'),
      soul: $('[data-birth-card="soul"]'),
      destiny: $('[data-birth-card="destiny"]')
    };
    var destinyWrap = $("[data-birth-destiny-wrap]");
    if (!intro || !stage || !cards.personality || !cards.soul) return;

    var timers = [];
    var current = null;

    function clearTimers() {
      timers.forEach(function (t) { clearTimeout(t); });
      timers = [];
    }

    function later(fn, ms) {
      timers.push(setTimeout(fn, ms));
    }

    function setError(msg) {
      if (errorEl) errorEl.textContent = msg || "";
      if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
    }

    /* Each card needs its own mark. Two identical circles behind two
       different names reads as a placeholder, so the face is drawn from the
       card number instead: a seeded constellation inside a ring. Same number
       always draws the same pattern, which matches how the card is derived. */
    function sigilFor(n) {
      var seed = n * 2654435761 % 4294967296;
      function rnd() {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      }
      var ns = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");

      var ring = document.createElementNS(ns, "circle");
      ring.setAttribute("cx", "50");
      ring.setAttribute("cy", "50");
      ring.setAttribute("r", "46");
      ring.setAttribute("fill", "none");
      ring.setAttribute("stroke", "rgba(22,77,67,0.30)");
      ring.setAttribute("stroke-width", "1");
      svg.appendChild(ring);

      var inner = document.createElementNS(ns, "circle");
      inner.setAttribute("cx", "50");
      inner.setAttribute("cy", "50");
      inner.setAttribute("r", "38");
      inner.setAttribute("fill", "none");
      inner.setAttribute("stroke", "rgba(164,139,89,0.34)");
      inner.setAttribute("stroke-width", "0.8");
      svg.appendChild(inner);

      /* Points sit on a golden-angle spiral, which never crowds or gaps. */
      var count = 5 + (n % 6);
      var pts = [];
      for (var i = 0; i < count; i += 1) {
        var angle = (i * 137.508 + rnd() * 26) * Math.PI / 180;
        var radius = 12 + (i / count) * 24 + rnd() * 5;
        pts.push([50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius]);
      }

      if (n % 3 !== 0) {
        for (var p = 0; p < pts.length - 1; p += 1) {
          var line = document.createElementNS(ns, "line");
          line.setAttribute("x1", pts[p][0].toFixed(1));
          line.setAttribute("y1", pts[p][1].toFixed(1));
          line.setAttribute("x2", pts[p + 1][0].toFixed(1));
          line.setAttribute("y2", pts[p + 1][1].toFixed(1));
          line.setAttribute("stroke", "rgba(22,77,67,0.22)");
          line.setAttribute("stroke-width", "0.7");
          svg.appendChild(line);
        }
      }

      pts.forEach(function (pt, idx) {
        var dot = document.createElementNS(ns, "circle");
        dot.setAttribute("cx", pt[0].toFixed(1));
        dot.setAttribute("cy", pt[1].toFixed(1));
        dot.setAttribute("r", idx === 0 ? "2.4" : "1.5");
        dot.setAttribute("fill", idx === 0 ? "rgba(164,139,89,0.9)" : "rgba(22,77,67,0.55)");
        svg.appendChild(dot);
      });

      return svg;
    }

    function paintCard(slot, card) {
      var el = cards[slot];
      if (!el || !card) return;
      var numEl = $("[data-birth-num]", el);
      var nameEl = $("[data-birth-card-name]", el);
      var glyph = $("[data-birth-glyph]", el);
      if (numEl) numEl.textContent = card.roman + " · " + card.n;
      if (nameEl) nameEl.textContent = card.name;
      if (glyph) {
        glyph.textContent = "";
        glyph.appendChild(sigilFor(card.n));
      }
      el.setAttribute("aria-label", "Turn over the " + slot + " card, " + card.name);
    }

    function resetCards() {
      Object.keys(cards).forEach(function (slot) {
        var el = cards[slot];
        if (!el) return;
        el.setAttribute("aria-pressed", "false");
        el.classList.remove("is-dealt");
      });
    }
    function turn(slot, open) {
      var el = cards[slot];
      if (!el) return;
      el.setAttribute("aria-pressed", open ? "true" : "false");
    }

    function showStage(pair) {
      clearTimers();

      if (intro) intro.hidden = true;
      stage.hidden = false;
      if (destinyWrap) destinyWrap.hidden = !pair.destiny;

      if (eyebrowEl) eyebrowEl.textContent = "Your cards";
      if (headingEl) {
        headingEl.textContent = pair.destiny
          ? "Your date gives three cards."
          : "These are the cards your date points to.";
      }
      if (subEl) {
        subEl.textContent = pair.destiny
          ? "Born " + pair.day + " " + pair.month + ". This is the one date in the deck that turns three."
          : "Born " + pair.day + " " + pair.month + ".";
      }

      paintCard("personality", pair.personality);
      paintCard("soul", pair.soul);
      if (pair.destiny) paintCard("destiny", pair.destiny);

      resetCards();
      if (readingEl) readingEl.hidden = true;
      if (moreEl) moreEl.hidden = true;
      if (revealEl) { revealEl.hidden = true; revealEl.textContent = ""; }

      /* The deal: the cards rise into place, then turn one after the other,
         so the pair reads as two things rather than one reveal. A third card
         only exists for a total of 19, sits between the other two, and is
         dealt last so the pair resolves before the turning point joins it. */
      var calm = reduceMotion();
      var order = pair.destiny
        ? ["personality", "destiny", "soul"]
        : ["personality", "soul"];
      var dealGap = 140;
      var flipGap = 420;
      var flipStart = 300;

      if (calm) {
        /* Reduced motion still needs the cards visible: opacity is zero until
           is-dealt is set, so the class is applied without the stagger. */
        order.forEach(function (slot) {
          if (cards[slot]) cards[slot].classList.add("is-dealt");
        });
      } else {
        order.forEach(function (slot, i) {
          later(function () {
            if (cards[slot]) cards[slot].classList.add("is-dealt");
          }, i * dealGap);
        });
      }

      order.forEach(function (slot, i) {
        later(function () { turn(slot, true); }, (flipStart + i * flipGap) * (calm ? 0 : 1));
      });

      var settled = (flipStart + (order.length - 1) * flipGap + 460) * (calm ? 0 : 1);
      later(function () {
        if (readingEl) readingEl.hidden = false;
        if (revealEl) {
          revealEl.hidden = false;
          revealEl.textContent = order.length === 3 ? "All three cards are face up." : "Both cards are face up.";
        }
      }, settled);
      later(function () {
        if (moreEl) moreEl.hidden = false;
      }, settled + 220);
    }

    function writeReading(pair) {
      if (meanEl) {
        var mean =
          "Your date gives " + (pair.destiny ? "three" : "two") + " cards, not one. " +
          "The Personality card is the part people meet first. " +
          "The Soul card is the quieter part underneath. ";
        if (pair.destiny) {
          mean += "The Destiny card is the turning point the other two move around. ";
        }
        mean += "None of them is a forecast. They describe a pattern, and the pattern stays the same for life.";
        meanEl.textContent = mean;
      }
      if (saysEl) {
        var text = pair.personality.meet + " " + pair.soul.under;
        if (pair.destiny) text += " " + pair.destiny.meet;
        text += " One question worth sitting with: " + pair.soul.ask;
        saysEl.textContent = text;
      }
      if (mathEl) mathEl.textContent = birthMathFor(pair);
      var mailBody = $("[data-birth-mail-body]");
      if (mailBody) {
        mailBody.textContent =
          "We can send your " + (pair.destiny ? "three" : "two") + " cards with a longer reading, " +
          "written for your date. Enter your email and we will send it to you.";
      }
    }

    function backToForm() {
      clearTimers();
      if (stage) stage.hidden = true;
      if (intro) intro.hidden = false;
      resetCards();
      current = null;
      if (input) {
        input.value = "";
        input.focus();
      }
      if (errorEl) errorEl.textContent = "";
      if (input) input.removeAttribute("aria-invalid");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var value = input ? input.value : "";

      if (!value) {
        setError("Add your date of birth first.");
        if (input) input.focus();
        return;
      }
      var parsed = parseBirthDate(value);
      if (!parsed) {
        setError("That date does not exist. Check the day and the month.");
        if (input) input.focus();
        return;
      }
      if (parsed.date > new Date()) {
        setError("This date is still ahead of us. Try one in the past.");
        if (input) input.focus();
        return;
      }

      setError("");
      current = birthPairFor(value);
      if (!current) {
        setError("Something went wrong with that date. Try again.");
        return;
      }
      writeReading(current);
      showStage(current);
      /* Move focus to the result heading so a keyboard or screen reader user
         lands on the answer rather than on an unchanged form. */
      if (headingEl) {
        headingEl.setAttribute("tabindex", "-1");
        later(function () { headingEl.focus(); }, 60);
      }
    });

    Object.keys(cards).forEach(function (slot) {
      if (!cards[slot]) return;
      cards[slot].addEventListener("click", function () {
        var open = cards[slot].getAttribute("aria-pressed") === "true";
        turn(slot, !open);
      });
    });

    if (againBtn) againBtn.addEventListener("click", backToForm);

    if (mailForm) {
      mailForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var email = $("#birth-email");
        var msg = $("[data-birth-mail-msg]", mailForm);
        var btn = $("[data-birth-mail-btn]", mailForm);
        if (!email || !msg) return;

        if (!isValidEmail(email.value)) {
          email.setAttribute("aria-invalid", "true");
          msg.textContent = "That address looks incomplete. Check it and try again.";
          email.focus();
          return;
        }

        email.removeAttribute("aria-invalid");
        msg.textContent = "Done. Your reading is on its way to " + email.value.trim() + ".";
        msg.classList.add("field__error--ok");
        if (btn) {
          btn.disabled = true;
          btn.textContent = "Sent";
        }
        email.disabled = true;
      });
    }
  }

  /* Prototype sign-in state. The real product replaces this with the server
     session; the page only needs a name and an address to render the account
     link and the client space. */
  var SESSION_STORE = "ww-session-v1";

  function readSession() {
    try {
      var raw = window.localStorage.getItem(SESSION_STORE);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function writeSession(session) {
    try {
      window.localStorage.setItem(SESSION_STORE, JSON.stringify(session));
    } catch (e) { /* private mode */ }
  }

  function nameFromEmail(email) {
    var local = String(email || "").split("@")[0] || "Friend";
    var word = local.split(/[._-]+/)[0] || local;
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  function escapeText(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function initSessionNav() {
    var session = readSession();
    if (!session) return;

    var actions = $(".site-nav__actions");
    if (!actions) return;

    var current = /space\.html$/.test(window.location.pathname);
    var chip = $(".avatar-chip", actions);
    var defaultAvatar = chip ? chip.innerHTML :
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="8.5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg>';
    var avatar = session.headshot
      ? '<img src="' + session.headshot + '" alt="">'
      : defaultAvatar;
    var name = escapeText(session.name || "Your space");
    var email = escapeText(session.email || "");

    actions.innerHTML =
      '<div class="account-menu">' +
        '<button class="account-menu__trigger" type="button" aria-expanded="false" aria-controls="account-menu-panel">' +
          '<span class="account-menu__who">' +
            '<span class="avatar-chip">' + avatar + '</span>' +
            '<span class="account-menu__name">' + name + '</span>' +
          '</span>' +
          '<svg class="account-menu__chev" viewBox="0 0 16 16" aria-hidden="true">' +
            '<path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" ' +
              'stroke-linecap="round" stroke-linejoin="round"/>' +
          '</svg>' +
        '</button>' +
        '<div class="account-menu__panel" id="account-menu-panel" hidden>' +
          '<a class="account-menu__identity" href="space.html"' +
            (current ? ' aria-current="page"' : '') + '>' +
            '<span class="account-menu__identity-name">' + name + '</span>' +
            '<span class="account-menu__identity-email">' + email + '</span>' +
          '</a>' +
          '<button class="account-menu__item" type="button" data-account-edit>Edit Profile</button>' +
          '<button class="account-menu__item account-menu__item--quiet" type="button" data-account-signout>Sign Out</button>' +
        '</div>' +
      '</div>';

    var menu = $(".account-menu", actions);
    var trigger = $(".account-menu__trigger", menu);
    var panel = $(".account-menu__panel", menu);
    if (!menu || !trigger || !panel) return;

    function closeMenu() {
      panel.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    }

    trigger.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    });

    document.addEventListener("click", function (e) {
      if (!menu.contains(e.target)) closeMenu();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) {
        closeMenu();
        trigger.focus();
      }
    });

    var edit = $("[data-account-edit]", panel);
    if (edit) {
      edit.addEventListener("click", function () {
        closeMenu();
        trigger.focus();
        if (current) {
          window.dispatchEvent(new CustomEvent("ww:edit-profile"));
        } else {
          window.location.href = "space.html#edit-profile";
        }
      });
    }

    var signout = $("[data-account-signout]", panel);
    if (signout) {
      signout.addEventListener("click", function () {
        try {
          window.localStorage.removeItem(SESSION_STORE);
        } catch (e) { /* ignore */ }
        window.location.href = "index.html";
      });
    }
  }

  /* 03. Header and navigation ---------------------------------------------- */
  function initHeader() {
    var head = $("#site-head");
    var toggle = $(".nav-toggle");
    var nav = $("#site-nav");
    if (!head || !nav) return;

    var onScroll = function () {
      head.classList.toggle("is-stuck", window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (!toggle) return;

    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("is-locked", open);
    };

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    $$("a", nav).forEach(function (link) {
      link.addEventListener("click", function () { setOpen(false); });
    });
    /* A nav button is not an anchor, so the listener above does not reach it.
       Both entries hand off to the drawer, and the panel has to be out of the
       way before it opens underneath the header. */
    $$(".site-nav__action", nav).forEach(function (btn) {
      btn.addEventListener("click", function () { setOpen(false); });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 860 && nav.classList.contains("is-open")) setOpen(false);
    });
  }

  /* 04. Availability -------------------------------------------------------
     Counts consultants whose status is online and fills in the hero CTA's
     badge. Below `data-min-count`, the exact figure is withheld: a low number
     is worse than no number. See README for the presence contract.

     The label itself no longer changes with the count. It used to read "See
     who is online" with a figure, or "See who is free today" without one,
     which made the same button describe two different actions depending on
     how many people happened to be around. "Start a chat" is what the button
     does either way, and the badge is what carries the count.            */
  function initAvailability() {
    var online = Object.keys(CONSULTANTS).filter(function (id) {
      return CONSULTANTS[id].status === "online";
    });
    var count = online.length;

    $$("[data-online-count]").forEach(function (el) { el.textContent = String(count); });

    $$("[data-online-cta]").forEach(function (cta) {
      var min = parseInt(cta.getAttribute("data-min-count"), 10) || 3;
      var badge = $("[data-online-count]", cta);
      if (!badge) return;
      badge.hidden = count < min;
    });

    /* The hero card states the truth rather than always showing two names.
       With nobody free it drops the list and says so, and the two links in
       that state are the two things a visitor can still do: book a session
       for later, or read who exists. Leaving the sample rows in place while
       the count is zero was the one place on the page where presence was
       decoration instead of data. */
    var card = $("[data-now-card]");
    if (card) {
      var list = $("[data-now-list]", card);
      var empty = $("[data-now-empty]", card);
      var title = $("[data-now-title]", card);
      var badge = $("[data-now-badge]", card);
      var foot = $(".now-card__foot", card);

      if (count === 0) {
        if (list) list.hidden = true;
        if (empty) empty.hidden = false;
        if (title) title.textContent = "Availability";
        if (badge) {
          badge.className = "status status--away";
          badge.innerHTML = '<span class="dot" aria-hidden="true"></span>Away';
        }
        if (foot) foot.hidden = true;
      } else {
        /* Only the rows for people actually online. The markup ships with two
           as a sensible no-script default; this trims it to the real set. */
        $$("[data-now-row]", card).forEach(function (row) {
          row.parentNode.hidden = online.indexOf(row.getAttribute("data-now-row")) === -1;
        });
        if (empty) empty.hidden = true;
        if (title) title.textContent = "Online now";
        if (list) list.hidden = false;
        if (foot) foot.hidden = false;
      }
    }
  }

  /* 04b. Floating availability dock ----------------------------------------
     A panel in the bottom right that appears once the hero has gone. The
     hero carries the only live presence on the page, so when it scrolls away
     the visitor has no way to tell who is free without going back up.

     Shown by a scroll listener rather than an IntersectionObserver on purpose:
     there is exactly one threshold (the hero's bottom edge) and it has to be
     re-read on every frame of a scroll anyway, because the hero's height
     changes with the viewport. An observer would need re-creating on every
     resize to stay correct; reading `getBoundingClientRect` is simpler and
     has no lifecycle to get wrong.

     The two pieces of state are deliberately separate. `is-shown` is scroll
     position and is recomputed freely. `is-min` is the visitor's choice and
     survives scrolling - collapsing the panel and then scrolling up and down
     again must not spring it back open.                                        */
  function initDock() {
    var dock = $("#dock");
    var hero = $(".hero");
    if (!dock || !hero) return;

    var panel = $(".dock__panel", dock);
    var tab = $("[data-dock-open]", dock);
    var minBtn = $("[data-dock-min]", dock);
    var countEl = $("[data-dock-count]", dock);
    var bodyEl = $("[data-dock-body]", dock);
    var listEl = $("[data-dock-list]", dock);

    var online = Object.keys(CONSULTANTS).filter(function (id) {
      return CONSULTANTS[id].status === "online";
    });

    /* The message states what the visitor can actually do. With nobody free
       it does not pretend otherwise, and points at the two things that work
       regardless of status. The wording is the client's. */
    if (online.length === 0) {
      countEl.textContent = "0 readers available";
      bodyEl.innerHTML = "Our readers are away just now. " +
        '<a href="#pricing">Book a session</a> or explore ' +
        '<a href="#consultants">their profiles</a> below.';
    } else {
      countEl.textContent = online.length === 1
        ? "1 reader available"
        : online.length + " readers available";
      bodyEl.textContent = online.length === 1
        ? "Ready to talk now."
        : "Ready to talk now, by the minute.";
      dock.querySelector(".dock__tab").setAttribute("data-state", "some");
    }

    listEl.innerHTML = "";
    online.forEach(function (id) {
      var c = CONSULTANTS[id];
      var li = document.createElement("li");
      li.innerHTML =
        '<button class="dock__row" type="button" data-dock-book="' + id + '">' +
          '<img class="avatar" src="' + c.avatar + '" alt="" width="34" height="34" loading="lazy">' +
          '<span class="dock__row-meta">' +
            '<span class="dock__row-name">' + c.name + "</span>" +
            '<span class="dock__row-spec">' + c.focus + " · " + c.rate.toFixed(1) + " credits/min</span>" +
          "</span>" +
        "</button>";
      listEl.appendChild(li);
    });

    /* The tab repeats the state in words, so it is not a bare dot to anyone
       who cannot see the colour. It carries the count rather than the words
       "Available now": that phrase is already the online status chip on the
       consultant cards and the detail page, and reusing it here makes a live
       count read as a single person's status. */
    if (online.length === 0) {
      tab.setAttribute("data-state", "none");
      /* "See who is free" was the tab in both states, which contradicted
         itself here: nobody is. The tab says what pressing it does rather than
         what it promises. */
      $(".dock__tab-text", tab).textContent = "See all readers";
      var dockTitle = $(".dock__title", dock);
      if (dockTitle) dockTitle.textContent = "Availability";
    } else {
      tab.setAttribute("data-state", "some");
      $(".dock__tab-text", tab).textContent = online.length === 1
        ? "1 reader free"
        : online.length + " readers free";
    }

    // Row clicks go through the same drawer every other booking entry uses.
    $$("[data-dock-book]", dock).forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDrawer({ mode: "book", consultantId: btn.getAttribute("data-dock-book") });
      });
    });

    minBtn.addEventListener("click", function () {
      dock.classList.add("is-min");
      tab.focus();
    });
    tab.addEventListener("click", function () {
      dock.classList.remove("is-min");
      minBtn.focus();
    });

    var onScroll = function () {
      var past = hero.getBoundingClientRect().bottom <= 0;
      dock.classList.toggle("is-shown", past);
      dock.hidden = !past;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    /* Start collapsed on a phone. Expanded, the panel is 340x259, which is 27%
       of a 390x844 viewport and covers most of a consultant card - the thing
       it is offering. The tab carries the same dot and the same wording, so
       collapsing loses no information. One mechanism (`is-min`), not a second
       breakpoint-only state, so the two cannot disagree. */
    if (window.matchMedia("(max-width: 860px)").matches) {
      dock.classList.add("is-min");
    }
  }


  /* 06. Credit packages -----------------------------------------------------
     Three packages, each a number of credits at a discount from the $1 base.
     The band is not a session builder: a visitor buys credit here, and spends
     it later against a reader's per-minute rate, which is why the packages say
     credits and not minutes.

     Buying opens the drawer at the account step, carrying how many credits
     were chosen. There is no checkout page to build for a prototype, and the
     account step is where a real purchase would have to start anyway. */
  function initPackages() {
    /* A page can own its own packages. The written-consultation page tops the
       balance up in place, because the visitor is mid-order and the signup
       drawer would cover the question they just wrote. Those buttons carry
       data-buy-inline, and this handler leaves them alone. */
    $$("[data-buy-credits]").forEach(function (btn) {
      if (btn.hasAttribute("data-buy-inline")) return;
      btn.addEventListener("click", function () {
        openDrawer({ mode: "signup", credits: parseInt(btn.getAttribute("data-buy-credits"), 10) });
      });
    });
  }

  function keyForName(name) {
    var found = null;
    Object.keys(CONSULTANTS).forEach(function (id) {
      if (CONSULTANTS[id].name === name) found = id;
    });
    return found || "isabel";
  }

  /* 07. Breathing ----------------------------------------------------------
     Manual start only, always skippable, no audio. The same component is
     used before the price section and inside the waiting state.          */
  var PHASES = [
    { cls: "is-in",  label: "Breathe in",  ms: 4000 },
    { cls: "is-hold", label: "Hold",       ms: 2000 },
    { cls: "is-out",  label: "Breathe out", ms: 4000 }
  ];

  function createBreath(root, options) {
    var opts = options || {};
    var circle = $("[data-breath-circle]", root);
    var label = $("[data-breath-label]", root);
    var count = $("[data-breath-count]", root);
    var startBtn = $("[data-breath-start]", root);
    var skipBtn = $("[data-breath-skip]", root);

    var totalBreaths = opts.breaths || 4;
    var running = false;
    var timer = null;
    var phaseIndex = 0;
    var breathNo = 1;

    function clearPhase() {
      PHASES.forEach(function (p) { root.classList.remove(p.cls); });
    }

    function stop(silent) {
      running = false;
      window.clearTimeout(timer);
      clearPhase();
      root.classList.add("is-idle");
      if (!silent && label) label.textContent = "Paused";
    }

    function finish() {
      running = false;
      window.clearTimeout(timer);
      clearPhase();
      root.classList.add("is-idle");
      if (label) label.textContent = opts.doneLabel || "That is all four";
      if (count) count.textContent = opts.doneSub || "Nothing else to do here";
      if (startBtn) startBtn.hidden = true;
      if (skipBtn) skipBtn.hidden = true;
    }

    function tick() {
      if (!running) return;

      var phase = PHASES[phaseIndex];
      clearPhase();
      root.classList.add(phase.cls);
      if (label) label.textContent = phase.label;
      if (count) {
        count.textContent = opts.continuous
          ? (opts.subLabel || "")
          : "Breath " + breathNo + " of " + totalBreaths;
      }

      timer = window.setTimeout(function () {
        phaseIndex += 1;
        if (phaseIndex >= PHASES.length) {
          phaseIndex = 0;
          breathNo += 1;
          if (!opts.continuous && breathNo > totalBreaths) {
            finish();
            return;
          }
        }
        tick();
      }, phase.ms);
    }

    function start() {
      if (running) return;
      running = true;
      phaseIndex = 0;
      breathNo = 1;
      root.classList.remove("is-idle");
      if (startBtn) startBtn.hidden = true;
      if (skipBtn) skipBtn.hidden = false;
      tick();
    }

    if (startBtn) startBtn.addEventListener("click", start);
    if (skipBtn) skipBtn.addEventListener("click", finish);

    return {
      start: start,
      stop: function () { stop(true); },
      reset: function () {
        stop(true);
        root.classList.remove("is-idle");
        if (label) label.textContent = opts.idleLabel || "Ready when you are";
        if (count) count.textContent = opts.idleSub || "";
        if (startBtn) startBtn.hidden = false;
        if (skipBtn) skipBtn.hidden = true;
        },
      finish: finish
    };
  }

  var pauseBreath = null;

  function initBreath() {
    var pauseRoot = $('.breath[data-breath="pause"]');
    if (pauseRoot) {
      pauseBreath = createBreath(pauseRoot, {
        breaths: 4,
        idleLabel: "Ready when you are",
        idleSub: "Four breaths, about forty seconds",
        doneLabel: "That is all four",
        doneSub: "Your shoulders have probably moved"
      });
    }
  }

  /* 08. Booking drawer -----------------------------------------------------
     Account creation happens inside the drawer, as a side effect of the
     action the visitor already chose, rather than as a separate page.    */
  function openDrawer(config) {
    var drawer = $("#booking-drawer");
    if (!drawer) return;

    var panel = $(".drawer__panel", drawer);
    var mode = config.mode || "book";
    /* No default consultant: the entry point is the choice itself, so an
       unknown or absent id must not silently become the first person. */
    var consultantId = config.consultantId || null;
    var consultant = consultantId ? CONSULTANTS[consultantId] : null;

    var titleEl = $("[data-drawer-title]");
    var ledeEl = $("[data-drawer-lede]");
    var consultantBlock = $("[data-drawer-consultant]");
    var avatar = $("[data-drawer-avatar]");
    var nameEl = $("[data-drawer-name]");
    var metaEl = $("[data-drawer-meta]");
    var stepLabel = $("[data-drawer-step]");

    if (consultant) {
      if (avatar) { avatar.src = consultant.avatar; avatar.alt = ""; }
      if (nameEl) nameEl.textContent = consultant.name;
      /* Rate only. The "replies in about 90 seconds" claim was invented
         precision and read as filler. */
      if (metaEl) metaEl.textContent = consultant.rate.toFixed(1) + " credits/min";
    }

    drawerState = {
      mode: mode,
      consultantId: consultantId,
      consultant: consultant,
      minutes: config.minutes || drawerState.minutes || 20,
      /* The letter text is carried on the state so the count and the send
         button cannot disagree with what is in the box. */
      letter: ""
    };

    if (consultantBlock) {
      consultantBlock.hidden = mode === "signin" || mode === "choose" ||
                               mode === "apply" || !consultant;
    }

    if (mode === "choose") {
      if (titleEl) titleEl.textContent = "Who would you like to talk to?";
      /* No lede on this step. The names and the rates are the whole answer. */
      if (ledeEl) ledeEl.textContent = "";
      if (stepLabel) stepLabel.textContent = "Book a chat";
      showStep("choose");
    } else if (mode === "book" && consultant) {
      if (titleEl) titleEl.textContent = "Talk with " + consultant.name;
      if (ledeEl) ledeEl.textContent = "Choose a length, then say the first thing.";
      if (stepLabel) stepLabel.textContent = "Booking";
      syncDrawerSummary();
      showStep("details");
    } else if (mode === "notify" && consultant) {
      /* Busy means a time is known; offline does not, so the copy must not
         invent one. */
      if (titleEl) {
        titleEl.textContent = consultant.status === "busy" && consultant.backAt
          ? consultant.name + " is back at " + consultant.backAt
          : "Tell me when " + consultant.name + " is free";
      }
      if (ledeEl) {
        ledeEl.textContent = consultant.status === "busy" && consultant.backAt
          ? "Leave an address and we send one message when " + consultant.name +
            " is free. Nothing after that."
          : consultant.name + " is not taking sessions today. Leave an address and we " +
            "write once when that changes. Nothing after that.";
      }
      if (stepLabel) stepLabel.textContent = "Notification";
      var notifyLede = $("[data-notify-lede]");
      if (notifyLede) {
        notifyLede.textContent = consultant.status === "busy" && consultant.backAt
          ? consultant.name + " is with someone until " + consultant.backAt +
            ". Leave an address and we send one message when they are free. No reminders after that."
          : consultant.name + " is not taking sessions today. Leave an address and we write " +
            "once when that changes. No reminders after that.";
      }
      showStep("notify");
    } else if (mode === "apply") {
      if (titleEl) titleEl.textContent = "Apply as a consultant";
      /* The step carries its own lede, so the drawer header only names the task. */
      if (ledeEl) ledeEl.textContent = "";
      if (stepLabel) stepLabel.textContent = "Application";
      showStep("apply");
    } else if (mode === "letter" && consultant) {
      if (titleEl) titleEl.textContent = "Write to " + consultant.name;
      if (ledeEl) ledeEl.textContent = "";
      if (stepLabel) stepLabel.textContent = "A letter";
      syncLetter();
      showStep("letter");
    } else if (mode === "signup") {
      /* Same step as signing in - there is no password, so the only thing the
         drawer asks for either way is an address to send a link to. Only the
         framing differs, and it should: a visitor who pressed "Sign up free"
         has no balance and no history to be welcomed back to. */
      if (titleEl) titleEl.textContent = "Create your account";
      if (ledeEl) ledeEl.textContent = "An email address is all it takes. We send a link, you follow it, and the reading is yours.";
      if (stepLabel) stepLabel.textContent = "Sign up";
      showStep("account");
    } else {
      if (titleEl) titleEl.textContent = "Welcome back";
      if (ledeEl) ledeEl.textContent = "Your balance and your past conversations are where you left them.";
      if (stepLabel) stepLabel.textContent = "Sign in";
      showStep("account");
    }

    drawer.hidden = false;
    document.body.classList.add("is-locked");
    lastFocused = document.activeElement;

    var focusable = getFocusable(panel);
    if (focusable.length) focusable[0].focus();
    else if (panel) { panel.setAttribute("tabindex", "-1"); panel.focus(); }
  }

  var drawerState = { mode: "choose", consultantId: null, consultant: null, minutes: 20,
                      letter: "" };
  var lastFocused = null;

  /* Reading before booking. It reuses the drawer so there is one surface,
     and its primary action goes straight into the booking step for whoever
     the profile belongs to. */
  function openProfile(id, opener) {
    var consultant = CONSULTANTS[id];
    if (!consultant) return;

    openDrawer({ mode: "profile", consultantId: id, opener: opener });

    drawerState.mode = "profile";
    var titleEl = $("[data-drawer-title]");
    var ledeEl = $("[data-drawer-lede]");
    var stepLabel = $("[data-drawer-step]");
    if (titleEl) titleEl.textContent = consultant.name;
    if (ledeEl) ledeEl.textContent = consultant.pitch;
    if (stepLabel) stepLabel.textContent = "Profile";

    var focusEl = $("[data-profile-focus]");
    var pitchEl = $("[data-profile-pitch]");
    var noteEl = $("[data-profile-note]");
    var bookBtn = $("[data-profile-book]");

    if (focusEl) focusEl.textContent = consultant.focus;
    if (pitchEl) pitchEl.textContent = consultant.pitch;
    if (noteEl) noteEl.textContent = consultant.note;
    if (bookBtn) {
      bookBtn.textContent = consultant.status === "online" ? "Chat now" : "Notify me";
    }
    showStep("profile");
  }

  function getFocusable(root) {
    if (!root) return [];
    return $$(
      'a[href], button:not([disabled]):not([hidden]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      root
    ).filter(function (el) {
      return el.offsetParent !== null || el === document.activeElement;
    });
  }

  function closeDrawer() {
    var drawer = $("#booking-drawer");
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    document.body.classList.remove("is-locked");
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  function showStep(name) {
    $$(".dstep").forEach(function (step) {
      step.hidden = step.getAttribute("data-step") !== name;
    });

    /* The consultant banner only belongs on a step about one person.
       On "choose" it would pre-answer the question; elsewhere it names them. */
    var block = $("[data-drawer-consultant]");
    if (block) {
      block.hidden = name === "choose" || name === "apply" ||
                     drawerState.mode === "signin" || !drawerState.consultant;
    }

    var panel = $(".drawer__panel");
    var scroll = $(".drawer__scroll");
    if (scroll) scroll.scrollTop = 0;

    if (panel) {
      window.setTimeout(function () {
        var focusable = getFocusable(panel);
        var heading = $(".dstep:not([hidden]) h2, .dstep:not([hidden]) .btn");
        if (heading) heading.focus();
        else if (focusable.length) focusable[0].focus();
      }, 40);
    }
  }

  /* The conversation is a page, not a drawer step ---------------------------------
     Everything up to this point is a decision, and decisions belong in a panel:
     they are short, they are reversible, and a panel keeps the consultants
     visible behind them. A conversation is the opposite. It runs for minutes,
     it wants the height of the window for the messages already sent, and it
     has to survive the visitor scrolling away, so it gets its own page.

     The handover carries the three things the page cannot recompute: who this
     is, how long was set aside, and the first message if one was written. */
  function goToSession() {
    var consultant = drawerState.consultant;
    if (!consultant) return;

    var params = new URLSearchParams();
    params.set("consultant", drawerState.consultantId);
    params.set("minutes", String(drawerState.minutes));

    var firstMsg = $("#drawer-msg");
    if (firstMsg && firstMsg.value.trim()) {
      params.set("first", firstMsg.value.trim());
    }

    closeDrawer();
    window.location.href = "session.html?" + params.toString();
  }

  function syncLetter() {
    var countEl = $("[data-letter-count]");
    var sendBtn = $("[data-letter-send]");
    if (countEl) countEl.textContent = String(drawerState.letter.length);
    if (sendBtn) sendBtn.disabled = drawerState.letter.trim().length < 40;
  }

  function syncDrawerSummary() {
    var consultant = drawerState.consultant;
    var mins = drawerState.minutes;
    var total = consultant.rate * mins;

    $$("[data-dminutes]").forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(parseInt(chip.getAttribute("data-dminutes"), 10) === mins));
    });

    var mathEl = $("[data-drawer-math]");
    var totalEl = $("[data-drawer-total]");
    var balanceEl = $("[data-drawer-balance]");

    if (mathEl) mathEl.textContent = mins + " minutes at " + consultant.rate.toFixed(1) + " credits/min";
    if (totalEl) totalEl.textContent = credits(total);

    /* Credits are bought with dollars at 1:1, so the only thing worth saying
       is which top-up covers this session. How much would be left over is
       arithmetic the visitor can do, and stating it read like a receipt. */
    var suggested = MIN_TOPUP;
    TOPUPS.forEach(function (t) {
      if (t >= total && suggested < total && suggested === MIN_TOPUP) suggested = t;
    });
    if (total > 100) suggested = Math.ceil(total / 10) * 10;
    else if (total <= MIN_TOPUP) suggested = MIN_TOPUP;

    if (balanceEl) {
      balanceEl.textContent = "A $" + suggested.toFixed(0) + " top-up covers this session";
    }
  }

  function initDrawer() {
    var drawer = $("#booking-drawer");
    if (!drawer) return;

    $$("[data-book]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDrawer({ mode: "book", consultantId: btn.getAttribute("data-book") });
      });
    });

    $$("[data-notify]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDrawer({ mode: "notify", consultantId: btn.getAttribute("data-notify") });
      });
    });

    /* Booking a session and writing a letter are pages now. Both work whether
       the consultant is online or not, so neither is gated on status. */
    $$("[data-session]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-session") || drawerState.consultantId;
        if (!id) return;
        window.location.href = "book.html?id=" + encodeURIComponent(id);
      });
    });

    /* Writing is a page now, like booking: it needs a question box, a balance
       and a history, none of which belong in a panel. The card still names
       which reader the letter is for. */
    $$("[data-letter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-letter");
        if (!id) return;
        window.location.href = "letter.html?id=" + encodeURIComponent(id);
      });
    });

    $$("[data-drawer-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        /* The consultant is optional. On the homepage this opens the choice
           step with nobody picked; on a detail page the caller has already
           named the person, so it books straight through. */
        openDrawer({
          mode: btn.getAttribute("data-mode") || "book",
          consultantId: btn.getAttribute("data-consultant-id") || null
        });
      });
    });

    /* Choosing inside the drawer re-runs the booking setup against the
       consultant the visitor actually picked, so nobody is presumed. */
    $$("[data-dchoose]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDrawer({ mode: "book", consultantId: btn.getAttribute("data-dchoose") });
      });
    });

    /* "View profile" opens the same drawer one step earlier than booking, so
       the visitor can read who someone is without being pushed into a time. */
    $$("[data-profile]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-profile");
        openProfile(id, btn);
      });
    });

    var profileBook = $("[data-profile-book]");
    if (profileBook) {
      profileBook.addEventListener("click", function () {
        if (!drawerState.consultantId) return;
        if (drawerState.consultant && drawerState.consultant.status !== "online") {
          openDrawer({ mode: "notify", consultantId: drawerState.consultantId });
        } else {
          openDrawer({ mode: "book", consultantId: drawerState.consultantId });
        }
      });
    }

    $$("[data-drawer-close]").forEach(function (btn) {
      btn.addEventListener("click", closeDrawer);
    });

    /* Signing in with a provider does the same thing the email form does:
       straight to the conversation, or to the confirmation when the visitor
       came in through the header rather than a booking. There is no waiting
       step any more - the breath exercise between signing in and arriving was
       a third screen between a decision and its result, and the session page
       already opens with its own pause. */
    $$("[data-oauth]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (drawerState.mode === "signin") {
          writeSession({ name: "Isa", email: "isa@example.com" });
          closeDrawer();
          window.location.href = "space.html";
          return;
        }
        goToSession();
      });
    });

    $$("[data-drawer-next]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        showStep(btn.getAttribute("data-drawer-next"));
      });
    });

    $$("[data-dminutes]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        drawerState.minutes = parseInt(chip.getAttribute("data-dminutes"), 10);
        syncDrawerSummary();
      });
    });

    var letterBody = $("#letter-body");
    if (letterBody) {
      letterBody.addEventListener("input", function () {
        drawerState.letter = letterBody.value;
        syncLetter();
      });
    }

    var letterSend = $("[data-letter-send]");
    if (letterSend) {
      letterSend.addEventListener("click", function () {
        var consultant = drawerState.consultant;
        if (!consultant) return;
        var title = $("[data-drawer-title]");
        var lede = $("[data-drawer-lede]");
        if (title) title.textContent = "Your letter is with " + consultant.name;
        if (lede) {
          lede.textContent = "An answer comes back within two days, and 20.0 credits have been " +
                             "taken from your balance. You can read it as often as you like.";
        }
        letterSend.textContent = "Letter sent";
        letterSend.disabled = true;
        if (letterBody) letterBody.readOnly = true;
      });
    }

    var accountForm = $("[data-account-form]");
    if (accountForm) {
      accountForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = $("#drawer-email");
        var error = $("[data-email-error]", accountForm);
        var signingIn = drawerState.mode === "signin";
        var raw = input.value.trim();

        /* The header sign-in is a prototype shortcut: any non-empty name or
           email becomes the account. A booking sign-in still needs a real
           address, because it is the address the session is attached to. */
        if (!raw || (!signingIn && !isValidEmail(raw))) {
          input.setAttribute("aria-invalid", "true");
          if (error) {
            error.textContent = raw
              ? "That address does not look complete."
              : "Enter a name or email address.";
          }
          input.focus();
          return;
        }
        input.removeAttribute("aria-invalid");
        if (error) error.textContent = "";
        var signedIn = $("[data-signedin-email]");
        if (signedIn) signedIn.textContent = raw;

        if (signingIn) {
          writeSession({ name: nameFromEmail(raw), email: raw });
          closeDrawer();
          window.location.href = "space.html";
          return;
        }
        goToSession();
      });
    }

    var notifyForm = $("[data-notify-form]");
    if (notifyForm) {
      notifyForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = $("#notify-email");
        var error = $("[data-email-error]", notifyForm);
        if (!isValidEmail(input.value)) {
          input.setAttribute("aria-invalid", "true");
          if (error) error.textContent = "That address does not look complete.";
          input.focus();
          return;
        }
        input.removeAttribute("aria-invalid");
        if (error) error.textContent = "";
        var title = $("[data-drawer-title]");
        var lede = $("[data-drawer-lede]");
        var who = drawerState.consultant;
        var name = who ? who.name : "your consultant";
        if (title) title.textContent = "One message, when " + name + " is free";
        if (lede) {
          /* Only promise a time if the data actually has one. */
          var when = who && who.status === "busy" && who.backAt
            ? " shortly after " + who.backAt
            : "";
          lede.textContent = "We will write to " + input.value.trim() + when +
                             ". Nothing else, and nothing after.";
        }
        var submit = $("button[type='submit']", notifyForm);
        if (submit) { submit.textContent = "We will let you know"; submit.disabled = true; }
      });
    }

    var applyForm = $("[data-apply-form]");
    if (applyForm) {
      applyForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var nameInput = $("#apply-name");
        var emailInput = $("#apply-email");
        var error = $("[data-email-error]", applyForm);

        if (!nameInput.value.trim()) {
          nameInput.setAttribute("aria-invalid", "true");
          nameInput.focus();
          return;
        }
        nameInput.removeAttribute("aria-invalid");

        if (!isValidEmail(emailInput.value)) {
          emailInput.setAttribute("aria-invalid", "true");
          if (error) error.textContent = "That address does not look complete.";
          emailInput.focus();
          return;
        }
        emailInput.removeAttribute("aria-invalid");
        if (error) error.textContent = "";

        var first = nameInput.value.trim().split(/\s+/)[0];
        var title = $("[data-drawer-title]");
        var lede = $("[data-drawer-lede]");
        if (title) title.textContent = "Thank you, " + first;
        if (lede) {
          lede.textContent = "We have your application at " + emailInput.value.trim() +
                             ". We read it ourselves, and you will hear back either way.";
        }
        var submit = $("button[type='submit']", applyForm);
        if (submit) { submit.textContent = "Application sent"; submit.disabled = true; }
      });
    }

    document.addEventListener("keydown", function (e) {
      if (drawer.hidden) return;
      if (e.key === "Escape") { closeDrawer(); return; }
      if (e.key !== "Tab") return;

      var panel = $(".drawer__panel", drawer);
      var focusable = getFocusable(panel);
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* 10. Accordion and forms ------------------------------------------------ */
  function initAccordion() {
    var accordion = $("[data-accordion]");
    if (!accordion) return;

    $$(".accordion__trigger", accordion).forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var panel = document.getElementById(trigger.getAttribute("aria-controls"));
        var open = trigger.getAttribute("aria-expanded") === "true";
        trigger.setAttribute("aria-expanded", String(!open));
        if (panel) panel.hidden = open;
      });
    });
  }

  function initNewsForm() {
    var form = $("[data-news-form]");
    if (!form) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = $("#news-email");
      var msg = $("[data-news-msg]");
      if (!input || !msg) return;

      if (!isValidEmail(input.value)) {
        input.setAttribute("aria-invalid", "true");
        msg.textContent = "That address does not look complete.";
        input.focus();
        return;
      }

      input.removeAttribute("aria-invalid");
      msg.textContent = "Thank you. One letter a month, nothing else.";
      form.reset();
      var button = $("button", form);
      if (button) button.disabled = true;
    });
  }

  /* Boot ------------------------------------------------------------------- */
  function boot() {
    initSessionNav();
    initHeader();
    initAvailability();
    initDock();
    initBirth();
    initPackages();
    initBreath();
    initDrawer();
    initAccordion();
    initNewsForm();
  }

  /* Exposed for consultant.html, which renders one person from the same data
     and routes its actions through the same drawer. Nothing on the homepage
     reads these. */
  window.WW_CONSULTANTS = CONSULTANTS;
  window.WW_OPEN_DRAWER = openDrawer;
  window.WW_OPEN_PROFILE = openProfile;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
