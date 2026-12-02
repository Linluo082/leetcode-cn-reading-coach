# 架构

Chrome MV3 工具栏弹窗使用 activeTab 和 scripting 检查当前题页及可识别的语言选择。题目以 URL slug 查找离线内容，语言和知识点决定方法卡。讲解与方法卡以纯文本 DOM 渲染。扩展不依赖外部服务。
