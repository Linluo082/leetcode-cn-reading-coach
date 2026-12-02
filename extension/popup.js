import { lessons } from "./lessons.js";
import { cards } from "./cards.js";
import { generate } from "./provider.js";

const status = document.querySelector("#status");
const controls = document.querySelector("#controls");
const result = document.querySelector("#result");
const language = document.querySelector("#language");
let lesson;
let modelConfig;
let question;
let requestSequence = 0;
const source = document.querySelector("#source");
document.querySelector("#settings").addEventListener("click", () => chrome.runtime.openOptionsPage());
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
  return { selected, title: document.title, statement: description?.innerText.trim().slice(0, 16000) };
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
  if (!lesson) return section("在线讲解", "点击上方按钮生成当前题目的讲解。");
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

async function show() {
  const request = ++requestSequence;
  if (!modelConfig || !question) {
    source.textContent = lesson ? "离线示例" : "";
    return render();
  }
  const selectedMode = mode;
  result.replaceChildren();
  source.textContent = "正在生成中文讲解…";
  for (const button of controls.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  }
  try {
    const output = await generate(modelConfig, question, selectedMode, language.value);
    if (request !== requestSequence) return;
    source.textContent = "在线讲解 · " + modelConfig.provider;
    section("讲解", output.text);
    for (const item of output.cards) {
      const details = document.createElement("details");
      const example = element("pre", item.example);
      details.append(element("summary", item.name), element("p", item.explanation), example);
      result.append(details);
    }
  } catch (error) {
    if (request !== requestSequence) return;
    source.textContent = error.name === "TimeoutError" ? "模型请求超时，请重试。" : error.message;
    if (lesson) {
      source.textContent += " 已显示离线示例。";
      render();
    }
  }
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
  ({ modelConfig } = await chrome.storage.local.get("modelConfig"));
  const [page] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
  const selected = page?.result?.selected?.replace(/^Python3$/, "Python");
  if (selected && Object.hasOwn(cards, selected)) language.value = selected;
  if (page?.result?.statement) question = { title: page.result.title, statement: page.result.statement };
  status.textContent = lesson?.title || page?.result?.title || slug;
  if (!modelConfig) {
    status.textContent += " · 请打开模型设置，配置线上模型。";
    if (!lesson) return;
  } else if (!lesson && !question) {
    status.textContent += " · 暂未读取到题面，请打开题目描述后重试。";
    return;
  }
  const demo = document.querySelector("#offline-demo");
  if (!modelConfig) {
    demo.hidden = false;
    demo.addEventListener("click", () => {
      demo.hidden = true;
      controls.hidden = false;
      show();
    });
  } else {
    controls.hidden = false;
  }
  controls.querySelector("nav").addEventListener("click", event => {
    if (!event.target.dataset.mode) return;
    mode = event.target.dataset.mode;
    show();
  });
  language.addEventListener("change", () => {
    requestSequence++;
    source.textContent = modelConfig ? "语言已切换，点击讲解入口刷新。" : "离线示例";
    render();
  });
  if (!modelConfig) return;
  source.textContent = question ? "点击讲解入口生成在线内容。" : "题面暂未读到，显示离线示例。";
  render();
}

start().catch(() => { status.textContent = "无法读取当前标签页。请刷新题页后重试。"; });
