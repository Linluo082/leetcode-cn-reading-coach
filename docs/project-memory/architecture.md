# 架构

Chrome MV3 工具栏弹窗使用 activeTab 和 scripting 检查当前题页及可识别的语言选择。题目以 URL slug 查找离线内容，语言和知识点决定方法卡。讲解与方法卡以纯文本 DOM 渲染。扩展不依赖外部服务。

在线模式通过 provider.js 选择适配协议。题面由弹窗注入的读取函数提取。API 地址权限按需申请，凭据存储在 chrome.storage.local，渲染使用 textContent。仅接受 HTTPS，拒绝重定向；线上失败时有样例的题可回退到离线。

- 题目路径注入 dock.js 和共用的 page-reader.js。浮窗使用闭合 Shadow DOM 与扩展来源 iframe，iframe 通过当前标签页消息和实例令牌读取题面。模型配置与请求在扩展页处理。工具栏入口继续使用 activeTab。

页内 editor-bridge.js 从 Monaco 实例或文本框按需读取选区与完整文档。dock 向带实例令牌的扩展框架返回当前题的内容。study.js 在扩展页管理复习记录，按 slug 保存队列项及笔记，快照使用独立 UUID 键。模型请求沿用 provider.js。
