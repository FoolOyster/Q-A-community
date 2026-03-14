import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { questionApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useDialog } from '../hooks/useDialog';
import './AskQuestionPage.css';
import 'highlight.js/styles/github.css';

function AskQuestionPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { showAlert } = useDialog();
  const [searchParams] = useSearchParams();
  const questionId = searchParams.get('questionId');
  const isEditMode = !!questionId;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [cover, setCover] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 常用标签列表
  const popularTags = ['Vue', 'React', 'JavaScript', 'TypeScript', 'Node.js', 'Python', 'Java', 'CSS', 'HTML'];

  // 加载问题数据（编辑模式）
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (isEditMode && questionId) {
      loadQuestion();
    }
  }, [isAuthenticated, isEditMode, questionId]);

  const loadQuestion = async () => {
    if (!questionId) return;

    setLoading(true);
    try {
      const response = await questionApi.getQuestionById(Number(questionId));
      const question = response.data.data;
      setTitle(question.title);
      setContent(question.content);
      setTags(question.tags || []);
      setCover(question.cover);
    } catch (err: any) {
      setError(err.response?.data?.message || '加载问题失败');
    } finally {
      setLoading(false);
    }
  };

  // 插入Markdown语法
  const insertMarkdown = useCallback((before: string, after: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    const newText = content.substring(0, start) + before + selectedText + after + content.substring(end);

    setContent(newText);

    // 设置光标位置
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + before.length + selectedText.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  }, [content]);

  // 快捷键处理
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'b':
          e.preventDefault();
          insertMarkdown('**', '**');
          break;
        case 'i':
          e.preventDefault();
          insertMarkdown('*', '*');
          break;
        case 'k':
          e.preventDefault();
          insertMarkdown('[', '](url)');
          break;
        case 's':
          e.preventDefault();
          handleSubmit(e as any);
          break;
      }
    }
  }, [insertMarkdown]);

  // 添加标签
  const handleAddTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (trimmedTag && !tags.includes(trimmedTag) && tags.length < 5) {
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  // 删除标签
  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  // 提交表单
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('请输入标题');
      return;
    }

    if (!content.trim()) {
      setError('请输入内容');
      return;
    }

    setIsSaving(true);

    try {
      const data = {
        title: title.trim(),
        content: content.trim(),
        tags,
        cover,
      };

      if (isEditMode && questionId) {
        await questionApi.updateQuestion(Number(questionId), data);
        await showAlert({
          title: '更新成功',
          message: '问题内容已更新。',
          variant: 'success',
        });
        navigate(`/questions/${questionId}`);
      } else {
        const response = await questionApi.createQuestion(data);
        await showAlert({
          title: '发布成功',
          message: '问题已成功发布。',
          variant: 'success',
        });
        navigate(`/questions/${response.data.data.id}`);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || '操作失败');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-state">加载中...</div>;
  }

  return (
    <div className="ask-question-container">
      <div className="ask-question-header">
        <h1 className="ask-question-title">{isEditMode ? '编辑问题' : '写问题'}</h1>
        <p className="ask-question-subtitle">
          使用 Markdown 格式编写问题，支持代码高亮、表格等
        </p>
      </div>

      {error && <div className="ask-question-error">{error}</div>}

      <form onSubmit={handleSubmit} className="ask-question-form">
        {/* 标题输入 */}
        <div className="form-group">
          <label className="form-label">标题</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="请输入问题标题..."
            className="form-input"
            maxLength={100}
          />
          <div className="form-hint">{title.length}/100</div>
        </div>

        {/* 标签选择 */}
        <div className="form-group">
          <label className="form-label">标签 (最多5个)</label>
          <div className="tags-input-container">
            <div className="selected-tags">
              {tags.map((tag) => (
                <span key={tag} className="selected-tag">
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="tag-remove-button"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            {tags.length < 5 && (
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag(tagInput);
                  }
                }}
                placeholder="输入标签后按回车..."
                className="tag-input"
              />
            )}
          </div>
          <div className="popular-tags">
            <span className="popular-tags-label">常用标签:</span>
            {popularTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => handleAddTag(tag)}
                className="popular-tag-button"
                disabled={tags.includes(tag) || tags.length >= 5}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* 封面URL */}
        <div className="form-group">
          <label className="form-label">封面图片 (可选)</label>
          <input
            type="url"
            value={cover || ''}
            onChange={(e) => setCover(e.target.value || null)}
            placeholder="请输入图片URL..."
            className="form-input"
          />
        </div>

        {/* Markdown编辑器和预览 */}
        <div className="form-group">
          <label className="form-label">
            内容
            <span className="form-label-hint">
              支持快捷键: Ctrl+B 加粗, Ctrl+I 斜体, Ctrl+K 链接, Ctrl+S 保存
            </span>
          </label>
          <div className="editor-container">
            {/* 工具栏 */}
            <div className="editor-toolbar">
              <button
                type="button"
                onClick={() => insertMarkdown('# ', '')}
                className="toolbar-button"
                title="标题"
              >
                H
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('**', '**')}
                className="toolbar-button"
                title="加粗 (Ctrl+B)"
              >
                <strong>B</strong>
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('*', '*')}
                className="toolbar-button"
                title="斜体 (Ctrl+I)"
              >
                <em>I</em>
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('[', '](url)')}
                className="toolbar-button"
                title="链接 (Ctrl+K)"
              >
                🔗
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('```\n', '\n```')}
                className="toolbar-button"
                title="代码块"
              >
                {'</>'}
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('`', '`')}
                className="toolbar-button"
                title="行内代码"
              >
                `code`
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('- ', '')}
                className="toolbar-button"
                title="列表"
              >
                ≡
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('> ', '')}
                className="toolbar-button"
                title="引用"
              >
                "
              </button>
            </div>

            {/* 编辑器和预览 */}
            <div className="editor-split">
              <div className="editor-pane">
                <div className="pane-header">编辑</div>
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="请输入问题内容，支持 Markdown 格式..."
                  className="editor-textarea"
                />
              </div>
              <div className="preview-pane">
                <div className="pane-header">预览</div>
                <div className="preview-content">
                  {content ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                      {content}
                    </ReactMarkdown>
                  ) : (
                    <div className="preview-empty">预览区域</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 提交按钮 */}
        <div className="form-actions">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="cancel-button"
            disabled={isSaving}
          >
            取消
          </button>
          <button type="submit" className="submit-button" disabled={isSaving}>
            {isSaving ? '保存中...' : isEditMode ? '更新问题' : '发布问题'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AskQuestionPage;
