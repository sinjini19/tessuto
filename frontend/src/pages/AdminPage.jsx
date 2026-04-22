import { useEffect, useMemo, useState } from "react";

import apiClient from "../api/client";

const emptyMedia = { type: "image", url: "", alt: "" };
const emptyVariant = { size: "", color: "", stock: 1, sku: "", images: "" };

const initialProductForm = {
  name: "",
  description: "",
  category: "",
  basePrice: "",
  discountPrice: "",
  tags: "",
  featured: false,
  isActive: true,
  media: [emptyMedia],
  variants: [emptyVariant]
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function AdminPage() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [sales, setSales] = useState(null);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productForm, setProductForm] = useState(initialProductForm);
  const [discountDraft, setDiscountDraft] = useState({});
  const [categoryName, setCategoryName] = useState("");
  const [message, setMessage] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);

  async function loadDashboard() {
    try {
      const [statsRes, salesRes, ordersRes, usersRes, productsRes, categoriesRes] = await Promise.all([
        apiClient.get("/admin/stats"),
        apiClient.get("/admin/sales"),
        apiClient.get("/admin/orders"),
        apiClient.get("/admin/users"),
        apiClient.get("/admin/products?limit=100"),
        apiClient.get("/products/categories")
      ]);

      setStats(statsRes.data.stats);
      setSales(salesRes.data.sales);
      setOrders(ordersRes.data.orders || []);
      setUsers(usersRes.data.users || []);
      setProducts(productsRes.data.products || []);
      setCategories(categoriesRes.data.categories || []);

      const nextDiscountDraft = {};
      (productsRes.data.products || []).forEach((item) => {
        nextDiscountDraft[item._id] = item.discountPrice ?? "";
      });
      setDiscountDraft(nextDiscountDraft);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load admin data.");
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const dailyRevenueMax = useMemo(() => {
    const points = sales?.daily || [];
    if (!points.length) return 1;
    return Math.max(...points.map((point) => point.revenue || 0), 1);
  }, [sales]);

  async function createCategory(event) {
    event.preventDefault();
    try {
      await apiClient.post("/admin/categories", { name: categoryName });
      setCategoryName("");
      setMessage("Category created.");
      loadDashboard();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not create category.");
    }
  }

  function updateProductFormField(field, value) {
    setProductForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateMediaItem(index, field, value) {
    setProductForm((prev) => {
      const nextMedia = prev.media.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      );
      return { ...prev, media: nextMedia };
    });
  }

  function addMediaItem() {
    setProductForm((prev) => ({ ...prev, media: [...prev.media, { ...emptyMedia }] }));
  }

  function removeMediaItem(index) {
    setProductForm((prev) => {
      const nextMedia = prev.media.filter((_, itemIndex) => itemIndex !== index);
      return { ...prev, media: nextMedia.length ? nextMedia : [{ ...emptyMedia }] };
    });
  }

  async function handleMediaFiles(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const converted = await Promise.all(
      files.map(async (file) => ({
        type: file.type.startsWith("video/") ? "video" : "image",
        alt: file.name,
        url: await readFileAsDataUrl(file)
      }))
    );

    setProductForm((prev) => ({ ...prev, media: [...prev.media, ...converted] }));
    event.target.value = "";
  }

  function updateVariant(index, field, value) {
    setProductForm((prev) => {
      const nextVariants = prev.variants.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      );
      return { ...prev, variants: nextVariants };
    });
  }

  function addVariant() {
    setProductForm((prev) => ({ ...prev, variants: [...prev.variants, { ...emptyVariant }] }));
  }

  function removeVariant(index) {
    setProductForm((prev) => {
      const nextVariants = prev.variants.filter((_, itemIndex) => itemIndex !== index);
      return { ...prev, variants: nextVariants.length ? nextVariants : [{ ...emptyVariant }] };
    });
  }

  async function createProduct(event) {
    event.preventDefault();

    const media = productForm.media
      .filter((item) => item.url.trim())
      .map((item) => ({
        type: item.type === "video" ? "video" : "image",
        url: item.url.trim(),
        alt: item.alt.trim()
      }));

    const variants = productForm.variants
      .filter((item) => item.size.trim() && item.color.trim())
      .map((item) => ({
        size: item.size.trim(),
        color: item.color.trim(),
        stock: Number(item.stock || 0),
        sku: item.sku.trim(),
        images: item.images
          .split(",")
          .map((entry) => entry.trim())
          .filter(Boolean)
      }));

    if (!productForm.category) {
      setMessage("Please select a category.");
      return;
    }

    if (!variants.length) {
      setMessage("Please add at least one valid variant.");
      return;
    }

    const payload = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      category: productForm.category,
      basePrice: Number(productForm.basePrice),
      discountPrice: productForm.discountPrice ? Number(productForm.discountPrice) : undefined,
      tags: productForm.tags,
      featured: productForm.featured,
      isActive: productForm.isActive,
      media,
      images: media.filter((item) => item.type === "image").map((item) => item.url),
      variants
    };

    setSavingProduct(true);
    try {
      await apiClient.post("/products", payload);
      setProductForm(initialProductForm);
      setMessage("Product created successfully.");
      loadDashboard();
      setActiveTab("products");
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not create product.");
    } finally {
      setSavingProduct(false);
    }
  }

  async function updateOrder(orderId, status) {
    try {
      await apiClient.patch(`/admin/orders/${orderId}/status`, { status });
      setMessage("Order status updated.");
      loadDashboard();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not update order status.");
    }
  }

  async function toggleProductStatus(productId, currentStatus) {
    try {
      await apiClient.patch(`/products/${productId}/status`, { isActive: !currentStatus });
      setMessage("Product status updated.");
      loadDashboard();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not update product status.");
    }
  }

  async function saveDiscount(product) {
    const value = discountDraft[product._id];
    try {
      await apiClient.patch(`/products/${product._id}`, {
        discountPrice: value === "" ? null : Number(value)
      });
      setMessage("Discount updated.");
      loadDashboard();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not update discount.");
    }
  }

  return (
    <div className="admin-page premium-admin">
      <h1>Admin Studio</h1>

      <div className="admin-tabs">
        <button type="button" className={activeTab === "dashboard" ? "primary-btn" : "ghost-btn"} onClick={() => setActiveTab("dashboard")}>Dashboard</button>
        <button type="button" className={activeTab === "add-product" ? "primary-btn" : "ghost-btn"} onClick={() => setActiveTab("add-product")}>Add Product</button>
        <button type="button" className={activeTab === "products" ? "primary-btn" : "ghost-btn"} onClick={() => setActiveTab("products")}>Manage Products</button>
      </div>

      {activeTab === "dashboard" ? (
        <>
          <section className="stats-grid">
            <article><h3>Users</h3><p>{stats?.users || 0}</p></article>
            <article><h3>Products</h3><p>{stats?.products || 0}</p></article>
            <article><h3>Orders</h3><p>{stats?.orders || 0}</p></article>
            <article><h3>Revenue</h3><p>Rs {stats?.revenue || 0}</p></article>
          </section>

          <section className="panel">
            <h2>Sales (Last 7 Days)</h2>
            <div className="sales-bars">
              {(sales?.daily || []).map((point) => (
                <article key={point.label} className="sales-bar-item">
                  <div className="bar-track">
                    <div className="bar-fill" style={{ height: `${Math.max((point.revenue / dailyRevenueMax) * 100, 3)}%` }} />
                  </div>
                  <strong>{point.label}</strong>
                  <span>Rs {point.revenue}</span>
                </article>
              ))}
            </div>
            <div className="status-row">
              <span>Pending: {sales?.status?.pending || 0}</span>
              <span>Paid: {sales?.status?.paid || 0}</span>
              <span>Shipped: {sales?.status?.shipped || 0}</span>
              <span>Delivered: {sales?.status?.delivered || 0}</span>
              <span>Cancelled: {sales?.status?.cancelled || 0}</span>
            </div>
          </section>

          <section className="panel">
            <h2>Create Category</h2>
            <form className="inline-form" onSubmit={createCategory}>
              <input className="field" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Category name" required />
              <button className="primary-btn" type="submit">Create</button>
            </form>
          </section>

          <section className="panel">
            <h2>Top Products</h2>
            <div className="table-like">
              {(sales?.topProducts || []).map((item) => (
                <article key={item._id} className="row-item">
                  <span>{item.name}</span>
                  <span>{item.quantity} sold</span>
                  <span>Rs {Number(item.revenue || 0).toFixed(2)}</span>
                </article>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2>Low Stock Alerts</h2>
            <div className="table-like">
              {(sales?.lowStockProducts || []).map((item) => (
                <article key={item._id} className="row-item">
                  <span>{item.name}</span>
                  <span>{item.totalStock} units left</span>
                  <span>Restock suggested</span>
                </article>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2>Orders</h2>
            <div className="table-like">
              {orders.slice(0, 12).map((order) => (
                <article key={order._id} className="row-item order-row">
                  <span>{order._id.slice(-8)}</span>
                  <span>{order.status}</span>
                  <span>Rs {order.pricing?.total || 0}</span>
                  <div className="inline-actions">
                    <button type="button" className="ghost-btn" onClick={() => updateOrder(order._id, "paid")}>Paid</button>
                    <button type="button" className="ghost-btn" onClick={() => updateOrder(order._id, "shipped")}>Shipped</button>
                    <button type="button" className="ghost-btn" onClick={() => updateOrder(order._id, "delivered")}>Delivered</button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2>Recent Users</h2>
            <div className="table-like">
              {users.slice(0, 12).map((item) => (
                <article key={item._id} className="row-item">
                  <span>{item.name}</span>
                  <span>{item.email}</span>
                  <span>{item.role}</span>
                </article>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "add-product" ? (
        <section className="panel product-form-panel">
          <h2>Add Product</h2>
          <form className="product-builder" onSubmit={createProduct}>
            <input className="field" placeholder="Product name" value={productForm.name} onChange={(e) => updateProductFormField("name", e.target.value)} required />
            <textarea className="field text-area" placeholder="Description" value={productForm.description} onChange={(e) => updateProductFormField("description", e.target.value)} required />

            <select className="field" value={productForm.category} onChange={(e) => updateProductFormField("category", e.target.value)} required>
              <option value="">Select category</option>
              {categories.map((item) => (
                <option key={item._id} value={item._id}>{item.name}</option>
              ))}
            </select>

            <div className="dual-field-row">
              <input className="field" type="number" min="0" placeholder="Base price" value={productForm.basePrice} onChange={(e) => updateProductFormField("basePrice", e.target.value)} required />
              <input className="field" type="number" min="0" placeholder="Discount price" value={productForm.discountPrice} onChange={(e) => updateProductFormField("discountPrice", e.target.value)} />
            </div>

            <input className="field" placeholder="Tags (comma separated)" value={productForm.tags} onChange={(e) => updateProductFormField("tags", e.target.value)} />

            <div className="check-row">
              <label><input type="checkbox" checked={productForm.featured} onChange={(e) => updateProductFormField("featured", e.target.checked)} /> Featured</label>
              <label><input type="checkbox" checked={productForm.isActive} onChange={(e) => updateProductFormField("isActive", e.target.checked)} /> Active</label>
            </div>

            <div className="media-builder">
              <div className="section-head inline-head">
                <h3>Media Entries (Image/Video)</h3>
                <button type="button" className="ghost-btn" onClick={addMediaItem}>Add Media Row</button>
              </div>

              <label className="upload-pill">
                Upload image/video files
                <input type="file" accept="image/*,video/*" multiple onChange={handleMediaFiles} />
              </label>

              {productForm.media.map((item, index) => (
                <div key={`media-${index}`} className="media-row">
                  <select className="field" value={item.type} onChange={(e) => updateMediaItem(index, "type", e.target.value)}>
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                  <input className="field" placeholder="Media URL or uploaded file data" value={item.url} onChange={(e) => updateMediaItem(index, "url", e.target.value)} />
                  <input className="field" placeholder="Alt text" value={item.alt} onChange={(e) => updateMediaItem(index, "alt", e.target.value)} />
                  <button type="button" className="ghost-btn" onClick={() => removeMediaItem(index)}>Remove</button>
                </div>
              ))}
            </div>

            <div className="variant-builder">
              <div className="section-head inline-head">
                <h3>Variants</h3>
                <button type="button" className="ghost-btn" onClick={addVariant}>Add Variant</button>
              </div>

              {productForm.variants.map((item, index) => (
                <div key={`variant-${index}`} className="variant-row">
                  <input className="field" placeholder="Size" value={item.size} onChange={(e) => updateVariant(index, "size", e.target.value)} />
                  <input className="field" placeholder="Color" value={item.color} onChange={(e) => updateVariant(index, "color", e.target.value)} />
                  <input className="field" type="number" min="0" placeholder="Stock" value={item.stock} onChange={(e) => updateVariant(index, "stock", e.target.value)} />
                  <input className="field" placeholder="SKU" value={item.sku} onChange={(e) => updateVariant(index, "sku", e.target.value)} />
                  <input className="field" placeholder="Variant images (comma separated URLs)" value={item.images} onChange={(e) => updateVariant(index, "images", e.target.value)} />
                  <button type="button" className="ghost-btn" onClick={() => removeVariant(index)}>Remove</button>
                </div>
              ))}
            </div>

            <button className="primary-btn" type="submit" disabled={savingProduct}>
              {savingProduct ? "Saving..." : "Create Product"}
            </button>
          </form>
        </section>
      ) : null}

      {activeTab === "products" ? (
        <section className="panel">
          <h2>Manage Products</h2>
          <div className="table-like">
            {products.map((product) => (
              <article key={product._id} className="row-item product-admin-row">
                <span>{product.name}</span>
                <span>{product.isActive ? "Active" : "Inactive"}</span>
                <span>Rs {product.basePrice}</span>
                <div className="inline-actions wrap">
                  <input
                    className="field discount-field"
                    type="number"
                    min="0"
                    placeholder="Discount"
                    value={discountDraft[product._id] ?? ""}
                    onChange={(e) =>
                      setDiscountDraft((prev) => ({ ...prev, [product._id]: e.target.value }))
                    }
                  />
                  <button type="button" className="ghost-btn" onClick={() => saveDiscount(product)}>
                    Save Discount
                  </button>
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => toggleProductStatus(product._id, product.isActive)}
                  >
                    {product.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {message ? <p className="flash-msg">{message}</p> : null}
    </div>
  );
}

export default AdminPage;