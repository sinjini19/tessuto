import { Link } from "react-router-dom";

import { getPrimaryMedia } from "../utils/media";

function ProductCard({ product }) {
  const displayPrice = product.discountPrice ?? product.basePrice;
  const primaryMedia = getPrimaryMedia(product);

  return (
    <article className="product-card">
      <div className="product-card-image">
        {primaryMedia?.type === "video" ? (
          <video src={primaryMedia.url} muted loop autoPlay playsInline preload="metadata" />
        ) : (
          <img
            src={primaryMedia?.url || "https://placehold.co/800x1000?text=Tessuto"}
            alt={primaryMedia?.alt || product.name}
          />
        )}
      </div>
      <div className="product-card-content">
        <p className="meta">{product.category?.name || "Category"}</p>
        <h3>{product.name}</h3>
        <p className="price-row">
          {product.discountPrice ? <span className="old-price">Rs {product.basePrice}</span> : null}
          <strong>Rs {displayPrice}</strong>
        </p>
        <Link className="primary-btn" to={`/products/${product.slug || product._id}`}>
          View Product
        </Link>
      </div>
    </article>
  );
}

export default ProductCard;