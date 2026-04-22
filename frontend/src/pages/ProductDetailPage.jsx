import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import apiClient from "../api/client";
import Loader from "../components/Loader";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import { getProductMedia } from "../utils/media";

function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setLoading(true);
    apiClient
      .get(`/products/${idOrSlug}`)
      .then(({ data }) => {
        setProduct(data.product);
        setSelectedMediaIndex(0);
      })
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  const variants = product?.variants || [];
  const media = useMemo(() => getProductMedia(product), [product]);
  const currentMedia = media[selectedMediaIndex] || media[0];

  const sizes = useMemo(() => [...new Set(variants.map((variant) => variant.size))], [variants]);
  const colors = useMemo(() => [...new Set(variants.map((variant) => variant.color))], [variants]);

  async function handleAddToCart() {
    if (!token) {
      navigate("/auth", { state: { from: `/products/${idOrSlug}` } });
      return;
    }

    if (!selectedSize || !selectedColor) {
      setMessage("Please select size and color first.");
      return;
    }

    try {
      await addItem({
        productId: product._id,
        size: selectedSize,
        color: selectedColor,
        quantity: Number(quantity)
      });
      setMessage("Added to cart.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to add to cart.");
    }
  }

  if (loading) return <Loader label="Loading product" />;
  if (!product) return <p>Product not found.</p>;

  return (
    <div className="product-detail">
      <div className="detail-media-pane">
        <div className="detail-image">
          {currentMedia?.type === "video" ? (
            <video src={currentMedia.url} controls loop playsInline preload="metadata" />
          ) : (
            <img
              src={currentMedia?.url || "https://placehold.co/900x1200?text=Tessuto"}
              alt={currentMedia?.alt || product.name}
            />
          )}
        </div>

        {media.length > 1 ? (
          <div className="media-thumb-row">
            {media.map((item, index) => (
              <button
                key={`${item.url}-${index}`}
                type="button"
                className={`media-thumb ${index === selectedMediaIndex ? "active" : ""}`}
                onClick={() => setSelectedMediaIndex(index)}
              >
                {item.type === "video" ? (
                  <video src={item.url} muted playsInline preload="metadata" />
                ) : (
                  <img src={item.url} alt={item.alt || `${product.name} ${index + 1}`} />
                )}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="detail-content">
        <p className="meta">{product.category?.name || "Category"}</p>
        <h1>{product.name}</h1>
        <p className="description">{product.description || "No description yet."}</p>
        <p className="price-tag">Rs {product.discountPrice ?? product.basePrice}</p>

        <label className="input-label">
          Size
          <select className="field" value={selectedSize} onChange={(e) => setSelectedSize(e.target.value)}>
            <option value="">Select size</option>
            {sizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <label className="input-label">
          Color
          <select className="field" value={selectedColor} onChange={(e) => setSelectedColor(e.target.value)}>
            <option value="">Select color</option>
            {colors.map((color) => (
              <option key={color} value={color}>
                {color}
              </option>
            ))}
          </select>
        </label>

        <label className="input-label">
          Quantity
          <input
            className="field"
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>

        <button type="button" className="primary-btn" onClick={handleAddToCart}>
          Add To Cart
        </button>

        {message ? <p className="flash-msg">{message}</p> : null}
      </div>
    </div>
  );
}

export default ProductDetailPage;