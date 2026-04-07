const API_BASE = 'http://localhost:8080/api';

export const fetchProducts = async () => {
  try {
    const res = await fetch(`${API_BASE}/products`);
    if (!res.ok) throw new Error('Failed to fetch products');
    const data = await res.json();
    // Map backend Prisma schema fields to frontend expected fields
    return data.map(p => ({
      ...p,
      stock: p.stockQuantity || 0,
      price: parseFloat(p.price) || 0
    }));
  } catch (err) {
    console.error("API Error (Products):", err);
    return []; // Return empty array on failure
  }
};

export const createProduct = async (productData) => {
  try {
    const res = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData),
    });
    if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create product');
    }
    return await res.json();
  } catch (err) {
    console.error("API Error (Create Product):", err);
    throw err;
  }
};

export const updateProduct = async (id, productData) => {
  try {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData),
    });
    if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update product');
    }
    return await res.json();
  } catch (err) {
    console.error("API Error (Update Product):", err);
    throw err;
  }
};

export const deleteProduct = async (id) => {
  try {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete product');
    return await res.json();
  } catch (err) {
    console.error("API Error (Delete Product):", err);
    throw err;
  }
};

export const fetchCategories = async () => {
  try {
    const res = await fetch(`${API_BASE}/categories`);
    if (!res.ok) throw new Error('Failed to fetch categories');
    return await res.json();
  } catch (err) {
    console.error("API Error (Categories):", err);
    return [];
  }
};

export const fetchSales = async () => {
  try {
    const res = await fetch(`${API_BASE}/sales`);
    if (!res.ok) throw new Error('Failed to fetch sales');
    return await res.json();
  } catch (err) {
    console.error("API Error (Fetch Sales):", err);
    throw err;
  }
};

export const createSale = async (saleData) => {
  try {
    const res = await fetch(`${API_BASE}/sales`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(saleData),
    });
    if (!res.ok) throw new Error('Failed to process sale');
    return await res.json();
  } catch (err) {
    console.error("API Error (Sales):", err);
    throw err;
  }
};
