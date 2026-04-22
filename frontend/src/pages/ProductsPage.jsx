import { useEffect, useMemo, useState } from "react";
import apiClient from "../api/client";
import ProductCard from "../components/ProductCard";
import Loader from "../components/Loader";
import EmptyState from "../components/EmptyState";

function ProductsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    minPrice: "",
    maxPrice: "",
    size: "",
    color: "",
    sort: "newest"
  });

  const query = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    params.set("page", String(pagination.page));
    return params.toString();
  }, [filters, pagination.page]);

  useEffect(() => {
    async function fetchCategories() {
      const { data } = await apiClient.get("/products/categories");
      setCategories(data.categories || []);
    }
    fetchCategories().catch(() => null);
  }, []);

  useEffect(() => {
    setLoading(true);
    apiClient
      .get(`/products?${query}`)
      .then(({ data }) => {
        setItems(data.items || []);
        setPagination((prev) => ({ ...prev, totalPages: data.pagination?.totalPages || 1 }));
      })
      .finally(() => setLoading(false));
  }, [query]);

  function updateFilter(name, value) {
    setPagination((prev) => ({ ...prev, page: 1 }));
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  return (
    <div className="products-page">
      <div className="toolbar-card">
        <input
          className="field"
          placeholder="Search by product name"
          value={filters.search}
          onChange={(e) => updateFilter("search", e.target.value)}
        />

        <select className="field" value={filters.category} onChange={(e) => updateFilter("category", e.target.value)}>
          <option value="">All Categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </select>

        <select className="field" value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price Low to High</option>
          <option value="price_desc">Price High to Low</option>
          <option value="name_asc">Name A-Z</option>
        </select>

        <input
          className="field"
          placeholder="Min Price"
          type="number"
          value={filters.minPrice}
          onChange={(e) => updateFilter("minPrice", e.target.value)}
        />

        <input
          className="field"
          placeholder="Max Price"
          type="number"
          value={filters.maxPrice}
          onChange={(e) => updateFilter("maxPrice", e.target.value)}
        />
      </div>

      {loading ? <Loader label="Loading products" /> : null}

      {!loading && items.length === 0 ? (
        <EmptyState title="No products found" subtitle="Try changing your search or filter settings." />
      ) : null}

      <section className="products-grid">
        {items.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </section>

      <div className="pager">
        <button
          type="button"
          className="ghost-btn"
          onClick={() => setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
          disabled={pagination.page <= 1}
        >
          Prev
        </button>
        <span>
          Page {pagination.page} / {pagination.totalPages}
        </span>
        <button
          type="button"
          className="ghost-btn"
          onClick={() =>
            setPagination((prev) => ({
              ...prev,
              page: Math.min(prev.totalPages, prev.page + 1)
            }))
          }
          disabled={pagination.page >= pagination.totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default ProductsPage;