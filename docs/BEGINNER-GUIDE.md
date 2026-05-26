# AI Worktree Control Tower 小白使用文档 / Beginner Guide

## 中文

### 适合谁

如果你经常让 Codex、Claude Code、Gemini CLI 或其他 AI 工具同时改几个功能，电脑里会出现很多 worktree、临时项目、preview 端口和环境变量备注。这个网页用来先做“收拢前检查”，不负责自动删除。

### 最简单用法

1. 打开 GitHub Pages 网页。
2. 点击“载入样例塔台”。
3. 看右侧“跑道队列”，红色或黄色的就是优先处理对象。
4. 看“收拢检查单”，按顺序处理端口冲突、旧分支、大目录和缺少环境说明的项目。
5. 点击“导出 ZIP 计划”，得到 Markdown、CSV、JSON 三个文件。

### 导入自己的数据

准备 CSV 文件，第一行写字段名：

```csv
name,branch,path,owner,agent,status,sizeGb,port,lastTouched,env,changedFiles,riskNotes
Payment refactor,feat/payments,C:\repo\payments-wt,Luo,Codex,active,3.4,5173,2026-05-26,OPENAI_API_KEY,12,port shared with app
Old scraper,exp/scraper,D:\scratch\scraper,Research,Gemini CLI,stale,8.9,5173,2026-05-11,,40,old experiment
```

然后点击“导入 CSV/JSON”选择文件。

### 重要安全说明

- 这个网页不会扫描你的 C 盘。
- 这个网页不会删除任何文件。
- 这个网页不会连接 GitHub 或 Git。
- 它只分析你导入或手动录入的数据。

## English

### Who It Is For

Use this when AI coding tools create many parallel worktrees, temporary project folders, preview ports, and environment notes. It is a pre-cleanup audit tool, not an automatic deleter.

### Fastest Workflow

1. Open the GitHub Pages site.
2. Click "Load sample tower".
3. Review the runway queue. Red and yellow rows should be handled first.
4. Follow the consolidation checklist.
5. Export the ZIP plan for Markdown, CSV, and JSON records.

### Import Your Own Data

Use a CSV with these columns:

```csv
name,branch,path,owner,agent,status,sizeGb,port,lastTouched,env,changedFiles,riskNotes
Payment refactor,feat/payments,C:\repo\payments-wt,Luo,Codex,active,3.4,5173,2026-05-26,OPENAI_API_KEY,12,port shared with app
Old scraper,exp/scraper,D:\scratch\scraper,Research,Gemini CLI,stale,8.9,5173,2026-05-11,,40,old experiment
```

### Safety Notes

- It does not scan your C drive.
- It does not delete files.
- It does not connect to GitHub or Git.
- It only analyzes imported or manually entered data.
