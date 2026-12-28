/**
 * Client half of dsh-produced-files: a folder button in the composer dock and
 * an overlay panel listing files DSH produced across sessions.
 */
window.__ModuleLoader__.load({
  id: 'dsh-produced-files',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useRef, useState } = React

    const ENDPOINT = '/api/dsh-produced-files'
    const STYLE_ID = 'dsh-produced-files-style'
    const REFRESH_FRESH_MS = 15_000

    const COPY = {
      zh: {
        trigger: '产出文件',
        triggerTitle: '查看通过 DSH 产出的文件',
        triggerAria: count => `查看通过 DSH 产出的文件，共 ${count} 个`,
        title: '通过 DSH 产出的文件',
        summary: (items, sessions) => `${items} 个产出 · ${sessions} 个会话`,
        refreshing: '正在刷新…',
        refresh: '刷新',
        close: '关闭',
        filter: '筛选',
        filterTitle: '按类型显示产出',
        filterHint: '勾选的类型会显示在列表中',
        filterAll: '全选',
        filterDocs: '仅文档',
        filterActive: selected => `已选择 ${selected} 个类型`,
        categories: {
          word: 'Word', pdf: 'PDF', powerpoint: 'PPT', excel: 'Excel',
          image: '图片', code: '代码/文本', other: '其他', folder: '文件夹',
        },
        group: '分组',
        groupTitle: '按会话分组显示',
        groupCount: count => `${count} 个文件`,
        collapseGroup: title => `折叠会话：${title}`,
        expandGroup: title => `展开会话：${title}`,
        filterBySession: title => `只看会话：${title}（再次点击取消）`,
        onlyThisSession: '仅显示该会话',
        clearFilter: '清除筛选',
        revealLocation: '显示文件位置',
        revealLocationFailed: '无法显示文件位置，请重试',
        searchPlaceholder: '搜索文件名、路径、说明或会话…',
        scopeAll: '全部',
        scopeSession: '本会话',
        scopeLabel: '筛选范围',
        hideMissing: count => `隐藏缺失 (${count})`,
        hideMissingTitle: '隐藏磁盘上已不存在的文件',
        loading: '正在扫描会话记录…',
        loadFailed: '读取失败',
        loadFailedDetail: detail => `读取失败：${detail}`,
        retry: '重试',
        sessionLine: (title, otherCount) => `会话：${title}${otherCount > 0 ? `（另 ${otherCount} 个会话）` : ''}`,
        empty: '还没有记录到由 DSH 产出的文件。',
        emptyHint: '当 DSH 交付或写入/编辑文件、产出文件夹后，这里就会出现条目。',
        noMatch: '没有匹配的产出',
        noMatchHint: '清空搜索词、切换到“全部”，或调整“筛选”、会话筛选和“隐藏缺失”试试。',
        missing: '已不存在',
        copyPath: '复制路径',
        copied: '已复制路径',
        copyFailed: '复制失败：无法访问剪贴板，请手动选择路径复制。',
        previewTitle: '在右侧边栏预览',
        openFolder: '在文件管理器中打开',
        openingFolder: '正在打开文件夹…',
        folderBadge: '文件夹',
        folderContains: count => `含 ${count} 个文件`,
        revealFailed: detail => `无法打开文件夹：${detail}`,
        openFailed: '无法打开预览：当前环境没有可用的右侧边栏。',
        untitled: '未命名会话',
        countShown: (shown, total) => `${shown} / ${total} 个产出`,
        updatedAt: text => `更新于 ${text}`,
        footerNote: '数据来自会话日志里的交付、写入/编辑记录，以及当前 Host 的变更摘要。产出文件夹（包含交付文件或 Word/PDF/PPT/Excel 文档的目录）也会列出；通过脚本生成但未交付、也未进入变更摘要的文件可能不会列出。',
        sources: { delivered: '交付', write: '写入', edit: '编辑', changed: '变更' },
        sourceTitles: {
          delivered: '通过 present 工具声明的交付文件',
          write: 'write 工具写入的文件',
          edit: 'edit / str_replace_editor 工具修改的文件',
          changed: '当前 Host 记录的回合变更文件',
        },
      },
      en: {
        trigger: 'Produced files',
        triggerTitle: 'Browse files produced by DSH',
        triggerAria: count => `Browse files produced by DSH, ${count} total`,
        title: 'Files produced by DSH',
        summary: (items, sessions) => `${items} items · ${sessions} sessions`,
        refreshing: 'Refreshing…',
        refresh: 'Refresh',
        close: 'Close',
        filter: 'Filter',
        filterTitle: 'Show output types',
        filterHint: 'Checked types appear in the list',
        filterAll: 'Select all',
        filterDocs: 'Documents only',
        filterActive: selected => `${selected} types selected`,
        categories: {
          word: 'Word', pdf: 'PDF', powerpoint: 'PowerPoint', excel: 'Excel',
          image: 'Images', code: 'Code & text', other: 'Other', folder: 'Folders',
        },
        group: 'Group',
        groupTitle: 'Group by session',
        groupCount: count => `${count} files`,
        collapseGroup: title => `Collapse session: ${title}`,
        expandGroup: title => `Expand session: ${title}`,
        filterBySession: title => `Show only session: ${title} (click again to clear)`,
        onlyThisSession: 'Only this session',
        clearFilter: 'Clear filter',
        revealLocation: 'Show file location',
        revealLocationFailed: 'Could not show the file location. Try again.',
        searchPlaceholder: 'Search name, path, description, or session…',
        scopeAll: 'All',
        scopeSession: 'This session',
        scopeLabel: 'Scope',
        hideMissing: count => `Hide missing (${count})`,
        hideMissingTitle: 'Hide files that no longer exist on disk',
        loading: 'Scanning session logs…',
        loadFailed: 'Failed to load',
        loadFailedDetail: detail => `Failed to load: ${detail}`,
        retry: 'Retry',
        sessionLine: (title, otherCount) => `Session: ${title}${otherCount > 0 ? ` (+${otherCount} more)` : ''}`,
        empty: 'No files produced by DSH have been recorded yet.',
        emptyHint: 'Entries appear after DSH delivers or writes files, or produces output folders.',
        noMatch: 'No matching items',
        noMatchHint: 'Clear the search, switch to All, or adjust Filter, the session filter, and Hide missing.',
        missing: 'Missing',
        copyPath: 'Copy path',
        copied: 'Path copied',
        copyFailed: 'Copy failed: the clipboard is unavailable. Select the path and copy it manually.',
        previewTitle: 'Preview in the right sidebar',
        openFolder: 'Open in file manager',
        openingFolder: 'Opening folder…',
        folderBadge: 'Folder',
        folderContains: count => `${count} files inside`,
        revealFailed: detail => `Cannot open the folder: ${detail}`,
        openFailed: 'Cannot open preview: the right sidebar is unavailable in this environment.',
        untitled: 'Untitled session',
        countShown: (shown, total) => `${shown} of ${total} items`,
        updatedAt: text => `Updated ${text}`,
        footerNote: 'Sources: deliveries and write/edit records in session logs, plus live workspace change summaries from this Host. Output folders (folders holding delivered files or Word/PDF/PowerPoint/Excel documents) are listed too; files created by scripts that were neither delivered nor summarized as changes may be absent.',
        sources: { delivered: 'Delivered', write: 'Written', edit: 'Edited', changed: 'Changed' },
        sourceTitles: {
          delivered: 'Delivered with the present tool',
          write: 'Written with the write tool',
          edit: 'Edited with the edit or str_replace_editor tool',
          changed: 'Recorded in a live workspace change summary',
        },
      },
    }

    let clientCtx = null

    function activeLocale() {
      try {
        const snapshot = clientCtx?.locale?.getLocale?.()
        return typeof snapshot?.active === 'string' ? snapshot.active : ''
      } catch {
        return ''
      }
    }

    function isChinese() {
      return activeLocale().toLowerCase().startsWith('zh')
    }

    function copy() {
      return isChinese() ? COPY.zh : COPY.en
    }

    const TYPE_ORDER = ['word', 'pdf', 'powerpoint', 'excel', 'image', 'code', 'other', 'folder']
    const TYPE_FILTER_STORAGE_KEY = 'dsh-produced-files.type-filter.v1'
    const GROUPED_STORAGE_KEY = 'dsh-produced-files.grouped.v1'
    const IMAGE_EXTENSIONS = new Set([
      'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico', 'tif', 'tiff', 'avif', 'heic', 'heif',
    ])
    const CODE_EXTENSIONS = new Set([
      'py', 'pyw', 'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'json', 'jsonc', 'html', 'htm', 'css', 'scss',
      'sass', 'less', 'md', 'markdown', 'txt', 'sh', 'bash', 'zsh', 'bat', 'cmd', 'ps1', 'psm1', 'yml',
      'yaml', 'toml', 'ini', 'cfg', 'conf', 'xml', 'sql', 'c', 'h', 'cpp', 'hpp', 'cc', 'cxx', 'java',
      'kt', 'kts', 'go', 'rs', 'rb', 'php', 'swift', 'm', 'mm', 'cs', 'vb', 'lua', 'r', 'dart', 'vue',
      'svelte', 'qml', 'ipynb', 'gradle', 'cmake', 'mk', 'gitignore', 'env',
    ])

    function categoryOf(item) {
      if (item.kind === 'folder' || item.isDir === true) return 'folder'
      const ext = extensionOf(item.path || item.name)
      const docKind = DOCUMENT_KIND_BY_EXT[ext]
      if (docKind) return docKind
      if (IMAGE_EXTENSIONS.has(ext)) return 'image'
      if (CODE_EXTENSIONS.has(ext)) return 'code'
      return 'other'
    }

    function defaultTypeFilter() {
      const filter = {}
      for (const type of TYPE_ORDER) filter[type] = true
      return filter
    }

    function docsOnlyTypeFilter() {
      const filter = defaultTypeFilter()
      for (const type of TYPE_ORDER) filter[type] = false
      filter.word = true
      filter.pdf = true
      filter.powerpoint = true
      filter.excel = true
      return filter
    }

    function loadTypeFilter() {
      const base = defaultTypeFilter()
      try {
        const raw = localStorage.getItem(TYPE_FILTER_STORAGE_KEY)
        if (!raw) return base
        const parsed = JSON.parse(raw)
        for (const type of TYPE_ORDER) {
          if (parsed && typeof parsed[type] === 'boolean') base[type] = parsed[type]
        }
      } catch {
        // Unreadable storage keeps the default (all types visible).
      }
      return base
    }

    function saveTypeFilter(filter) {
      try {
        localStorage.setItem(TYPE_FILTER_STORAGE_KEY, JSON.stringify(filter))
      } catch {
        // Storage may be unavailable; the in-memory filter still applies.
      }
    }

    function loadGrouped() {
      try {
        const raw = localStorage.getItem(GROUPED_STORAGE_KEY)
        if (raw === 'false') return false
        if (raw === 'true') return true
      } catch {
        // Unreadable storage keeps grouping on.
      }
      return true
    }

    function saveGrouped(value) {
      try {
        localStorage.setItem(GROUPED_STORAGE_KEY, value ? 'true' : 'false')
      } catch {
        // Storage may be unavailable; the in-memory toggle still applies.
      }
    }

    /* ------------------------------------------------------------------ *
     * Store
     * ------------------------------------------------------------------ */

    let store = {
      open: false,
      sessionId: null,
      scope: 'all',
      query: '',
      hideMissing: true,
      typeFilter: loadTypeFilter(),
      filterOpen: false,
      grouped: loadGrouped(),
      sessionFilter: null,
      collapsedGroups: {},
      loading: false,
      error: null,
      notice: null,
      data: null,
      updatedAt: 0,
      copiedPath: null,
      revealingPath: null,
      locatingPath: null,
      triggerEl: null,
    }
    const listeners = new Set()
    let inflight = null
    let revealInflight = null
    let locateInflight = null
    let copyTimer = null
    let savedScrollTop = 0

    function setStore(patch) {
      store = { ...store, ...patch }
      for (const listener of [...listeners]) listener()
    }

    function setTypeFilter(next) {
      saveTypeFilter(next)
      setStore({ typeFilter: next })
    }

    function toggleGrouped() {
      const next = !store.grouped
      saveGrouped(next)
      setStore({ grouped: next })
    }

    function toggleSessionFilter(sessionId) {
      if (!sessionId) return
      if (store.sessionFilter === sessionId) {
        setStore({ sessionFilter: null })
      } else {
        setStore({ sessionFilter: sessionId, scope: 'all' })
      }
    }

    function clearSessionFilter() {
      setStore({ sessionFilter: null })
    }

    function setScope(scope) {
      setStore({ scope, sessionFilter: null })
    }

    function toggleGroupCollapsed(key) {
      setStore({ collapsedGroups: { ...store.collapsedGroups, [key]: !store.collapsedGroups[key] } })
    }

    function subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }

    function useSnapshot() {
      const [value, setValue] = useState(store)
      useEffect(() => {
        const unsubscribe = subscribe(() => setValue(store))
        setValue(store)
        return unsubscribe
      }, [])
      return value
    }

    function load(options = {}) {
      if (inflight) return inflight
      if (!options.force && store.data && Date.now() - store.updatedAt < REFRESH_FRESH_MS) {
        return Promise.resolve()
      }
      inflight = (async () => {
        setStore({ loading: true, error: null })
        try {
          const response = await fetch(ENDPOINT, { credentials: 'same-origin', cache: 'no-store' })
          const body = await response.json().catch(() => null)
          if (!response.ok || !body || body.ok !== true) {
            throw new Error((body && body.message) || ('HTTP ' + response.status))
          }
          setStore({ loading: false, error: null, data: body, updatedAt: Date.now() })
        } catch (err) {
          setStore({ loading: false, error: String(err?.message || err) })
        } finally {
          inflight = null
        }
      })()
      return inflight
    }

    function togglePanel(sessionId, triggerEl) {
      if (store.open) {
        closePanel()
        return
      }
      const nextSessionId = sessionId ?? null
      const sameSession = store.sessionId === nextSessionId
      if (!sameSession) {
        savedScrollTop = 0
        setStore({
          open: true,
          sessionId: nextSessionId,
          scope: 'all',
          query: '',
          filterOpen: false,
          sessionFilter: null,
          collapsedGroups: {},
          error: null,
          notice: null,
          copiedPath: null,
          triggerEl: triggerEl ?? null,
        })
      } else {
        setStore({
          open: true,
          filterOpen: false,
          error: null,
          notice: null,
          copiedPath: null,
          triggerEl: triggerEl ?? null,
        })
      }
      load()
    }

    function closePanel() {
      const el = store.triggerEl
      setStore({ open: false, filterOpen: false, copiedPath: null, notice: null })
      if (el && typeof el.focus === 'function' && el.isConnected) {
        try { el.focus() } catch { /* ignore */ }
      }
    }

    async function copyPath(filePath) {
      let ok = false
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(filePath)
          ok = true
        }
      } catch {
        ok = false
      }
      if (!ok) {
        try {
          const area = document.createElement('textarea')
          area.value = filePath
          area.setAttribute('readonly', '')
          area.style.position = 'fixed'
          area.style.opacity = '0'
          document.body.appendChild(area)
          area.select()
          ok = document.execCommand('copy')
          area.remove()
        } catch {
          ok = false
        }
      }
      if (!ok) {
        setStore({ notice: copy().copyFailed })
        return
      }
      setStore({ copiedPath: filePath, notice: null })
      if (copyTimer) clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copyTimer = null
        setStore({ copiedPath: null })
      }, 1600)
    }

    /* ------------------------------------------------------------------ *
     * File helpers
     * ------------------------------------------------------------------ */

    function sessionFileAddress(sessionId, filePath) {
      const encodeSegment = segment => encodeURIComponent(segment).replace(/%3A/gi, ':')
      const normalized = String(filePath).replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
      const encodedPath = normalized.split('/').map(encodeSegment).join('/')
      return `dsh-resource://file/session/${encodeSegment(String(sessionId))}/${encodedPath}`
    }

    function openPreview(file, preferredSessionId) {
      if (file.exists === false) return
      const sessions = Array.isArray(file.sessions) ? file.sessions : []
      const sessionId = file.lastSessionId || preferredSessionId || (sessions[0] && sessions[0].sessionId)
      const sidebar = clientCtx && clientCtx.sidebarRight
      if (!sessionId || !sidebar || typeof sidebar.openResource !== 'function') {
        setStore({ notice: copy().openFailed })
        return
      }
      try {
        sidebar.openResource(sessionFileAddress(sessionId, file.path))
        closePanel()
      } catch (err) {
        setStore({ notice: copy().openFailed })
      }
    }

    async function postReveal(target, action) {
      const response = await fetch(ENDPOINT + '/reveal', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ path: target, action }),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok || !body || body.ok !== true) {
        throw new Error((body && body.message) || ('HTTP ' + response.status))
      }
    }

    async function revealFile(file) {
      if (revealInflight !== null) return
      revealInflight = file.path
      setStore({ revealingPath: file.path, notice: null })
      try {
        await postReveal(file.path, 'open')
        closePanel()
      } catch (err) {
        setStore({ notice: copy().revealFailed(String(err?.message || err)) })
      } finally {
        revealInflight = null
        setStore({ revealingPath: null })
      }
    }

    /**
     * Resolve the Host desktop-file Remote namespace across DSH releases.
     * DSH 0.4 renamed the Cordis associated service key from `remote.desktopFiles`
     * to `remote:desktopFiles`; the 0.3 key stays readable here for older Hosts.
     */
    function resolveDesktopFilesService() {
      if (!clientCtx) return undefined
      // ctx.get reads a registered service without an inject requirement, so the
      // same plugin works whether the Host registers the dotted 0.3 key or the
      // colon 0.4 key. Each lookup is isolated: a missing/forbidden service throws.
      if (typeof clientCtx.get === 'function') {
        for (const key of ['remote:desktopFiles', 'remote.desktopFiles']) {
          try {
            const service = clientCtx.get(key)
            if (service && typeof service.open === 'function') return service
          } catch (err) { /* not available in this DSH version */ }
        }
      }
      // Last resort for a context that does not expose get(): reading the dotted
      // property only succeeds when this plugin injected that namespace service.
      try {
        const remote = clientCtx.remote
        const service = remote && remote.desktopFiles
        if (service && typeof service.open === 'function') return service
      } catch (err) { /* namespace not injected in this DSH version */ }
      return undefined
    }

    async function revealLocation(file) {
      if (file.exists === false || locateInflight !== null) return
      locateInflight = file.path
      setStore({ locatingPath: file.path, notice: null })
      try {
        const desktopFiles = resolveDesktopFilesService()
        if (!desktopFiles) {
          throw new Error('desktop file reveal unavailable')
        }
        const result = await desktopFiles.open({ path: file.path, action: 'reveal' })
        if (!result || result.ok !== true) throw new Error('reveal failed')
      } catch (err) {
        setStore({ notice: copy().revealLocationFailed })
      } finally {
        locateInflight = null
        setStore({ locatingPath: null })
      }
    }

    function inSession(file, sessionId) {
      if (!sessionId) return false
      if (file.lastSessionId === sessionId) return true
      return Array.isArray(file.sessions) && file.sessions.some(session => session.sessionId === sessionId)
    }

    function matchesQuery(file, needle) {
      if (!needle) return true
      if (String(file.name || '').toLowerCase().includes(needle)) return true
      if (String(file.path || '').toLowerCase().includes(needle)) return true
      if (String(file.description || '').toLowerCase().includes(needle)) return true
      for (const session of Array.isArray(file.sessions) ? file.sessions : []) {
        if (String(session.title || '').toLowerCase().includes(needle)) return true
        if (String(session.cwd || '').toLowerCase().includes(needle)) return true
      }
      return false
    }

    function sessionTitle(session, t) {
      if (session && typeof session.title === 'string' && session.title.length > 0) return session.title
      if (session && typeof session.cwd === 'string' && session.cwd.length > 0) {
        const parts = session.cwd.replace(/[\\/]+$/, '').split(/[\\/]/)
        const base = parts[parts.length - 1]
        if (base) return base
      }
      return t.untitled
    }

    function primarySession(file) {
      const sessions = Array.isArray(file.sessions) ? file.sessions : []
      if (file.lastSessionId) {
        const hit = sessions.find(session => session.sessionId === file.lastSessionId)
        if (hit) return hit
      }
      return sessions[0]
    }

    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    function formatTime(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms)) return ''
      const date = new Date(ms)
      if (Number.isNaN(date.getTime())) return ''
      const now = new Date()
      const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
      const sameDay = date.getFullYear() === now.getFullYear()
        && date.getMonth() === now.getMonth()
        && date.getDate() === now.getDate()
      if (sameDay) return time
      const day = `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
      return date.getFullYear() === now.getFullYear() ? `${day} ${time}` : `${date.getFullYear()}-${day}`
    }

    function formatSize(bytes) {
      if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return ''
      if (bytes < 1024) return bytes + ' B'
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + ' KB'
      return (bytes / 1024 / 1024).toFixed(1) + ' MB'
    }

    /* ------------------------------------------------------------------ *
     * Glyphs
     * ------------------------------------------------------------------ */

    function FolderIcon({ size = 14 }) {
      return h(
        'svg',
        {
          width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        },
        h('path', { d: 'M3.5 7.25A1.75 1.75 0 0 1 5.25 5.5h3.4l1.85 2h8.25a1.75 1.75 0 0 1 1.75 1.75v7.5a1.75 1.75 0 0 1-1.75 1.75H5.25a1.75 1.75 0 0 1-1.75-1.75v-9.5Z' }),
      )
    }

    function RefreshIcon() {
      return h(
        'svg',
        {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        },
        h('path', { d: 'M20 11.5a8 8 0 1 0-2.3 5.7' }),
        h('path', { d: 'M20 5.5v6h-6' }),
      )
    }

    function CloseIcon() {
      return h(
        'svg',
        {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinecap: 'round', 'aria-hidden': true, focusable: false,
        },
        h('path', { d: 'M6 6l12 12M18 6 6 18' }),
      )
    }

    function SearchIcon() {
      return h(
        'svg',
        {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinecap: 'round', 'aria-hidden': true, focusable: false,
        },
        h('circle', { cx: 11, cy: 11, r: 6.5 }),
        h('path', { d: 'm16 16 4 4' }),
      )
    }

    function CopyIcon({ done }) {
      if (done) {
        return h(
          'svg',
          {
            width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
          },
          h('path', { d: 'm5 12.5 4.5 4.5L19 7.5' }),
        )
      }
      return h(
        'svg',
        {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        },
        h('rect', { x: 9, y: 9, width: 10.5, height: 10.5, rx: 2 }),
        h('path', { d: 'M5.5 15V6.5a2 2 0 0 1 2-2H15' }),
      )
    }

    function FilterIcon() {
      return h(
        'svg',
        {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        },
        h('path', { d: 'M4 6h16M7 12h10M10 18h4' }),
      )
    }

    function CheckIcon() {
      return h(
        'svg',
        {
          width: 10, height: 10, viewBox: '0 0 12 12', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        },
        h('path', { d: 'M2.2 6.3 4.9 9 9.8 3.4' }),
      )
    }

    function GroupIcon() {
      return h(
        'svg',
        {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.7, strokeLinecap: 'round', 'aria-hidden': true, focusable: false,
        },
        h('circle', { cx: 5, cy: 7, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 5, cy: 12, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 5, cy: 17, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        h('path', { d: 'M9 7h11M9 12h11M9 17h7' }),
      )
    }

    function FolderOpenIcon() {
      return h(
        'svg',
        {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        },
        h('path', { d: 'M3.5 7A1.7 1.7 0 0 1 5.2 5.3h4l1.9 2h7.7a1.7 1.7 0 0 1 1.7 1.7v1.2' }),
        h('path', { d: 'M4.3 17.6h13.5a1.6 1.6 0 0 0 1.55-1.22l1.2-4.85a1.2 1.2 0 0 0-1.16-1.48H6.6a1.6 1.6 0 0 0-1.55 1.22L4.3 17.6ZM4.3 17.6 3.5 7' }),
      )
    }

    function ChevronIcon() {
      return h(
        'svg',
        {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        },
        h('path', { d: 'm6 9 6 6 6-6' }),
      )
    }

    function FileIcon() {
      return h(
        'svg',
        {
          width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        },
        h('path', { d: 'M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z' }),
        h('path', { d: 'M14 3.5V8h4' }),
      )
    }

    const DOCUMENT_KIND_BY_EXT = {
      doc: 'word', docx: 'word', docm: 'word', dot: 'word', dotx: 'word',
      pdf: 'pdf',
      ppt: 'powerpoint', pptx: 'powerpoint', pptm: 'powerpoint', pps: 'powerpoint', ppsx: 'powerpoint',
      xls: 'excel', xlsx: 'excel', xlsm: 'excel', xlsb: 'excel',
    }

    function extensionOf(filePath) {
      const match = /\.([a-z0-9]+)$/i.exec(String(filePath))
      return match ? match[1].toLowerCase() : ''
    }

    function documentKind(filePath) {
      return DOCUMENT_KIND_BY_EXT[extensionOf(filePath)]
    }

    function TypeBadge({ color, children }) {
      return h(
        'svg',
        {
          width: 24, height: 24, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false,
          style: { display: 'block' },
        },
        h('rect', { x: 2, y: 2, width: 20, height: 20, rx: 4.5, fill: color }),
        children,
      )
    }

    function DocIcon({ path }) {
      const kind = documentKind(path)
      const stroke = { fill: 'none', stroke: '#ffffff', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
      if (kind === 'word') {
        return h(
          TypeBadge,
          { color: '#2B579A' },
          h('path', { d: 'M7.2 7.6 9.4 16.2 12 9.6 14.6 16.2 16.8 7.6', ...stroke, strokeWidth: 1.9 }),
        )
      }
      if (kind === 'excel') {
        return h(
          TypeBadge,
          { color: '#217346' },
          h('path', { d: 'M8.2 8 15.8 16M15.8 8 8.2 16', ...stroke, strokeWidth: 2.2 }),
        )
      }
      if (kind === 'powerpoint') {
        return h(
          TypeBadge,
          { color: '#D24726' },
          h('path', { d: 'M9.2 16.8V7.4h3.2a2.9 2.9 0 0 1 0 5.8H9.2', ...stroke }),
        )
      }
      if (kind === 'pdf') {
        return h(
          TypeBadge,
          { color: '#D9302C' },
          h(
            'text',
            {
              x: 12, y: 14.6, textAnchor: 'middle', fill: '#ffffff', fontSize: 6.6, fontWeight: 700,
              fontFamily: 'Arial, Helvetica, sans-serif', letterSpacing: '0.25',
            },
            'PDF',
          ),
        )
      }
      const category = categoryOf({ path })
      if (category === 'image') {
        return h(
          TypeBadge,
          { color: '#2F8F83' },
          h('rect', { x: 6, y: 7.2, width: 12, height: 9.6, rx: 1.6, ...stroke, strokeWidth: 1.6 }),
          h('circle', { cx: 9.4, cy: 10.2, r: 1, fill: '#ffffff' }),
          h('path', { d: 'm6.6 15.2 3.2-2.8 2.4 2.1 2-1.7 3.2 2.6', ...stroke, strokeWidth: 1.5 }),
        )
      }
      if (category === 'code') {
        return h(
          TypeBadge,
          { color: '#4B5563' },
          h('path', { d: 'M9.6 8.4 6 12l3.6 3.6M14.4 8.4 18 12l-3.6 3.6', ...stroke, strokeWidth: 1.8 }),
        )
      }
      if (category === 'other') {
        return h(
          TypeBadge,
          { color: '#6B7280' },
          h('circle', { cx: 8.2, cy: 12, r: 1.15, fill: '#ffffff' }),
          h('circle', { cx: 12, cy: 12, r: 1.15, fill: '#ffffff' }),
          h('circle', { cx: 15.8, cy: 12, r: 1.15, fill: '#ffffff' }),
        )
      }
      return FileIcon()
    }

    /* ------------------------------------------------------------------ *
     * Styles
     * ------------------------------------------------------------------ */

    const CSS = `
.pf-trigger{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:100%;padding:1px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));white-space:nowrap;cursor:pointer;font-variant-numeric:tabular-nums}
.pf-trigger:hover,.pf-trigger[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.pf-trigger svg{flex:none;width:14px;height:14px}
.pf-trigger__label{min-width:0;overflow:hidden;text-overflow:ellipsis}
.pf-trigger__count{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.pf-scrim{position:fixed;inset:0;z-index:1000;background:var(--dsw-alias-bg-mask-1);backdrop-filter:var(--dsw-mask-blur)}
.pf-dialog{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1001;display:flex;flex-direction:column;width:min(760px,calc(100vw - 32px));height:min(74vh,720px);box-sizing:border-box;border:0;border-radius:var(--dsw-radius-panel,var(--dsw-radius-lg));background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;box-shadow:var(--dsw-elevation-prominent);overflow:hidden;outline:none;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.pf-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 16px 12px 18px;flex:none}
.pf-head__titlewrap{display:flex;align-items:flex-start;gap:10px;min-width:0}
.pf-head__icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary)}
.pf-head__title{font-size:15px;font-weight:600;line-height:1.35;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.pf-head__sub{margin-top:2px;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.pf-head__actions{flex:none;display:flex;align-items:center;gap:4px}
.pf-iconbtn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.pf-iconbtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.pf-iconbtn:disabled{opacity:.5;cursor:default}
.pf-filterbtn{flex:none;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 9px;margin-right:2px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap}
.pf-filterbtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.pf-filterbtn[aria-expanded="true"],.pf-filterbtn.is-active{background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-primary)}
.pf-filterbtn svg{flex:none;width:14px;height:14px}
.pf-filter-scrim{position:absolute;inset:0;z-index:3}
.pf-filterpop{position:absolute;top:54px;right:16px;z-index:4;box-sizing:border-box;width:min(320px,calc(100vw - 32px));padding:12px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent)}
.pf-filterpop__head{display:flex;align-items:center;gap:4px;margin-bottom:8px}
.pf-filterpop__title{flex:1;min-width:0;font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pf-linkbtn{padding:2px 6px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap}
.pf-linkbtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.pf-filterpop__grid{display:grid;grid-template-columns:1fr 1fr;gap:3px}
.pf-typeopt{display:flex;align-items:center;gap:6px;padding:6px 8px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:1.4;text-align:left;cursor:pointer}
.pf-typeopt:hover{background:var(--dsw-alias-interactive-bg-hover)}
.pf-typeopt:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.pf-checkbox{flex:none;display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:4px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-bg-base)}
.pf-typeopt[aria-pressed="true"] .pf-checkbox{background:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base)}
.pf-typeopt[aria-pressed="false"] .pf-typeopt__label{color:var(--dsw-alias-label-tertiary)}
.pf-typeopt__label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-typeopt__count{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.pf-filterpop__hint{margin-top:8px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary)}
.pf-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:0 16px 10px 18px;flex:none}
.pf-seg{display:inline-flex;align-items:center;padding:2px;border-radius:9px;background:var(--dsw-alias-bg-skeleton);flex:none}
.pf-seg__btn{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:1.4;cursor:pointer;white-space:nowrap}
.pf-seg__btn[aria-pressed="true"]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-weight:500}
.pf-seg__btn:disabled{opacity:.45;cursor:default}
.pf-seg__count{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.pf-toggle{flex:none;display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.4;cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
.pf-toggle:hover{background:var(--dsw-alias-interactive-bg-hover)}
.pf-toggle[aria-pressed="true"]{background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-primary)}
.pf-search{display:flex;align-items:center;gap:7px;flex:1;min-width:180px;box-sizing:border-box;height:32px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary)}
.pf-search:focus-within{border-color:var(--dsw-alias-brand-primary)}
.pf-search svg{flex:none}
.pf-search input{flex:1;min-width:0;border:0;outline:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.4}
.pf-search input::placeholder{color:var(--dsw-alias-label-tertiary)}
.pf-banner{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 16px 8px 18px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.45;flex:none}
.pf-banner button,.pf-retry{flex:none;padding:2px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;cursor:pointer}
.pf-retry{padding:4px 12px;font-size:12.5px}
.pf-banner button:hover,.pf-retry:hover{border-color:var(--dsw-alias-brand-primary)}
.pf-body{flex:1;min-height:120px;overflow-y:auto;padding:0 8px 8px}
.pf-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.pf-groups{display:flex;flex-direction:column;gap:2px}
.pf-group{display:flex;flex-direction:column;gap:0}
.pf-group__head{display:flex;align-items:center;gap:2px;margin:2px 0;border-radius:10px;background:var(--dsw-alias-bg-skeleton);padding:0 4px 0 0}
.pf-group__filter{flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:8px 8px 8px 12px;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.pf-group__filter:hover{background:var(--dsw-alias-interactive-bg-hover)}
.pf-group__filter:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.pf-group__dot{flex:none;width:9px;height:9px;border-radius:50%;background:var(--pf-session-color)}
.pf-group__title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600;line-height:1.4;color:var(--pf-session-color)}
.pf-group__count{flex:none;font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.pf-group__time{margin-left:auto;flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;font-variant-numeric:tabular-nums}
.pf-group__toggle{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.pf-group__toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.pf-group__chev{transition:transform .15s ease}
.pf-group__toggle[aria-expanded="false"] .pf-group__chev{transform:rotate(-90deg)}
.pf-row{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;border-radius:10px;padding:0}
.pf-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.pf-row::before{content:"";position:absolute;left:2px;top:6px;bottom:6px;width:3px;border-radius:2px;background:var(--pf-session-color,transparent)}
.pf-row__main{grid-column:1;display:flex;align-items:flex-start;gap:10px;min-width:0;padding:9px 8px 2px 14px;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.pf-row__main[aria-disabled="true"]{cursor:default}
.pf-row__fileicon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;margin-top:1px;border-radius:8px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary)}
.pf-row__main[aria-disabled="false"]:hover .pf-row__fileicon,.pf-row__main[aria-disabled="false"]:focus-visible .pf-row__fileicon{color:var(--dsw-alias-brand-primary)}
.pf-row__main:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.pf-row__body{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.pf-row__title{display:flex;align-items:center;gap:6px;min-width:0}
.pf-row__name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px;font-weight:500;line-height:1.45;color:var(--dsw-alias-label-primary)}
.pf-badges{display:inline-flex;align-items:center;gap:4px;flex:none}
.pf-badge{display:inline-flex;align-items:center;padding:1px 6px;border-radius:5px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.5;font-weight:400;white-space:nowrap}
.pf-badge[data-source="delivered"]{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent);color:var(--dsw-alias-brand-primary)}
.pf-badge[data-kind="missing"]{background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-tertiary)}
.pf-badge[data-kind="folder"]{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);color:var(--dsw-alias-label-primary)}
.pf-row__desc{font-size:12.5px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-row__path{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-row__line{grid-column:1;display:flex;align-items:center;min-width:0;padding:1px 8px 9px 56px;font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.pf-row__rest{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-row__actions{grid-column:2;grid-row:1 / span 2;display:flex;align-items:center;gap:0;padding:5px 6px 0 0}
.pf-session{display:inline-flex;align-items:center;gap:5px;flex:none;margin-right:4px;padding:1px 7px;border:1px solid color-mix(in srgb, var(--pf-session-color) 30%, transparent);border-radius:6px;background:color-mix(in srgb, var(--pf-session-color) 10%, transparent);color:var(--pf-session-color);font:inherit;font-size:11.5px;font-weight:500;line-height:1.5;white-space:nowrap;cursor:pointer}
.pf-session:hover{background:color-mix(in srgb, var(--pf-session-color) 18%, transparent)}
.pf-session:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.pf-session::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:currentColor}
.pf-filterbar{display:flex;align-items:center;gap:8px;flex:none;padding:0 16px 8px 18px;font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-tertiary)}
.pf-chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:4px 9px;border:1px solid color-mix(in srgb, var(--pf-session-color) 30%, transparent);border-radius:8px;background:color-mix(in srgb, var(--pf-session-color) 10%, transparent);color:var(--pf-session-color);font:inherit;font-size:12px;font-weight:500;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.pf-chip:hover{background:color-mix(in srgb, var(--pf-session-color) 18%, transparent)}
.pf-chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.pf-chip__dot{flex:none;width:7px;height:7px;border-radius:50%;background:currentColor}
.pf-chip__x{flex:none;display:inline-flex}
.pf-filterbar__hint{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-clear{margin-left:auto;flex:none;padding:4px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap}
.pf-clear:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary)}
.pf-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:44px 20px;text-align:center;color:var(--dsw-alias-label-secondary)}
.pf-state__title{font-size:13.5px;font-weight:500;color:var(--dsw-alias-label-primary)}
.pf-state__hint{max-width:420px;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.pf-state__icon{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary)}
.pf-spinner{width:18px;height:18px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);animation:pf-spin .8s linear infinite}
@keyframes pf-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion: reduce){.pf-spinner{animation:none}}
.pf-foot{display:flex;flex-direction:column;gap:3px;flex:none;padding:9px 18px 11px;border-top:1px solid var(--dsw-alias-border-l1)}
.pf-foot__line{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.pf-foot__note{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary)}
.pf-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
@media (max-width:560px){.pf-dialog{width:calc(100vw - 16px);height:min(84vh,720px)}.pf-toolbar{padding-left:12px;padding-right:12px}.pf-head{padding-left:12px}.pf-body{padding-left:4px;padding-right:4px}}
`

    function installStyles() {
      const existing = document.getElementById(STYLE_ID)
      if (existing) existing.remove()
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = CSS
      document.head.appendChild(style)
      return () => style.remove()
    }

    /* ------------------------------------------------------------------ *
     * Trigger
     * ------------------------------------------------------------------ */

    function Trigger({ sessionId }) {
      const snapshot = useSnapshot()
      const t = copy()
      const buttonRef = useRef(null)
      const total = snapshot.data && Array.isArray(snapshot.data.files) ? snapshot.data.files.length : null
      return h(
        'button',
        {
          ref: buttonRef,
          type: 'button',
          className: 'pf-trigger',
          title: t.triggerTitle,
          'aria-label': total === null ? t.triggerTitle : t.triggerAria(total),
          'aria-haspopup': 'dialog',
          'aria-expanded': snapshot.open ? 'true' : 'false',
          onClick: () => togglePanel(sessionId, buttonRef.current),
        },
        h(FolderIcon, { size: 14 }),
        h('span', { className: 'pf-trigger__label' }, t.trigger),
        total === null ? null : h('span', { className: 'pf-trigger__count' }, String(total)),
      )
    }

    function sessionHue(sessionId) {
      const text = String(sessionId || '')
      let hash = 2166136261
      for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i)
        hash = Math.imul(hash, 16777619) >>> 0
      }
      return hash % 360
    }

    function sessionColor(sessionId) {
      if (!sessionId) return undefined
      return `color-mix(in srgb, hsl(${sessionHue(sessionId)} 78% 48%) 72%, var(--dsw-alias-label-primary))`
    }

    function FileRow({ file, currentSessionId, t, copiedPath, revealingPath, locatingPath, containedFiles, grouped, activeSessionFilter }) {
      const isFolder = file.kind === 'folder' || file.isDir === true
      const exists = file.exists !== false
      const busy = isFolder && revealingPath === file.path
      const locating = locatingPath === file.path
      const disabled = !exists || busy
      const sessions = Array.isArray(file.sessions) ? file.sessions : []
      const primary = primarySession(file)
      const sessionId = primary && primary.sessionId
      const title = sessionTitle(primary, t)
      const otherCount = Math.max(0, sessions.length - 1)
      const badges = Array.isArray(file.sources) ? file.sources : []
      const otherParts = []
      const time = formatTime(file.lastAt)
      if (time) otherParts.push(time)
      if (isFolder) {
        if (containedFiles > 0) otherParts.push(t.folderContains(containedFiles))
      } else {
        const size = formatSize(file.size)
        if (size) otherParts.push(size)
      }
      const sessionLine = t.sessionLine(title, otherCount)
      const restText = otherParts.join(' · ')
      const rowTitle = [sessionLine, ...otherParts].join(' · ')
      const actionTitle = !exists ? t.missing : busy ? t.openingFolder : isFolder ? t.openFolder : t.previewTitle
      const color = sessionColor(sessionId)
      return h(
        'li',
        { className: 'pf-row', style: color ? { '--pf-session-color': color } : undefined },
        h(
          'button',
          {
            type: 'button',
            className: 'pf-row__main',
            'aria-disabled': disabled ? 'true' : 'false',
            'aria-busy': busy ? 'true' : undefined,
            title: actionTitle,
            onClick: () => {
              if (disabled) return
              if (isFolder) revealFile(file)
              else openPreview(file, currentSessionId)
            },
          },
          h('span', { className: 'pf-row__fileicon' }, isFolder ? h(FolderIcon, { size: 18 }) : h(DocIcon, { path: file.path || file.name })),
          h(
            'span',
            { className: 'pf-row__body' },
            h(
              'span',
              { className: 'pf-row__title' },
              h('span', { className: 'pf-row__name', title: file.path }, file.name || file.path),
              h(
                'span',
                { className: 'pf-badges' },
                isFolder ? h('span', { className: 'pf-badge', 'data-kind': 'folder' }, t.folderBadge) : null,
                ...badges.map(source => h('span', {
                  key: source,
                  className: 'pf-badge',
                  'data-source': source,
                  title: t.sourceTitles[source] || '',
                }, t.sources[source] || source)),
                exists ? null : h('span', { className: 'pf-badge', 'data-kind': 'missing' }, t.missing),
              ),
            ),
            !isFolder && file.description ? h('span', { className: 'pf-row__desc', title: file.description }, file.description) : null,
            h('span', { className: 'pf-row__path', title: file.path }, file.path),
          ),
        ),
        h(
          'span',
          { className: 'pf-row__actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'pf-iconbtn',
              title: copiedPath === file.path ? t.copied : t.copyPath,
              'aria-label': copiedPath === file.path ? t.copied : t.copyPath,
              onClick: () => { copyPath(file.path) },
            },
            h(CopyIcon, { done: copiedPath === file.path }),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'pf-iconbtn',
              title: t.revealLocation,
              'aria-label': t.revealLocation,
              disabled: !exists || locating,
              onClick: () => { revealLocation(file) },
            },
            h(FolderOpenIcon),
          ),
        ),
        h(
          'div',
          { className: 'pf-row__line', title: rowTitle },
          !grouped && sessionId
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'pf-session',
                  title: t.filterBySession(title),
                  'aria-pressed': activeSessionFilter === sessionId ? 'true' : 'false',
                  onClick: () => { toggleSessionFilter(sessionId) },
                },
                sessionLine,
              )
            : null,
          restText.length > 0
            ? h('span', { className: 'pf-row__rest' }, (!grouped && sessionId ? '· ' : '') + restText)
            : null,
        ),
      )
    }

    function Panel() {
      const snapshot = useSnapshot()
      const t = copy()
      const searchRef = useRef(null)
      const dialogRef = useRef(null)
      const bodyRef = useRef(null)
      const wasOpen = useRef(false)
      const restored = useRef(false)

      useEffect(() => {
        if (!snapshot.open) {
          wasOpen.current = false
          restored.current = false
          return undefined
        }
        if (!wasOpen.current) {
          wasOpen.current = true
          const timer = setTimeout(() => {
            if (searchRef.current && typeof searchRef.current.focus === 'function') {
              try { searchRef.current.focus() } catch { /* ignore */ }
            }
          }, 0)
          return () => clearTimeout(timer)
        }
        return undefined
      }, [snapshot.open])

      useEffect(() => {
        if (!snapshot.open || !snapshot.data || restored.current) return
        restored.current = true
        const element = bodyRef.current
        if (element) element.scrollTop = savedScrollTop
      }, [snapshot.open, snapshot.data])

      useEffect(() => {
        if (!snapshot.open) return undefined
        const onKey = event => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            event.preventDefault()
            if (store.filterOpen) setStore({ filterOpen: false })
            else closePanel()
            return
          }
          if (event.key !== 'Tab') return
          const dialog = dialogRef.current
          if (!dialog) return
          const focusable = Array.from(dialog.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          )).filter(element => element.getClientRects().length > 0)
          if (focusable.length === 0) {
            event.preventDefault()
            dialog.focus()
            return
          }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = document.activeElement
          if (event.shiftKey) {
            if (active === first || !dialog.contains(active)) {
              event.preventDefault()
              last.focus()
            }
          } else if (active === last || !dialog.contains(active)) {
            event.preventDefault()
            first.focus()
          }
        }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
      }, [snapshot.open])

      const files = snapshot.data && Array.isArray(snapshot.data.files) ? snapshot.data.files : []
      const needle = snapshot.query.trim().toLowerCase()
      const typeFilter = snapshot.typeFilter
      const typeVisibleFiles = useMemo(() => {
        return files.filter(file => typeFilter[categoryOf(file)] !== false)
      }, [snapshot.data, typeFilter])
      const baseFiles = useMemo(() => {
        return snapshot.hideMissing ? typeVisibleFiles.filter(file => file.exists !== false) : typeVisibleFiles
      }, [typeVisibleFiles, snapshot.hideMissing])
      const list = useMemo(() => {
        return baseFiles.filter(file =>
          (snapshot.scope !== 'session' || inSession(file, snapshot.sessionId))
          && (snapshot.sessionFilter === null || inSession(file, snapshot.sessionFilter))
          && matchesQuery(file, needle),
        )
      }, [baseFiles, snapshot.scope, snapshot.sessionId, snapshot.sessionFilter, snapshot.query])
      const folderItemCounts = useMemo(() => {
        const counts = new Map()
        const isFolderItem = item => item.kind === 'folder' || item.isDir === true
        for (const folder of files) {
          if (!isFolderItem(folder)) continue
          const sep = String(folder.path).includes('\\') ? '\\' : '/'
          const prefix = (String(folder.path).endsWith(sep) ? String(folder.path) : String(folder.path) + sep).toLowerCase()
          let count = 0
          for (const item of baseFiles) {
            if (isFolderItem(item)) continue
            if (String(item.path).toLowerCase().startsWith(prefix)) count += 1
          }
          counts.set(folder.path, count)
        }
        return counts
      }, [files, baseFiles])
      const categoryCounts = useMemo(() => {
        const counts = {}
        for (const type of TYPE_ORDER) counts[type] = 0
        for (const file of files) {
          const category = categoryOf(file)
          counts[category] = (counts[category] || 0) + 1
        }
        return counts
      }, [snapshot.data])
      const sessionIndex = useMemo(() => {
        const map = new Map()
        for (const file of files) {
          for (const session of Array.isArray(file.sessions) ? file.sessions : []) {
            if (session && session.sessionId && !map.has(session.sessionId)) map.set(session.sessionId, session)
          }
        }
        return map
      }, [snapshot.data])
      const groups = useMemo(() => {
        if (!snapshot.grouped) return null
        const map = new Map()
        for (const file of list) {
          const primary = primarySession(file)
          const key = primary && primary.sessionId ? primary.sessionId : '__none__'
          let group = map.get(key)
          if (group === undefined) {
            group = { key, sessionId: key === '__none__' ? null : key, primary, items: [] }
            map.set(key, group)
          }
          group.items.push(file)
        }
        return [...map.values()]
      }, [list, snapshot.grouped])
      if (!snapshot.open) return null

      const missingCount = typeVisibleFiles.filter(file => file.exists === false).length
      const sessionCount = snapshot.sessionId ? baseFiles.filter(file => inSession(file, snapshot.sessionId)).length : 0
      const stats = snapshot.data && snapshot.data.stats ? snapshot.data.stats : null
      const total = typeVisibleFiles.length
      const selectedTypeCount = TYPE_ORDER.filter(type => typeFilter[type] !== false).length
      const filterActive = selectedTypeCount < TYPE_ORDER.length
      const loadingFirst = snapshot.loading && !snapshot.data
      const failedFirst = !snapshot.loading && snapshot.error && !snapshot.data
      const updated = snapshot.updatedAt ? formatTime(snapshot.updatedAt) : ''

      let body
      if (loadingFirst) {
        body = h(
          'div',
          { className: 'pf-state', role: 'status' },
          h('span', { className: 'pf-spinner', 'aria-hidden': true }),
          h('span', { className: 'pf-state__hint' }, t.loading),
        )
      } else if (failedFirst) {
        body = h(
          'div',
          { className: 'pf-state', role: 'alert' },
          h('span', { className: 'pf-state__icon' }, h(FolderIcon, { size: 18 })),
          h('span', { className: 'pf-state__title' }, t.loadFailed),
          h('span', { className: 'pf-state__hint' }, snapshot.error),
          h('button', { type: 'button', className: 'pf-retry', onClick: () => { load({ force: true }) } }, t.retry),
        )
      } else if (files.length === 0) {
        body = h(
          'div',
          { className: 'pf-state' },
          h('span', { className: 'pf-state__icon' }, h(FolderIcon, { size: 18 })),
          h('span', { className: 'pf-state__title' }, t.empty),
          h('span', { className: 'pf-state__hint' }, t.emptyHint),
        )
      } else if (list.length === 0) {
        body = h(
          'div',
          { className: 'pf-state', role: 'status' },
          h('span', { className: 'pf-state__title' }, t.noMatch),
          h('span', { className: 'pf-state__hint' }, t.noMatchHint),
        )
      } else if (snapshot.grouped && groups) {
        body = h(
          'div',
          { className: 'pf-groups' },
          ...groups.map(group => {
            const collapsed = snapshot.collapsedGroups[group.key] === true
            const groupTitle = sessionTitle(group.primary, t)
            const color = sessionColor(group.sessionId)
            const latest = formatTime(group.items[0] && group.items[0].lastAt)
            return h(
              'section',
              { key: group.key, className: 'pf-group' },
              h(
                'div',
                { className: 'pf-group__head', style: color ? { '--pf-session-color': color } : undefined },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'pf-group__filter',
                    disabled: !group.sessionId,
                    title: group.sessionId ? t.filterBySession(groupTitle) : undefined,
                    'aria-pressed': group.sessionId && snapshot.sessionFilter === group.sessionId ? 'true' : 'false',
                    onClick: () => { if (group.sessionId) toggleSessionFilter(group.sessionId) },
                  },
                  h('span', { className: 'pf-group__dot', 'aria-hidden': true }),
                  h('span', { className: 'pf-group__title' }, groupTitle),
                  h('span', { className: 'pf-group__count' }, t.groupCount(group.items.length)),
                  latest ? h('span', { className: 'pf-group__time' }, latest) : null,
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'pf-group__toggle',
                    'aria-expanded': collapsed ? 'false' : 'true',
                    'aria-label': collapsed ? t.expandGroup(groupTitle) : t.collapseGroup(groupTitle),
                    title: collapsed ? t.expandGroup(groupTitle) : t.collapseGroup(groupTitle),
                    onClick: () => toggleGroupCollapsed(group.key),
                  },
                  h('span', { className: 'pf-group__chev' }, h(ChevronIcon)),
                ),
              ),
              collapsed
                ? null
                : h(
                    'ul',
                    { className: 'pf-list' },
                    ...group.items.map(file => h(FileRow, {
                      key: file.path,
                      file,
                      currentSessionId: snapshot.sessionId,
                      t,
                      copiedPath: snapshot.copiedPath,
                      revealingPath: snapshot.revealingPath,
                      locatingPath: snapshot.locatingPath,
                      containedFiles: folderItemCounts.get(file.path) || 0,
                      grouped: true,
                      activeSessionFilter: snapshot.sessionFilter,
                    })),
                  ),
            )
          }),
        )
      } else {
        body = h(
          'ul',
          { className: 'pf-list' },
          ...list.map(file => h(FileRow, {
            key: file.path,
            file,
            currentSessionId: snapshot.sessionId,
            t,
            copiedPath: snapshot.copiedPath,
            revealingPath: snapshot.revealingPath,
            locatingPath: snapshot.locatingPath,
            containedFiles: folderItemCounts.get(file.path) || 0,
            grouped: false,
            activeSessionFilter: snapshot.sessionFilter,
          })),
        )
      }

      return h(
        React.Fragment,
        null,
        h('div', { className: 'pf-scrim', onClick: () => closePanel() }),
        h(
          'div',
          {
            ref: dialogRef,
            className: 'pf-dialog',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': 'pf-dialog-title',
            tabIndex: -1,
          },
          h(
            'div',
            { className: 'pf-head' },
            h(
              'div',
              { className: 'pf-head__titlewrap' },
              h('span', { className: 'pf-head__icon', 'aria-hidden': true }, h(FolderIcon, { size: 18 })),
              h(
                'div',
                null,
                h('div', { id: 'pf-dialog-title', className: 'pf-head__title' }, t.title),
                h(
                  'div',
                  { className: 'pf-head__sub', 'aria-live': 'polite' },
                  snapshot.loading ? t.refreshing : stats ? t.summary(stats.files, stats.sessions) : '',
                ),
              ),
            ),
            h(
              'div',
              { className: 'pf-head__actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'pf-filterbtn' + (snapshot.grouped ? ' is-active' : ''),
                  title: t.groupTitle,
                  'aria-label': t.group,
                  'aria-pressed': snapshot.grouped ? 'true' : 'false',
                  onClick: toggleGrouped,
                },
                h(GroupIcon),
                h('span', null, t.group),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'pf-filterbtn' + (filterActive ? ' is-active' : ''),
                  title: filterActive ? t.filterActive(selectedTypeCount) : t.filterTitle,
                  'aria-label': t.filter,
                  'aria-haspopup': 'true',
                  'aria-expanded': snapshot.filterOpen ? 'true' : 'false',
                  onClick: () => setStore({ filterOpen: !snapshot.filterOpen }),
                },
                h(FilterIcon),
                h('span', null, t.filter),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'pf-iconbtn',
                  title: t.refresh,
                  'aria-label': t.refresh,
                  disabled: snapshot.loading,
                  onClick: () => { load({ force: true }) },
                },
                h(RefreshIcon),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'pf-iconbtn',
                  title: t.close,
                  'aria-label': t.close,
                  onClick: () => closePanel(),
                },
                h(CloseIcon),
              ),
            ),
          ),
          snapshot.filterOpen
            ? h(
                React.Fragment,
                null,
                h('div', { className: 'pf-filter-scrim', onClick: () => setStore({ filterOpen: false }) }),
                h(
                  'div',
                  { className: 'pf-filterpop', role: 'group', 'aria-label': t.filterTitle },
                  h(
                    'div',
                    { className: 'pf-filterpop__head' },
                    h('span', { className: 'pf-filterpop__title' }, t.filterTitle),
                    h('button', {
                      type: 'button',
                      className: 'pf-linkbtn',
                      onClick: () => setTypeFilter(defaultTypeFilter()),
                    }, t.filterAll),
                    h('button', {
                      type: 'button',
                      className: 'pf-linkbtn',
                      onClick: () => setTypeFilter(docsOnlyTypeFilter()),
                    }, t.filterDocs),
                  ),
                  h(
                    'div',
                    { className: 'pf-filterpop__grid' },
                    ...TYPE_ORDER.map(type => {
                      const checked = typeFilter[type] !== false
                      return h(
                        'button',
                        {
                          key: type,
                          type: 'button',
                          className: 'pf-typeopt',
                          'aria-pressed': checked ? 'true' : 'false',
                          onClick: () => setTypeFilter({ ...store.typeFilter, [type]: !(store.typeFilter[type] !== false) }),
                        },
                        h('span', { className: 'pf-checkbox', 'aria-hidden': true }, checked ? h(CheckIcon) : null),
                        h('span', { className: 'pf-typeopt__label' }, t.categories[type] || type),
                        h('span', { className: 'pf-typeopt__count' }, String(categoryCounts[type] || 0)),
                      )
                    }),
                  ),
                  h('div', { className: 'pf-filterpop__hint' }, t.filterHint),
                ),
              )
            : null,
          h(
            'div',
            { className: 'pf-toolbar' },
            h(
              'div',
              { className: 'pf-seg', role: 'group', 'aria-label': t.scopeLabel },
              h(
                'button',
                {
                  type: 'button',
                  className: 'pf-seg__btn',
                  'aria-pressed': snapshot.scope === 'all' ? 'true' : 'false',
                  onClick: () => setScope('all'),
                },
                t.scopeAll,
                snapshot.data ? h('span', { className: 'pf-seg__count' }, String(baseFiles.length)) : null,
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'pf-seg__btn',
                  'aria-pressed': snapshot.scope === 'session' ? 'true' : 'false',
                  disabled: !snapshot.sessionId,
                  onClick: () => setScope('session'),
                },
                t.scopeSession,
                snapshot.data && snapshot.sessionId ? h('span', { className: 'pf-seg__count' }, String(sessionCount)) : null,
              ),
            ),
            h(
              'label',
              { className: 'pf-search' },
              h(SearchIcon),
              h('input', {
                ref: searchRef,
                type: 'search',
                value: snapshot.query,
                placeholder: t.searchPlaceholder,
                'aria-label': t.searchPlaceholder,
                onChange: event => setStore({ query: event.target.value }),
              }),
            ),
            missingCount > 0
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'pf-toggle',
                    'aria-pressed': snapshot.hideMissing ? 'true' : 'false',
                    title: t.hideMissingTitle,
                    onClick: () => setStore({ hideMissing: !snapshot.hideMissing }),
                  },
                  t.hideMissing(missingCount),
                )
              : null,
          ),
          snapshot.sessionFilter
            ? (() => {
                const session = sessionIndex.get(snapshot.sessionFilter)
                const title = session ? sessionTitle(session, t) : snapshot.sessionFilter
                const color = sessionColor(snapshot.sessionFilter)
                return h(
                  'div',
                  { className: 'pf-filterbar' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'pf-chip',
                      style: color ? { '--pf-session-color': color } : undefined,
                      title: t.clearFilter,
                      onClick: clearSessionFilter,
                    },
                    h('span', { className: 'pf-chip__dot', 'aria-hidden': true }),
                    h('span', null, t.sessionLine(title, 0)),
                    h('span', { className: 'pf-chip__x', 'aria-hidden': true }, h(CloseIcon)),
                  ),
                  h('span', { className: 'pf-filterbar__hint' }, t.onlyThisSession),
                  h('button', { type: 'button', className: 'pf-clear', onClick: clearSessionFilter }, t.clearFilter),
                )
              })()
            : null,
          snapshot.error && snapshot.data
            ? h(
                'div',
                { className: 'pf-banner', role: 'alert' },
                h('span', null, t.loadFailedDetail(snapshot.error)),
                h('button', { type: 'button', onClick: () => { load({ force: true }) } }, t.retry),
              )
            : null,
          snapshot.notice
            ? h('div', { className: 'pf-banner', role: 'alert' }, h('span', null, snapshot.notice))
            : null,
          h(
            'div',
            {
              ref: bodyRef,
              className: 'pf-body',
              onScroll: event => { savedScrollTop = event.currentTarget.scrollTop },
            },
            body,
          ),
          h(
            'div',
            { className: 'pf-foot' },
            h(
              'div',
              { className: 'pf-foot__line' },
              h('span', { 'aria-live': 'polite' }, snapshot.data ? t.countShown(list.length, total) : ''),
              updated ? h('span', null, t.updatedAt(updated)) : null,
            ),
            h('div', { className: 'pf-foot__note' }, t.footerNote),
            h('span', { className: 'pf-sr', 'aria-live': 'polite' }, snapshot.copiedPath ? t.copied : ''),
          ),
        ),
      )
    }

    return {
      // Only the version-independent `remote` root is required at activation;
      // the desktopFiles namespace is resolved lazily by resolveDesktopFilesService().
      inject: ['slots', 'locale', 'sidebarRight', 'remote'],

      apply(ctx) {
        clientCtx = ctx
        ctx.effect(installStyles)
        ctx.effect(() => {
          if (typeof ctx.on !== 'function') return () => {}
          const dispose = ctx.on('locale/change', () => setStore({}))
          return () => dispose()
        })
        ctx.effect(() => () => {
          if (copyTimer) {
            clearTimeout(copyTimer)
            copyTimer = null
          }
          store = { ...store, open: false, triggerEl: null }
        })
        ctx.slots.inject('conversation.composer.dock', () =>
          ctx.slots.register(
            {
              name: 'conversation.composer.dock',
              id: 'dsh-produced-files',
              order: 5,
              inject: sessionId => ({ sessionId }),
            },
            Trigger,
          ),
        )
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'dsh-produced-files-panel',
              order: 5,
            },
            Panel,
          ),
        )
      },
    }
  },
})
