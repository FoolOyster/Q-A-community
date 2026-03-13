import './page.css'

export function ProfilePage() {
  return (
    <section className="page-card placeholder-page">
      <span className="home-page__eyebrow">个人中心</span>
      <h1 className="page-title">个人中心</h1>
      <p className="page-desc">这里会展示个人资料、积分统计、我的问题和我的回答。</p>
      <div className="placeholder-page__panel">
        <strong>资料概览</strong>
        <span>后续会接入个人信息、积分、获赞、浏览量和采纳次数统计。</span>
      </div>
      <div className="placeholder-page__panel">
        <strong>内容管理</strong>
        <span>后续会增加“我的问题”和“我的回答”分页列表，并支持快捷管理。</span>
      </div>
    </section>
  )
}
