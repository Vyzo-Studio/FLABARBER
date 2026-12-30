(function () {
  if (window.FLABARBER_ADMIN_CALENDAR_INSTALLED) return;
  window.FLABARBER_ADMIN_CALENDAR_INSTALLED = true;

  const MONTHS = [
    "JANEIRO",
    "FEVEREIRO",
    "MARÇO",
    "ABRIL",
    "MAIO",
    "JUNHO",
    "JULHO",
    "AGOSTO",
    "SETEMBRO",
    "OUTUBRO",
    "NOVEMBRO",
    "DEZEMBRO"
  ];

  const WEEKDAYS = [
    "SEG",
    "TER",
    "QUA",
    "QUI",
    "SEX",
    "SÁB"
  ];

  let activeInput = null;
  let activeTrigger = null;
  let viewYear = null;
  let viewMonth = null;
  let syncTimer = null;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function dateToKey(date) {
    return [
      date.getFullYear(),
      pad(date.getMonth() + 1),
      pad(date.getDate())
    ].join("-");
  }

  function keyToDate(key) {
    const match = String(key || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;

    const date = new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      12,
      0,
      0
    );

    return Number.isNaN(date.getTime()) ? null : date;
  }

  function isSunday(date) {
    return date.getDay() === 0;
  }

  function nextBusinessDay(date) {
    const result = new Date(date.getTime());

    while (isSunday(result)) {
      result.setDate(result.getDate() + 1);
    }

    return result;
  }

  function formatTriggerValue(value) {
    const date = keyToDate(value);

    if (!date) {
      return "Selecionar data";
    }

    const weekday = new Intl.DateTimeFormat("pt-BR", {
      weekday: "short"
    })
      .format(date)
      .replace(".", "")
      .toUpperCase();

    return (
      weekday +
      " • " +
      pad(date.getDate()) +
      "/" +
      pad(date.getMonth() + 1) +
      "/" +
      date.getFullYear()
    );
  }

  function injectStyles() {
    if (document.getElementById("flabarber-admin-calendar-styles")) return;

    const style = document.createElement("style");
    style.id = "flabarber-admin-calendar-styles";
    style.textContent = `
      .flabarber-calendar-source{
        position:absolute!important;
        width:1px!important;
        height:1px!important;
        padding:0!important;
        margin:-1px!important;
        overflow:hidden!important;
        clip:rect(0,0,0,0)!important;
        white-space:nowrap!important;
        border:0!important;
        opacity:0!important;
        pointer-events:none!important
      }

      .flabarber-calendar-trigger{
        width:100%;
        min-height:46px;
        padding:0 13px;
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        border:1px solid #d6c9c7;
        border-radius:10px;
        background:#ffffff;
        color:#120f0f;
        text-align:left;
        font-size:.86rem;
        font-weight:700;
        cursor:pointer
      }

      .flabarber-calendar-trigger::after{
        content:"CAL";
        flex:0 0 auto;
        padding:4px 7px;
        border-radius:999px;
        background:#f2ecec;
        color:#64504d;
        font-family:"Big Shoulders Display",sans-serif;
        font-size:.7rem;
        letter-spacing:.06em
      }

      .flabarber-calendar-trigger:focus-visible{
        outline:3px solid rgba(22, 17, 17,.18);
        outline-offset:2px;
        border-color:#161111
      }

      .flabarber-calendar-popover{
        position:fixed;
        z-index:4000;
        width:min(360px,calc(100vw - 24px));
        padding:14px;
        border:1px solid rgba(22, 17, 17,.14);
        border-radius:18px;
        background:#ffffff;
        color:#120f0f;
        box-shadow:0 24px 60px rgba(18, 15, 15,.2)
      }

      .flabarber-calendar-head{
        display:grid;
        grid-template-columns:42px 1fr 42px;
        gap:8px;
        align-items:center
      }

      .flabarber-calendar-title{
        text-align:center;
        color:#120f0f;
        font-family:"Big Shoulders Display",sans-serif;
        font-size:1.35rem;
        letter-spacing:.04em
      }

      .flabarber-calendar-nav{
        width:42px;
        height:42px;
        display:grid;
        place-items:center;
        border:1px solid rgba(22, 17, 17,.13);
        border-radius:11px;
        background:#f6f3f2;
        color:#161111;
        font-size:1.05rem;
        font-weight:900;
        cursor:pointer
      }

      .flabarber-calendar-weekdays,
      .flabarber-calendar-grid{
        display:grid;
        grid-template-columns:repeat(6,minmax(0,1fr));
        gap:5px
      }

      .flabarber-calendar-weekdays{
        margin-top:12px
      }

      .flabarber-calendar-weekdays span{
        padding:5px 0;
        color:#8b7775;
        text-align:center;
        font-size:.58rem;
        font-weight:800;
        letter-spacing:.06em
      }

      .flabarber-calendar-grid{
        margin-top:2px
      }

      .flabarber-calendar-blank{
        min-height:42px
      }

      .flabarber-calendar-day{
        min-width:0;
        min-height:42px;
        padding:0;
        display:grid;
        place-items:center;
        border:1px solid transparent;
        border-radius:10px;
        background:#f8f5f5;
        color:#161111;
        font-size:.78rem;
        font-weight:800;
        cursor:pointer
      }

      .flabarber-calendar-day:hover{
        border-color:#a58682;
        background:#f2ecec
      }

      .flabarber-calendar-day.is-today{
        border-color:#de1526;
        color:#b91220
      }

      .flabarber-calendar-day.is-selected{
        border-color:#161111;
        background:#161111;
        color:#ffffff;
        box-shadow:0 7px 16px rgba(22, 17, 17,.18)
      }

      .flabarber-calendar-footer{
        margin-top:12px;
        display:flex;
        justify-content:space-between;
        gap:8px
      }

      .flabarber-calendar-footer button{
        min-height:38px;
        padding:0 12px;
        border:1px solid rgba(22, 17, 17,.14);
        border-radius:10px;
        background:#f6f3f2;
        color:#161111;
        font-size:.67rem;
        font-weight:800;
        cursor:pointer
      }

      .flabarber-calendar-footer button:last-child{
        background:#161111;
        color:#ffffff
      }

      html[data-theme="dark"] .flabarber-calendar-trigger,
      html[data-theme="dark"] .flabarber-calendar-popover{
        border-color:rgba(232, 221, 220,.14);
        background:#120f0f;
        color:#f2ecec
      }

      html[data-theme="dark"] .flabarber-calendar-trigger::after{
        background:#a80e1c;
        color:#e6d9d7
      }

      html[data-theme="dark"] .flabarber-calendar-title{
        color:#f7f3f2
      }

      html[data-theme="dark"] .flabarber-calendar-nav,
      html[data-theme="dark"] .flabarber-calendar-footer button,
      html[data-theme="dark"] .flabarber-calendar-day{
        border-color:rgba(232, 221, 220,.12);
        background:#161111;
        color:#e6d9d7
      }

      html[data-theme="dark"] .flabarber-calendar-day:hover{
        background:#a80e1c;
        border-color:#89635e
      }

      html[data-theme="dark"] .flabarber-calendar-day.is-selected{
        background:#bc1422;
        color:#ffffff
      }

      html[data-theme="dark"] .flabarber-calendar-day.is-today{
        border-color:#de1526;
        color:#f27d86
      }

      html[data-theme="dark"] .flabarber-calendar-footer button:last-child{
        background:#99111c;
        color:#ffffff
      }

      @media(max-width:620px){
        .flabarber-calendar-popover{
          left:12px!important;
          right:12px!important;
          bottom:calc(12px + env(safe-area-inset-bottom,0px))!important;
          top:auto!important;
          width:auto
        }

        .flabarber-calendar-day,
        .flabarber-calendar-blank{
          min-height:44px
        }
      }
    `;

    document.head.appendChild(style);
  }

  function createPopover() {
    let popover = document.getElementById("flabarber-calendar-popover");
    if (popover) return popover;

    popover = document.createElement("div");
    popover.id = "flabarber-calendar-popover";
    popover.className = "flabarber-calendar-popover";
    popover.hidden = true;
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-modal", "false");
    popover.setAttribute("aria-label", "Selecionar data");

    popover.innerHTML = `
      <div class="flabarber-calendar-head">
        <button class="flabarber-calendar-nav" type="button" data-calendar-nav="-1" aria-label="Mês anterior">‹</button>
        <div class="flabarber-calendar-title" id="flabarber-calendar-title"></div>
        <button class="flabarber-calendar-nav" type="button" data-calendar-nav="1" aria-label="Próximo mês">›</button>
      </div>

      <div class="flabarber-calendar-weekdays">
        ${WEEKDAYS.map(function (day) {
          return "<span>" + day + "</span>";
        }).join("")}
      </div>

      <div class="flabarber-calendar-grid" id="flabarber-calendar-grid"></div>

      <div class="flabarber-calendar-footer">
        <button type="button" id="flabarber-calendar-today">HOJE</button>
        <button type="button" id="flabarber-calendar-close">FECHAR</button>
      </div>
    `;

    document.body.appendChild(popover);

    popover.addEventListener("click", function (event) {
      const nav = event.target.closest("[data-calendar-nav]");
      if (nav) {
        const direction = Number(nav.dataset.calendarNav || 0);
        viewMonth += direction;

        if (viewMonth < 0) {
          viewMonth = 11;
          viewYear -= 1;
        }

        if (viewMonth > 11) {
          viewMonth = 0;
          viewYear += 1;
        }

        renderCalendar();
        return;
      }

      const dayButton = event.target.closest("[data-calendar-date]");
      if (dayButton && activeInput) {
        setInputValue(activeInput, dayButton.dataset.calendarDate, true);
        closeCalendar();
      }
    });

    popover
      .querySelector("#flabarber-calendar-today")
      .addEventListener("click", function () {
        if (!activeInput) return;

        const today = nextBusinessDay(new Date());
        setInputValue(activeInput, dateToKey(today), true);
        closeCalendar();
      });

    popover
      .querySelector("#flabarber-calendar-close")
      .addEventListener("click", closeCalendar);

    return popover;
  }

  function positionPopover() {
    const popover = createPopover();

    if (
      !activeTrigger ||
      window.matchMedia("(max-width: 620px)").matches
    ) {
      return;
    }

    const rect = activeTrigger.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 24);
    const left = Math.min(
      Math.max(12, rect.left),
      window.innerWidth - width - 12
    );

    const availableBelow = window.innerHeight - rect.bottom;
    const estimatedHeight = 390;
    const top =
      availableBelow >= estimatedHeight
        ? rect.bottom + 8
        : Math.max(12, rect.top - estimatedHeight - 8);

    popover.style.left = left + "px";
    popover.style.top = top + "px";
    popover.style.right = "auto";
    popover.style.bottom = "auto";
  }

  function renderCalendar() {
    if (viewYear === null || viewMonth === null) return;

    const popover = createPopover();
    const title = popover.querySelector("#flabarber-calendar-title");
    const grid = popover.querySelector("#flabarber-calendar-grid");
    const selectedKey = activeInput ? activeInput.value : "";
    const todayKey = dateToKey(new Date());

    title.textContent = MONTHS[viewMonth] + " " + viewYear;
    grid.innerHTML = "";

    const daysInMonth = new Date(
      viewYear,
      viewMonth + 1,
      0
    ).getDate();

    let firstVisibleDay = 1;
    while (
      firstVisibleDay <= daysInMonth &&
      new Date(viewYear, viewMonth, firstVisibleDay, 12).getDay() === 0
    ) {
      firstVisibleDay += 1;
    }

    if (firstVisibleDay <= daysInMonth) {
      const firstWeekday = new Date(
        viewYear,
        viewMonth,
        firstVisibleDay,
        12
      ).getDay();

      const blankCount = Math.max(0, firstWeekday - 1);

      for (let i = 0; i < blankCount; i += 1) {
        const blank = document.createElement("span");
        blank.className = "flabarber-calendar-blank";
        grid.appendChild(blank);
      }
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(viewYear, viewMonth, day, 12);

      if (isSunday(date)) {
        continue;
      }

      const key = dateToKey(date);
      const button = document.createElement("button");

      button.type = "button";
      button.className = "flabarber-calendar-day";
      button.dataset.calendarDate = key;
      button.textContent = String(day);

      if (key === todayKey) {
        button.classList.add("is-today");
        button.setAttribute("aria-label", day + " de " + MONTHS[viewMonth].toLowerCase() + ", hoje");
      }

      if (key === selectedKey) {
        button.classList.add("is-selected");
        button.setAttribute("aria-pressed", "true");
      } else {
        button.setAttribute("aria-pressed", "false");
      }

      grid.appendChild(button);
    }

    positionPopover();
  }

  function setInputValue(input, value, dispatch) {
    if (!input) return;

    input.value = value || "";

    const trigger = document.querySelector(
      '[data-calendar-for="' + input.id + '"]'
    );

    if (trigger) {
      trigger.textContent = formatTriggerValue(input.value);
    }

    if (dispatch) {
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function openCalendar(input, trigger) {
    activeInput = input;
    activeTrigger = trigger;

    const selected =
      keyToDate(input.value) ||
      nextBusinessDay(new Date());

    viewYear = selected.getFullYear();
    viewMonth = selected.getMonth();

    const popover = createPopover();
    popover.hidden = false;

    renderCalendar();
  }

  function closeCalendar() {
    const popover = document.getElementById("flabarber-calendar-popover");

    if (popover) {
      popover.hidden = true;
    }

    activeInput = null;
    activeTrigger = null;
  }

  function enhanceInput(input) {
    if (
      !input ||
      input.dataset.flabarberCalendarEnhanced === "true"
    ) {
      return;
    }

    if (!input.id) {
      input.id =
        "flabarber-calendar-source-" +
        Math.random().toString(36).slice(2);
    }

    input.dataset.flabarberCalendarEnhanced = "true";
    input.classList.add("flabarber-calendar-source");
    input.removeAttribute("min");
    input.removeAttribute("max");
    input.setAttribute("aria-hidden", "true");
    input.tabIndex = -1;

    let adjustedClosedDay = false;

    if (input.value) {
      const current = keyToDate(input.value);
      if (current && isSunday(current)) {
        input.value = dateToKey(nextBusinessDay(current));
        adjustedClosedDay = true;
      }
    }

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "flabarber-calendar-trigger";
    trigger.dataset.calendarFor = input.id;
    trigger.textContent = formatTriggerValue(input.value);
    trigger.setAttribute(
      "aria-label",
      "Selecionar data para " +
        (
          input.closest("label")?.querySelector("span")?.textContent ||
          input.name ||
          "campo"
        )
    );

    input.insertAdjacentElement("afterend", trigger);

    trigger.addEventListener("click", function () {
      const popover = createPopover();

      if (
        !popover.hidden &&
        activeInput === input
      ) {
        closeCalendar();
        return;
      }

      openCalendar(input, trigger);
    });

    input.addEventListener("change", function () {
      trigger.textContent = formatTriggerValue(input.value);
    });

    if (adjustedClosedDay) {
      window.setTimeout(function () {
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }, 0);
    }
  }

  function enhanceAll() {
    document
      .querySelectorAll('input[type="date"]')
      .forEach(enhanceInput);
  }

  function syncTriggers() {
    document
      .querySelectorAll(".flabarber-calendar-trigger[data-calendar-for]")
      .forEach(function (trigger) {
        const input = document.getElementById(trigger.dataset.calendarFor);
        if (!input) return;

        const nextText = formatTriggerValue(input.value);
        if (trigger.textContent !== nextText) {
          trigger.textContent = nextText;
        }
      });
  }

  function setupObservers() {
    const observer = new MutationObserver(function () {
      enhanceAll();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    syncTimer = window.setInterval(syncTriggers, 500);

    document.addEventListener("click", function (event) {
      const popover = document.getElementById("flabarber-calendar-popover");

      if (
        !popover ||
        popover.hidden ||
        popover.contains(event.target) ||
        activeTrigger?.contains(event.target)
      ) {
        return;
      }

      closeCalendar();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeCalendar();
      }
    });

    window.addEventListener("resize", function () {
      if (activeInput) {
        positionPopover();
      }
    });
  }

  function initialize() {
    injectStyles();
    createPopover();
    enhanceAll();
    setupObservers();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }

  window.addEventListener("beforeunload", function () {
    if (syncTimer) {
      window.clearInterval(syncTimer);
    }
  });
})();