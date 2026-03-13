import './page.css'

export function AskQuestionPage() {
  return (
    <section className="page-card placeholder-page">
      <span className="home-page__eyebrow">创作中心</span>
      <h1 className="page-title">发布问题</h1>
      <p className="page-desc">该页面受登录保护，后续会接入 Markdown 编辑器和表单校验。</p>
      <div className="placeholder-page__panel">
        <strong>支持 Markdown</strong>
        <span>后续会提供标题、分类、封面和正文编辑区，支持实时预览。</span>
      </div>
    </section>
  )
}
