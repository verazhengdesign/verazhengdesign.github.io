/* ==========================================================================
   Willow Whispers - the booking page
   Sections
     01. Timezones
     02. Availability
     03. The schedule
     04. The appointments list
   ========================================================================== */

(function () {
  "use strict";

  var CONSULTANTS = window.WW_CONSULTANTS || {};

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  function credits(value) { return value.toFixed(1) + " credits"; }

  var DEPOSIT_MINUTES = 5;
  var CANCEL_HOURS = 24;
  var SLOT_STEP = 30;

  /* 01. Timezones ----------------------------------------------------------
     Every time on this page is stored as an instant and rendered in the
     visitor's chosen zone. Nothing is stored as "20:00", because a reader in
     Seoul and a visitor in Toronto cannot both mean the same wall clock.

     The one thing the browser will not do for us is say what a given zone's
     offset is on a given date, so it is derived by formatting an instant into
     that zone and reading the parts back. That is the only reliable way to get
     DST right without shipping a timezone database. */

  var ZONES = [
    { id: "Pacific/Auckland",     label: "Auckland" },
    { id: "Australia/Sydney",     label: "Sydney" },
    { id: "Asia/Seoul",           label: "Seoul" },
    { id: "Asia/Shanghai",        label: "Shanghai" },
    { id: "Asia/Singapore",       label: "Singapore" },
    { id: "Asia/Tokyo",           label: "Tokyo" },
    { id: "Asia/Kolkata",         label: "Mumbai" },
    { id: "Asia/Dubai",           label: "Dubai" },
    { id: "Europe/Istanbul",      label: "Istanbul" },
    { id: "Europe/Moscow",        label: "Moscow" },
    { id: "Europe/Berlin",        label: "Berlin" },
    { id: "Europe/Paris",         label: "Paris" },
    { id: "Europe/Madrid",        label: "Madrid" },
    { id: "Europe/Rome",          label: "Rome" },
    { id: "Europe/Amsterdam",     label: "Amsterdam" },
    { id: "Europe/London",        label: "London" },
    { id: "America/Sao_Paulo",    label: "Sao Paulo" },
    { id: "America/New_York",     label: "New York" },
    { id: "America/Toronto",      label: "Toronto" },
    { id: "America/Chicago",      label: "Chicago" },
    { id: "America/Denver",       label: "Denver" },
    { id: "America/Los_Angeles",  label: "Los Angeles" },
    { id: "America/Vancouver",    label: "Vancouver" }
  ];

  /* The visitor's own zone, when the browser knows it and we carry it. */
  function detectedZone() {
    try {
      var guess = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!guess) return "Europe/London";
      if (ZONES.some(function (z) { return z.id === guess; })) return guess;
      /* A zone we do not list still works for formatting; it just needs an
         entry so the select can show it. */
      return guess;
    } catch (e) {
      return "Europe/London";
    }
  }

  var viewerZone = detectedZone();

  /* The wall-clock parts of an instant, in a named zone. */
  function partsIn(instant, zone) {
    var fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short"
    });
    var out = {};
    fmt.formatToParts(instant).forEach(function (p) { out[p.type] = p.value; });
    return {
      year: Number(out.year),
      month: Number(out.month),
      day: Number(out.day),
      hour: Number(out.hour) % 24,
      minute: Number(out.minute),
      weekday: out.weekday
    };
  }

  /* The offset of a zone at an instant, in minutes east of UTC. */
  function offsetMinutes(instant, zone) {
    var p = partsIn(instant, zone);
    var asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    return Math.round((asUTC - instant.getTime()) / 60000);
  }

  /* The instant that a zone's wall clock shows at the given y/m/d h:m. */
  function instantFromWall(zone, y, m, d, h, min) {
    var guess = Date.UTC(y, m - 1, d, h, min);
    /* Two passes: the first lands within an hour of the answer, the second
       corrects for a DST edge that the first pass straddled. */
    for (var i = 0; i < 2; i++) {
      var off = offsetMinutes(new Date(guess), zone);
      guess = Date.UTC(y, m - 1, d, h, min) - off * 60000;
    }
    return new Date(guess);
  }

  function zoneLabel(zone) {
    var found = ZONES.filter(function (z) { return z.id === zone; })[0];
    return found ? found.label : zone;
  }

  function zoneName(zone) {
    try {
      var fmt = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "short" });
      var parts = fmt.formatToParts(new Date());
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === "timeZoneName") return parts[i].value;
      }
    } catch (e) { /* fall through */ }
    return "";
  }

  function clockIn(instant, zone) {
    var p = partsIn(instant, zone);
    return pad(p.hour) + ":" + pad(p.minute);
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /* "18:30" in the viewer's zone, always, because that is the clock the whole
     page is speaking in. */
  function timeLabel(instant) { return clockIn(instant, viewerZone); }

  function dateLabel(instant) {
    var fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: viewerZone, weekday: "long", day: "numeric", month: "long"
    });
    return fmt.format(instant);
  }

  function shortDateLabel(instant) {
    var fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: viewerZone, weekday: "short", day: "numeric", month: "short"
    });
    return fmt.format(instant);
  }

  /* 02. Availability -------------------------------------------------------
     A consultant holds hours in their own zone. A slot exists when it starts
     inside those hours on a day that is not their day off, and when it is
     still far enough ahead to be booked. */

  var NOW = new Date();

  /* A day is identified by a calendar date in the viewer's zone, and the slots
     for it are the consultant's working hours on *that* date. Anchoring both
     ends is what makes the two agree: `dayStart` is the viewer's midnight, and
     the consultant's date is read from the noon of that day, so a zone offset
     of a few hours can never tip the date over and change the weekday the
     day-off rule reads. */
  function slotsFor(consultant, dayStart) {
    if (!consultant || !consultant.hours) return [];

    var c = consultant;
    var out = [];
    var vp = partsIn(dayStart, viewerZone);
    /* Noon in the viewer's zone is the same calendar date for every offset the
       client can carry, which is what makes this safe where midnight is not. */
    var noon = instantFromWall(viewerZone, vp.year, vp.month, vp.day, 12, 0);
    var p = partsIn(noon, c.timezone);

    if (c.daysOff && c.daysOff.indexOf(new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()) !== -1) {
      return [];
    }

    for (var h = c.hours.start; h < c.hours.end; h++) {
      for (var m = 0; m < 60; m += SLOT_STEP) {
        var at = instantFromWall(c.timezone, p.year, p.month, p.day, h, m);
        if (at.getTime() - NOW.getTime() < 30 * 60000) continue;
        out.push(at);
      }
    }
    return out;
  }

  /* 03. The schedule ------------------------------------------------------- */

  var chosen = {
    id: null,
    day: null,          /* a Date at local midnight of the chosen day */
    slot: null,         /* a Date instant */
    length: 20
  };

  var appointments = [];

  function currentConsultant() { return CONSULTANTS[chosen.id] || null; }

  /* A consultant who does not work today would otherwise open on an empty day
     and look unavailable. The first day they do work is the honest default, so
     the schedule opens on a day that has something in it. */
  function firstOpenDay(consultant) {
    var today = startOfDayInViewer(NOW);
    for (var i = 0; i < 60; i++) {
      var d = startOfDayInViewer(new Date(today.getTime() + i * 86400000));
      if (slotsFor(consultant, d).length) return d;
    }
    return today;
  }

  function startOfDayInViewer(date) {
    var p = partsIn(date, viewerZone);
    return instantFromWall(viewerZone, p.year, p.month, p.day, 0, 0);
  }

  /* The seven days of the week that contains `date`, starting Monday. */
  function weekOf(date) {
    var p = partsIn(date, viewerZone);
    var noon = instantFromWall(viewerZone, p.year, p.month, p.day, 12, 0);
    var dow = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(); /* 0 Sun */
    var back = (dow + 6) % 7;
    var start = new Date(noon.getTime() - back * 86400000);
    var days = [];
    for (var i = 0; i < 7; i++) days.push(new Date(start.getTime() + i * 86400000));
    return days;
  }

  function renderReaderPick() {
    var list = $("[data-reader-pick]");
    if (!list) return;
    var ids = Object.keys(CONSULTANTS);

    list.innerHTML = ids.map(function (id) {
      var c = CONSULTANTS[id];
      var status = c.status === "online" ? "Online now"
                 : c.status === "busy" ? "Back at " + (c.backAt || "")
                 : "Offline";
      return '<li>' +
        '<button class="rchip" type="button" data-pick="' + id + '"' +
          ' aria-pressed="' + (id === chosen.id) + '">' +
          '<img class="avatar" src="' + c.avatar + '" alt="" width="44" height="44">' +
          '<span class="rchip__meta">' +
            '<span class="rchip__name">' + c.name + '</span>' +
            '<span class="rchip__spec">' + c.focus + ' · ' + c.rate.toFixed(1) + ' credits/min</span>' +
          '</span>' +
          '<span class="status status--' + c.status + '">' +
            '<span class="dot" aria-hidden="true"></span>' + status +
          '</span>' +
        '</button></li>';
    }).join("");
  }

  function renderWho() {
    var c = currentConsultant();
    if (!c) return;

    var set = function (sel, value) {
      var el = $(sel);
      if (el) el.textContent = value;
    };

    var avatar = $("[data-sched-avatar]");
    if (avatar) { avatar.src = c.avatar; }

    var whoAvatar = $("[data-who-avatar]");
    if (whoAvatar) { whoAvatar.src = "assets/img/portrait-" + chosen.id + ".webp"; }

    set("[data-sched-name]", c.name);
    set("[data-sched-spec]", c.focus + " · " + c.rate.toFixed(1) + " credits/min");
    set("[data-sched-status-label]", c.status === "online" ? "Online now"
      : c.status === "busy" ? "Back at " + (c.backAt || "") : "Offline");

    var st = $("[data-sched-status]");
    if (st) st.className = "status status--" + c.status;

    set("[data-who-name]", c.name);
    set("[data-who-role]", c.role);
    set("[data-who-pitch]", c.pitch);
    set("[data-who-rate]", c.rate.toFixed(1) + " credits/min");
    set("[data-who-language]", c.language);
    set("[data-who-years]", c.years + " years");
    set("[data-who-where]", c.city + " (" + zoneName(c.timezone) + ")");
    set("[data-who-gender]", c.gender);

    var link = $("[data-who-link]");
    if (link) {
      link.href = "consultant.html?id=" + chosen.id;
      link.textContent = "Read more about " + c.name;
    }

    var time = $("[data-who-time]");
    if (time) time.textContent = clockIn(NOW, c.timezone) + " " + zoneName(c.timezone);

    renderDeposit();
  }

  function renderDeposit() {
    var c = currentConsultant();
    var el = $("[data-deposit-amount]");
    if (el && c) el.textContent = credits(c.rate * DEPOSIT_MINUTES);
  }

  function renderWeek() {
    var days = weekOf(chosen.day || NOW);
    var wrap = $("[data-week-days]");
    if (!wrap) return;

    var today = startOfDayInViewer(NOW).getTime();

    wrap.innerHTML = days.map(function (d, i) {
      var p = partsIn(d, viewerZone);
      var dowFmt = new Intl.DateTimeFormat("en-GB", { timeZone: viewerZone, weekday: "short" });
      var isToday = startOfDayInViewer(d).getTime() === today;
      var isPast = startOfDayInViewer(d).getTime() < today;
      var selected = chosen.day &&
        startOfDayInViewer(d).getTime() === startOfDayInViewer(chosen.day).getTime();
      var hasSlots = slotsFor(currentConsultant(), d).length > 0;

      return '<button class="wday' +
        (selected ? ' is-selected' : '') +
        (isPast || !hasSlots ? ' is-off' : '') +
        '" type="button" data-wday="' + i + '"' +
        ' aria-pressed="' + !!selected + '"' +
        (isPast || !hasSlots ? ' disabled' : '') +
        ' aria-label="' + shortDateLabel(d) + (hasSlots ? '' : ', no times') + '">' +
        '<span class="wday__dow">' + dowFmt.format(d) + '</span>' +
        '<span class="wday__num">' + p.day + '</span>' +
        (isToday ? '<span class="wday__today">Today</span>' : '') +
      '</button>';
    }).join("");

    var label = $("[data-week-label]");
    if (label) {
      var a = days[0], b = days[6];
      var f = new Intl.DateTimeFormat("en-GB", { timeZone: viewerZone, day: "numeric", month: "short" });
      var fy = new Intl.DateTimeFormat("en-GB", { timeZone: viewerZone, year: "numeric" });
      label.textContent = f.format(a) + " - " + f.format(b) + ", " + fy.format(b);
    }

    /* Prev is disabled when the whole week is in the past. */
    var prev = $("[data-week-prev]");
    if (prev) {
      var earliest = startOfDayInViewer(NOW).getTime();
      prev.disabled = startOfDayInViewer(days[0]).getTime() <= earliest;
    }
  }

  function renderSlots() {
    var box = $("[data-slots]");
    if (!box) return;
    var c = currentConsultant();
    if (!c || !chosen.day) {
      box.innerHTML = '<p class="slots__none">Choose a day to see the times.</p>';
      return;
    }

    var slots = slotsFor(c, chosen.day);
    if (!slots.length) {
      box.innerHTML = '<p class="slots__none">' +
        c.name + " has no times left on this day. Try another, or another reader." +
        '</p>';
      return;
    }

    var morning = [], afternoon = [], evening = [];
    slots.forEach(function (at) {
      var h = partsIn(at, viewerZone).hour;
      if (h < 12) morning.push(at);
      else if (h < 17) afternoon.push(at);
      else evening.push(at);
    });

    var group = function (title, list) {
      if (!list.length) return "";
      return '<div class="slots__group">' +
        '<p class="slots__label">' + title + '</p>' +
        '<div class="slots__chips">' +
        list.map(function (at) {
          var on = chosen.slot && chosen.slot.getTime() === at.getTime();
          /* A time inside the 24-hour window is bookable but not changeable,
             so it is marked before it is chosen rather than after. */
          var firm = !canChange(at);
          return '<button class="slot' + (on ? ' is-on' : '') + (firm ? ' is-firm' : '') +
            '" type="button" data-slot="' + at.getTime() + '"' +
            ' aria-pressed="' + !!on + '"' +
            (firm ? ' title="Inside 24 hours: cannot be moved once booked"' : '') +
            '>' + timeLabel(at) +
            (firm ? '<span class="slot__firm" aria-hidden="true">*</span>' : '') +
            '</button>';
        }).join("") +
        '</div></div>';
    };

    box.innerHTML = group("Morning", morning) + group("Afternoon", afternoon) +
                    group("Evening", evening) +
                    (slots.some(function (at) { return !canChange(at); })
                      ? '<p class="slots__legend">* Within 24 hours, so it cannot be moved once booked.</p>'
                      : "");
  }

  function renderSummary() {
    var c = currentConsultant();
    var math = $("[data-sbook-math]");
    var total = $("[data-sbook-total]");
    var note = $("[data-sbook-note]");
    var confirm = $("[data-book-confirm]");
    var fine = $("[data-book-fine]");

    if (!c) return;

    if (!chosen.slot) {
      if (math) math.textContent = "Choose a day and a time";
      if (total) total.textContent = "-";
      if (note) note.textContent = "Nothing else is charged until the session begins.";
      if (confirm) confirm.disabled = true;
      if (fine) fine.textContent = "You can reschedule or cancel free of charge up to 24 hours before it starts.";
      return;
    }

    var endAt = new Date(chosen.slot.getTime() + chosen.length * 60000);
    if (math) {
      math.textContent = dateLabel(chosen.slot) + " · " +
        timeLabel(chosen.slot) + "-" + timeLabel(endAt) + " (" + chosen.length + " min)";
    }

    var held = c.rate * chosen.length;
    var changeable = canChange(chosen.slot);
    if (total) total.textContent = credits(held) + " held";
    if (note) {
      /* A time inside the 24-hour window can still be booked, but the visitor
         has to know before they commit that this one cannot be moved. Saying it
         after the fact is the same as not saying it. */
      note.textContent = changeable
        ? "Deposit " + credits(c.rate * DEPOSIT_MINUTES) +
          " now, the rest charged as you use it. Free to change until " +
          deadlineLabel(chosen.slot) + "."
        : "Inside 24 hours, so this one cannot be moved or refunded once booked.";
    }
    if (confirm) {
      confirm.disabled = false;
      confirm.textContent = changeable ? "Hold this time" : "Book this time";
    }
    /* The line under the button must not promise a free change for a time that
       cannot be changed. It is the last thing read before committing. */
    if (fine) {
      fine.textContent = changeable
        ? "You can reschedule or cancel free of charge up to 24 hours before it starts."
        : "This time is inside 24 hours, so it cannot be moved or refunded once booked.";
    }
  }

  function renderAll() {
    renderReaderPick();
    renderWho();
    renderWeek();
    renderSlots();
    renderSummary();
    renderAppointments();
  }

  /* 04. The appointments list ----------------------------------------------
     The appointment list is the same page's answer to a different question,
     so it reads from the same store. Cancelling and rescheduling are the two
     things a held time can do, and both are gated on the 24-hour rule. */

  function hoursUntil(instant) {
    return (instant.getTime() - Date.now()) / 3600000;
  }

  function canChange(instant) { return hoursUntil(instant) >= CANCEL_HOURS; }

  function renderAppointments() {
    var list = $("[data-appts-list]");
    var empty = $("[data-appts-empty]");
    var count = $("[data-appts-count]");
    var gcal = $("[data-gcal]");
    var tzNote = $("[data-appts-tz]");
    if (!list) return;

    var upcoming = appointments
      .filter(function (a) { return a.at.getTime() > Date.now(); })
      .sort(function (a, b) { return a.at - b.at; });

    if (count) {
      count.textContent = upcoming.length === 0
        ? "No upcoming sessions"
        : upcoming.length === 1 ? "1 upcoming session" : upcoming.length + " upcoming sessions";
    }

    if (empty) empty.hidden = upcoming.length > 0;
    list.hidden = upcoming.length === 0;

    if (gcal) {
      gcal.hidden = upcoming.length === 0;
      if (upcoming.length) gcal.href = googleCalendarUrl(upcoming[0]);
    }

    /* The zone belongs to the list, not to every row. Stating it once above the
       appointments is the same information without the repetition. */
    if (tzNote) {
      tzNote.hidden = upcoming.length === 0;
      tzNote.textContent = "Times in " + viewerZone;
    }

    list.innerHTML = upcoming.map(function (a, i) {
      var c = CONSULTANTS[a.id];
      var at = a.at;
      var end = new Date(at.getTime() + a.length * 60000);
      var p = partsIn(at, viewerZone);
      var mon = new Intl.DateTimeFormat("en-GB", { timeZone: viewerZone, month: "short" })
        .format(at).toUpperCase();
      var weekday = new Intl.DateTimeFormat("en-GB", { timeZone: viewerZone, weekday: "long" })
        .format(at);
      var changeable = canChange(at);

      /* The row says three things, not six. The date badge already carries the
         month and the day, so the line beside it names only the weekday and the
         window; the zone is stated once for the whole list rather than on every
         row; and the change deadline is a day, because the window is always 24
         hours and repeating the time of day beside the session's own time reads
         as a second appointment. */
      return '<li class="appt">' +
        '<div class="appt__date" aria-hidden="true">' +
          '<span class="appt__mon">' + mon + '</span>' +
          '<span class="appt__day">' + p.day + '</span>' +
        '</div>' +
        '<div class="appt__body">' +
          '<p class="appt__title">' + (a.moved ? "Rescheduled: " : "") +
            'Session with ' + c.name + '</p>' +
          '<p class="appt__when">' + weekday + ' · ' +
            timeLabel(at) + '-' + timeLabel(end) +
            '<span class="appt__len">' + a.length + ' min</span></p>' +          '<p class="appt__policy">' + (changeable
            ? "Free to change until " + deadlineLabel(at)
            : "Inside 24 hours, so it cannot be moved") + '</p>' +
        '</div>' +
        '<div class="appt__acts">' +
          '<button class="btn btn--primary btn--sm" type="button" data-resched="' + i + '"' +
            (changeable ? '' : ' disabled') + '>Reschedule</button>' +
          '<button class="btn btn--ghost btn--sm" type="button" data-cancel="' + i + '"' +
            (changeable ? '' : ' disabled') + '>Cancel</button>' +
        '</div>' +
      '</li>';
    }).join("");
  }

  /* The moment the free-change window closes. It is a date, not a countdown:
     "free to change until 16 Dec" is something a visitor can put in their diary,
     and "6 days from now" is not. The time of day is left off because the
     window is always exactly 24 hours, so the deadline's clock time is the
     session's own clock time - printing it twice reads as a second appointment. */
  function deadlineLabel(instant) {
    var deadline = new Date(instant.getTime() - CANCEL_HOURS * 3600000);
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: viewerZone, weekday: "short", day: "numeric", month: "short"
    }).format(deadline);
  }

  function googleCalendarUrl(a) {
    var c = CONSULTANTS[a.id];
    var end = new Date(a.at.getTime() + a.length * 60000);
    var fmt = function (d) {
      return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    };
    var q = [
      "action=TEMPLATE",
      "text=" + encodeURIComponent("Session with " + c.name),
      "dates=" + fmt(a.at) + "/" + fmt(end),
      "details=" + encodeURIComponent("A session with " + c.name + " on Willow Whispers."),
      "location=" + encodeURIComponent("Willow Whispers (online)")
    ].join("&");
    return "https://calendar.google.com/calendar/render?" + q;
  }

  /* 05. Wiring ------------------------------------------------------------- */

  function pickReader(id) {
    if (!CONSULTANTS[id]) return;
    var changed = chosen.id !== id;
    chosen.id = id;
    if (changed) {
      /* Times belong to a person, so a new reader means a new day and time -
         and that day should be one they actually work. */
      chosen.day = firstOpenDay(CONSULTANTS[id]);
      chosen.slot = null;
    }
    renderAll();
    updateUrl();
  }

  function updateUrl() {
    try {
      var url = new URL(window.location.href);
      if (url.searchParams.get("id") !== chosen.id) {
        url.searchParams.set("id", chosen.id);
        window.history.replaceState({}, "", url);
      }
    } catch (e) { /* history is a nicety */ }
  }

  function init() {
    var params = new URLSearchParams(window.location.search);
    var wanted = params.get("id");
    var ids = Object.keys(CONSULTANTS);
    chosen.id = CONSULTANTS[wanted] ? wanted : ids[0];
    chosen.day = firstOpenDay(CONSULTANTS[chosen.id]);

    /* The zone list, with the detected zone marked so the visitor can see it
       was chosen for them rather than guessed silently. */
    var sel = $("[data-tz-select]");
    if (sel) {
      if (!ZONES.some(function (z) { return z.id === viewerZone; })) {
        ZONES.unshift({ id: viewerZone, label: viewerZone });
      }
      sel.innerHTML = ZONES.map(function (z) {
        return '<option value="' + z.id + '"' +
          (z.id === viewerZone ? ' selected' : '') + '>' +
          z.label + '</option>';
      }).join("");
      sel.addEventListener("change", function () {
        viewerZone = sel.value;
        /* The day is a wall-clock concept, so re-derive it in the new zone
           rather than keeping an instant that now lands on another date. */
        chosen.day = firstOpenDay(currentConsultant());
        chosen.slot = null;
        renderAll();
        var note = $("[data-tz-note]");
        if (note) note.textContent = "Times are shown in " + zoneLabel(viewerZone) + ".";
      });
      var note = $("[data-tz-note]");
      if (note) note.textContent = "Times are shown in " + zoneLabel(viewerZone) + ".";
    }

    var list = $("[data-reader-pick]");
    if (list) {
      list.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-pick]");
        if (btn) pickReader(btn.getAttribute("data-pick"));
      });
    }

    var week = $("[data-week-days]");
    if (week) {
      week.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-wday]");
        if (!btn || btn.disabled) return;
        var days = weekOf(chosen.day || NOW);
        chosen.day = startOfDayInViewer(days[Number(btn.getAttribute("data-wday"))]);
        chosen.slot = null;
        renderAll();
      });
    }

    var prev = $("[data-week-prev]");
    if (prev) {
      prev.addEventListener("click", function () {
        chosen.day = startOfDayInViewer(new Date((chosen.day || NOW).getTime() - 7 * 86400000));
        chosen.slot = null;
        renderAll();
      });
    }
    var next = $("[data-week-next]");
    if (next) {
      next.addEventListener("click", function () {
        chosen.day = startOfDayInViewer(new Date((chosen.day || NOW).getTime() + 7 * 86400000));
        chosen.slot = null;
        renderAll();
      });
    }

    var slots = $("[data-slots]");
    if (slots) {
      slots.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-slot]");
        if (!btn) return;
        chosen.slot = new Date(Number(btn.getAttribute("data-slot")));
        renderSlots();
        renderSummary();
      });
    }

    $$("[data-length]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        chosen.length = parseInt(chip.getAttribute("data-length"), 10);
        $$("[data-length]").forEach(function (c) {
          c.setAttribute("aria-pressed", String(c === chip));
        });
        renderSummary();
      });
    });

    var confirm = $("[data-book-confirm]");
    if (confirm) {
      confirm.addEventListener("click", function () {
        var c = currentConsultant();
        if (!c || !chosen.slot) return;
        appointments.push({ id: chosen.id, at: chosen.slot, length: chosen.length });
        chosen.slot = null;
        renderAll();
        confirm.textContent = "Booked";
        window.setTimeout(function () { confirm.textContent = "Hold this time"; }, 2200);
        var appts = $(".appts");
        if (appts) appts.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    var apptList = $("[data-appts-list]");
    if (apptList) {
      apptList.addEventListener("click", function (e) {
        var cancel = e.target.closest("[data-cancel]");
        if (cancel) {
          var i = Number(cancel.getAttribute("data-cancel"));
          var up = appointments.filter(function (a) { return a.at.getTime() > Date.now(); })
            .sort(function (a, b) { return a.at - b.at; });
          var target = up[i];
          appointments = appointments.filter(function (a) { return a !== target; });
          renderAppointments();
          return;
        }

        var resched = e.target.closest("[data-resched]");
        if (resched) {
          var j = Number(resched.getAttribute("data-resched"));
          var list2 = appointments.filter(function (a) { return a.at.getTime() > Date.now(); })
            .sort(function (a, b) { return a.at - b.at; });
          var t = list2[j];
          if (!t) return;
          /* Rescheduling sends the visitor back to the schedule with that
             booking already removed, so the new time replaces the old rather
             than piling up beside it. */
          appointments = appointments.filter(function (a) { return a !== t; });
          chosen.id = t.id;
          chosen.day = startOfDayInViewer(t.at);
          chosen.slot = null;
          chosen.length = t.length;
          renderAll();
          var sched = $(".sched");
          if (sched) sched.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    renderAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
