import { Link, NavLink, useNavigate } from "react-router-dom";

import { brandContent } from "../data/brandContent";
import { useAuth } from "../contexts/AuthContext";
import useCartSummary from "../hooks/useCartSummary";

function Layout({ children }) {
  const { user, logout } = useAuth();
  const { count } = useCartSummary();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <Link to="/" className="brand-lockup" aria-label={`${brandContent.siteName} Home`}>
          <img src={brandContent.logoUrl} alt="Tessuto" className="brand-logo" />
        </Link>

        <nav className="main-nav">
          <a href="/#about">About</a>
          <NavLink to="/products">Shop</NavLink>
          {user && <NavLink to="/profile">Profile</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
        </nav>

        <div className="topbar-actions">
          <NavLink to="/cart" className="cart-pill">
            Cart
            <span>{count}</span>
          </NavLink>

          {user ? (
            <button className="ghost-btn" type="button" onClick={handleLogout}>
              Logout
            </button>
          ) : (
            <NavLink to="/auth" className="ghost-btn link-btn">
              Login
            </NavLink>
          )}
        </div>
      </header>

      <main className="page-wrap">{children}</main>

      <footer className="footer">
        <p>{brandContent.siteName} | Premium Clothing</p>
        <div className="footer-links">
          {brandContent.policies.map((policy) => (
            <a key={policy.href} href={policy.href} target="_blank" rel="noreferrer">
              {policy.label}
            </a>
          ))}
        </div>
      </footer>
    </div>
  );
}

export default Layout;