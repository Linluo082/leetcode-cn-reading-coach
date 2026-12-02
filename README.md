# 力扣中文读题助手

首版是可本地加载的 Chrome Manifest V3 原型，包含两数之和、字母异位词分组和最长连续序列的离线讲解。

打开 chrome://extensions，启用开发者模式，加载本仓库的 extension 目录。打开力扣中国站的一道受支持题目，点击扩展图标。三个入口分别讲题意、给一个方向和拆解实现步骤。实现步骤下可展开方法卡，查看参数、返回值和最小示例。支持手动选择 Java、Python、JavaScript、TypeScript、C++ 和 Go。

检查 JavaScript 可以使用 node --check。手动验证时，覆盖支持题、不支持题、非力扣页、语言切换及方法卡展开。卸载扩展即可移除原型。
