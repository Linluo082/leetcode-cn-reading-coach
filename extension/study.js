import { ui } from "./ui-language.js";
const byId = id => document.getElementById(id);
function node(tag, text) {
  const value = document.createElement(tag);
  value.textContent = text;
  return value;
}

export function setupStudy({editor, language, explain, summarize}) {
  let topic;
  let renderId = 0;
  const review = byId("review");
  const note = byId("note");
  const status = byId("study-status");
  let dirty = false;
  note.oninput = () => { dirty = true; };
  const queueKey = slug => "review.queue." + slug;
  const noteKey = slug => "review.note." + slug;
  async function render() {
    if (!topic || !review.open) return;
    const id = ++renderId;
    const slug = topic.slug;
    const keys = await chrome.storage.local.getKeys();
    const records = await chrome.storage.local.get(keys.filter(k => k.startsWith("review.queue.") ||
      k.startsWith("review.snapshot." + slug + ":") || k === noteKey(slug)));
    if (id !== renderId || slug !== topic.slug) return;
    const collect = byId("collect");
    collect.dataset.ui = records[queueKey(slug)] ? "移出复习" : "加入复习";
    collect.textContent = ui(collect.dataset.ui);
    if (!dirty) note.value = records[noteKey(slug)] || "";
    const queue = byId("queue");
    const snapshots = byId("snapshots");
    queue.replaceChildren();
    snapshots.replaceChildren();
    for (const [key, value] of Object.entries(records)) {
      if (key.startsWith("review.queue.")) {
        const link = node("a", value.title || value.slug);
        const origin = ["https://leetcode.cn","https://www.leetcode.cn","https://leetcode.com","https://www.leetcode.com"].includes(value.origin) ? value.origin : "https://leetcode.cn";
        link.href = origin + "/problems/" + encodeURIComponent(value.slug) + "/";
        link.target = "_blank";
        link.rel = "noopener";
        queue.append(link);
      } else if (key.startsWith("review.snapshot.")) {
        const panel = node("details","");
        panel.append(node("summary", value.language + " · " + new Date(value.time).toLocaleString()),node("pre",value.code));
        snapshots.prepend(panel);
      }
    }
    if (!queue.childElementCount) queue.textContent = ui("暂无待复习题目");
    if (!snapshots.childElementCount) snapshots.textContent = ui("暂无快照");
  }
  function action(id, handler) {
    const button = byId(id);
    button.onclick = async () => {
      if (!topic) return;
      const active = topic;
      button.disabled = true;
      try {
        const message = await handler(active);
        if (topic === active) status.textContent = message || "";
      } catch (error) {
        if (topic === active) {
          status.textContent = error.message;
          if (id === "snippet") byId("source").textContent = error.message;
        }
      } finally { button.disabled = false; }
    };
  }
  action("collect", async item => {
    const key = queueKey(item.slug);
    if ((await chrome.storage.local.get(key))[key]) await chrome.storage.local.remove(key);
    else await chrome.storage.local.set({[key]:item});
  });
  action("save-code", async item => {
    const data = await editor("snapshot",item.slug);
    if (!data?.code?.trim()) throw Error(ui("请打开本题的代码编辑器后重试"));
    const snapshot = {code:data.code, language:data.language || language(), time:Date.now()};
    await chrome.storage.local.set({["review.snapshot." + item.slug + ":" + crypto.randomUUID()]:snapshot});
    return ui("快照已保存");
  });
  action("save-note", async item => {
    const value = note.value;
    await chrome.storage.local.set({[noteKey(item.slug)]:value});
    if (topic === item && note.value === value) dirty = false;
    return ui("笔记已保存");
  });
  action("distill", async item => {
    const text = await summarize();
    if (topic === item) {
      note.value = [note.value.trim(), text].filter(Boolean).join("\n\n");
      dirty = true;
    }
    return ui("已整理，可编辑后保存");
  });
  action("snippet", async item => {
    const data = await editor("selection", item.slug);
    if (!data?.code?.trim()) throw Error(ui("请先在本题编辑器中选中代码"));
    if (topic === item) await explain(data);
  });
  review.ontoggle = () => render().catch(e => {status.textContent = e.message;});
  chrome.storage.onChanged.addListener(changes => {
    if (Object.keys(changes).some(k => k.startsWith("review."))) render().catch(e => {status.textContent = e.message;});
  });
  return {
    explainSelection: explain,
    update(data) {
      if (topic?.slug !== data.slug) {
        topic = {slug:data.slug, origin:data.origin, title:data.page?.title || data.slug};
        dirty = false;
        note.value = "";
        status.textContent = "";
        if (review.open) render().catch(e => {status.textContent = e.message;});
      }
      byId("study").hidden = false;
      byId("snippet").hidden = !data.hasSelection;
    }
  };
}
