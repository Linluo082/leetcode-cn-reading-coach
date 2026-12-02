import { lessons } from "./lessons.js";
import { cards } from "./cards.js";
import { generate } from "./provider.js";

const status = document.querySelector("#status");
const controls = document.querySelector("#controls");
const result = document.querySelector("#result");
const language = document.querySelector("#language");
const replyLanguage = document.querySelector("#reply-language");
let lesson;
let modelConfig;
let question;
let requestSequence = 0;
const source = document.querySelector("#source");
document.querySelector("#settings").addEventListener("click", () => chrome.runtime.openOptionsPage());
let mode = "read";
let explanation;
let turns = [];
const chat = document.querySelector("#chat");
const messages = document.querySelector("#messages");
const followup = document.querySelector("#followup");
const input = followup.elements.prompt;
const chatStatus = document.querySelector("#chat-status");

function setChatBusy(busy) {
  for (const field of chat.querySelectorAll("button, input")) field.disabled = busy;
}

function resetChat() {
  explanation = undefined;
  turns = [];
  chat.hidden = true;
  messages.replaceChildren();
  input.value = "";
  chatStatus.textContent = "";
  setChatBusy(false);
}

async function ask(raw) {
  const prompt = raw.trim();
  if (!prompt || !explanation || input.disabled) return;
  const request = requestSequence;
  setChatBusy(true);
  chatStatus.textContent = "正在回答…";
  try {
    const answer = await generate(modelConfig, question, mode, language.value, fetch, {
      explanation,
      history: turns.slice(-4),
      prompt
    }, replyLanguage.value);
    if (request !== requestSequence) return;
    turns.push({ prompt, answer: answer.text.slice(0, 3000) });
    const message = element("p", "你 · " + prompt);
    message.className = "user";
    messages.append(message, element("p", answer.text));
    for (const card of answer.cards) appendCard(messages, card);
    input.value = "";
    chatStatus.textContent = "";
  } catch (error) {
    if (request !== requestSequence) return;
    input.value = prompt;
    chatStatus.textContent = error.name === "TimeoutError" ? "请求超时，可以重试。" : error.message;
  } finally {
    if (request === requestSequence) setChatBusy(false);
  }
}

followup.addEventListener("submit", event => {
  event.preventDefault();
  ask(input.value);
});
document.querySelector("#suggestions").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button) ask(button.textContent);
});

function readPage() {
  const editor = document.querySelector('[data-track-load="code_editor"]');
  const description = document.querySelector('[data-track-load="description_content"], [data-testid="question-content"]');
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

function appendCard(container, item) {
  const details = document.createElement("details");
  details.append(element("summary", item.name), element("p", item.explanation), element("pre", item.example));
  container.append(details);
}

async function show() {
  resetChat();
  const request = ++requestSequence;
  if (!modelConfig || !question) {
    source.textContent = lesson ? "中文离线示例" : "";
    return render();
  }
  const selectedMode = mode;
  result.replaceChildren();
  source.textContent = "正在生成讲解…";
  for (const button of controls.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  }
  try {
    const output = await generate(modelConfig, question, selectedMode, language.value, fetch, null, replyLanguage.value);
    if (request !== requestSequence) return;
    source.textContent = "在线讲解 · " + modelConfig.provider;
    section("讲解", output.text);
    explanation = output.text.slice(0, 4000);
    chat.hidden = false;
    for (const item of output.cards) appendCard(result, item);
  } catch (error) {
    if (request !== requestSequence) return;
    source.textContent = error.name === "TimeoutError" ? "模型请求超时，请重试。" : error.message;
    if (lesson) {
      source.textContent += " 已显示中文离线示例。";
      render();
    }
  }
}

async function start() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url ? new URL(tab.url) : null;
  const slug = url?.protocol === "https:" && ["leetcode.cn", "www.leetcode.cn", "leetcode.com", "www.leetcode.com"].includes(url.hostname) && url.pathname.match(/^\/problems\/([^/]+)(?:\/|$)/)?.[1];
  if (!slug) {
    status.textContent = "请在力扣中国站或国际站打开一道题，再点扩展。";
    return;
  }
  lesson = Object.hasOwn(lessons, slug) ? lessons[slug] : null;
  const saved = await chrome.storage.local.get(["modelConfig", "replyLanguage"]);
  modelConfig = saved.modelConfig;
  replyLanguage.value = saved.replyLanguage === "en" ? "en" : "zh";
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
  replyLanguage.addEventListener("change", () => {
    chrome.storage.local.set({ replyLanguage: replyLanguage.value }).catch(() => {
      source.textContent = "无法保存讲解语言，本次选择仍然有效。";
    });
  });
  for (const selector of [language, replyLanguage]) selector.addEventListener("change", () => {
    requestSequence++;
    resetChat();
    source.textContent = modelConfig ? "语言已切换，点击讲解入口刷新。" : "中文离线示例";
    render();
  });
  if (!modelConfig) return;
  source.textContent = question ? "点击讲解入口生成在线内容。" : "题面暂未读到，显示中文离线示例。";
  render();
}

start().catch(() => { status.textContent = "无法读取当前标签页。请刷新题页后重试。"; });
