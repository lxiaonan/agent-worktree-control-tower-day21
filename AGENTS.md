# Agents Guide

## Purpose

AI Worktree Control Tower is a local-first browser app for planning cleanup and consolidation of multiple AI coding worktrees. The shipped app must remain honest: it analyzes imported/manual data only and must not claim to scan disks, delete files, or merge branches.

## File Map

- `src/main.ts`: application state, import/export logic, risk analysis, three.js radar.
- `src/style.css`: visual system and responsive layout.
- `README.md`: bilingual product documentation and same-day research notes.
- `docs/BEGINNER-GUIDE.md`: beginner usage guide in Chinese and English.
- `docs/screenshot.png`: generated preview screenshot.
- `docs/demo.gif`: generated demo animation.
- `.github/workflows/pages.yml`: GitHub Pages deployment.

## Guardrails

- Do not add destructive cleanup actions unless they are dry-run by default and heavily allowlisted.
- Do not claim Git integration unless the app actually reads real Git data.
- Keep the layout task-shaped. Avoid turning the interface into a generic card dashboard.
- Keep long Windows paths stable with ellipsis and tooltips.
- Preserve the bilingual UI toggle.

## Next-Step Ideas

- Add a PowerShell scanner that exports worktree CSV/JSON without deleting anything.
- Add branch age detection from `git worktree list --porcelain`.
- Add port probing using a local helper script.
- Add merge order dependency scoring.
