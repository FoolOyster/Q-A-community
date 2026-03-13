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

  const [draft, setDraft] = useState<EditorDraft>(buildInitialDraft)
  const [isLoading, setIsLoading] = useState(Boolean(editingQuestionId))
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [error, setError] = useState('')

  const draftKey = useMemo(() => createDraftKey(editingQuestionId), [editingQuestionId])
  const isEditMode = Boolean(editingQuestionId)
  const parsedTags = useMemo(() => parseTags(draft.category, draft.tagsInput), [draft.category, draft.tagsInput])

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true, state: { redirectTo: '/questions/ask' } })
    }
  }, [isAuthenticated, navigate])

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

    updateDraft('content', nextText)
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

    if (event.key.toLowerCase() === 'b') {
      event.preventDefault()
      handleToolbarWrap('**')
    }

    if (event.key.toLowerCase() === 'i') {
      event.preventDefault()
      handleToolbarWrap('*')
    }

    if (event.key.toLowerCase() === 'k') {
      event.preventDefault()
      handleToolbarWrap('[', '](https://)')
    }

    if (event.key.toLowerCase() === 's') {
      event.preventDefault()
      const snapshot = {
        ...draft,
        updatedAt: Date.now(),
      }

      window.localStorage.setItem(draftKey, JSON.stringify(snapshot))
      setSaveMessage(`草稿已手动保存 · ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`)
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
          <div className="editor-page__panel">
            <div className="skeleton skeleton--line" style={{ width: '35%' }} />
            <div className="skeleton" style={{ minHeight: '28rem', borderRadius: '1rem' }} />
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="page-card editor-page">
      <div className="editor-page__topbar">
        <div>
          <span className="home-page__eyebrow">{isEditMode ? '编辑问题' : '发布问题'}</span>
          <h1 className="page-title">{isEditMode ? '编辑你的问题' : '写下你的问题'}</h1>
          <p className="page-desc">
            支持 Markdown、快捷键和本地草稿自动保存。自动保存仅保存到本地草稿，不等同于发布。
          </p>
        </div>
        <div className="editor-page__status">
          {saveMessage ? <span className="editor-page__status-text">{saveMessage}</span> : null}
          <button className="question-detail__button" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? '保存中...' : isEditMode ? '保存修改' : '发布问题'}
          </button>
        </div>
      </div>

      {error ? <div className="auth-form__error">{error}</div> : null}

      <div className="editor-page__meta-grid">
        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="question-title">
            标题
          </label>
          <input
            id="question-title"
            className="auth-form__input"
            value={draft.title}
            onChange={(event) => updateDraft('title', event.target.value)}
            placeholder="请用一句话清晰描述你的问题"
          />
        </div>

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="question-category">
            分类
          </label>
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

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="question-tags">
            标签
          </label>
          <input
            id="question-tags"
            className="auth-form__input"
            value={draft.tagsInput}
            onChange={(event) => updateDraft('tagsInput', event.target.value)}
            placeholder="多个标签用逗号或空格分隔"
          />
        </div>

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="question-cover">
            上传封面
          </label>
          <input id="question-cover" className="editor-page__file-input" type="file" accept="image/*" onChange={handleCoverUpload} />
        </div>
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

      {draft.cover ? (
        <div className="editor-page__cover-preview">
          <img src={draft.cover} alt="问题封面预览" />
        </div>
      ) : null}

      <div className="editor-page__toolbar">
        <button type="button" className="editor-page__tool" onClick={() => handleToolbarWrap('**')} title="Ctrl/Cmd + B">
          加粗
        </button>
        <button type="button" className="editor-page__tool" onClick={() => handleToolbarWrap('*')} title="Ctrl/Cmd + I">
          斜体
        </button>
        <button type="button" className="editor-page__tool" onClick={() => handleToolbarBlock('# ')}>
          标题
        </button>
        <button type="button" className="editor-page__tool" onClick={() => handleToolbarBlock('> ')}>
          引用
        </button>
        <button type="button" className="editor-page__tool" onClick={() => handleToolbarBlock('- ')}>
          列表
        </button>
        <button type="button" className="editor-page__tool" onClick={() => handleToolbarWrap('`')} >
          行内代码
        </button>
        <button type="button" className="editor-page__tool" onClick={() => handleToolbarWrap('\n```ts\n', '\n```\n')}>
          代码块
        </button>
        <button type="button" className="editor-page__tool" onClick={() => handleToolbarWrap('[', '](https://)')} title="Ctrl/Cmd + K">
          链接
        </button>
      </div>

      <div className="editor-page__layout">
        <section className="editor-page__panel">
          <div className="editor-page__panel-header">
            <strong>编辑区</strong>
            <span>快捷键：Ctrl/Cmd+B、I、K、S，Tab 缩进</span>
          </div>
          <textarea
            ref={textareaRef}
            className="editor-page__editor"
            value={draft.content}
            onChange={(event) => updateDraft('content', event.target.value)}
            onKeyDown={handleEditorKeyDown}
            placeholder="在这里输入 Markdown 内容..."
          />
        </section>

        <section className="editor-page__panel">
          <div className="editor-page__panel-header">
            <strong>实时预览</strong>
            <span>保存前先检查排版效果</span>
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

      <div className="editor-page__footnote">
        <span>提示：发布后会调用问题创建接口；自动保存仅保留在本地浏览器中。</span>
        {isEditMode && editingQuestionId ? <Link to={`/questions/${editingQuestionId}`}>返回问题详情</Link> : null}
      </div>
    </section>
  )
}
