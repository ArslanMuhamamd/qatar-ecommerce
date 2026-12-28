import { useEffect, useState } from "react";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(API_URL + "/api/products", {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) throw Error("Product request failed");
        const data = await response.json();
        if (!Array.isArray(data)) throw Error("Invalid products");
        if (!controller.signal.aborted) setProducts(data.filter(p => p && p.isActive !== false));
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, []);
  return { products, loading, error };
}
