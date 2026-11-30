'use client';

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "@/components/styles/Button.module.css";
import AddToCartButton from "@/components/AddToCartButton";

export default function MarketPlacePage() {
  const [view, setView] = useState("grid");
  const [activeCategory, setActiveCategory] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const limit = 12;
  const categories = ["Seeds", "Tools", "Produce", "Fertilizers"];

  useEffect(() => {
    const controller = new AbortController();
    async function fetchProducts() {
      try {
        const query = new URLSearchParams({ page, limit, category: activeCategory });
        const res = await fetch(`/api/products?${query}`, { signal: controller.signal });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "Unable to load products.");
        setProducts(result.data);
        setLastPage(Math.max(1, result.meta.lastPage));
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    fetchProducts();
    return () => controller.abort();
  }, [activeCategory, page]);

  function selectCategory(category) {
    setError("");
    setLoading(true);
    setPage(1);
    setActiveCategory(activeCategory === category ? "" : category);
  }

  function goToPage(nextPage) {
    if (nextPage === page) return;
    setError("");
    setLoading(true);
    setPage(nextPage);
  }

  return (
    <div className="container py-5">

      {/* HERO */}
      <div
        className="breadcrumb-area text-center shadow dark-hard bg-cover text-light"
        style={{ backgroundImage: "url('/assets/img/4.jpeg')" }}
      >
        <div className="container">
          <h1>Products</h1>
          <nav>
            <Link href="/" className="text-light">
              <i className="fas fa-home"></i> Home
            </Link>{" "}
            / Shop
          </nav>
        </div>
      </div>

      {/* CATEGORY FILTER */}
      <ul className="nav nav-pills navbar-brand mb-4 mt-4">
        {categories.map(cat => (
          <li className="nav-item" key={cat}>
            <button
              className={`nav-link ${activeCategory === cat ? "active" : ""}`}
              onClick={() => selectCategory(cat)}
            >
              {cat}
            </button>
          </li>
        ))}
      </ul>

      {/* VIEW TOGGLE */}
      <div className="d-flex justify-content-end mb-3">
        <div className="btn-group">
          <button
            className={`btn btn-sm ${view === "grid" ? "btn-success" : "btn-outline-success"}`}
            style={{ fontSize: '10px' }}
            onClick={() => setView("grid")}
          >
            <i className="fas fa-th-large"></i>
          </button>
          <button
            className={`btn btn-sm ${view === "list" ? "btn-success" : "btn-outline-success"}`}
            style={{ fontSize: '10px' }}
            onClick={() => setView("list")}
          >
            <i className="fas fa-th-list"></i>
          </button>
        </div>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="text-center py-5">
          <span className="spinner-border text-success"></span>
        </div>
      )}

      {!loading && error && <p className="text-danger text-center" role="alert">{error}</p>}
      {!loading && !error && products.length === 0 && <p className="text-muted text-center">No products found.</p>}

      {/* GRID VIEW */}
      {!loading && !error && view === "grid" && (
        <div className="row g-4">
          {products.map(product => (
            <div key={product.id} className="col-6 col-md-4 col-lg-3">
              <div className="card h-100 text-center shadow-sm border-0">
                <div className="p-3 position-relative" style={{ height: "150px" }}>
                  {product.image && (
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="rounded"
                      style={{ objectFit: "cover" }}
                    />
                  )}
                </div>

                <div className="card-body d-flex flex-column">
                  <h6 className="fw-semibold">{product.name}</h6>
                  <p className="text-success fw-bold">
                    ₦{Number(product.price).toLocaleString()}
                  </p>

                  <div className="row">
                    <Link
                      href={`/market-place/${product.slug}`}
                      className={`btn btn-outline-success btn-sm col-5 container ${styles.btn}`}
                    >
                      View
                    </Link>
                    <AddToCartButton className="col-5" productId={product.id} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LIST VIEW */}
      {!loading && !error && view === "list" && (
        <div className="list-group shadow-sm">
          {products.map(product => (
            <div
              key={product.id}
              className="list-group-item d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center"
            >
              {/* LEFT: Image + Title */}
              <div className="d-flex align-items-center gap-3 w-100 w-md-auto">
                {product.image && (
                  <Image
                    src={product.image}
                    alt={product.name}
                    width={50}
                    height={50}
                    className="flex-shrink-0"
                  />
                )}

                <div className="flex-grow-1">
                  <h6 className={`mb-0 ${styles.productTitle}`}>
                    {product.name}
                  </h6>
                  <small className="text-success fw-bold">
                    ₦{Number(product.price).toLocaleString()}
                  </small>
                </div>
              </div>

              {/* RIGHT: ACTION BUTTONS */}
              <div className="row w-100 mt-3 mt-md-0">
                <div className="col-12 col-md-5 mb-2 mb-md-0">
                  <Link
                    href={`/market-place/${product.slug}`}
                    className={`btn btn-outline-success btn-sm w-100 ${styles.btn}`}
                  >
                    View
                  </Link>
                </div>

                <div className="col-12 col-md-7">
                  <AddToCartButton className="col-12 col-md-5" productId={product.id} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}


      {/* PAGINATION */}
      {!loading && lastPage > 1 && (
        <div className="d-flex justify-content-center mt-4 gap-2">
          <button
            className="btn btn-outline-success btn-sm"
            disabled={page === 1}
            onClick={() => goToPage(page - 1)}
          >
            Prev
          </button>

          <span className="align-self-center">
            Page {page} of {lastPage}
          </span>

          <button
            className="btn btn-outline-success btn-sm"
            disabled={page === lastPage}
            onClick={() => goToPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
