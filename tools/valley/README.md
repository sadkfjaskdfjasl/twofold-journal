# 双人山谷

在手帐的农场内加载 Harness Hollow 自托管版本。上游为 https://github.com/KrasimirKralev/harvest-hollow ，固定提交 9b23e1a1fe2b19e117a3005efce21417052ded97。保留上游 MIT 许可及模型、音乐与字体说明。服务端使用同一提交的 Engine、Together 和规则模块，按需运行。

执行 node tools/valley/build.cjs 后执行 npm run build。默认从工作区 work/harvest-hollow 读取源码，或由 HOLLOW_DIR 指定。浏览器与手帐使用同一登录状态。服务端根据登录身份分配席位，校验操作和版本。手帐内的两人农场直接打开山谷。旧农场存档独立保留。游戏无需额外账号或独立服务器。AI 模组生成服务没有接入。
