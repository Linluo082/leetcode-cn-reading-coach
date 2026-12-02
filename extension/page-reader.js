function coachSiteLanguage(origin) {
  return /^https:\/\/(www\.)?leetcode\.com$/.test(origin) ? "en" : "zh";
}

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
function editorContent(kind) {
  let data = {};
  const receive = event => {
    try { data = JSON.parse(event.detail); } catch { /* Page editor unavailable. */ }
  };
  document.addEventListener("reading-coach-editor-result", receive);
  document.dispatchEvent(new CustomEvent("reading-coach-editor", {detail:kind}));
  document.removeEventListener("reading-coach-editor-result", receive);
  return {code: typeof data?.code === "string" ? data.code : "", language: typeof data?.language === "string" ? data.language : ""};
}

function trackFailedSubmissions(getSlug) {
  const selector = '[data-e2e-locator="submission-result"], [data-testid="submission-result"], [data-cy="submission-result"]';
  const failure = /^(Wrong Answer|Time Limit Exceeded|Memory Limit Exceeded|Runtime Error|Compile Error|Output Limit Exceeded|答案错误|解答错误|超出时间限制|超出内存限制|执行出错|运行错误|编译出错|输出超限)$/i;
  let lastNode, lastText, lastSlug;
  function resultNode() {
    const marked = document.querySelector(selector);
    if (marked) return marked;
    if (!/^\/problems\/[^/]+\/submissions\/\d+\/?$/.test(location.pathname)) return null;
    return [...document.querySelectorAll("main [data-layout-path] h3")].find(heading =>
      heading.firstChild?.nodeType === Node.TEXT_NODE &&
      failure.test(heading.firstChild.textContent.trim())
    );
  }
  function check() {
    const node = resultNode();
    const text = node?.firstChild?.nodeType === Node.TEXT_NODE
      ? node.firstChild.textContent.trim() : node?.textContent.trim();
    const slug = getSlug();
    if (node === lastNode && text === lastText && slug === lastSlug) return;
    lastSlug = slug;
    lastNode = node;
    lastText = text;
    if (slug && failure.test(text)) chrome.storage.local.set({
      ["review.queue." + slug]: {slug, origin:location.origin, title:document.title}
    }).catch(console.error);
  }
  new MutationObserver(check).observe(document.body, {childList:true, characterData:true, subtree:true});
  check();
}
