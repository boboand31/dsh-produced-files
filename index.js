/**
 * Host half of dsh-produced-files: one JSON route that scans stored Session
 * logs and reports every file DSH delivered, wrote, edited, or recorded as
 * changed, plus inferred output folders, merged by absolute path. A second
 * route reveals a listed output folder in the operating system's file manager.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export const name = 'dsh-produced-files'
export const inject = ['webServer', 'sessionPersistence']

const ROUTE = '/api/dsh-produced-files'
const REVEAL_ROUTE = '/api/dsh-produced-files/reveal'
const SOURCE_ORDER = ['delivered', 'write', 'edit', 'changed']
const STAT_CONCURRENCY = 16
const REQUEST_BODY_LIMIT = 16 * 1024
const DOCUMENT_EXTENSIONS = new Set([
  '.doc', '.docx', '.docm', '.dot', '.dotx',
  '.pdf',
  '.ppt', '.pptx', '.pptm', '.pps', '.ppsx',
  '.xls', '.xlsx', '.xlsm', '.xlsb',
])
const FOLDER_IGNORE_NAMES = new Set([
  'node_modules', 'dist', 'build', 'out', 'target', '__pycache__', 'venv', '.venv', '.git',
])
const USER_CONTAINER_NAMES = [
  'desktop', 'documents', 'downloads', 'pictures', 'music', 'videos', 'public', 'onedrive',
  '桌面', '文档', '下载', '图片', '音乐', '视频', '公共',
]

/** @type {Map<string, { revision: string, service: unknown, promise: Promise<any> }>} */
const sessionCache = new Map()
let collectInflight = null

function isAbsoluteTarget(value) {
  return typeof value === 'string' && (path.isAbsolute(value) || /^[A-Za-z]:[\\/]/.test(value) || value.startsWith('\\\\'))
}

function resolveTarget(value, cwd) {
  if (typeof value !== 'string' || value.length === 0) return undefined
  if (isAbsoluteTarget(value)) return path.normalize(value)
  if (typeof cwd !== 'string' || cwd.length === 0) return undefined
  return path.resolve(cwd, value)
}

function pathKey(value) {
  return process.platform === 'win32' || process.platform === 'darwin' ? value.toLowerCase() : value
}

function isDocumentPath(value) {
  return DOCUMENT_EXTENSIONS.has(path.extname(value).toLowerCase())
}

function parseJson(text) {
  if (typeof text !== 'string' || text.length === 0) return undefined
  try { return JSON.parse(text) } catch { return undefined }
}

function isMutatingEditorCommand(command) {
  return command === 'create' || command === 'str_replace' || command === 'insert' || command === 'undo_edit'
}

/**
 * Fold one Session's event log into its produced-file facts.
 * @param {readonly any[]} events
 * @param {string} cwd
 */
function foldSession(events, cwd) {
  const calls = new Map()
  const items = []
  const changeSeqs = []
  let title = ''
  for (const ev of events) {
    if (ev === null || typeof ev !== 'object' || typeof ev.type !== 'string') continue
    if (ev.type === 'session/title') {
      if (typeof ev.data?.title === 'string' && ev.data.title.length > 0) title = ev.data.title
      continue
    }
    if (ev.type === 'workspace/changes') {
      if (typeof ev.seq === 'number') changeSeqs.push({ seq: ev.seq, turn: ev.data?.turn, time: ev.time })
      continue
    }
    if (ev.type === 'tool/call') {
      const callId = ev.data?.callId
      if (typeof callId === 'string') {
        calls.set(callId, { name: ev.data?.name, args: ev.data?.arguments, turn: ev.data?.turn, time: ev.time })
      }
      continue
    }
    if (ev.type === 'tool/result') {
      const message = ev.data?.message
      if (message === null || typeof message !== 'object' || message.isError === true) continue
      const callId = message.toolCallId ?? message.source?.callId
      const call = typeof callId === 'string' ? calls.get(callId) : undefined
      if (call === undefined) continue
      const toolName = call.name
      if (toolName !== 'write' && toolName !== 'edit' && toolName !== 'str_replace_editor') continue
      const args = parseJson(call.args)
      if (toolName === 'str_replace_editor' && !isMutatingEditorCommand(args?.command)) continue
      const metaPath = ev.data?.meta?.path
      const target = typeof metaPath === 'string' && metaPath.length > 0
        ? metaPath
        : (args?.file_path ?? args?.path)
      const absolute = resolveTarget(target, cwd)
      if (absolute === undefined) continue
      items.push({
        path: absolute,
        source: toolName === 'write' ? 'write' : 'edit',
        time: typeof ev.time === 'number' ? ev.time : call.time,
        turn: ev.data?.turn ?? call.turn,
      })
      continue
    }
    if (ev.type === 'deliverables/presented') {
      const files = Array.isArray(ev.data?.files) ? ev.data.files : []
      for (const file of files) {
        const absolute = resolveTarget(file?.path, cwd)
        if (absolute === undefined) continue
        items.push({
          path: absolute,
          source: 'delivered',
          description: typeof file?.description === 'string' ? file.description : '',
          time: ev.time,
          turn: ev.data?.turn,
        })
      }
    }
  }
  return { title, items, changeSeqs }
}

async function scanSession(ctx, snapshot) {
  const header = snapshot.header
  const id = header.id
  const cwd = typeof header.cwd === 'string' ? header.cwd : ''
  const handle = await ctx.sessionPersistence.open(id, 'read')
  let events
  try {
    events = (await handle.read()).events
  } finally {
    await handle.close()
  }
  const folded = foldSession(events, cwd)
  return {
    id,
    title: folded.title,
    cwd,
    createdAt: typeof header.createdAt === 'number' ? header.createdAt : 0,
    delegationDepth: typeof header.delegationDepth === 'number' ? header.delegationDepth : 0,
    items: folded.items,
    changeSeqs: folded.changeSeqs,
  }
}

function blankRecord(absolute) {
  return {
    path: absolute,
    name: path.basename(absolute),
    dir: path.dirname(absolute),
    firstAt: Infinity,
    lastAt: -Infinity,
    description: '',
    sources: new Set(),
    sessions: new Map(),
    lastSessionId: undefined,
  }
}

function mergeFact(merged, fact, session) {
  const key = pathKey(fact.path)
  let record = merged.get(key)
  if (record === undefined) {
    record = blankRecord(fact.path)
    merged.set(key, record)
  }
  const time = typeof fact.time === 'number' ? fact.time : session.createdAt
  if (time < record.firstAt) record.firstAt = time
  if (time >= record.lastAt) {
    record.lastAt = time
    record.lastSessionId = session.id
    record.path = fact.path
    record.name = path.basename(fact.path)
    record.dir = path.dirname(fact.path)
  }
  if (typeof fact.description === 'string' && fact.description.length > 0) record.description = fact.description
  record.sources.add(fact.source)

  let entry = record.sessions.get(session.id)
  if (entry === undefined) {
    entry = {
      sessionId: session.id,
      title: session.title,
      cwd: session.cwd,
      lastAt: -Infinity,
      sources: new Set(),
    }
    record.sessions.set(session.id, entry)
  }
  if (time >= entry.lastAt) entry.lastAt = time
  if (session.title && !entry.title) entry.title = session.title
  entry.sources.add(fact.source)
  if (typeof fact.description === 'string' && fact.description.length > 0) entry.description = fact.description
}

async function buildContainers(sessions) {
  const containers = new Set()
  const add = value => {
    if (typeof value === 'string' && value.length > 0) containers.add(pathKey(path.normalize(value)))
  }
  for (const session of sessions) add(session.cwd)
  const home = os.homedir()
  if (home) {
    add(home)
    for (const name of USER_CONTAINER_NAMES) add(path.join(home, name))
    try {
      const entries = await fs.readdir(home, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const lower = entry.name.toLowerCase()
        // OneDrive roots may be localized or carrier-suffixed ("OneDrive - Personal").
        if (lower.startsWith('onedrive') || USER_CONTAINER_NAMES.includes(lower)) {
          add(path.join(home, entry.name))
        }
      }
    } catch {
      // An unreadable home directory keeps the named defaults above.
    }
  }
  return containers
}

/**
 * The first directory below the nearest generic container (a workspace root,
 * the home directory, Desktop/Documents/Downloads/..., or a drive root) that
 * holds a produced path. Returns undefined for files lying directly in a
 * container or for scratch-style directory names.
 */
function outputFolderFor(filePath, containers) {
  let current = path.dirname(filePath)
  if (current === filePath || containers.has(pathKey(current))) return undefined
  while (true) {
    const parent = path.dirname(current)
    if (parent === current) return undefined
    if (containers.has(pathKey(parent)) || path.dirname(parent) === parent) break
    current = parent
  }
  const name = path.basename(current)
  if (name.length === 0 || name.startsWith('_') || name.startsWith('.') || FOLDER_IGNORE_NAMES.has(name.toLowerCase())) {
    return undefined
  }
  return current
}

function buildFolderRecord(folderPath, stat, evidenceRecords) {
  const record = blankRecord(folderPath)
  record.kind = 'folder'
  record.exists = true
  record.isFile = false
  record.isDir = true
  record.size = stat.size
  record.mtimeMs = stat.mtimeMs
  for (const file of evidenceRecords) {
    if (file.firstAt < record.firstAt) record.firstAt = file.firstAt
    if (file.lastAt >= record.lastAt) {
      record.lastAt = file.lastAt
      record.lastSessionId = file.lastSessionId
    }
    for (const source of file.sources) record.sources.add(source)
    for (const [sessionId, entry] of file.sessions) {
      let target = record.sessions.get(sessionId)
      if (target === undefined) {
        target = {
          sessionId,
          title: entry.title,
          cwd: entry.cwd,
          lastAt: -Infinity,
          sources: new Set(),
        }
        record.sessions.set(sessionId, target)
      }
      if (entry.lastAt > target.lastAt) {
        target.lastAt = entry.lastAt
        if (entry.title) target.title = entry.title
      }
      if (entry.title && !target.title) target.title = entry.title
      for (const source of entry.sources) target.sources.add(source)
    }
  }
  return record
}

function serializeRecord(record) {
  const isFolder = record.kind === 'folder'
  return {
    kind: isFolder ? 'folder' : 'file',
    path: record.path,
    name: record.name,
    dir: record.dir,
    exists: record.exists === true,
    isFile: record.isFile === true,
    isDir: isFolder,
    size: !isFolder && record.exists ? record.size : undefined,
    mtimeMs: record.exists ? record.mtimeMs : undefined,
    firstAt: Number.isFinite(record.firstAt) ? record.firstAt : undefined,
    lastAt: Number.isFinite(record.lastAt) ? record.lastAt : undefined,
    description: isFolder ? '' : record.description,
    sources: SOURCE_ORDER.filter(source => record.sources.has(source)),
    lastSessionId: record.lastSessionId,
    sessions: [...record.sessions.values()]
      .map(entry => ({
        sessionId: entry.sessionId,
        title: entry.title,
        cwd: entry.cwd,
        lastAt: Number.isFinite(entry.lastAt) ? entry.lastAt : undefined,
        description: entry.description ?? '',
        sources: SOURCE_ORDER.filter(source => entry.sources.has(source)),
      }))
      .sort((a, b) => (b.lastAt ?? 0) - (a.lastAt ?? 0)),
  }
}

async function collect(ctx) {
  const persistence = ctx.sessionPersistence
  const snapshots = await persistence.list()
  const liveIds = new Set()
  for (const snapshot of snapshots) {
    const id = snapshot.header?.id
    if (typeof id !== 'string') continue
    liveIds.add(id)
    const revision = String(snapshot.revision)
    const cached = sessionCache.get(id)
    if (cached !== undefined && cached.revision === revision && cached.service === persistence) continue
    const record = { revision, service: persistence, promise: scanSession(ctx, snapshot) }
    sessionCache.set(id, record)
    record.promise.catch(() => {
      if (sessionCache.get(id) === record) sessionCache.delete(id)
    })
  }
  for (const id of [...sessionCache.keys()]) {
    if (!liveIds.has(id)) sessionCache.delete(id)
  }

  const sessions = []
  for (const [id, record] of sessionCache) {
    try {
      sessions.push(await record.promise)
    } catch (error) {
      console.warn(`[dsh-produced-files] skipped session ${id}: ${error?.message ?? error}`)
    }
  }

  const workspaceChanges = ctx.get('workspaceChanges')
  const merged = new Map()
  for (const session of sessions) {
    const sessionInfo = { id: session.id, title: session.title, cwd: session.cwd, createdAt: session.createdAt }
    for (const item of session.items) mergeFact(merged, item, sessionInfo)
    if (workspaceChanges !== undefined && typeof workspaceChanges.summary === 'function') {
      for (const change of session.changeSeqs) {
        let summary
        try { summary = workspaceChanges.summary(session.id, change.seq) } catch { summary = undefined }
        if (summary === undefined || !Array.isArray(summary.files)) continue
        const base = typeof summary.cwd === 'string' && summary.cwd.length > 0 ? summary.cwd : session.cwd
        for (const file of summary.files) {
          const absolute = resolveTarget(file?.path, base)
          if (absolute === undefined) continue
          mergeFact(merged, {
            path: absolute,
            source: 'changed',
            time: typeof change.time === 'number' ? change.time : session.createdAt,
            turn: summary.turn ?? change.turn,
          }, sessionInfo)
        }
      }
    }
  }

  const allRecords = [...merged.values()]
  let cursor = 0
  async function statWorker() {
    while (cursor < allRecords.length) {
      const record = allRecords[cursor++]
      try {
        const stat = await fs.stat(record.path)
        record.exists = true
        record.isFile = stat.isFile()
        record.size = stat.size
        record.mtimeMs = stat.mtimeMs
      } catch {
        record.exists = false
        record.isFile = false
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(STAT_CONCURRENCY, allRecords.length) }, statWorker))

  // Output folders: first folder under the nearest generic container for any
  // delivered file or deliverable document, ignoring scratch-style names.
  // A folder row aggregates only those evidence records, never hidden code
  // edits from unrelated sessions.
  const containers = await buildContainers(sessions)
  const folderCandidates = new Map()
  for (const record of allRecords) {
    if (!record.sources.has('delivered') && !isDocumentPath(record.path)) continue
    const folder = outputFolderFor(record.path, containers)
    if (folder === undefined) continue
    const key = pathKey(folder)
    let candidate = folderCandidates.get(key)
    if (candidate === undefined) {
      candidate = { path: folder, records: [] }
      folderCandidates.set(key, candidate)
    }
    candidate.records.push(record)
  }
  const folders = []
  for (const candidate of folderCandidates.values()) {
    let stat
    try { stat = await fs.stat(candidate.path) } catch { continue }
    if (!stat.isDirectory()) continue
    folders.push(buildFolderRecord(candidate.path, stat, candidate.records))
  }

  const visibleRecords = [...allRecords, ...folders]
  const out = visibleRecords.map(serializeRecord)
  out.sort((a, b) => (b.lastAt ?? 0) - (a.lastAt ?? 0) || a.name.localeCompare(b.name))

  const contributingSessions = new Set()
  for (const file of out) {
    for (const session of file.sessions) contributingSessions.add(session.sessionId)
  }

  return {
    ok: true,
    generatedAt: Date.now(),
    stats: {
      sessions: contributingSessions.size,
      files: out.length,
      folders: out.filter(item => item.kind === 'folder').length,
    },
    files: out,
  }
}

function collectOnce(ctx) {
  if (collectInflight === null) {
    collectInflight = collect(ctx).finally(() => { collectInflight = null })
  }
  return collectInflight
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  })
  res.end(JSON.stringify(payload))
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let tooLarge = false
    req.on('data', chunk => {
      size += chunk.length
      if (size > REQUEST_BODY_LIMIT) {
        tooLarge = true
        return
      }
      if (!tooLarge) chunks.push(chunk)
    })
    req.on('end', () => {
      if (tooLarge) reject(new Error('request body too large'))
      else resolve(Buffer.concat(chunks).toString('utf8'))
    })
    req.on('error', reject)
  })
}

function launchFileManager(target, mode) {
  const options = { detached: true, stdio: 'ignore' }
  let child
  if (process.platform === 'win32') {
    child = spawn('explorer.exe', [mode === 'reveal' ? `/select,${target}` : target], options)
  } else if (process.platform === 'darwin') {
    child = spawn('open', mode === 'reveal' ? ['-R', target] : [target], options)
  } else {
    child = spawn('xdg-open', [mode === 'reveal' ? path.dirname(target) : target], options)
  }
  child.on('error', () => {})
  child.unref()
}

function revealOutputFolder(ctx, req, res) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, message: 'method not allowed' }, { allow: 'POST' })
    return
  }
  const contentType = String(req.headers['content-type'] ?? '').toLowerCase()
  if (!contentType.startsWith('application/json')) {
    sendJson(res, 415, { ok: false, message: 'expected application/json' })
    return
  }
  const origin = req.headers.origin
  if (typeof origin === 'string' && /^https?:\/\//i.test(origin)) {
    const host = req.headers.host
    const sameHost = typeof host === 'string' && (origin === `http://${host}` || origin === `https://${host}`)
    if (!sameHost) {
      sendJson(res, 403, { ok: false, message: 'origin not allowed' })
      return
    }
  }
  return (async () => {
    try {
      const raw = await readRequestBody(req)
      const parsed = parseJson(raw)
      const requested = typeof parsed?.path === 'string' ? path.normalize(parsed.path) : ''
      if (requested.length === 0) throw new Error('missing path')
      const action = parsed?.action === undefined ? 'open' : parsed.action
      if (action !== 'open' && action !== 'reveal') throw new Error('invalid action')
      const data = await collectOnce(ctx)
      const item = data.files.find(entry => pathKey(entry.path) === pathKey(requested))
      if (item === undefined) throw new Error('path is not a listed output')
      if (action === 'open' && item.kind !== 'folder') throw new Error('only output folders can be opened')
      const stat = await fs.stat(item.path)
      if (action === 'open' && !stat.isDirectory()) throw new Error('path is not a folder')
      launchFileManager(item.path, action)
      sendJson(res, 200, { ok: true })
    } catch (error) {
      sendJson(res, 400, { ok: false, message: String(error?.message ?? error) })
    }
  })()
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    auth: 'required',
    resource: async () => {
      let body
      try {
        body = await collectOnce(ctx)
      } catch (error) {
        body = { ok: false, message: String(error?.message ?? error) }
      }
      return new Response(JSON.stringify(body), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      })
    },
  }))
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: REVEAL_ROUTE,
    auth: 'required',
    handler: (req, res) => revealOutputFolder(ctx, req, res),
  }))
}
