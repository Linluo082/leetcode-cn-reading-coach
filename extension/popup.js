import { lessons } from "./lessons.js";
import { cards } from "./cards.js";
import { generate } from "./provider.js";

import { setupStudy } from "./study.js";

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
let snippetContext;
let questionLog = [];
let bundleRequest;
let autoRead = false;
let selectedApproach = null;
const conversations = new Map();
function clearTopic() {
  bundleRequest = undefined;
  selectedApproach = null;
  questionLog = [];
  snippetContext = undefined;
  conversations.clear();
  requestSequence++;
  resetChat();
}
const chat = document.querySelector("#chat");
const messages = document.querySelector("#messages");
const followup = document.querySelector("#followup");
const input = followup.elements.prompt;
const chatStatus = document.querySelector("#chat-status");

function setChatBusy(busy) {
  for (const button of controls.querySelectorAll("nav button")) button.disabled = busy;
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
    const answer = await generate(modelConfig, mode === "snippet" ? snippetContext : question, mode, language.value, fetch, {
      explanation,
      history: turns.slice(-4),
      prompt
    }, replyLanguage.value);
    if (request !== requestSequence) return;
    questionLog.push({prompt, answer:answer.text});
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
  if (!lesson) return;
  if (mode === "read") return section("题目在问什么", lesson.read);
  if (mode === "hint") return section("可以先观察", lesson.hint);

  if (mode === "answer") return section("答案", "配置在线模型后可查看各做法对应的完整代码。");
  section("先试直观做法", lesson.slow);
  const more = document.createElement("details");
  more.append(element("summary", "查看优化做法"), element("p", lesson.idea), element("p", lesson.steps));
  result.append(more);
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

function displayApproaches(approaches) {
  const panels = [];
  function select(index) {
    selectedApproach = index;
    const item = approaches[index];
    explanation = item
      ? [item.name, ...item.paragraphs, ...(mode === "answer" ? [item.code] : [])].join("\n")
      : approaches.map(approach => approach.name).join("\n");
    panels.forEach((panel, position) => { panel.open = position === index; });
  }
  approaches.forEach((item, index) => {
    const panel = document.createElement("details");
    const heading = element("summary", item.name);
    panel.append(heading);
    if (mode === "answer") panel.append(element("pre", item.code));
    else {
      for (const paragraph of item.paragraphs) panel.append(element("p", paragraph));
      for (const card of item.cards) appendCard(panel, card);
    }
    heading.addEventListener("click", event => {
      event.preventDefault();
      select(panel.open ? null : index);
    });
    result.append(panel);
    panels.push(panel);
  });
  select(selectedApproach);
}

async function show() {
  const request = ++requestSequence;
  resetChat();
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
    if (!bundleRequest) {
      bundleRequest = generate(modelConfig, question, "bundle", language.value, fetch, null, replyLanguage.value);
    }
    const bundle = await bundleRequest;
    if (request !== requestSequence) return;
    source.textContent = "在线讲解 · " + modelConfig.provider;
    if (selectedMode === "steps" || selectedMode === "answer") displayApproaches(bundle.approaches);
    else {
      const output = bundle[selectedMode];
      section("讲解", output.text);
      explanation = output.text.slice(0, 4000);
    }
    chat.hidden = false;
    const prior = conversations.get(selectedMode);
    if (prior) {
      turns = prior.turns;
      messages.replaceChildren(...prior.nodes);
      input.value = prior.draft;
    }

  } catch (error) {
    if (request !== requestSequence) return;
    bundleRequest = undefined;
    source.textContent = error.name === "TimeoutError" ? "模型请求超时，请重试。" : error.message;
    if (lesson) {
      source.textContent += " 已显示中文离线示例。";
      render();
    }
  }
}

  controls.querySelector("nav").addEventListener("click", event => {
    if (!event.target.dataset.mode) return;
    if (input.disabled || (mode === event.target.dataset.mode && explanation)) return;
    if (explanation) conversations.set(mode, { turns, nodes: [...messages.childNodes], draft: input.value });
    mode = event.target.dataset.mode;
    show();
  });
  replyLanguage.addEventListener("change", () => {
    chrome.storage.local.set({ replyLanguage: replyLanguage.value }).catch(() => {
      source.textContent = "无法保存讲解语言，本次选择仍然有效。";
    });
  });
  for (const selector of [language, replyLanguage]) selector.addEventListener("change", () => {
    clearTopic();
    if (mode === "snippet") mode = "read";
    if (autoRead && question) return show();
    source.textContent = modelConfig ? "语言已切换，点击讲解入口刷新。" : "中文离线示例";
    render();
  });

const demo = document.querySelector("#offline-demo");
const manual = document.querySelector("#manual");
demo.onclick = () => {
  demo.hidden = true;
  controls.hidden = false;
  show();
};
let stateKey;
function load(slug, page) {
  lesson = Object.hasOwn(lessons, slug) ? lessons[slug] : null;
  question = page?.statement ? { title: page.title, statement: page.statement } : null;
  const selected = page?.selected?.replace(/^Python3$/, "Python");
  if (selected && Object.hasOwn(cards, selected)) language.value = selected;
  status.textContent = lesson?.title || page?.title || slug;
  controls.hidden = !(modelConfig && question);
  demo.hidden = !!modelConfig || !lesson;
  source.textContent = !modelConfig ? "请先配置模型" : !question ? "等待题目描述" : "";
}

async function start() {
  const saved = await chrome.storage.local.get(["modelConfig", "replyLanguage"]);
  modelConfig = saved.modelConfig;
  replyLanguage.value = saved.replyLanguage === "en" ? "en" : "zh";
  if (window.parent !== window) {
    document.body.classList.add("embedded");
    const owner = await chrome.tabs.getCurrent();
    const study = setupStudy({
      editor: (kind, slug) => chrome.tabs.sendMessage(owner.id, {type:"dock.editor", token:location.hash.slice(1), kind, slug}, {frameId:0}),
      language: () => language.value,
      async explain(selection) {
        if (!modelConfig) throw Error("请先配置模型");
        const request = ++requestSequence;
        resetChat();
        mode = "snippet";
        snippetContext = {title:status.textContent, selectedCode:selection.code};
        result.replaceChildren();
        source.textContent = "正在解释选区…";
        controls.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-pressed","false"));
        try {
          const output = await generate(modelConfig, snippetContext, mode, selection.language || language.value, fetch, null, replyLanguage.value);
          if (request !== requestSequence) return;
          section("选区解释", output.text);
          for (const item of output.cards) appendCard(result,item);
          explanation = output.text;
          questionLog.push({prompt:selection.code, answer:output.text});
          source.textContent = "";
          chat.hidden = false;
        } catch (error) { if (request === requestSequence) source.textContent = error.message; }
      },
      async summarize() {
        if (!questionLog.length) throw Error("先在本题追问，或解释一段代码");
        const response = await generate(modelConfig, {title:status.textContent, conversation:questionLog.slice(-12)}, "note", language.value, fetch, null, replyLanguage.value);
        return response.text;
      }
    });
    async function refresh(force = false) {
      const data = await chrome.tabs.sendMessage(owner.id, {type:"dock.read", token:location.hash.slice(1), manual:force}, {frameId:0});
      if (!data?.slug) return;
      study.update(data);
      manual.hidden = data.auto;
      const signature = JSON.stringify([data.slug, data.page?.statement, data.auto]);
      const explainSelection = () => {
        if (data.selectionRequest?.slug === data.slug) {
          study.explainSelection(data.selectionRequest).catch(error => { source.textContent = error.message; });
        }
      };
      if (stateKey === signature) return explainSelection();
      stateKey = signature;
      autoRead = data.auto;
      clearTopic();
      result.replaceChildren();
      if (data.auto || data.page) {
        load(data.slug, data.page);
        if (data.auto && question && (modelConfig || lesson)) {
          mode = "read";
          demo.hidden = true;
          controls.hidden = false;
          if (!data.selectionRequest) void show();
        }
      }
      else {
        status.textContent = "自动读取已关闭";
        controls.hidden = demo.hidden = true;
        source.textContent = "";
      }
      explainSelection();
    }
    manual.onclick = () => refresh(true);
    await refresh();
    setInterval(() => { if (!document.hidden) refresh().catch(() => {}); }, 1000);
    return;
  }
  const [tab] = await chrome.tabs.query({ active:true, currentWindow:true });
  const url = tab?.url && new URL(tab.url);
  const slug = url && /^https:\/\/(www\.)?leetcode\.(cn|com)$/.test(url.origin) && url.pathname.match(/^\/problems\/([^/]+)/)?.[1];
  if (!slug) { status.textContent = "请打开力扣题目页"; return; }
  const [page] = await chrome.scripting.executeScript({target:{tabId:tab.id}, func:readPage});
  load(slug, page?.result);
}

start().catch(() => { status.textContent = "请刷新题目页后重试"; });
