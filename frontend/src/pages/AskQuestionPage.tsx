import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MarkdownContent } from '../components/MarkdownContent'
import { http } from '../lib/http'
import { useAuth } from '../hooks/useAuth'
import type { AuthResponse } from '../types/auth'
import type { QuestionItem } from '../types/question'
import './page.css'

const CATEGORIES = ['前端开发', '后端开发', '数据库', '算法', '工程化', '职场交流']
const AUTO_SAVE_INTERVAL = 8000
const TOOLBAR_GROUPS = [
  [
    { label: '加粗', action: 'bold', shortcut: 'Ctrl/Cmd+B' },
    { label: '斜体', action: 'italic', shortcut: 'Ctrl/Cmd+I' },
    { label: '链接', action: 'link', shortcut: 'Ctrl/Cmd+K' },
    { label: '图片', action: 'image', shortcut: 'Ctrl/Cmd+Shift+I' },
  ],
  [
    { label: '标题', action: 'heading', shortcut: 'Ctrl/Cmd+Shift+H' },
    { label: '引用', action: 'quote', shortcut: 'Ctrl/Cmd+Shift+Q' },
    { label: '无序列表', action: 'bullet', shortcut: 'Ctrl/Cmd+Shift+L' },
    { label: '有序列表', action: 'ordered', shortcut: 'Ctrl/Cmd+Shift+O' },
    { label: '任务列表', action: 'task', shortcut: 'Ctrl/Cmd+Shift+T' },
  ],
  [
    { label: '行内代码', action: 'inlineCode', shortcut: '反引号' },
    { label: '代码块', action: 'codeBlock', shortcut: 'Ctrl/Cmd+Shift+C' },
    { label: '分割线', action: 'divider', shortcut: 'Ctrl/Cmd+Shift+D' },
    { label: '保存草稿', action: 'saveDraft', shortcut: 'Ctrl/Cmd+S' },
    { label: '撤销', action: 'undo', shortcut: 'Ctrl/Cmd+Z' },
    { label: '重做', action: 'redo', shortcut: 'Ctrl/Cmd+Shift+Z' },
  ],
]

interface EditorDraft {
  title: string
  category: string
  tagsInput: string
  content: string
  cover: string
  updatedAt: number
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof error.response === 'object' &&
    error.response !== null &&
    'data' in error.response &&
    typeof error.response.data === 'object' &&
    error.response.data !== null &&
    'message' in error.response.data &&
    typeof error.response.data.message === 'string'
  ) {
    return error.response.data.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return '操作失败，请稍后重试'
}

function createDraftKey(questionId?: number | null) {
  return questionId ? `ask-question-draft:${questionId}` : 'ask-question-draft:new'
}

function buildInitialDraft(): EditorDraft {
  return {
    title: '',
    category: '',
    tagsInput: '',
    content: '',
    cover: '',
    updatedAt: Date.now(),
  }
}

function mergeQuestionToDraft(question: QuestionItem): EditorDraft {
  const matchedCategory = question.tags.find((tag) => CATEGORIES.includes(tag)) || ''
  const customTags = question.tags.filter((tag) => tag !== matchedCategory)

  return {
    title: question.title,
    category: matchedCategory,
    tagsInput: customTags.join(', '),
    content: question.content,
    cover: question.cover || '',
    updatedAt: Date.now(),
  }
}

function parseTags(category: string, tagsInput: string) {
  const customTags = tagsInput
    .split(/[，,\s]+/)
    .map((tag) => tag.trim())
    .filter(Boolean)

  return Array.from(new Set([category, ...customTags].filter(Boolean)))
}

function applyWrap(text: string, selectionStart: number, selectionEnd: number, prefix: string, suffix = prefix) {
  const before = text.slice(0, selectionStart)
  const selected = text.slice(selectionStart, selectionEnd)
  const after = text.slice(selectionEnd)
  const nextText = `${before}${prefix}${selected || '内容'}${suffix}${after}`
  const cursorStart = selectionStart + prefix.length
  const cursorEnd = cursorStart + (selected || '内容').length

  return {
    nextText,
    cursorStart,
    cursorEnd,
  }
}

function insertBlock(text: string, selectionStart: number, selectionEnd: number, blockPrefix: string) {
  const selected = text.slice(selectionStart, selectionEnd) || '内容'
  const replaced = selected
    .split('\n')
    .map((line) => `${blockPrefix}${line}`)
    .join('\n')

  return applyWrap(text, selectionStart, selectionEnd, '', '').nextText.replace(selected, replaced)
}

export function AskQuestionPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [searchParams] = useSearchParams()
  const questionIdParam = searchParams.get('questionId')
  const editingQuestionId = questionIdParam ? Number(questionIdParam) : null
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const undoStackRef = useRef<string[]>([])
  const redoStackRef = useRef<string[]>([])

  const [draft, setDraft] = useState<EditorDraft>(buildInitialDraft)
  const [isLoading, setIsLoading] = useState(Boolean(editingQuestionId))
  const [isSubmitting, setIsSubmitting] = useState(false)
  // 控制右侧预览面板显隐，兼顾桌面双栏与移动端切换查看
  const [isPreviewVisible, setIsPreviewVisible] = useState(true)
  const [saveMessage, setSaveMessage] = useState('')
  const [error, setError] = useState('')

  const draftKey = useMemo(() => createDraftKey(editingQuestionId), [editingQuestionId])
  const isEditMode = Boolean(editingQuestionId)
  const parsedTags = useMemo(() => parseTags(draft.category, draft.tagsInput), [draft.category, draft.tagsInput])
  const wordCount = useMemo(() => draft.content.trim().length, [draft.content])

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', {
        replace: true,
        state: { redirectTo: isEditMode && editingQuestionId ? `/questions/ask?questionId=${editingQuestionId}` : '/questions/ask' },
      })
    }
  }, [editingQuestionId, isAuthenticated, isEditMode, navigate])

  useEffect(() => {
    let isMounted = true

    async function loadInitialData() {
      setError('')

      const localDraftRaw = window.localStorage.getItem(draftKey)
      const localDraft = localDraftRaw ? (JSON.parse(localDraftRaw) as EditorDraft) : null

      if (!editingQuestionId) {
        if (localDraft && isMounted) {
          setDraft(localDraft)
          setSaveMessage('已恢复本地草稿')
        }
        setIsLoading(false)
        return
      }

      try {
        const response = await http.get<AuthResponse<QuestionItem>>(`/questions/${editingQuestionId}`)
        const serverDraft = mergeQuestionToDraft(response.data.data)
        const nextDraft =
          localDraft && localDraft.updatedAt > serverDraft.updatedAt ? localDraft : serverDraft

        if (isMounted) {
          setDraft(nextDraft)
          setSaveMessage(localDraft ? '已加载问题内容，并恢复最新草稿' : '已加载已有问题内容')
        }
      } catch (requestError) {
        if (isMounted) {
          setError(getErrorMessage(requestError))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void loadInitialData()

    return () => {
      isMounted = false
    }
  }, [draftKey, editingQuestionId])

  useEffect(() => {
    if (isLoading) {
      return
    }

    const timer = window.setInterval(() => {
      const snapshot = {
        ...draft,
        updatedAt: Date.now(),
      }

      if (!snapshot.title && !snapshot.content && !snapshot.tagsInput && !snapshot.cover) {
        return
      }

      window.localStorage.setItem(draftKey, JSON.stringify(snapshot))
      setSaveMessage(`草稿已自动保存 · ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`)
    }, AUTO_SAVE_INTERVAL)

    return () => {
      window.clearInterval(timer)
    }
  }, [draft, draftKey, isLoading])

  function updateDraft<K extends keyof EditorDraft>(key: K, value: EditorDraft[K]) {
    setDraft((prev) => ({
      ...prev,
      [key]: value,
      updatedAt: Date.now(),
    }))
  }

  function pushHistorySnapshot(previousContent: string) {
    undoStackRef.current.push(previousContent)
    if (undoStackRef.current.length > 200) {
      undoStackRef.current.shift()
    }
    redoStackRef.current = []
  }

  function setTextareaSelection(start: number, end: number) {
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(start, end)
    })
  }

  function handleToolbarWrap(prefix: string, suffix = prefix) {
    const textarea = textareaRef.current

    if (!textarea) {
      return
    }

    const { nextText, cursorStart, cursorEnd } = applyWrap(
      draft.content,
      textarea.selectionStart,
      textarea.selectionEnd,
      prefix,
      suffix,
    )

    if (nextText !== draft.content) {
      pushHistorySnapshot(draft.content)
    }
    updateDraft('content', nextText)
    setTextareaSelection(cursorStart, cursorEnd)
  }

  function handleToolbarBlock(blockPrefix: string) {
    const textarea = textareaRef.current

    if (!textarea) {
      return
    }

    const nextText = insertBlock(
      draft.content,
      textarea.selectionStart,
      textarea.selectionEnd,
      blockPrefix,
    )

    if (nextText !== draft.content) {
      pushHistorySnapshot(draft.content)
    }
    updateDraft('content', nextText)
  }

  function handleToolbarInsert(text: string) {
    const textarea = textareaRef.current

    if (!textarea) {
      return
    }

    const { nextText, cursorStart, cursorEnd } = applyWrap(
      draft.content,
      textarea.selectionStart,
      textarea.selectionEnd,
      text,
      '',
    )

    pushHistorySnapshot(draft.content)
    updateDraft('content', nextText)
    setTextareaSelection(cursorStart, cursorEnd)
  }

  function handleUndo() {
    if (undoStackRef.current.length === 0) {
      return
    }

    const previous = undoStackRef.current.pop()

    if (typeof previous === 'undefined') {
      return
    }

    redoStackRef.current.push(draft.content)
    updateDraft('content', previous)
  }

  function handleRedo() {
    if (redoStackRef.current.length === 0) {
      return
    }

    const next = redoStackRef.current.pop()

    if (typeof next === 'undefined') {
      return
    }

    undoStackRef.current.push(draft.content)
    updateDraft('content', next)
  }

  function saveDraftNow() {
    const snapshot = {
      ...draft,
      updatedAt: Date.now(),
    }

    window.localStorage.setItem(draftKey, JSON.stringify(snapshot))
    setSaveMessage(`草稿已手动保存 · ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`)
  }

  function handleToolbarAction(action: string) {
    switch (action) {
      case 'bold':
        handleToolbarWrap('**')
        return
      case 'italic':
        handleToolbarWrap('*')
        return
      case 'link':
        handleToolbarWrap('[', '](https://)')
        return
      case 'image':
        handleToolbarWrap('![图片描述](', ')')
        return
      case 'heading':
        handleToolbarBlock('# ')
        return
      case 'quote':
        handleToolbarBlock('> ')
        return
      case 'bullet':
        handleToolbarBlock('- ')
        return
      case 'ordered':
        handleToolbarBlock('1. ')
        return
      case 'task':
        handleToolbarBlock('- [ ] ')
        return
      case 'inlineCode':
        handleToolbarWrap('`')
        return
      case 'codeBlock':
        handleToolbarWrap('\n```ts\n', '\n```\n')
        return
      case 'divider':
        handleToolbarInsert('\n---\n')
        return
      case 'saveDraft':
        saveDraftNow()
        return
      case 'undo':
        handleUndo()
        return
      case 'redo':
        handleRedo()
        return
      default:
    }
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const isMeta = event.ctrlKey || event.metaKey

    if (event.key === 'Tab') {
      event.preventDefault()
      handleToolbarWrap('  ', '')
      return
    }

    if (!isMeta) {
      return
    }

    const lowerKey = event.key.toLowerCase()

    if (lowerKey === 'b') {
      event.preventDefault()
      handleToolbarWrap('**')
    }

    if (lowerKey === 'i' && !event.shiftKey) {
      event.preventDefault()
      handleToolbarWrap('*')
    }

    if (lowerKey === 'k') {
      event.preventDefault()
      handleToolbarWrap('[', '](https://)')
    }

    if (lowerKey === 's') {
      event.preventDefault()
      saveDraftNow()
    }

    if (lowerKey === 'z' && !event.shiftKey) {
      event.preventDefault()
      handleUndo()
    }

    if (lowerKey === 'z' && event.shiftKey) {
      event.preventDefault()
      handleRedo()
    }

    if (lowerKey === 'q' && event.shiftKey) {
      event.preventDefault()
      handleToolbarBlock('> ')
    }

    if (lowerKey === 'l' && event.shiftKey) {
      event.preventDefault()
      handleToolbarBlock('- ')
    }

    if (lowerKey === 'o' && event.shiftKey) {
      event.preventDefault()
      handleToolbarBlock('1. ')
    }

    if (lowerKey === 't' && event.shiftKey) {
      event.preventDefault()
      handleToolbarBlock('- [ ] ')
    }

    if (lowerKey === 'c' && event.shiftKey) {
      event.preventDefault()
      handleToolbarWrap('\n```ts\n', '\n```\n')
    }

    if (lowerKey === 'h' && event.shiftKey) {
      event.preventDefault()
      handleToolbarBlock('# ')
    }

    if (lowerKey === 'd' && event.shiftKey) {
      event.preventDefault()
      handleToolbarInsert('\n---\n')
    }

    if (lowerKey === 'i' && event.shiftKey) {
      event.preventDefault()
      handleToolbarWrap('![图片描述](', ')')
    }
  }

  function handleCoverUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateDraft('cover', reader.result)
        setSaveMessage('封面已载入本地草稿')
      }
    }

    reader.readAsDataURL(file)
  }

  async function handleSubmit() {
    if (!draft.title.trim()) {
      setError('标题不能为空')
      return
    }

    if (!draft.category) {
      setError('请选择一个分类')
      return
    }

    if (!draft.content.trim()) {
      setError('问题内容不能为空')
      return
    }

    setError('')
    setIsSubmitting(true)

    const payload = {
      title: draft.title.trim(),
      content: draft.content.trim(),
      tags: parsedTags,
      cover: draft.cover || null,
    }

    try {
      if (isEditMode && editingQuestionId) {
        await http.put(`/questions/${editingQuestionId}`, payload)
        window.localStorage.removeItem(draftKey)
        setSaveMessage('问题更新成功')
        navigate(`/questions/${editingQuestionId}`, { replace: true })
        return
      }

      const response = await http.post<AuthResponse<{ id: number }>>('/questions', payload)
      window.localStorage.removeItem(draftKey)
      setSaveMessage('问题发布成功')
      navigate(`/questions/${response.data.data.id}`, { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <section className="page-card placeholder-page" aria-hidden="true">
        <div className="skeleton skeleton--title" />
        <div className="skeleton skeleton--line" style={{ width: '46%' }} />
        <div className="editor-page__layout">
          <div className="editor-page__panel">
            <div className="skeleton skeleton--line" style={{ width: '35%' }} />
            <div className="skeleton" style={{ minHeight: '28rem', borderRadius: '1rem' }} />
          </div>
          <div className="editor-page__workspace">
            <div className="editor-page__panel">
              <div className="skeleton skeleton--line" style={{ width: '35%' }} />
              <div className="skeleton" style={{ minHeight: '28rem', borderRadius: '1rem' }} />
            </div>
            <div className="editor-page__panel">
              <div className="skeleton skeleton--line" style={{ width: '35%' }} />
              <div className="skeleton" style={{ minHeight: '28rem', borderRadius: '1rem' }} />
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="page-card editor-page">
      <header className="editor-page__hero">
        <div className="editor-page__hero-top">
          <button className="editor-page__back-button" type="button" onClick={() => navigate(-1)}>
            返回
          </button>
          <div className="editor-page__hero-actions">
            <button
              className="editor-page__preview-toggle"
              type="button"
              onClick={() => setIsPreviewVisible((prev) => !prev)}
            >
              {isPreviewVisible ? '隐藏预览' : '显示预览'}
            </button>
            <button className="question-detail__button" type="button" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? '保存中...' : isEditMode ? '更新问题' : '发布问题'}
            </button>
          </div>
        </div>
        <div className="editor-page__hero-body">
          <div>
            <span className="home-page__eyebrow">{isEditMode ? '编辑问题' : '发布问题'}</span>
            <h1 className="page-title editor-page__hero-title">{isEditMode ? '写问题' : '提出问题'}</h1>
            <p className="page-desc">
              左侧维护标题、分类、标签与封面，右侧专注 Markdown 编辑和实时预览，整体交互贴近专业内容编辑器。
            </p>
          </div>
          <div className="editor-page__status-card">
            <span className="editor-page__status-label">当前状态</span>
            <strong>{isEditMode ? '编辑已有问题' : '创建新问题'}</strong>
            <span className="editor-page__status-text">{saveMessage || '内容会自动保存到本地草稿'}</span>
          </div>
        </div>
      </header>

      <div className="editor-page__topbar">
        <div className="editor-page__topbar-title">
          <strong>Markdown 编辑工作区</strong>
          <span>{wordCount} 字符</span>
        </div>
        <div className="editor-page__topbar-actions">
          <span className="editor-page__status-text">支持快捷键、自动保存、实时预览</span>
        </div>
      </div>

      {error ? <div className="auth-form__error">{error}</div> : null}

      <div className="editor-page__layout">
        <aside className="editor-page__sidebar">
          {/* 左侧信息区独立成卡片，贴近参考站“写文章”页的信息录入方式 */}
          <section className="editor-page__panel">
            <div className="editor-page__panel-header">
              <strong>问题标题</strong>
              <span>必填</span>
            </div>
            <div className="auth-form__group">
              <input
                id="question-title"
                className="auth-form__input editor-page__title-input"
                value={draft.title}
                onChange={(event) => updateDraft('title', event.target.value)}
                placeholder="输入问题标题..."
              />
            </div>
          </section>

          <section className="editor-page__panel">
            <div className="editor-page__panel-header">
              <strong>问题分类</strong>
              <span>单选</span>
            </div>
            <div className="auth-form__group">
              <select
                id="question-category"
                className="editor-page__select"
                value={draft.category}
                onChange={(event) => updateDraft('category', event.target.value)}
              >
                <option value="">请选择分类</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </section>

          <section className="editor-page__panel">
            <div className="editor-page__panel-header">
              <strong>问题标签</strong>
              <span>可选</span>
            </div>
            <div className="auth-form__group">
              <input
                id="question-tags"
                className="auth-form__input"
                value={draft.tagsInput}
                onChange={(event) => updateDraft('tagsInput', event.target.value)}
                placeholder="用逗号分隔，如：React, TypeScript"
              />
            </div>
            {parsedTags.length > 0 ? (
              <div className="editor-page__tags-preview">
                {parsedTags.map((tag) => (
                  <span key={tag} className="question-detail__tag">
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </section>

          <section className="editor-page__panel">
            <div className="editor-page__panel-header">
              <strong>封面图片</strong>
              <span>可选</span>
            </div>
            <div className="auth-form__group">
              <label className="editor-page__upload-button" htmlFor="question-cover">
                选择图片
              </label>
              <input
                id="question-cover"
                className="editor-page__file-input"
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
              />
            </div>
            <div className="auth-form__group">
              <label className="auth-form__label" htmlFor="question-cover-url">
                或手动输入图片地址
              </label>
              <input
                id="question-cover-url"
                className="auth-form__input"
                value={draft.cover}
                onChange={(event) => updateDraft('cover', event.target.value)}
                placeholder="输入图片 URL..."
              />
            </div>
            <p className="editor-page__cover-tip">支持 JPEG、PNG、WebP、GIF；当前会保存到问题封面字段。</p>
            {draft.cover ? (
              <div className="editor-page__cover-preview">
                <img src={draft.cover} alt="问题封面预览" />
              </div>
            ) : null}
          </section>

          <section className="editor-page__panel">
            <div className="editor-page__panel-header">
              <strong>编辑器状态</strong>
              <span>{wordCount} 字符</span>
            </div>
            <div className="editor-page__helper-list">
              <span>• 自动保存：每 8 秒本地保存一次</span>
              <span>• `Ctrl/Cmd + S` 手动保存草稿</span>
              <span>• `Ctrl/Cmd + Z / Shift + Z` 撤销与重做</span>
              <span>• 支持标题、引用、任务列表、链接、图片、代码块</span>
            </div>
          </section>
        </aside>

        <div className="editor-page__workspace">
          <section className="editor-page__panel editor-page__panel--editor">
            <div className="editor-page__panel-header">
              <strong>编辑</strong>
              <span>{wordCount} 字符</span>
            </div>

            <div className="editor-page__toolbar">
              {TOOLBAR_GROUPS.map((group, groupIndex) => (
                <div key={groupIndex} className="editor-page__tool-group">
                  {group.map((tool) => (
                    <button
                      key={tool.action}
                      type="button"
                      className="editor-page__tool"
                      onClick={() => handleToolbarAction(tool.action)}
                      title={tool.shortcut}
                    >
                      {tool.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>

            <textarea
              ref={textareaRef}
              className="editor-page__editor"
              value={draft.content}
              onChange={(event) => {
                if (event.target.value !== draft.content) {
                  pushHistorySnapshot(draft.content)
                }
                updateDraft('content', event.target.value)
              }}
              onKeyDown={handleEditorKeyDown}
              placeholder="在这里输入 Markdown 内容..."
            />
          </section>

          <section
            className={`editor-page__panel editor-page__panel--preview${isPreviewVisible ? '' : ' is-hidden'}`}
          >
            <div className="editor-page__panel-header">
              <strong>预览</strong>
              <span>与最终发布效果保持一致</span>
            </div>
            <div className="editor-page__preview">
              {draft.content.trim() ? (
                <MarkdownContent content={draft.content} />
              ) : (
                <div className="question-detail__login-tip">开始输入内容后，这里会实时显示 Markdown 预览。</div>
              )}
            </div>
          </section>
        </div>
      </div>

      <div className="editor-page__footnote">
        <span>提示：发布后会调用问题创建接口；自动保存仅保留在本地浏览器中。</span>
        {isEditMode && editingQuestionId ? <Link to={`/questions/${editingQuestionId}`}>返回问题详情</Link> : null}
      </div>
    </section>
  )
}
