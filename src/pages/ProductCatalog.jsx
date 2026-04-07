import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchProducts, fetchCategories, createProduct, deleteProduct, updateProduct } from '../api';
import Modal from '../components/Modal';

const ProductCatalog = () => {
  const [searchParams] = useSearchParams();
  const searchString = searchParams.get('search') || '';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Pagination & Filtering states
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest');
  const ITEMS_PER_PAGE = 20;

  // Modal states
  const [showExport, setShowExport] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [editingProductId, setEditingProductId] = useState(null);
  const [stockStatus, setStockStatus] = useState('All');

  // Form states
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState('0');
  const [formCategory, setFormCategory] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodData, catData] = await Promise.all([fetchProducts(), fetchCategories()]);
      setProducts(prodData);
      setCategories(catData);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute stats BEFORE filtering
  const totalProducts = products.length;
  const inStockProducts = products.filter(p => parseInt(p.stock) > 0).length;
  const availabilityRate = totalProducts === 0 ? 0 : Math.round((inStockProducts / totalProducts) * 100);

  // --- FILTERING & SORTING & SEARCH LOGIC ---
  let processedProducts = [...products];

  // 1. Search Logic
  if (searchString) {
    const q = searchString.toLowerCase();
    processedProducts = processedProducts.filter(p =>
      p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
    );
  }

  // 2. Category Logic
  if (selectedCategory !== 'All') {
    processedProducts = processedProducts.filter(p => p.category?.id === selectedCategory);
  }

  // 3. Stock Status Logic
  if (stockStatus === 'In Stock') {
    processedProducts = processedProducts.filter(p => p.stock > 10);
  } else if (stockStatus === 'Low Stock') {
    processedProducts = processedProducts.filter(p => p.stock > 0 && p.stock <= 10);
  } else if (stockStatus === 'Out of Stock') {
    processedProducts = processedProducts.filter(p => p.stock === 0);
  }

  // 4. Sorting Logic
  if (sortOrder === 'price_high') {
    processedProducts.sort((a, b) => b.price - a.price);
  } else if (sortOrder === 'price_low') {
    processedProducts.sort((a, b) => a.price - b.price);
  } else if (sortOrder === 'alpha') {
    processedProducts.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortOrder === 'newest') {
    processedProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }


  // --- PAGINATION LOGIC ---
  const currentTotal = processedProducts.length;
  const totalPages = Math.ceil(currentTotal / ITEMS_PER_PAGE);
  const currentProducts = processedProducts.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  // Sync current page back if out of bounds after filter
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  // --- ACTION LOGIC ---
  const handleDownloadCSV = () => {
    const headers = ['Product Name,SKU,Category,Price,Stock Quantity'];
    const rows = products.map(p => `"${p.name}","${p.sku}","${p.category?.name || 'Uncategorized'}",${p.price},${p.stock}`);
    const csvContent = headers.concat(rows).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Precision_Architect_Catalog_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExport(false);
  };

  const openAddModal = () => {
    setEditingProductId(null);
    setFormName(''); setFormSku(''); setFormPrice(''); setFormStock('0'); setFormCategory('');
    setShowAddProduct(true);
  };

  const openEditModal = (item) => {
    setEditingProductId(item.id);
    setFormName(item.name);
    setFormSku(item.sku);
    setFormPrice(item.price);
    setFormStock(item.stock);
    setFormCategory(item.categoryId || '');
    setShowAddProduct(true);
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    if (parseFloat(formPrice) < 0) return alert("Price cannot be less than zero.");
    if (parseInt(formStock) < 0) return alert("Stock cannot be negative.");

    setIsSubmitting(true);
    const payload = {
      name: formName,
      sku: formSku,
      price: formPrice,
      stockQuantity: formStock,
      categoryId: formCategory || undefined
    };

    try {
      if (editingProductId) {
        await updateProduct(editingProductId, payload);
      } else {
        await createProduct(payload);
      }
      setShowAddProduct(false);
      setFormName(''); setFormSku(''); setFormPrice(''); setFormStock('0');
      await loadData();
    } catch (e) {
      alert(`Error saving product: ${e.message}`);
    }
    setIsSubmitting(false);
  };

  const confirmDelete = (item) => {
    setProductToDelete(item);
    setShowDeleteModal(true);
  };

  const executeDelete = async () => {
    if (!productToDelete) return;
    try {
      await deleteProduct(productToDelete.id);
      setShowDeleteModal(false);
      setProductToDelete(null);
      await loadData();
    } catch (e) {
      alert("Failed to delete product.");
    }
  };

  return (
    <>
      <section className="p-8 space-y-8 flex-1">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1">
            <h2 className="text-3xl font-headline font-extrabold tracking-tight text-primary">Product Catalog</h2>
            <p className="text-on-surface-variant body-md max-w-md">Manage your architectural inventory assets and monitor stock levels across all categories.</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setShowExport(true)} className="px-5 py-2.5 rounded-lg font-bold bg-surface-container-highest text-on-surface flex items-center gap-2 hover:bg-surface-container-high transition-all active:scale-95">
              <span className="material-symbols-outlined text-xl">file_download</span>
              Export
            </button>
            <button onClick={openAddModal} className="px-5 py-2.5 rounded-lg font-bold bg-primary text-on-primary flex items-center gap-2 shadow-lg hover:opacity-90 transition-all active:scale-95 bg-gradient-to-br from-primary to-primary-container">
              <span className="material-symbols-outlined text-xl">add</span>
              Add New Product
            </button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-8 bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.04)] flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-[0.1em] text-secondary mb-1 block">In-Stock Performance</span>
                <h3 className="text-xl font-headline font-bold">Catalog Velocity</h3>
              </div>
              <span className="material-symbols-outlined text-secondary opacity-20 text-4xl">trending_up</span>
            </div>
            <div className="flex items-end gap-6 mt-4">
              <div>
                <p className="text-3xl font-headline font-black text-primary tracking-tighter">{totalProducts}</p>
                <p className="text-xs text-on-surface-variant font-medium">Total Unique SKUs in DB</p>
              </div>
              <div className="h-12 w-[1px] bg-outline-variant/20"></div>
              <div>
                <p className="text-3xl font-headline font-black text-secondary tracking-tighter">{loading ? '...' : `${availabilityRate}%`}</p>
                <p className="text-xs text-on-surface-variant font-medium">Overall Availability Rate (SKUs with &gt; 0 Stock)</p>
              </div>
            </div>
          </div>
          <div className="md:col-span-4 bg-primary text-on-primary p-6 rounded-xl shadow-lg flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10">
              <span className="text-[10px] uppercase font-bold tracking-[0.1em] text-secondary-fixed mb-1 block">Critical Alert</span>
              <h3 className="text-xl font-headline font-bold">Low Stock Warning</h3>
              <p className="text-on-primary-container text-xs mt-2 font-medium">Items require immediate attention to prevent supply chain disruption.</p>
            </div>
            <Link to="/stock" className="relative z-10 mt-6 text-sm font-bold text-secondary-fixed flex items-center gap-2 hover:underline">
              Review Alerts <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>
            <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-secondary/10 rounded-full blur-2xl"></div>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.06)] overflow-hidden flex flex-col">
          <div className="p-4 flex flex-wrap items-center justify-between gap-4 bg-surface-container-low/30">
            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value)}
                  className="appearance-none px-4 py-2 pr-8 rounded-lg bg-surface-container-highest text-sm font-bold border-none outline-none focus:ring-2 focus:ring-primary cursor-pointer transition-all hover:bg-surface-container-high"
                >
                  <option value="All">Category: All</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-lg pointer-events-none text-on-surface-variant">arrow_drop_down</span>
              </div>
              <div className="relative">
                <select
                  value={stockStatus}
                  onChange={e => setStockStatus(e.target.value)}
                  className="appearance-none px-4 py-2 pr-8 rounded-lg bg-surface-container-highest text-sm font-bold border-none outline-none focus:ring-2 focus:ring-primary cursor-pointer transition-all hover:bg-surface-container-high"
                >
                  <option value="All">Status: All</option>
                  <option value="In Stock">Status: In Stock</option>
                  <option value="Low Stock">Status: Low Stock</option>
                  <option value="Out of Stock">Status: Out of Stock</option>
                </select>
                <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-lg pointer-events-none text-on-surface-variant">arrow_drop_down</span>
              </div>
              <div className="relative">
                <select
                  value={sortOrder}
                  onChange={e => setSortOrder(e.target.value)}
                  className="appearance-none px-4 py-2 pr-8 rounded-lg bg-surface-container-highest text-sm font-bold border-none outline-none focus:ring-2 focus:ring-primary cursor-pointer transition-all hover:bg-surface-container-high"
                >
                  <option value="newest">Sort: Default Order</option>
                  <option value="price_high">Sort: Price (High to Low)</option>
                  <option value="price_low">Sort: Price (Low to High)</option>
                  <option value="alpha">Sort: Alphabetical</option>
                </select>
                <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-lg pointer-events-none text-on-surface-variant">arrow_drop_down</span>
              </div>
            </div>
            <p className="text-xs font-medium text-on-surface-variant">
              Showing {loading ? 0 : currentProducts.length} items (Total matches: {currentTotal})
              {searchString && <span className="ml-2 bg-primary-container text-primary font-bold px-2 py-0.5 rounded">Search: {searchString}</span>}
            </p>
          </div>

          <div className="overflow-x-auto min-h-[400px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low/50">
                  <th className="px-6 py-4 text-[10px] uppercase font-bold tracking-[0.1em] text-on-surface-variant">Product Name</th>
                  <th className="px-6 py-4 text-[10px] uppercase font-bold tracking-[0.1em] text-on-surface-variant">SKU</th>
                  <th className="px-6 py-4 text-[10px] uppercase font-bold tracking-[0.1em] text-on-surface-variant">Category</th>
                  <th className="px-6 py-4 text-[10px] uppercase font-bold tracking-[0.1em] text-on-surface-variant">Price</th>
                  <th className="px-6 py-4 text-[10px] uppercase font-bold tracking-[0.1em] text-on-surface-variant">Stock Status</th>
                  <th className="px-6 py-4 text-[10px] uppercase font-bold tracking-[0.1em] text-on-surface-variant text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-on-surface-variant flex gap-2 justify-center items-center">
                      <span className="material-symbols-outlined animate-spin opacity-50">refresh</span> Fetching Database...
                    </td>
                  </tr>
                ) : currentProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-on-surface-variant italic font-bold">No products found matching filters.</td>
                  </tr>
                ) : currentProducts.map((item, i) => (
                  <tr key={item.id || i} className="hover:bg-surface-container-low transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-surface-container-high overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {item.imageUrl ? (
                            <img alt={item.name} className="w-full h-full object-cover" src={item.imageUrl} />
                          ) : (
                            <span className="material-symbols-outlined text-outline-variant">inventory_2</span>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-primary">{item.name}</p>
                          <p className="text-[10px] text-on-surface-variant font-medium line-clamp-1 max-w-[200px]">{item.description || "No specific description available."}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-sm font-mono text-on-surface-variant">{item.sku}</td>
                    <td className="px-6 py-5">
                      <span className="px-2.5 py-1 rounded-full bg-primary-container/5 text-[10px] font-bold text-primary uppercase tracking-wider">{item.category?.name || "Uncategorized"}</span>
                    </td>
                    <td className="px-6 py-5 text-sm font-bold text-primary">${typeof item.price === 'number' ? item.price.toFixed(2) : parseFloat(item.price || 0).toFixed(2)}</td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        {parseInt(item.stock) > 10 ? (
                          <>
                            <div className="w-2 h-2 rounded-full bg-secondary shadow-[0_0_8px_rgba(0,107,92,0.5)]"></div>
                            <span className="text-xs font-bold text-on-secondary-container bg-secondary-fixed-dim/20 px-2 py-0.5 rounded">In Stock ({item.stock})</span>
                          </>
                        ) : parseInt(item.stock) > 0 ? (
                          <>
                            <div className="w-2 h-2 rounded-full bg-[#ffc107] animate-pulse"></div>
                            <span className="text-xs font-bold text-[#664d03] bg-[#fff1cc] px-2 py-0.5 rounded">Low Stock ({item.stock})</span>
                          </>
                        ) : (
                          <>
                            <div className="w-2 h-2 rounded-full bg-error animate-pulse"></div>
                            <span className="text-xs font-bold text-on-error-container bg-error-container/50 px-2 py-0.5 rounded">Out of Stock</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => openEditModal(item)}
                          title="Edit Product"
                          className="p-1.5 rounded-lg hover:bg-primary/10 hover:text-primary text-on-surface-variant transition-all disabled:opacity-30">
                          <span className="material-symbols-outlined text-lg">edit</span>
                        </button>
                        <button
                          disabled={isSubmitting}
                          onClick={() => confirmDelete(item)}
                          title="Delete Product"
                          className="p-1.5 rounded-lg hover:bg-error/10 hover:text-error text-on-surface-variant transition-all disabled:opacity-30">
                          <span className="material-symbols-outlined text-lg">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 flex items-center justify-between border-t border-outline-variant/10 bg-surface-container-low/20">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1 || totalPages === 0}
              className="px-3 py-1.5 rounded-lg text-sm font-bold text-on-surface hover:bg-surface-container-highest transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-sm">chevron_left</span>
              Previous
            </button>
            <div className="flex items-center text-sm font-medium text-on-surface-variant">
              Page {currentPage} of {totalPages === 0 ? 1 : totalPages}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || totalPages === 0}
              className="px-3 py-1.5 rounded-lg text-sm font-bold text-on-surface hover:bg-surface-container-highest transition-all flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Next
              <span className="material-symbols-outlined text-sm">chevron_right</span>
            </button>
          </div>
        </div>

        {/* Bottom Details Panel */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="bg-surface-container-lowest/80 backdrop-blur-md p-8 rounded-xl shadow-xl border border-outline-variant/5">
            <h4 className="text-xl font-headline font-bold text-primary mb-4">Internal Location Audit</h4>
            <p className="text-xs text-on-surface-variant mb-6 leading-relaxed">This module tracks where physical inventory sits across your facilities. (Currently simulating dummy distribution data).</p>
            <div className="space-y-4">
              <div className="flex justify-between items-end mb-1">
                <span className="text-xs font-bold text-on-surface-variant">North Warehouse (Tier 1)</span>
                <span className="text-xs font-bold text-primary">65%</span>
              </div>
              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: '65%' }}></div>
              </div>

              <div className="flex justify-between items-end mb-1">
                <span className="text-xs font-bold text-on-surface-variant">Central Distribution Hub</span>
                <span className="text-xs font-bold text-primary">28%</span>
              </div>
              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-secondary rounded-full" style={{ width: '28%' }}></div>
              </div>

            </div>
          </div>

          <div className="bg-gradient-to-br from-primary-container to-primary p-8 rounded-xl shadow-xl text-on-primary relative overflow-hidden h-full flex flex-col justify-center">
            <div className="relative z-10">
              <h4 className="text-2xl font-headline font-extrabold tracking-tight mb-2">Need a custom report?</h4>
              <p className="text-on-primary-container text-sm font-medium mb-6 leading-relaxed">Generate detailed inventory analysis reports with advanced filtering for procurement planning and stakeholder reviews.</p>
              <Link to="/analytics" className="bg-secondary-fixed text-on-secondary-fixed font-bold px-6 py-3 rounded-lg hover:opacity-90 active:scale-95 transition-all shadow-lg inline-block text-center whitespace-nowrap w-fit">
                Open Analytics Suite
              </Link>
            </div>
            <span className="material-symbols-outlined absolute -bottom-10 -right-10 text-[180px] opacity-10">analytics</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-8 py-6 bg-surface-container-low/30 border-t border-outline-variant/10 mt-auto">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <p className="text-[10px] uppercase font-bold tracking-[0.15em] text-on-surface-variant">© 2024 Precision Inventory System</p>
            <span className="w-1 h-1 bg-outline-variant rounded-full hidden md:block"></span>
            <p className="text-[10px] uppercase font-bold tracking-[0.15em] text-on-surface-variant">Version 4.1.2-Architect</p>
          </div>
          <div className="flex gap-6">
            <a className="text-[10px] uppercase font-bold tracking-[0.15em] text-on-surface-variant hover:text-secondary transition-colors" href="#">Documentation</a>
            <a className="text-[10px] uppercase font-bold tracking-[0.15em] text-on-surface-variant hover:text-secondary transition-colors" href="#">Terms of Service</a>
          </div>
        </div>
      </footer>

      {/* MODALS */}
      <Modal isOpen={showExport} onClose={() => setShowExport(false)} title="Export Catalog Data">
        <div className="space-y-4">
          <p className="text-sm font-medium text-on-surface-variant">Export your true, up-to-date Postgres dataset perfectly sanitized into formats accepted by downstream BI tools.</p>
          <button onClick={handleDownloadCSV} className="w-full bg-surface-container border border-outline-variant/20 hover:bg-surface-container-highest transition-colors font-bold py-3 rounded-lg shadow-sm flex justify-center items-center gap-2">
            <span className="material-symbols-outlined">table</span> Generate Native .CSV
          </button>
        </div>
      </Modal>

      <Modal isOpen={showAddProduct} onClose={() => setShowAddProduct(false)} title={editingProductId ? "Modify Configured SKU" : "Add New Product to Catalog"}>
        <form className="space-y-4" onSubmit={handleSubmitProduct}>
          <div>
            <label className="block text-sm font-bold text-on-surface-variant mb-1">Product Name</label>
            <input value={formName} onChange={e => setFormName(e.target.value)} type="text" className="w-full bg-surface-container px-4 py-2 rounded-lg border border-outline-variant/20 focus:outline-primary transition-colors" required />
          </div>
          <div>
            <label className="block text-sm font-bold text-on-surface-variant mb-1">Primary Category</label>
            <select value={formCategory} onChange={e => setFormCategory(e.target.value)} className="w-full bg-surface-container px-4 py-2 rounded-lg border border-outline-variant/20 focus:outline-primary transition-colors" required>
              <option value="" disabled>Select Category Type</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-on-surface-variant mb-1">Initial Stock Arrival</label>
              <input value={formStock} onChange={e => setFormStock(e.target.value)} type="number" min="0" step="1" className="w-full bg-surface-container px-4 py-2 rounded-lg border border-outline-variant/20 focus:outline-primary transition-colors" required />
            </div>
            <div>
              <label className="block text-sm font-bold text-on-surface-variant mb-1">MSRP Price ($)</label>
              <input value={formPrice} onChange={e => setFormPrice(e.target.value)} type="number" min="0" step="0.01" className="w-full bg-surface-container px-4 py-2 rounded-lg border border-outline-variant/20 focus:outline-primary transition-colors" required />
            </div>
          </div>
          <div className="grid grid-cols-1">
            <div>
              <label className="block text-sm font-bold text-on-surface-variant mb-1">Unique Global SKU</label>
              <input value={formSku} disabled={!!editingProductId} onChange={e => setFormSku(e.target.value)} type="text" className="w-full font-mono bg-surface-container px-4 py-2 rounded-lg border border-outline-variant/20 focus:outline-primary transition-colors uppercase disabled:opacity-50" required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-on-surface-variant mb-1">Product Image (Optional)</label>
            <input type="file" accept="image/*" className="w-full bg-surface-container px-3 py-2 rounded-lg border border-outline-variant/20 focus:outline-primary transition-colors text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-primary file:text-on-primary hover:file:opacity-90" />
          </div>
          <button type="submit" disabled={isSubmitting} className="w-full mt-4 bg-primary text-white font-bold py-3 rounded-lg shadow hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2">
            {isSubmitting ? <><span className="material-symbols-outlined animate-spin text-sm">refresh</span> Publishing Item...</> : editingProductId ? "Commit Changes to DB" : "Push to Database"}
          </button>
        </form>
      </Modal>

      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Confirm Permanent Deletion">
        <div className="space-y-6">
          <p className="text-sm font-medium text-on-surface-variant">
            You are about to permanently delete <strong className="text-on-surface">{productToDelete?.name}</strong> (SKU: {productToDelete?.sku}) from the database. This action cannot be undone and will permanently strip the item from your architectural inventory.
          </p>
          <div className="flex gap-4">
            <button onClick={() => setShowDeleteModal(false)} className="flex-1 bg-surface-container font-bold py-3 rounded-lg hover:bg-surface-container-highest transition-colors text-on-surface">
              Cancel
            </button>
            <button onClick={executeDelete} className="flex-1 bg-error font-bold py-3 rounded-lg text-white hover:opacity-90 shadow-[0_4px_12px_rgba(186,26,26,0.3)] transition-all">
              Permanently Delete
            </button>
          </div>
        </div>
      </Modal>

    </>
  );
};

export default ProductCatalog;
