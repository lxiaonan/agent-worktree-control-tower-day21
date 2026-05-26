import './style.css'
import * as THREE from 'three'
import Papa from 'papaparse'
import { zipSync, strToU8 } from 'fflate'

type Lang = 'zh' | 'en'
type Status = 'active' | 'paused' | 'merge-ready' | 'stale'
type Risk = 'low' | 'medium' | 'high'

type Worktree = {
  id: string
  name: string
  branch: string
  path: string
  owner: string
  agent: string
  status: Status
  sizeGb: number
  port: number
  lastTouched: string
  env: string
  changedFiles: number
  riskNotes: string
}

type Analysis = {
  totalSize: number
  conflicts: Array<{ kind: string; value: string; ids: string[] }>
  stale: Worktree[]
  large: Worktree[]
  missingEnv: Worktree[]
  mergeReady: Worktree[]
  riskById: Record<string, Risk>
}

const STORAGE_KEY = 'agent-worktree-control-tower-day21'

const text = {
  zh: {
    title: 'AI Worktree Control Tower',
    eyebrow: 'Day21 / 本地优先 / 多 Agent 工作区塔台',
    subtitle:
      '导入或录入多个 AI coding worktree，找出端口冲突、重复环境、磁盘膨胀、长时间未动分支，并导出可执行的收拢计划。',
    loadSample: '载入样例塔台',
    import: '导入 CSV/JSON',
    export: '导出 ZIP 计划',
    clear: '清空',
    add: '新增航班',
    lang: 'English',
    runway: '跑道队列',
    radar: '三维冲突雷达',
    checklist: '收拢检查单',
    editor: '工作区录入',
    total: '总占用',
    conflicts: '冲突',
    stale: '停滞',
    ready: '可合并',
    noConflict: '当前没有端口或环境冲突。',
    implemented:
      '真实实现：本地导入 CSV/JSON、风险检测、localStorage 持久化、three.js 雷达、Markdown/CSV/JSON ZIP 导出。不连接 Git，不删除文件。',
  },
  en: {
    title: 'AI Worktree Control Tower',
    eyebrow: 'Day21 / local-first / multi-agent worktree tower',
    subtitle:
      'Import or log AI coding worktrees, detect port conflicts, duplicate environments, disk bloat, stale branches, and export an executable consolidation plan.',
    loadSample: 'Load sample tower',
    import: 'Import CSV/JSON',
    export: 'Export ZIP plan',
    clear: 'Clear',
    add: 'Add runway item',
    lang: '中文',
    runway: 'Runway Queue',
    radar: '3D Conflict Radar',
    checklist: 'Consolidation Checklist',
    editor: 'Worktree Intake',
    total: 'Total Size',
    conflicts: 'Conflicts',
    stale: 'Stale',
    ready: 'Merge Ready',
    noConflict: 'No port or environment conflicts right now.',
    implemented:
      'Implemented today: local CSV/JSON import, risk detection, localStorage persistence, three.js radar, Markdown/CSV/JSON ZIP export. It does not connect to Git or delete files.',
  },
} satisfies Record<Lang, Record<string, string>>

const sampleWorktrees: Worktree[] = [
  {
    id: 'wt-001',
    name: 'Codex billing refactor',
    branch: 'feat/billing-ledger',
    path: 'C:\\Users\\luoyn\\Desktop\\aiproject\\billing-agent-wt',
    owner: 'Luo',
    agent: 'Codex',
    status: 'active',
    sizeGb: 4.8,
    port: 5173,
    lastTouched: '2026-05-26',
    env: 'OPENAI_API_KEY, GITHUB_TOKEN',
    changedFiles: 18,
    riskNotes: 'Shares Vite port with another preview.',
  },
  {
    id: 'wt-002',
    name: 'Claude UI polish pass',
    branch: 'design/tower-ui',
    path: 'C:\\Users\\luoyn\\Desktop\\aiproject\\tower-ui-claude',
    owner: 'Design',
    agent: 'Claude Code',
    status: 'merge-ready',
    sizeGb: 2.1,
    port: 4321,
    lastTouched: '2026-05-25',
    env: 'GITHUB_TOKEN',
    changedFiles: 7,
    riskNotes: 'Ready after screenshot check.',
  },
  {
    id: 'wt-003',
    name: 'Gemini scraper experiment',
    branch: 'exp/scraper-probe',
    path: 'D:\\scratch\\agent-scraper-probe',
    owner: 'Research',
    agent: 'Gemini CLI',
    status: 'stale',
    sizeGb: 9.4,
    port: 5173,
    lastTouched: '2026-05-12',
    env: '',
    changedFiles: 42,
    riskNotes: 'Old experiment, missing env notes, large node_modules.',
  },
  {
    id: 'wt-004',
    name: 'Trellis docs migration',
    branch: 'docs/trellis-cleanup',
    path: 'C:\\Users\\luoyn\\Desktop\\aiproject\\trellis-docs-wt',
    owner: 'Docs',
    agent: 'Trellis',
    status: 'paused',
    sizeGb: 1.2,
    port: 7001,
    lastTouched: '2026-05-22',
    env: 'DOCS_PREVIEW_TOKEN',
    changedFiles: 4,
    riskNotes: 'Paused intentionally; keep for next doc pass.',
  },
]

let lang: Lang = 'zh'
let worktrees = loadState()
let sceneReady = false
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let radarNodes: THREE.Mesh[] = []
let animationFrameId = 0

function loadState(): Worktree[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as Worktree[]
    return parsed.map(normalizeWorktree).filter(Boolean) as Worktree[]
  } catch {
    return []
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(worktrees))
}

function normalizeWorktree(input: Partial<Worktree>): Worktree | null {
  if (!input.name && !input.path) return null
  return {
    id: String(input.id || crypto.randomUUID()),
    name: String(input.name || 'Untitled worktree'),
    branch: String(input.branch || 'unknown'),
    path: String(input.path || ''),
    owner: String(input.owner || 'unassigned'),
    agent: String(input.agent || 'unknown'),
    status: (['active', 'paused', 'merge-ready', 'stale'].includes(String(input.status))
      ? input.status
      : 'active') as Status,
    sizeGb: Number(input.sizeGb || 0),
    port: Number(input.port || 0),
    lastTouched: String(input.lastTouched || new Date().toISOString().slice(0, 10)),
    env: String(input.env || ''),
    changedFiles: Number(input.changedFiles || 0),
    riskNotes: String(input.riskNotes || ''),
  }
}

function analyze(rows: Worktree[]): Analysis {
  const conflicts: Analysis['conflicts'] = []
  const byPort = groupBy(rows.filter((row) => row.port > 0), (row) => String(row.port))
  const byEnv = groupBy(rows.filter((row) => row.env.trim()), (row) => row.env.trim())

  Object.entries(byPort).forEach(([port, items]) => {
    if (items.length > 1) conflicts.push({ kind: 'port', value: port, ids: items.map((item) => item.id) })
  })
  Object.entries(byEnv).forEach(([env, items]) => {
    if (items.length > 1) conflicts.push({ kind: 'env', value: env, ids: items.map((item) => item.id) })
  })

  const today = new Date('2026-05-26T12:00:00+08:00')
  const stale = rows.filter((row) => daysSince(row.lastTouched, today) >= 7 || row.status === 'stale')
  const large = rows.filter((row) => row.sizeGb >= 5)
  const missingEnv = rows.filter((row) => !row.env.trim())
  const mergeReady = rows.filter((row) => row.status === 'merge-ready')

  const riskById: Record<string, Risk> = {}
  rows.forEach((row) => {
    const hasConflict = conflicts.some((conflict) => conflict.ids.includes(row.id))
    const rowStale = stale.some((item) => item.id === row.id)
    const rowLarge = large.some((item) => item.id === row.id)
    const envMissing = missingEnv.some((item) => item.id === row.id)
    riskById[row.id] = hasConflict || (rowLarge && rowStale) ? 'high' : rowLarge || rowStale || envMissing ? 'medium' : 'low'
  })

  return {
    totalSize: rows.reduce((sum, row) => sum + row.sizeGb, 0),
    conflicts,
    stale,
    large,
    missingEnv,
    mergeReady,
    riskById,
  }
}

function groupBy<T>(rows: T[], getKey: (row: T) => string): Record<string, T[]> {
  return rows.reduce<Record<string, T[]>>((acc, row) => {
    const key = getKey(row)
    acc[key] = acc[key] || []
    acc[key].push(row)
    return acc
  }, {})
}

function daysSince(value: string, today: Date) {
  const date = new Date(`${value}T00:00:00+08:00`)
  if (Number.isNaN(date.getTime())) return 999
  return Math.floor((today.getTime() - date.getTime()) / 86_400_000)
}

function riskLabel(risk: Risk) {
  if (lang === 'zh') return risk === 'high' ? '高风险' : risk === 'medium' ? '中风险' : '低风险'
  return risk === 'high' ? 'High' : risk === 'medium' ? 'Medium' : 'Low'
}

function render() {
  const t = text[lang]
  const analysis = analyze(worktrees)
  document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
    <main class="shell">
      <section class="hero-panel">
        <div class="hero-copy">
          <p class="eyebrow">${t.eyebrow}</p>
          <h1>${t.title}</h1>
          <p class="subtitle">${t.subtitle}</p>
          <p class="truth">${t.implemented}</p>
          <div class="actions">
            <button id="loadSample" type="button">${t.loadSample}</button>
            <label class="file-button">
              ${t.import}
              <input id="fileInput" type="file" accept=".csv,.json,application/json,text/csv" />
            </label>
            <button id="exportPlan" type="button">${t.export}</button>
            <button id="clearAll" class="ghost" type="button">${t.clear}</button>
            <button id="toggleLang" class="ghost" type="button">${t.lang}</button>
          </div>
        </div>
        <div class="meter-strip" aria-label="summary">
          ${metric(t.total, `${analysis.totalSize.toFixed(1)} GB`)}
          ${metric(t.conflicts, String(analysis.conflicts.length))}
          ${metric(t.stale, String(analysis.stale.length))}
          ${metric(t.ready, String(analysis.mergeReady.length))}
        </div>
      </section>

      <section class="tower-grid">
        <section class="radar-pane" aria-labelledby="radarTitle">
          <div class="section-heading">
            <p>01</p>
            <h2 id="radarTitle">${t.radar}</h2>
          </div>
          <div id="radarCanvas" class="radar-canvas"></div>
          <div class="radar-legend">
            <span><i class="dot high"></i>${riskLabel('high')}</span>
            <span><i class="dot medium"></i>${riskLabel('medium')}</span>
            <span><i class="dot low"></i>${riskLabel('low')}</span>
          </div>
        </section>

        <section class="runway-pane" aria-labelledby="runwayTitle">
          <div class="section-heading">
            <p>02</p>
            <h2 id="runwayTitle">${t.runway}</h2>
          </div>
          <div class="runway-list">
            ${
              worktrees.length
                ? worktrees.map((row) => runwayRow(row, analysis.riskById[row.id])).join('')
                : `<div class="empty">${lang === 'zh' ? '先载入样例或导入 CSV/JSON。' : 'Load the sample or import CSV/JSON first.'}</div>`
            }
          </div>
        </section>

        <section class="checklist-pane" aria-labelledby="checkTitle">
          <div class="section-heading">
            <p>03</p>
            <h2 id="checkTitle">${t.checklist}</h2>
          </div>
          ${checklist(analysis)}
        </section>

        <section class="editor-pane" aria-labelledby="editorTitle">
          <div class="section-heading">
            <p>04</p>
            <h2 id="editorTitle">${t.editor}</h2>
          </div>
          <form id="worktreeForm" class="intake-form">
            <input name="name" placeholder="${lang === 'zh' ? '任务名，例如 payment refactor' : 'Task name, e.g. payment refactor'}" required />
            <input name="branch" placeholder="${lang === 'zh' ? '分支名' : 'Branch'}" required />
            <input name="path" placeholder="${lang === 'zh' ? '本地路径' : 'Local path'}" required />
            <input name="agent" placeholder="${lang === 'zh' ? 'Agent，例如 Codex' : 'Agent, e.g. Codex'}" />
            <input name="owner" placeholder="${lang === 'zh' ? '负责人' : 'Owner'}" />
            <input name="sizeGb" type="number" step="0.1" min="0" placeholder="GB" />
            <input name="port" type="number" min="0" placeholder="Port" />
            <input name="lastTouched" type="date" value="2026-05-26" />
            <select name="status">
              <option value="active">active</option>
              <option value="paused">paused</option>
              <option value="merge-ready">merge-ready</option>
              <option value="stale">stale</option>
            </select>
            <textarea name="env" placeholder="${lang === 'zh' ? '环境变量备注' : 'Environment notes'}"></textarea>
            <textarea name="riskNotes" placeholder="${lang === 'zh' ? '风险备注' : 'Risk notes'}"></textarea>
            <button type="submit">${t.add}</button>
          </form>
        </section>
      </section>
    </main>
  `
  bindEvents()
  initRadar(analysis)
}

function metric(label: string, value: string) {
  return `<article><span>${label}</span><strong>${value}</strong></article>`
}

function runwayRow(row: Worktree, risk: Risk) {
  return `
    <article class="runway-row ${risk}">
      <button class="remove" data-id="${row.id}" aria-label="remove ${row.name}">×</button>
      <div class="runway-code">${row.port || 'no-port'}</div>
      <div class="runway-main">
        <strong>${escapeHtml(row.name)}</strong>
        <span>${escapeHtml(row.branch)} · ${escapeHtml(row.agent)} · ${escapeHtml(row.owner)}</span>
        <small title="${escapeHtml(row.path)}">${escapeHtml(row.path)}</small>
      </div>
      <div class="runway-meta">
        <b>${row.sizeGb.toFixed(1)} GB</b>
        <span>${row.status}</span>
        <em>${riskLabel(risk)}</em>
      </div>
    </article>
  `
}

function checklist(analysis: Analysis) {
  const items = [
    ...analysis.conflicts.map((item) => ({
      level: 'high',
      text:
        lang === 'zh'
          ? `处理 ${item.kind === 'port' ? '端口' : '环境'} 冲突：${item.value}`
          : `Resolve ${item.kind} conflict: ${item.value}`,
    })),
    ...analysis.large.map((item) => ({
      level: 'medium',
      text: lang === 'zh' ? `检查大目录：${item.name} (${item.sizeGb.toFixed(1)} GB)` : `Review large worktree: ${item.name} (${item.sizeGb.toFixed(1)} GB)`,
    })),
    ...analysis.stale.map((item) => ({
      level: 'medium',
      text: lang === 'zh' ? `确认停滞分支是否保留：${item.branch}` : `Confirm stale branch retention: ${item.branch}`,
    })),
    ...analysis.missingEnv.map((item) => ({
      level: 'medium',
      text: lang === 'zh' ? `补充环境说明：${item.name}` : `Document missing env notes: ${item.name}`,
    })),
    ...analysis.mergeReady.map((item) => ({
      level: 'low',
      text: lang === 'zh' ? `安排合并顺序：${item.branch}` : `Schedule merge order: ${item.branch}`,
    })),
  ]
  if (!items.length) return `<div class="empty">${text[lang].noConflict}</div>`
  return `<ol class="checklist">${items.map((item) => `<li class="${item.level}"><span></span>${escapeHtml(item.text)}</li>`).join('')}</ol>`
}

function bindEvents() {
  document.querySelector('#loadSample')?.addEventListener('click', () => {
    worktrees = [...sampleWorktrees]
    saveState()
    render()
  })
  document.querySelector('#clearAll')?.addEventListener('click', () => {
    worktrees = []
    saveState()
    render()
  })
  document.querySelector('#toggleLang')?.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh'
    render()
  })
  document.querySelector('#exportPlan')?.addEventListener('click', exportPlan)
  document.querySelector('#fileInput')?.addEventListener('change', importFile)
  document.querySelectorAll<HTMLButtonElement>('.remove').forEach((button) => {
    button.addEventListener('click', () => {
      worktrees = worktrees.filter((row) => row.id !== button.dataset.id)
      saveState()
      render()
    })
  })
  const formElement = document.querySelector<HTMLFormElement>('#worktreeForm')
  formElement?.addEventListener('submit', (event) => {
    event.preventDefault()
    const form = new FormData(formElement)
    const row = normalizeWorktree({
      name: String(form.get('name') || ''),
      branch: String(form.get('branch') || ''),
      path: String(form.get('path') || ''),
      agent: String(form.get('agent') || ''),
      owner: String(form.get('owner') || ''),
      sizeGb: Number(form.get('sizeGb') || 0),
      port: Number(form.get('port') || 0),
      lastTouched: String(form.get('lastTouched') || '2026-05-26'),
      status: String(form.get('status') || 'active') as Status,
      env: String(form.get('env') || ''),
      riskNotes: String(form.get('riskNotes') || ''),
    })
    if (!row) return
    worktrees = [row, ...worktrees]
    saveState()
    render()
  })
}

async function importFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const content = await file.text()
  const rows =
    file.name.endsWith('.json')
      ? (JSON.parse(content) as Partial<Worktree>[])
      : Papa.parse<Partial<Worktree>>(content, { header: true, skipEmptyLines: true }).data
  worktrees = rows.map(normalizeWorktree).filter(Boolean) as Worktree[]
  saveState()
  render()
}

function exportPlan() {
  const analysis = analyze(worktrees)
  const markdown = [
    '# AI Worktree Control Tower Plan',
    '',
    `Generated: 2026-05-26`,
    `Total size: ${analysis.totalSize.toFixed(1)} GB`,
    `Conflicts: ${analysis.conflicts.length}`,
    '',
    '## Checklist',
    checklistPlain(analysis),
    '',
    '## Worktrees',
    ...worktrees.map((row) => `- ${row.name} | ${row.branch} | ${row.sizeGb} GB | port ${row.port || 'none'} | ${analysis.riskById[row.id]}`),
  ].join('\n')
  const csv = Papa.unparse(worktrees)
  const json = JSON.stringify({ worktrees, analysis }, null, 2)
  const zip = zipSync({
    'worktree-control-plan.md': strToU8(markdown),
    'worktrees.csv': strToU8(csv),
    'analysis.json': strToU8(json),
  })
  const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'ai-worktree-control-plan.zip'
  link.click()
  URL.revokeObjectURL(url)
}

function checklistPlain(analysis: Analysis) {
  const html = checklist(analysis)
  const div = document.createElement('div')
  div.innerHTML = html
  return Array.from(div.querySelectorAll('li'))
    .map((li) => `- ${li.textContent?.trim()}`)
    .join('\n')
}

function initRadar(analysis: Analysis) {
  const container = document.querySelector<HTMLDivElement>('#radarCanvas')
  if (!container) return
  if (animationFrameId) cancelAnimationFrame(animationFrameId)
  renderer?.dispose()
  container.innerHTML = ''
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 1000)
  camera.position.set(0, 10, 20)
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(container.clientWidth, container.clientHeight)
  container.appendChild(renderer.domElement)

  const grid = new THREE.GridHelper(26, 13, 0x415a77, 0x1b263b)
  scene.add(grid)
  scene.add(new THREE.AmbientLight(0xffffff, 0.7))
  const light = new THREE.PointLight(0xffd166, 1.5)
  light.position.set(8, 12, 8)
  scene.add(light)
  radarNodes = []

  worktrees.forEach((row, index) => {
    const risk = analysis.riskById[row.id]
    const color = risk === 'high' ? 0xff4d6d : risk === 'medium' ? 0xffc857 : 0x69db7c
    const geometry = new THREE.SphereGeometry(Math.max(0.35, Math.min(1.8, row.sizeGb / 5)), 32, 16)
    const material = new THREE.MeshStandardMaterial({ color, metalness: 0.2, roughness: 0.35 })
    const mesh = new THREE.Mesh(geometry, material)
    const angle = (index / Math.max(worktrees.length, 1)) * Math.PI * 2
    const radius = 4 + (row.port % 7)
    mesh.position.set(Math.cos(angle) * radius, row.changedFiles / 12, Math.sin(angle) * radius)
    scene?.add(mesh)
    radarNodes.push(mesh)
  })

  if (!sceneReady) {
    sceneReady = true
    window.addEventListener('resize', resizeRadar)
  }
  animateRadar()
}

function resizeRadar() {
  const container = document.querySelector<HTMLDivElement>('#radarCanvas')
  if (!container || !renderer || !camera) return
  camera.aspect = container.clientWidth / container.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(container.clientWidth, container.clientHeight)
}

function animateRadar() {
  if (!renderer || !scene || !camera) return
  radarNodes.forEach((node, index) => {
    node.rotation.y += 0.008 + index * 0.001
  })
  scene.rotation.y += 0.002
  renderer.render(scene, camera)
  animationFrameId = requestAnimationFrame(animateRadar)
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

render()
