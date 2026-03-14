import { Link } from 'react-router-dom';
import './NotFoundPage.css';

function NotFoundPage() {
  return (
    <div className="not-found-container">
      <h1 className="not-found-code">404</h1>
      <p className="not-found-message">页面未找到</p>
      <Link to="/" className="not-found-link">
        返回首页
      </Link>
    </div>
  );
}

export default NotFoundPage;
