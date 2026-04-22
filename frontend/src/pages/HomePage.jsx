import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import apiClient from "../api/client";
import ProductCard from "../components/ProductCard";
import { brandContent } from "../data/brandContent";

function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState([]);

  useEffect(() => {
    apiClient
      .get("/products?limit=6&sort=newest")
      .then(({ data }) => setFeaturedProducts(data.items || []))
      .catch(() => setFeaturedProducts([]));
  }, []);

  return (
    <div className="home-page">
      <section className="hero-video-panel">
        <video
          className="hero-video"
          src={brandContent.heroVideoUrl}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />

        <div className="hero-overlay">
          <p className="hero-kicker">PREMIUM TESSUTO EDIT</p>
          <h1>{brandContent.heroTitle}</h1>
          <p>{brandContent.heroSubtitle}</p>
          <div className="hero-actions">
            <Link className="primary-btn" to="/products">
              Shop Collection
            </Link>
            <a className="ghost-btn link-btn" href="#about">
              Read About
            </a>
          </div>
        </div>
      </section>

      <section className="collection-strip">
        {brandContent.collections.map((collection) => (
          <article key={collection.title} className="collection-card">
            <p className="meta">Collection</p>
            <h3>{collection.title}</h3>
            <p>{collection.subtitle}</p>
          </article>
        ))}
      </section>

      <section className="editorial-split" id="about">
        <div className="about-block">
          <p className="hero-kicker">BRAND STORY</p>
          <h2>{brandContent.aboutTitle}</h2>
          {brandContent.aboutParagraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <div className="about-media-grid">
          <img
            src="https://tessuto.in/cdn/shop/files/2_e5a58333-6e1f-4632-b132-47a8864dee34.png?v=1737748950&width=1100"
            alt="Tessuto lookbook"
          />
          <img
            src="https://tessuto.in/cdn/shop/files/Best_Selling_Products.png?v=1737749288&width=1100"
            alt="Best selling products"
          />
        </div>
      </section>

      <section className="featured-section">
        <div className="section-head">
          <p className="hero-kicker">SHOP NOW</p>
          <h2>New Arrivals</h2>
        </div>
        <div className="products-grid featured-grid">
          {featuredProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default HomePage;