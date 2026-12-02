# 力扣中文读题助手

首版是可本地加载的 Chrome Manifest V3 原型，包含两数之和、字母异位词分组和最长连续序列的离线讲解。

打开 chrome://extensions，启用开发者模式，加载本仓库的 extension 目录。打开力扣中国站的一道受支持题目，点击扩展图标。三个入口分别讲题意、给一个方向和拆解实现步骤。实现步骤下可展开方法卡，查看参数、返回值和最小示例。支持手动选择 Java、Python、JavaScript、TypeScript、C++ 和 Go。

检查 JavaScript 可以使用 node --check。手动验证时，覆盖支持题、不支持题、非力扣页、语言切换及方法卡展开。卸载扩展即可移除原型。

## 在线讲解

点扩展里的「模型设置」，选择 OpenAI、Claude、Gemini、DeepSeek 或 OpenRouter，填写 API Key 后保存。高级设置可选择或填写模型。自定义 OpenAI 兼容接口需要 HTTPS Base URL 和模型 ID。并非所有模型列表中的模型都支持聊天。模型列表不可用时可以手填。

Chrome 会按需请求 API 域名权限。扩展将 Key 保存在本地，并在你点击讲解入口时直连所选服务商，只发送题面、讲解层级和语言。清除配置可回到离线模式。已有三道题在模型请求失败时也会显示离线讲解。
