import { useState, useEffect } from "react";
import axios from "axios";

export function useProducts(category = "") {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(null);

  useEffect(() => {
    setLoading(true);
    const params = category ? { category } : {};
    axios
      .get("/api/products", { params })
      .then(({ data }) => { setProducts(data); setError(null); })
      .catch((err) => setError(err.response?.data?.message || "Failed to load products"))
      .finally(() => setLoading(false));
  }, [category]);

  return { products, loading, error };
}
