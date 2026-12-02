// Monaco keeps selections and the complete document in its page-world model.
document.addEventListener("reading-coach-editor", event => {
  const kind = event.detail;
  if (!["selection", "snapshot"].includes(kind)) return;
  const area = document.querySelector('[data-track-load="code_editor"]') || document.querySelector(".monaco-editor");
  const editors = window.monaco?.editor?.getEditors?.() || [];
  const editor = editors.find(e => area?.contains(e.getDomNode()) && e.getDomNode()?.getClientRects().length);
  const model = editor?.getModel();
  let code = "", language = "";
  if (model) {
    const range = editor.getSelection();
    code = kind === "snapshot" ? model.getValue() : range ? model.getValueInRange(range) : "";
    language = model.getLanguageId();
  } else if (area) {
    const field = area.matches("textarea") ? area : area.querySelector("textarea");
    if (field && !field.closest(".monaco-editor")) {
      code = kind === "snapshot" ? field.value : field.value.slice(field.selectionStart, field.selectionEnd);
    } else if (kind === "selection") {
      const selection = getSelection();
      if (area.contains(selection.anchorNode) && area.contains(selection.focusNode)) code = selection.toString();
    }
  }
  document.dispatchEvent(new CustomEvent("reading-coach-editor-result", {detail: JSON.stringify({code,language})}));
});
