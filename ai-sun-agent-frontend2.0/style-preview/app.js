/* Sun · AI 自律 — static style preview interactions.
   No backend is called here. All conversations are clearly labelled sample data. */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const params = new URLSearchParams(window.location.search);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const app = $("#app");
  const emptyState = $("#emptyState");
  const thread = $("#thread");
  const threadInner = $("#threadInner");
  const suggestions = $("#suggestions");
  const composerInput = $("#composerInput");
  const sendBtn = $("#sendBtn");
  const toast = $("#toast");
  const promptDialog = $("#promptDialog");
  const missionClose = $("#missionClose");
  const panelBtn = $("#panelBtn");
  const menuBtn = $("#menuBtn");
  const sidebarScrim = $("#sidebarScrim");
  const panelScrim = $("#panelScrim");
  const noteEditor = $("#noteEditor");
  const copyNote = $("#copyNote");

  const modeButtons = $$("[data-mode-btn]");
  const sessionButtons = $$(".session");
  const swatchButtons = $$("[data-palette-option]");

  let mode = params.get("mode") === "manus" ? "manus" : "normal";
  let toastTimer = 0;
  let lastWide = window.matchMedia("(min-width: 1180px)").matches;

  /* ---------------------------------------------------------------- helpers */

  const icon = (name) =>
    `<svg class="ico" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  const esc = (value = "") =>
    String(value).replace(/[&<>"']/g, (character) => {
      const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return map[character];
    });

  const isWide = () => window.matchMedia("(min-width: 1180px)").matches;

  function showToast(message) {
    if (!message) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 3400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_error) {
      /* file:// or denied clipboard permission → fall through */
    }

    try {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand("copy");
      helper.remove();
      return copied;
    } catch (_error) {
      return false;
    }
  }

  /* ------------------------------------------------------------- copy + modes */

  const MODES = {
    normal: {
      name: "普通 Agent",
      emptyTitle: "新对话",
      topEyebrow: "普通 AGENT",
      heroEyebrow: "普通 AGENT · 教练式陪伴",
      heroTitle:
        '把自律，交给<br><span class="grad">今天的一小步。</span>',
      heroCopy:
        "我是 Sun，你的长期自律教练。不催你、不评判，只陪你把「想要改变」拆成「<strong>现在就能做</strong>」。",
      heroFoot: "不必完美，只要愿意回来。",
      modeHint: "随时可聊，Sun 会记得这场对话里发生的事。",
      placeholder: "说说今天发生了什么，或者你现在最想做的一小步…",
      pillLabel: "普通 Agent",
      pillIcon: "sun",
      suggestions: [
        {
          icon: "moon",
          tag: "破功之后",
          title: "又熬夜了，陪我复盘一下",
          desc: "不批评，只找下一次能变小的动作",
          prompt:
            "已经连续三天一点才睡了，明天还要早起。我觉得自己特别没救。",
        },
        {
          icon: "spark",
          tag: "现在就能做",
          title: "给我一个 2 分钟启动的小动作",
          desc: "针对早睡、运动或学习",
          prompt:
            "给我一个 2 分钟就能开始的小动作，帮我今晚早点放下手机。",
        },
        {
          icon: "leaf",
          tag: "重新开始",
          title: "戒烟第 3 天，撑过今天",
          desc: "帮我顶住下午的那一阵冲动",
          prompt:
            "戒烟第 3 天，下午总是特别想抽。帮我想个办法撑过今天。",
        },
      ],
      demo: {
        prompt:
          "已经连续三天一点才睡了，明天还要早起。我觉得自己特别没救。",
        title: "被加班打乱的睡眠",
        sessionId: "sleep",
      },
    },

    manus: {
      name: "Manus",
      emptyTitle: "Manus 新任务",
      topEyebrow: "MANUS",
      heroEyebrow: "MANUS · 多步执行",
      heroTitle:
        '把复杂的计划，<br><span class="grad">交给会动手的 Manus。</span>',
      heroCopy:
        "它会先拆解目标，再检索资料、整理文件，最后把结果交到你手上。你可以随时看进度，也可以随时插手。",
      heroFoot: "自主执行，但每一步都对你可见。",
      modeHint: "任务开始后，计划、工具调用和产物会出现在任务控制台。",
      placeholder: "交给 Manus 一个需要多步完成的任务…",
      pillLabel: "Manus",
      pillIcon: "agent",
      suggestions: [
        {
          icon: "route",
          tag: "多步任务",
          title: "制定 7 天早睡重启计划",
          desc: "检索建议 → 生成计划 → 导出 PDF",
          prompt:
            "帮我生成一份 7 天早睡重启计划，要适合经常加班的我，最后给我一份 PDF。",
          taskTitle: "7 天早睡重启计划",
          artifact: "7-day-sleep-reset.pdf",
          query: "shift workers sleep hygiene habit formation",
        },
        {
          icon: "file",
          tag: "周复盘",
          title: "整理本周记录，生成复盘报告",
          desc: "汇总对话 → 提炼模式 → 输出文件",
          prompt:
            "帮我整理这周的自律记录，提炼反复出现的阻力，并生成一份周复盘报告。",
          taskTitle: "本周自律复盘报告",
          artifact: "weekly-review.pdf",
          query: "weekly self-discipline review reflection method",
        },
        {
          icon: "calendar",
          tag: "目标拆解",
          title: "把「每天跑步」拆成可执行日程",
          desc: "评估阻力 → 安排节奏 → 生成清单",
          prompt:
            "我想开始每天跑步，但总是坚持不了三天。帮我把它拆成可执行的日程和清单。",
          taskTitle: "每天跑步启动计划",
          artifact: "running-plan.pdf",
          query: "habit formation running consistency plan",
        },
      ],
      demo: {
        prompt:
          "帮我生成一份 7 天早睡重启计划，要适合经常加班的我，最后给我一份 PDF。",
        taskTitle: "7 天早睡重启计划",
        artifact: "7-day-sleep-reset.pdf",
        query: "shift workers sleep hygiene habit formation",
        sessionId: "plan",
      },
    },
  };

  const modeCopy = () => MODES[mode];

  function updateModeCopy() {
    const copy = modeCopy();

    $("#heroEyebrow").textContent = copy.heroEyebrow;
    $("#heroTitle").innerHTML = copy.heroTitle;
    $("#heroCopy").innerHTML = copy.heroCopy;
    $("#heroFootText").textContent = copy.heroFoot;
    $("#modeHint").textContent = copy.modeHint;
    $("#topEyebrow").textContent = copy.topEyebrow;
    $("#composerModeLabel").textContent = copy.pillLabel;
    $("#composerModeIcon").innerHTML = icon(copy.pillIcon);

    composerInput.placeholder = copy.placeholder;
    composerInput.rows = 1;
    composerInput.style.height = "auto";

    modeButtons.forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.modeBtn === mode),
      );
    });
  }

  function renderSuggestions() {
    const list = modeCopy().suggestions;
    suggestions.innerHTML = list
      .map(
        (item, index) => `
          <button
            class="suggestion"
            type="button"
            data-suggestion-index="${index}"
            style="animation-delay: ${60 + index * 70}ms"
          >
            <span class="suggestion__top">
              <span class="suggestion__icon" aria-hidden="true">${icon(item.icon)}</span>
              <span class="suggestion__tag">${esc(item.tag)}</span>
              <span class="suggestion__arrow" aria-hidden="true">${icon("arrow-up-right")}</span>
            </span>
            <span class="suggestion__title">${esc(item.title)}</span>
            <span class="suggestion__desc">${esc(item.desc)}</span>
          </button>`,
      )
      .join("");
  }

  /* -------------------------------------------------------------- app state */

  function setActiveSession(sessionId) {
    sessionButtons.forEach((button) => {
      const active = Boolean(sessionId) && button.dataset.session === sessionId;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  function setSidebar(open) {
    app.dataset.sidebar = open ? "open" : "closed";
    menuBtn.setAttribute("aria-expanded", String(open));
  }

  function closeSidebar() {
    setSidebar(false);
  }

  function setPanel(open) {
    const canOpen = mode === "manus" && app.dataset.empty !== "true";
    const next = Boolean(open && canOpen);

    app.dataset.panel = next ? "open" : "closed";
    panelBtn.setAttribute("aria-expanded", String(next));
    const label = next ? "收起任务控制台" : "打开任务控制台";
    panelBtn.setAttribute("aria-label", label);
    panelBtn.dataset.tip = next ? "收起任务控制台" : "打开任务控制台";

    if (next && !isWide()) {
      closeSidebar();
    }
  }

  function showEmpty() {
    app.dataset.empty = "true";
    emptyState.hidden = false;
    thread.hidden = true;
    threadInner.innerHTML = "";
    $("#pageTitle").textContent = modeCopy().emptyTitle;
    setActiveSession(null);
    setPanel(false);
  }

  function setMode(nextMode, { reset = true } = {}) {
    if (!MODES[nextMode]) return;
    mode = nextMode;
    app.dataset.mode = nextMode;
    updateModeCopy();
    renderSuggestions();
    if (reset) showEmpty();
  }

  function updateMission(config) {
    const demo = MODES.manus.demo;
    const taskTitle = config.taskTitle || demo.taskTitle;
    const query = config.query || demo.query;
    const artifact = config.artifact || demo.artifact;

    $(".js-task-title").textContent = taskTitle;
    $(".js-tool-query").textContent = query;
    $(".js-artifact-name").textContent = artifact;
  }

  function renderNormalDemo(config) {
    const message = esc(config.prompt || MODES.normal.demo.prompt);

    threadInner.innerHTML = `
      <div class="day-divider"><span>今天 · 20:18</span></div>

      <article class="msg msg--user">
        <div class="msg__body">
          <div class="msg__meta"><span>你</span><time>20:18</time></div>
          <div class="user-bubble">${message}</div>
        </div>
      </article>

      <article class="msg msg--assistant">
        <span class="avatar" aria-hidden="true">${icon("sun")}</span>
        <div class="msg__body">
          <div class="msg__meta">
            <span class="msg__name">Sun 教练</span>
            <span class="tag">普通 Agent</span>
            <time>20:18</time>
          </div>
          <div class="msg__content">
            <p>先别急着给自己判刑。连续三天晚睡，不是「没救」，更像是你的身体在替白天的压力找一个出口。</p>
            <p>今晚我们不追求「立刻早睡」，只做一件最小的事：</p>

            <div class="action-card">
              <span class="action-card__icon" aria-hidden="true">${icon("moon")}</span>
              <div class="action-card__body">
                <div class="action-card__label">今晚的微行动</div>
                <div class="action-card__title">23:30 把手机放到客厅充电</div>
                <div class="action-card__desc">卧室只留闹钟 · 只需要 2 分钟</div>
              </div>
              <button
                class="action-card__check"
                type="button"
                aria-label="把微行动标记为完成"
                data-tip="我做到了"
                data-toast="样式稿：实现阶段会把这一步记为完成。"
              >${icon("check")}</button>
            </div>

            <p>如果做不到，也没关系。回来告诉我卡在哪里，我们再把它改小一点。</p>
          </div>
          <div class="msg__actions" aria-label="消息操作">
            <button class="msg-action" type="button" aria-label="复制回复" data-tip="复制" data-toast="样式稿：实现阶段会复制这条回复。">${icon("copy")}</button>
            <button class="msg-action" type="button" aria-label="重新生成" data-tip="重新生成" data-toast="样式稿：实现阶段会重新生成这条回复。">${icon("refresh")}</button>
            <button class="msg-action" type="button" aria-label="有帮助" data-tip="有帮助" data-toast="样式稿：实现阶段会记录你的反馈。">${icon("thumb-up")}</button>
            <button class="msg-action" type="button" aria-label="没帮助" data-tip="没帮助" data-toast="样式稿：实现阶段会记录你的反馈。">${icon("thumb-down")}</button>
          </div>
        </div>
      </article>`;
  }

  function renderManusDemo(config) {
    const demo = MODES.manus.demo;
    const message = esc(config.prompt || demo.prompt);
    const taskTitle = esc(config.taskTitle || demo.taskTitle);

    threadInner.innerHTML = `
      <div class="day-divider"><span>今天 · 20:24</span></div>

      <article class="msg msg--user">
        <div class="msg__body">
          <div class="msg__meta"><span>你</span><time>20:24</time></div>
          <div class="user-bubble">${message}</div>
        </div>
      </article>

      <article class="msg msg--assistant">
        <span class="avatar" aria-hidden="true">${icon("agent")}</span>
        <div class="msg__body">
          <div class="msg__meta">
            <span class="msg__name">Manus</span>
            <span class="tag">多步执行</span>
            <time>20:24</time>
          </div>
          <div class="msg__content">
            <p>收到。我把「${taskTitle}」拆成了 5 个步骤，正在逐步执行。你可以继续做自己的事，也可以随时在右侧查看进度。</p>

            <div class="run-card">
              <div class="run-card__head">
                <span class="live-dot" aria-hidden="true"></span>
                <span>任务执行中</span>
                <span class="run-card__step">第 4 / 5 步</span>
              </div>
              <div class="run-card__title">${taskTitle}</div>
              <div class="run-card__meta">
                <span>3 步已完成</span>
                <span>·</span>
                <span>正在导出结果文件</span>
              </div>
              <div class="run-card__progress" role="progressbar" aria-label="任务进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72">
                <span></span>
              </div>
              <button class="run-card__link" type="button" data-open-panel>
                在任务控制台查看
                ${icon("arrow-right")}
              </button>
            </div>

            <p class="stream-line">
              正在把资料整理成可以直接照做的清单
              <span class="typing" aria-hidden="true"><i></i><i></i><i></i></span>
            </p>
          </div>
          <div class="msg__actions" aria-label="消息操作">
            <button class="msg-action" type="button" aria-label="复制执行摘要" data-tip="复制" data-toast="样式稿：实现阶段会复制这条执行摘要。">${icon("copy")}</button>
            <button class="msg-action" type="button" aria-label="重试任务" data-tip="重试任务" data-toast="样式稿：重试会新建一个 Manus 任务；当前后端不支持取消已开始的任务。">${icon("refresh")}</button>
            <button class="msg-action" type="button" aria-label="有帮助" data-tip="有帮助" data-toast="样式稿：实现阶段会记录你的反馈。">${icon("thumb-up")}</button>
          </div>
        </div>
      </article>`;
  }

  function loadDemo(config) {
    const targetMode = config.mode === "manus" ? "manus" : "normal";
    setMode(targetMode, { reset: false });
    app.dataset.empty = "false";

    if (targetMode === "normal") {
      renderNormalDemo(config);
      $("#pageTitle").textContent =
        config.title || MODES.normal.demo.title;
    } else {
      updateMission(config);
      renderManusDemo(config);
      $("#pageTitle").textContent =
        config.taskTitle || MODES.manus.demo.taskTitle;
    }

    emptyState.hidden = true;
    thread.hidden = false;
    thread.scrollTop = 0;

    setActiveSession(config.sessionId || null);
    setPanel(targetMode === "manus" && isWide());
    closeSidebar();
  }

  const initialDemoConfig = (targetMode) => {
    const demo = MODES[targetMode].demo;
    return {
      mode: targetMode,
      prompt: demo.prompt,
      title: demo.title,
      taskTitle: demo.taskTitle,
      artifact: demo.artifact,
      query: demo.query,
      sessionId: demo.sessionId,
    };
  };

  /* ------------------------------------------------------------- listeners */

  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const nextMode = button.dataset.modeBtn;
      if (nextMode === mode) return;
      setMode(nextMode);
      closeSidebar();
    });
  });

  suggestions.addEventListener("click", (event) => {
    const card = event.target.closest(".suggestion");
    if (!card) return;
    const index = Number(card.dataset.suggestionIndex);
    const item = modeCopy().suggestions[index];
    if (!item) return;

    if (mode === "normal") {
      loadDemo({
        mode: "normal",
        prompt: item.prompt,
        title: item.title,
      });
    } else {
      loadDemo({
        mode: "manus",
        prompt: item.prompt,
        taskTitle: item.taskTitle,
        artifact: item.artifact,
        query: item.query,
      });
    }
  });

  suggestions.addEventListener("pointermove", (event) => {
    if (reducedMotion.matches) return;
    const card = event.target.closest(".suggestion");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    card.style.setProperty("--mx", `${x.toFixed(1)}%`);
    card.style.setProperty("--my", `${y.toFixed(1)}%`);
  });

  sessionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetMode =
        button.dataset.sessionMode === "manus" ? "manus" : "normal";

      if (targetMode === "normal") {
        loadDemo({
          mode: "normal",
          prompt: button.dataset.prompt,
          title: button.dataset.title,
          sessionId: button.dataset.session,
        });
      } else {
        loadDemo({
          mode: "manus",
          prompt: button.dataset.prompt,
          taskTitle: button.dataset.taskTitle || button.dataset.title,
          artifact: button.dataset.artifact,
          query: button.dataset.query,
          sessionId: button.dataset.session,
        });
      }
    });
  });

  $("#newChat").addEventListener("click", () => {
    showEmpty();
    closeSidebar();
    if (window.innerWidth > 700) composerInput.focus({ preventScroll: true });
  });

  menuBtn.addEventListener("click", () => {
    setSidebar(app.dataset.sidebar !== "open");
  });
  sidebarScrim.addEventListener("click", () => setSidebar(false));
  panelScrim.addEventListener("click", () => setPanel(false));
  panelBtn.addEventListener("click", () => {
    setPanel(app.dataset.panel !== "open");
  });
  missionClose.addEventListener("click", () => setPanel(false));

  document.addEventListener("click", (event) => {
    const openPanelTrigger = event.target.closest("[data-open-panel]");
    if (openPanelTrigger) {
      setPanel(true);
      if (!isWide()) {
        const scrollBox = $(".mission__scroll");
        if (scrollBox) scrollBox.scrollTop = 0;
        window.setTimeout(() => missionClose.focus({ preventScroll: true }), 80);
      }
    }

    const toastTrigger = event.target.closest("[data-toast]");
    if (toastTrigger) showToast(toastTrigger.dataset.toast);
  });

  /* Composer: typing is enabled, sending intentionally stays in preview mode. */
  function autoSizeComposer() {
    composerInput.style.height = "auto";
    composerInput.style.height = `${Math.min(composerInput.scrollHeight, 160)}px`;
  }

  composerInput.addEventListener("input", autoSizeComposer);

  function trySend() {
    if (!composerInput.value.trim()) {
      showToast("先写下一句话，再出发。");
      composerInput.focus();
      return;
    }
    showToast("这是只做视觉方案的静态样式稿；发送功能会在 Vue 3 + Vite 实现阶段接入。");
    composerInput.focus();
  }

  sendBtn.addEventListener("click", trySend);

  composerInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    trySend();
  });

  /* Prompt drawer */
  function openPromptDrawer() {
    closeSidebar();
    if (typeof promptDialog.showModal === "function") {
      if (!promptDialog.open) promptDialog.showModal();
    } else {
      promptDialog.setAttribute("open", "");
    }
  }

  $("#promptBtn").addEventListener("click", openPromptDrawer);
  $("#openPromptSide").addEventListener("click", openPromptDrawer);
  $("#closePrompt").addEventListener("click", () => promptDialog.close());
  promptDialog.addEventListener("click", (event) => {
    if (event.target === promptDialog) promptDialog.close();
  });

  copyNote.addEventListener("click", async () => {
    const copied = await copyText(noteEditor.value);
    if (!copied) {
      showToast("复制失败，请手动选中文本复制。");
      return;
    }

    const original = copyNote.innerHTML;
    copyNote.innerHTML = `${icon("check")}<span>已复制</span>`;
    copyNote.disabled = true;
    window.setTimeout(() => {
      copyNote.innerHTML = original;
      copyNote.disabled = false;
    }, 1800);
  });

  swatchButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const palette = button.dataset.paletteOption;
      if (palette === "sunrise") {
        delete document.documentElement.dataset.palette;
      } else {
        document.documentElement.dataset.palette = palette;
      }
      swatchButtons.forEach((swatch) => {
        swatch.setAttribute(
          "aria-pressed",
          String(swatch === button),
        );
      });
    });
  });

  /* Escape closes mobile drawers on top of native <dialog> handling. */
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (promptDialog.open) return;
    closeSidebar();
    if (app.dataset.panel === "open") setPanel(false);
  });

  /* Keep the Mission Control state sensible when crossing the desktop breakpoint. */
  window.addEventListener("resize", () => {
    const wide = isWide();
    if (wide !== lastWide) {
      lastWide = wide;
      if (
        mode === "manus" &&
        app.dataset.empty !== "true" &&
        app.dataset.panel !== undefined
      ) {
        setPanel(wide);
      }
    }
    if (window.innerWidth > 960 && app.dataset.sidebar === "open") {
      closeSidebar();
    }
  });

  /* Pointer spotlight for the ambient layer (no work under reduced-motion). */
  let pointerFrame = 0;
  let pointerX = 0;
  let pointerY = 0;
  window.addEventListener(
    "pointermove",
    (event) => {
      if (reducedMotion.matches) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (pointerFrame) return;
      pointerFrame = window.requestAnimationFrame(() => {
        pointerFrame = 0;
        document.documentElement.style.setProperty(
          "--pointer-x",
          `${pointerX}px`,
        );
        document.documentElement.style.setProperty(
          "--pointer-y",
          `${pointerY}px`,
        );
      });
    },
    { passive: true },
  );

  /* ---------------------------------------------------------------- boot */

  const demoParam = params.get("demo");
  const forcedDemoMode =
    demoParam === "normal" || demoParam === "manus" ? demoParam : null;
  const wantsDemo = demoParam === "1" || Boolean(forcedDemoMode);

  if (forcedDemoMode && !params.has("mode")) {
    mode = forcedDemoMode;
  }

  setMode(mode, { reset: false });

  if (wantsDemo) {
    loadDemo(initialDemoConfig(mode));
  } else {
    showEmpty();
  }
})();
