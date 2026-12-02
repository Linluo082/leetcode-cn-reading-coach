(() => {
  const slug = () => location.pathname.match(/^\/problems\/([^/]+)/)?.[1];
  const token = crypto.randomUUID();
  const host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;z-index:2147483646";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `<style>
    *{box-sizing:border-box}section{display:grid;justify-items:stretch;gap:6px}
    header{display:flex;align-items:center;gap:8px;background:#164f4a;color:white;border-radius:22px;padding:4px;box-shadow:0 4px 20px #133b3833;font:600 13px system-ui}
    button{font:inherit;color:inherit;cursor:pointer;background:transparent;border:0}
    #grip{touch-action:none;cursor:grab;min-width:38px;height:36px;border-radius:30px;font-size:17px}
    #grip:focus-visible,button:focus-visible{outline:2px solid #e8ba54}
    #bar{display:flex;align-items:center;gap:8px;flex:1;padding-right:8px}b{flex:1}
    label{display:flex;align-items:center;gap:3px;font-weight:400}input{accent-color:#298d7e}
    iframe{display:block;width:min(350px,calc(100vw - 16px));height:min(420px,calc(100vh - 66px));border:1px solid #cbdad5;border-radius:16px;background:white;box-shadow:0 10px 40px #17393033}
    [hidden]{display:none!important}</style>
    <section><header><button id="grip" title="打开读题助手，拖动可吸附" aria-label="读题助手" aria-expanded="false">读</button><div id="bar" hidden><b>读题助手</b><label><input type="checkbox">自动读取</label><button id="close" aria-label="收起">−</button></div></header></section>`;
  const section = root.querySelector("section");
  const grip = root.querySelector("#grip");
  const bar = root.querySelector("#bar");
  const toggle = root.querySelector("input");
  let position = { side: "right", y: .35 };
  let frame, drag, suppressClick = false, current, snapshot, previousStatement;
  const tip = document.createElement("button");
  tip.textContent = "解释这段";
  tip.hidden = true;
  tip.style.cssText = "position:fixed;z-index:2;background:#164f4a;color:white;border:0;border-radius:18px;padding:7px 12px;font:600 13px system-ui;box-shadow:0 3px 12px #1235";
  root.append(tip);
  let chosen, pending;
  function hideTip() {
    tip.hidden = true;
    chosen = undefined;
  }
  function offer(event) {
    const area = event.target.closest?.('[data-track-load="code_editor"], .monaco-editor');
    if (!area || !slug()) return hideTip();
    const selection = editorContent("selection");
    if (!selection.code.trim()) return hideTip();
    const range = document.getSelection();
    const rect = range?.rangeCount && !range.isCollapsed && area.contains(range.focusNode)
      ? range.getRangeAt(0).getBoundingClientRect() : area.getBoundingClientRect();
    const pointer = event.type === "pointerup";
    const x = pointer ? event.clientX : rect.left;
    const y = pointer ? event.clientY : rect.bottom;
    chosen = { ...selection, slug:slug() };
    tip.style.left = Math.max(4, Math.min(innerWidth-84, x+6))+"px";
    tip.style.top = Math.max(4, Math.min(innerHeight-40, y+8))+"px";
    tip.hidden = false;
  }
  document.addEventListener("pointerup", event => {
    if (!event.composedPath().includes(host)) offer(event);
  });
  document.addEventListener("keyup", event => {
    if (event.key === "Escape") hideTip();
    else if (event.target !== host) offer(event);
  });
  document.addEventListener("scroll", hideTip, true);
  tip.onpointerdown = event => event.preventDefault();
  tip.onclick = event => {
    if (!event.isTrusted || chosen?.slug !== slug()) return;
    pending = chosen;
    hideTip();
    expand(true);
  };
  function place() {
    const room = Math.max(0, innerHeight - host.offsetHeight - 16);
    host.style.top = (8 + room * position.y) + "px";
    host.style.left = position.side === "left" ? "8px" : "auto";
    host.style.right = position.side === "right" ? "8px" : "auto";
  }
  function sync() {
    const next = slug();
    host.style.display = next ? "block" : "none";
    if (next !== current) {
      hideTip();
      pending = undefined;
      previousStatement = snapshot?.statement;
      current = next;
      snapshot = undefined;
      frame?.remove();
      frame = undefined;
      if (next && (toggle.checked || !bar.hidden)) expand(true);
    }
    if (current && toggle.checked && !snapshot) capture();
  }
  function capture() {
    const page = readPage();
    if (page.statement && page.statement !== previousStatement) snapshot = page;
    return snapshot;
  }
  const recovery = document.createElement("div");
  recovery.hidden = true;
  recovery.style.cssText = "padding:10px;background:white;border-radius:10px;color:#164f4a;font:14px system-ui";
  recovery.append("面板未响应 ");
  const retry = document.createElement("button");
  retry.textContent = "重新打开";
  recovery.append(retry);
  section.append(recovery);
  let lastRead = 0;
  retry.onclick = () => {
    frame?.remove();
    mount();
    place();
  };
  let english = false;
  function updateLanguage(value) {
    english = value === "en";
    const name = english ? "Reading coach" : "读题助手";
    bar.querySelector("b").textContent = name;
    bar.querySelector("label").lastChild.textContent = english ? "Auto-read" : "自动读取";
    grip.title = english ? "Open reading coach or drag to dock" : "打开读题助手，拖动可吸附";
    grip.setAttribute("aria-label", name);
    if (bar.hidden) grip.textContent = english ? "Read" : "读";
    root.querySelector("#close").setAttribute("aria-label", english ? "Collapse" : "收起");
    tip.textContent = english ? "Explain selection" : "解释这段";
    recovery.firstChild.textContent = english ? "Panel unresponsive " : "面板未响应 ";
    retry.textContent = english ? "Reopen" : "重新打开";
    if (frame) frame.title = name;
  }
  function mount() {
    lastRead = Date.now();
    recovery.hidden = true;
    frame = document.createElement("iframe");
    frame.title = english ? "Reading coach" : "力扣读题助手";
    frame.src = chrome.runtime.getURL("popup.html#") + token;
    section.append(frame);
  }
  function expand(open) {
    bar.hidden = !open;
    grip.textContent = open ? "⠿" : (english ? "Read" : "读");
    grip.setAttribute("aria-expanded", String(open));
    if (open && !frame) mount();
    if (frame) frame.hidden = !open;
    if (!open) recovery.hidden = true;
    else lastRead = Date.now();
    place();
  }
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg.token !== token) return;
    if (msg.type === "dock.editor") {
      if (msg.slug !== slug()) return reply(null);
      return reply(editorContent(msg.kind));
    }
    if (msg.type !== "dock.read") return;
    sync();
    lastRead = Date.now();
    recovery.hidden = true;
    const selectionRequest = pending;
    pending = undefined;
    reply({ selectionRequest, slug: current, origin: location.origin, hasSelection: !!editorContent("selection").code.trim(), auto: toggle.checked, page: msg.manual ? capture() : snapshot });
  });
  grip.onpointerdown = e => {
    if (e.button !== 0) return;
    suppressClick = false;
    drag = { x:e.clientX, y:e.clientY, top:host.offsetTop, left:host.offsetLeft };
    grip.setPointerCapture(e.pointerId);
  };
  grip.onpointermove = e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!suppressClick && Math.hypot(dx,dy) < 5) return;
    suppressClick = true;
    host.style.right = "auto";
    host.style.left = Math.max(0, Math.min(innerWidth-host.offsetWidth, drag.left+dx))+"px";
    host.style.top = Math.max(0, Math.min(innerHeight-host.offsetHeight, drag.top+dy))+"px";
  };
  grip.onpointerup = grip.onpointercancel = () => {
    if (drag && suppressClick) {
      position = { side: host.offsetLeft + host.offsetWidth/2 < innerWidth/2 ? "left":"right",
        y: Math.max(0,Math.min(1,(host.offsetTop-8)/Math.max(1,innerHeight-host.offsetHeight-16))) };
      chrome.storage.local.set({ dockPosition: position });
    }
    drag = null;
    place();
  };
  grip.onclick = () => { if (!suppressClick) expand(bar.hidden); suppressClick = false; };
  root.querySelector("#close").onclick = () => expand(false);
  toggle.onchange = () => { snapshot = undefined; chrome.storage.local.set({ dockAuto:toggle.checked }); sync(); };
  const siteLanguage = coachSiteLanguage(location.origin);
  const languageKey = "replyLanguage." + siteLanguage;
  chrome.storage.onChanged.addListener(changes => {
    if (changes[languageKey]) updateLanguage(changes[languageKey].newValue || siteLanguage);
    if (changes.dockAuto) { toggle.checked = changes.dockAuto.newValue !== false; snapshot = undefined; sync(); }
    if (changes.dockPosition && !drag) { position = changes.dockPosition.newValue || position; place(); }
  });
  chrome.storage.local.get(["dockAuto","dockPosition",languageKey]).then(saved => {
    updateLanguage(saved[languageKey] || siteLanguage);
    toggle.checked = saved.dockAuto !== false;
    position = saved.dockPosition || position;
    trackFailedSubmissions(slug);
    document.documentElement.append(host);
    sync(); place();
    window.addEventListener("resize", place);
    setInterval(() => {
      if (document.hidden) return;
      sync();
      if (frame && !bar.hidden && Date.now() - lastRead > 10000) recovery.hidden = false;
    }, 1000);
  });
})();
