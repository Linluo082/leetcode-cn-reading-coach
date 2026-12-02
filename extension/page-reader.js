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
