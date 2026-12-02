import { lessons } from "./lessons.js";
import { cards } from "./cards.js";

const status = document.querySelector("#status");
const controls = document.querySelector("#controls");
const result = document.querySelector("#result");
const language = document.querySelector("#language");
let lesson;
let mode = "read";

function readPage() {
  const editor = document.querySelector('[data-track-load="code_editor"]');
  const description = document.querySelector('[data-track-load="description_content"]');
  let selected = "";
  for (let parent = editor; parent && !selected && !parent.contains(description); parent = parent.parentElement) {
    selected = [...parent.querySelectorAll('button, [role="combobox"], [aria-haspopup]')]
      .map(element => element.innerText.trim())
      .find(text => /^(Java|Python3?|JavaScript|TypeScript|C\+\+|Go)$/.test(text)) || "";
  }
  return { selected, title: document.title };
}

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function section(title, body) {
  result.append(element("h2", title), element("p", body));
}

function render() {
  result.replaceChildren();
  for (const button of controls.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  }
  if (mode === "read") return section("题目在问什么", lesson.read);
  if (mode === "hint") return section("可以先观察", lesson.hint);

  section("先试直观做法", lesson.slow);
  section("为什么这样优化", lesson.idea);
  section("实现步骤", lesson.steps);
  const [name, explanation, example] = cards[language.value][lesson.topic];
  const card = document.createElement("details");
  const code = element("code", example);
  const block = document.createElement("pre");
  block.append(code);
  card.append(element("summary", name), element("p", explanation), block);
  result.append(card);
}

async function start() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url ? new URL(tab.url) : null;
  const slug = url?.hostname === "leetcode.cn" && url.pathname.match(/^\/problems\/([^/]+)(?:\/|$)/)?.[1];
  if (!slug) {
    status.textContent = "请在力扣中国站打开一道题，再点扩展。";
    return;
  }
  lesson = Object.hasOwn(lessons, slug) ? lessons[slug] : null;
  if (!lesson) {
    status.textContent = "这道题暂无讲解。当前版本覆盖两数之和、字母异位词分组和最长连续序列。";
    return;
  }
  const [page] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
  const selected = page?.result?.selected?.replace(/^Python3$/, "Python");
  if (selected && Object.hasOwn(cards, selected)) language.value = selected;
  status.textContent = lesson.title + (selected ? "" : " · 可手动选择语言");
  controls.hidden = false;
  controls.querySelector("nav").addEventListener("click", event => {
    if (!event.target.dataset.mode) return;
    mode = event.target.dataset.mode;
    render();
  });
  language.addEventListener("change", render);
  render();
}

start().catch(() => { status.textContent = "无法读取当前标签页。请刷新题页后重试。"; });
