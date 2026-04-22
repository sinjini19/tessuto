import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import apiClient from "../api/client";
import { useAuth } from "../contexts/AuthContext";

function ProfilePage() {
  const location = useLocation();
  const { user, updateProfile, refreshMe } = useAuth();

  const [profile, setProfile] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [address, setAddress] = useState({
    label: "Home",
    fullName: user?.name || "",
    phone: user?.phone || "",
    line1: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
    isDefault: false
  });
  const [orders, setOrders] = useState([]);
  const [message, setMessage] = useState(location.state?.notice || "");

  useEffect(() => {
    refreshMe();
    apiClient
      .get("/orders")
      .then(({ data }) => setOrders(data.orders || []))
      .catch(() => setOrders([]));
  }, []);

  async function handleProfileUpdate(event) {
    event.preventDefault();
    const result = await updateProfile(profile);
    setMessage(result.ok ? "Profile updated." : result.message);
  }

  async function handleAddressAdd(event) {
    event.preventDefault();
    try {
      await apiClient.post("/auth/addresses", address);
      await refreshMe();
      setMessage("Address saved.");
      setAddress((prev) => ({ ...prev, line1: "", city: "", state: "", postalCode: "" }));
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to add address.");
    }
  }

  return (
    <div className="profile-page">
      <section className="panel">
        <h1>My Profile</h1>
        <form className="stack-form" onSubmit={handleProfileUpdate}>
          <input
            className="field"
            value={profile.name}
            onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Name"
          />
          <input
            className="field"
            value={profile.phone}
            onChange={(e) => setProfile((prev) => ({ ...prev, phone: e.target.value }))}
            placeholder="Phone"
          />
          <button className="primary-btn" type="submit">
            Update Profile
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Add Address</h2>
        <form className="stack-form" onSubmit={handleAddressAdd}>
          <input className="field" placeholder="Label" value={address.label} onChange={(e) => setAddress((prev) => ({ ...prev, label: e.target.value }))} />
          <input className="field" placeholder="Full Name" value={address.fullName} onChange={(e) => setAddress((prev) => ({ ...prev, fullName: e.target.value }))} required />
          <input className="field" placeholder="Phone" value={address.phone} onChange={(e) => setAddress((prev) => ({ ...prev, phone: e.target.value }))} required />
          <input className="field" placeholder="Line 1" value={address.line1} onChange={(e) => setAddress((prev) => ({ ...prev, line1: e.target.value }))} required />
          <input className="field" placeholder="City" value={address.city} onChange={(e) => setAddress((prev) => ({ ...prev, city: e.target.value }))} required />
          <input className="field" placeholder="State" value={address.state} onChange={(e) => setAddress((prev) => ({ ...prev, state: e.target.value }))} required />
          <input className="field" placeholder="Postal Code" value={address.postalCode} onChange={(e) => setAddress((prev) => ({ ...prev, postalCode: e.target.value }))} required />
          <button className="ghost-btn" type="submit">Save Address</button>
        </form>
      </section>

      <section className="panel">
        <h2>Saved Addresses</h2>
        <div className="chip-grid">
          {(user?.addresses || []).map((item) => (
            <article key={item._id} className="chip-card">
              <strong>{item.label || "Address"}</strong>
              <p>{item.line1}</p>
              <p>{item.city}, {item.state} {item.postalCode}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Order History</h2>
        <div className="table-like">
          {orders.map((order) => (
            <article key={order._id} className="row-item">
              <span>{order._id.slice(-8)}</span>
              <span>{order.status}</span>
              <span>Rs {order.pricing?.total || 0}</span>
            </article>
          ))}
        </div>
      </section>

      {message ? <p className="flash-msg">{message}</p> : null}
    </div>
  );
}

export default ProfilePage;