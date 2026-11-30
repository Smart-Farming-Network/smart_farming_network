'use client';

import { useEffect, useState } from "react";
import Image from "next/image";


export default function CheckoutPage() {
    const [cart, setCart] = useState({ items: [] });
    const [loading, setLoading] = useState(true);
    const [paying, setPaying] = useState(false);
    const [error, setError] = useState("");
    const [updatingItemId, setUpdatingItemId] = useState(null);
    const [email, setEmail] = useState(""); // guest or logged-in email

    // Fetch cart and user email if logged in
    useEffect(() => {
        async function fetchData() {
            try {
                // Fetch cart
                const cartRes = await fetch("/api/cart");
                const cartData = await cartRes.json();
                if (!cartRes.ok) throw new Error(cartData.message || "Unable to load your cart.");
                setCart(cartData.data);

                // Try fetching logged-in user
                const profileRes = await fetch("/api/user/profile");
                if (profileRes.ok) {
                    const profileData = await profileRes.json();
                    setEmail(profileData.profile?.email || profileData.email || "");
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    const subtotal = cart.items?.reduce(
        (sum, item) => sum + (item.product?.price || 0) * item.quantity,
        0
    );

    const updateQuantity = async (productId, delta) => {
        try {
            setError("");
            setUpdatingItemId(productId);
            const res = await fetch("/api/cart", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, delta }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.message || "Unable to update your cart.");
            setCart(data.data);
        } catch (err) {
            setError(err.message);
        } finally {
            setUpdatingItemId(null);
        }
    };

    const removeItem = async (productId) => {
        try {
            setError("");
            setUpdatingItemId(productId);
            const res = await fetch("/api/cart", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.message || "Unable to update your cart.");
            setCart(data.data);
        } catch (err) {
            setError(err.message);
        } finally {
            setUpdatingItemId(null);
        }
    };

    // Paystack payment
    const handlePaystackPayment = async () => {
        if (!email.trim()) {
            setError("Please enter your email to proceed.");
            return;
        }
        setPaying(true);
        setError("");
        try {
            const res = await fetch("/api/payment/initialize", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const result = await res.json();
            if (!res.ok || !result.success) throw new Error(result.message || "Failed to initiate payment.");
            window.location.assign(result.data.authorization_url);
        } catch (error) {
            setError(error.message);
            setPaying(false);
        }
    };

    if (loading) return (
        <div className="text-center py-5">
            <span className="spinner-border text-success"></span>
        </div>
    );

    if (!cart.items.length) return (
        <div className="text-center py-5">
            {error ? <p role="alert" className="text-danger">{error}</p> : <h4>Your cart is empty.</h4>}
        </div>
    );

    return (
        <div className="container py-5">
            <h2 className="mb-4">Checkout</h2>
            {error && <p role="alert" className="alert alert-danger">{error}</p>}

            {/* Email input for guest (or prefilled for logged-in user) */}
            <div className="mb-3">
                <label htmlFor="email" className="form-label">Email</label>
                <input
                    type="email"
                    id="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                />
            </div>

            {/* Cart items */}
            <div className="list-group mb-4 shadow-sm">
                {cart.items.map(item => (
                    <div key={item.productId} className="list-group-item d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-3">
                            {item.product?.image && (
                                <Image
                                    src={item.product.image}
                                    alt={item.product.name}
                                    width={50}
                                    height={50}
                                    className="rounded"
                                />
                            )}
                            <div>
                                <h6 className="mb-1">{item.product?.name || "Product not available"}</h6>
                                <small className="text-success fw-bold">
                                    ₦{(item.product?.price || 0).toLocaleString()} x {item.quantity}
                                </small>
                            </div>
                        </div>

                        <div className="d-flex gap-2 align-items-center">
                            <button
                                className="btn btn-sm btn-outline-danger"
                                disabled={updatingItemId !== null || paying}
                                onClick={() => updateQuantity(item.productId, -1)}
                            >-</button>

                            <span>{item.quantity}</span>

                            <button
                                className="btn btn-sm btn-outline-success"
                                disabled={updatingItemId !== null || paying}
                                onClick={() => updateQuantity(item.productId, 1)}
                            >+</button>

                            <button
                                className="btn btn-sm btn-danger"
                                disabled={updatingItemId !== null || paying}
                                onClick={() => removeItem(item.productId)}
                            >Remove</button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Summary */}
            <div className="card p-3 shadow-sm">
                <h5>Order Summary</h5>
                <hr />
                <div className="d-flex justify-content-between mb-2">
                    <span>Subtotal:</span>
                    <span className="fw-bold">₦{subtotal.toLocaleString()}</span>
                </div>
                <hr />
                <div className="d-flex justify-content-between">
                    <span>Total:</span>
                    <span className="fw-bold">₦{subtotal.toLocaleString()}</span>
                </div>

                <button
                    className="btn btn-success w-100 mt-3"
                    onClick={handlePaystackPayment}
                    disabled={paying || updatingItemId !== null}
                >
                    {paying ? "Opening Paystack…" : "Proceed to Payment"}
                </button>
            </div>
        </div>
    );
}
