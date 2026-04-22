import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <div className="notfound-page">
      <h1>404</h1>
      <p>We could not find that page.</p>
      <Link className="primary-btn" to="/">
        Back Home
      </Link>
    </div>
  );
}

export default NotFoundPage;