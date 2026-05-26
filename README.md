# AI Worktree Control Tower

GitHub Pages: https://lxiaonan.github.io/agent-worktree-control-tower-day21/

![Screenshot](./docs/screenshot.png)

![Demo](./docs/demo.gif)

## 中文

### 这是什么

AI Worktree Control Tower 是一个本地优先的 AI 编码 worktree 管控台。它帮助你把多个 Codex、Claude Code、Gemini CLI、Trellis 等 Agent 生成的并行工作区放到同一个塔台里检查，找出端口冲突、环境变量遗漏、磁盘膨胀、长时间未动分支和可合并队列。

### 今天真正实现了什么

- CSV/JSON 导入 worktree 清单。
- 手动新增 worktree。
- 本地风险检测：端口冲突、环境重复、缺少环境说明、大目录、停滞分支、可合并分支。
- localStorage 本地持久化。
- three.js 三维冲突雷达，按风险和体积可视化节点。
- 导出 ZIP，包含 Markdown 计划、CSV 清单和 JSON 分析结果。
- 产品内中英文切换。

### 没有假装实现的内容

- 不连接你的 Git 仓库。
- 不自动删除文件。
- 不扫描真实磁盘。
- 不自动合并分支。

如果需要真实扫描，可以后续增加一个 PowerShell 或 Python 扫描器生成 CSV/JSON，再导入本网页。

### 创新点

它不是普通磁盘清理器，也不是任务看板，而是针对“多个 AI coding Agent 同时开 worktree 后失控”的塔台式审计工具。它把磁盘、端口、环境变量、分支状态和合并顺序放在一个工作流里。

### 同日灵感来源

- 2026-05-26 同日调研：[linux.do](https://linux.do/) 上 AI coding、Codex、worktree、模型和工具链讨论持续活跃，开发者确实在并行使用多个 Agent 和实验分支。
- 2026-05-26 同日调研：[linux.do worktree 磁盘讨论](https://linux.do/t/topic/1798683) 提到 worktree 场景会造成明显的磁盘占用和管理压力。
- 2026-05-26 同日调研：[掘金](https://juejin.cn/) 被作为默认来源检查，用于确认 AI 前端、Agent 工具链和工程效率内容仍是活跃方向。

### frontend-design 设计记录

- 目标用户：每天用多个 AI 编码工具开分支、开 preview、开实验目录的开发者。
- 情绪板关键词：机场塔台、战术雷达、深色工业界面、黄绿色告警灯、跑道队列。
- 布局策略：不是 hero + 卡片墙，而是塔台总览、雷达、跑道队列、检查单、录入表单的任务型布局。
- 字体：Georgia/Noto Serif SC 做大标题，Cascadia Code 做端口和指标。
- 色彩：深绿色黑底、金色主操作、红黄绿风险灯。
- 交互：样例载入、导入、录入、删除、语言切换、导出 ZIP、three.js 雷达旋转。

### 真实用户流程

1. 打开网页。
2. 点击“载入样例塔台”理解格式，或导入自己的 CSV/JSON。
3. 查看三维雷达和跑道队列，定位高风险 worktree。
4. 根据检查单处理端口、环境说明、大目录和停滞分支。
5. 导出 ZIP 计划，作为收拢前的行动清单。

### CSV 字段

支持字段：`name, branch, path, owner, agent, status, sizeGb, port, lastTouched, env, changedFiles, riskNotes`。

## English

### What It Is

AI Worktree Control Tower is a local-first control tower for AI coding worktrees. It helps developers inspect parallel workspaces created by Codex, Claude Code, Gemini CLI, Trellis, and similar tools, then detects port conflicts, missing environment notes, disk bloat, stale branches, and merge-ready queues.

### What Actually Works Today

- CSV/JSON worktree import.
- Manual worktree intake.
- Local risk detection for ports, env duplication, missing env notes, large folders, stale branches, and merge-ready branches.
- localStorage persistence.
- three.js conflict radar sized by folder weight and colored by risk.
- ZIP export with Markdown, CSV, and JSON.
- In-product Chinese/English toggle.

### Honest Limits

- It does not connect to your Git repositories.
- It does not delete files.
- It does not scan your real disk.
- It does not merge branches.

The intended fallback is import-based: use your own exported CSV/JSON, or add a future local scanner that produces the same format.

### Differentiator

This is not a disk cleaner or a generic task board. It is a tower-style audit workflow for the specific mess created by multi-agent AI coding: disk usage, ports, environment notes, branch state, and consolidation order in one place.

### Run Locally

```bash
npm install
npm run dev
npm run build
```

### Beginner Guide

See [docs/BEGINNER-GUIDE.md](./docs/BEGINNER-GUIDE.md).
