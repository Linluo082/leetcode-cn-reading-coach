import { resolveConfig } from "./provider.js";

const form = document.querySelector("form");
const fields = form.elements;
const status = document.querySelector("#settings-status");
let { modelConfig } = await chrome.storage.local.get("modelConfig");
if (modelConfig) {
  fields.provider.value = modelConfig.provider;
  fields.key.placeholder = "已保存，留空保留";
  fields.model.value = modelConfig.override || "";
  if (modelConfig.provider === "custom") fields.address.value = modelConfig.base;
}
function sync() {
  const custom = fields.provider.value === "custom";
  document.querySelector("#address-row").hidden = !custom;
  if (custom) document.querySelector("details").open = true;
}
fields.provider.addEventListener("change", sync);
sync();
form.addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const key = fields.key.value || (modelConfig?.provider === fields.provider.value ? modelConfig.key : "");
    const config = resolveConfig(fields.provider.value, key, fields.model.value, fields.address.value);
    const origin = new URL(config.base).origin + "/*";
    if (!await chrome.permissions.request({ origins: [origin] })) throw Error("未授予 API 地址访问权限。");
    modelConfig = { ...config, override: fields.model.value.trim() };
    await chrome.storage.local.set({ modelConfig });
    fields.key.value = "";
    fields.key.placeholder = "已保存";
    status.textContent = "已保存。回到题页重新打开助手。";
  } catch (error) { status.textContent = error.message; }
});
document.querySelector("#clear").addEventListener("click", async () => {
  await chrome.storage.local.remove("modelConfig");
  location.reload();
});

document.querySelector("#load-models").addEventListener("click", async () => {
  const provider = fields.provider.value;
  try {
    if (provider === "custom" && !fields.model.value.trim() && !modelConfig?.model) {
      throw Error("请先填写自定义接口的模型 ID，或直接保存手填的模型。");
    }
    const key = fields.key.value || (modelConfig?.provider === provider ? modelConfig.key : "");
    const config = resolveConfig(provider, key, fields.model.value || (provider === "custom" ? modelConfig?.model || "" : ""), fields.address.value);
    if (!await chrome.permissions.request({ origins: [new URL(config.base).origin + "/*"] })) throw Error("未授予 API 地址访问权限。");
    const headers = provider === "anthropic" ? {
      "x-api-key": config.key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    } : { Authorization: "Bearer " + config.key };
    const response = await fetch(config.base + "/models", { headers, signal: AbortSignal.timeout(12000), redirect: "error", credentials: "omit" });
    if (!response.ok) throw Error("无法获取模型列表。可以使用预设或手填模型 ID。");
    const { data } = await response.json();
    const models = Array.isArray(data) ? data.filter(item => typeof item?.id === "string") : [];
    if (!models.length) throw Error("服务商没有返回模型列表。");
    if (fields.provider.value !== provider) return;
    const select = document.querySelector("#model-list");
    select.replaceChildren(new Option("选择模型", ""), ...models.map(item => new Option(item.id, item.id)));
    select.hidden = false;
    status.textContent = "已加载模型，选择后保存。";
  } catch (error) { status.textContent = error.message; }
});
document.querySelector("#model-list").addEventListener("change", event => {
  if (event.target.value) fields.model.value = event.target.value;
});
fields.provider.addEventListener("change", () => {
  fields.model.value = modelConfig?.provider === fields.provider.value ? modelConfig.override || "" : "";
  document.querySelector("#model-list").hidden = true;
});
