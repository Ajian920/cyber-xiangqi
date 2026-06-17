# 🎮 赛博棋局 CYBER XIANGQI

> **2077年，棋盘化为数据战场，棋子化身赛博战士。**

一款赛博朋克风格的中国象棋游戏，纯前端实现，零依赖，支持单机AI对弈和局域网联机对战。

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white)

---

## ✨ 特性一览

| 功能 | 说明 |
|------|------|
| 🎨 赛博朋克UI | 霓虹光效、故障文字、粒子系统、扫描线特效 |
| 🔊 电子音效 | Web Audio API 合成，走棋/吃子/将军/胜负各不同 |
| 🤖 AI对弈 | Alpha-Beta搜索 + 杀手启发 + 历史启发 + Quiescence搜索 |
| 🎚️ 4档难度 | 新手 / 棋手 / 大师 / 宗师 |
| ↩️ 悔棋 | 单机一键双步撤销，联机需对手同意 |
| 💡 走棋提示 | AI辅助分析最优着法 |
| 🔄 棋盘翻转 | 支持180度翻转视角 |
| 🌐 局域网联机 | WebSocket 实时对战 |
| 📱 响应式 | 适配桌面和移动端 |
| 📋 走棋记录 | 实时显示走棋历史 |

---

## 🚀 快速开始

### 单机模式（直接打开）

用浏览器打开 `index.html` 即可开始：

```bash
# 方式一：直接双击 index.html

# 方式二：用本地服务器
npx serve .
# 或
python -m http.server 3000
```

### 局域网联机

**1. 启动服务器：**

```bash
cd server
npm install
node server.js
```

**2. 服务器启动后会显示局域网IP地址**

**3. 两位玩家分别用浏览器打开 `index.html`**

**4. 一方选「创建房间」，另一方选「加入房间」输入服务器地址**

例如：`ws://192.168.1.100:8765`

---

## 📁 项目结构

```
cyber-chess/
├── index.html          # 主页面
├── style.css           # 赛博朋克主题样式
├── engine.js           # 象棋规则引擎（完整走法/将军/困毙判定）
├── ai.js               # AI对弈引擎（Alpha-Beta + 评估函数）
├── audio.js            # 音效系统（Web Audio API 合成）
├── renderer.js         # Canvas 渲染器（棋盘/棋子/粒子特效）
├── network.js          # 网络联机模块（WebSocket）
├── main.js             # 主控制器（游戏逻辑/UI交互）
├── server/
│   ├── server.js       # 局域网联机服务器
│   └── package.json    # 服务器依赖
├── README.md
├── LICENSE
└── .gitignore
```

---

## 🎯 操作说明

| 操作 | 说明 |
|------|------|
| 点击棋子 | 选中棋子，显示合法走位 |
| 点击绿点 | 移动棋子到该位置 |
| 点击红圈 | 吃掉敌方棋子 |
| 悔棋按钮 | 撤销上一步（AI模式撤销两步） |
| 提示按钮 | AI推荐最优着法 |
| 翻转按钮 | 180度旋转棋盘视角 |
| 重开按钮 | 重新开始当前对局 |
| 音效按钮 | 开关游戏音效 |

---

## 🧠 AI引擎说明

- **搜索算法**: Alpha-Beta 剪枝 + 迭代加深
- **走法排序**: MVV-LVA 吃子排序 + 杀手启发 + 历史启发表
- **静态评估**: 棋子基础分 + 位置分表（每个棋子独立分表）
- **消除水平线效应**: Quiescence 搜索（静默搜索）
- **难度控制**: 搜索深度 2-5 层

---

## 🛠️ 技术栈

- **前端**: 纯 HTML5 Canvas + CSS3 + Vanilla JavaScript
- **音效**: Web Audio API（零外部音频文件）
- **联机**: WebSocket（Node.js + ws 库）
- **无需构建工具**，无需 npm install（仅服务器需要）

---

## 📜 许可证

[MIT License](LICENSE) © [Ajian920](https://github.com/Ajian920)

---

## ⭐ 致谢

- 中国象棋传统规则
- 赛博朋克美学风格
- Web Audio API 合成音效方案

---

## 📝 制作日志

完整的开发过程记录见 → [DEVELOPMENT.md](DEVELOPMENT.md)
