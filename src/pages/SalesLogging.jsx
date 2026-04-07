import React, { useState, useEffect } from 'react';
import { fetchProducts, createSale, fetchSales } from '../api';
import Modal from '../components/Modal';

const SalesLogging = () => {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [cart, setCart] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [loading, setLoading] = useState(true);

  // POS State
  const [searchString, setSearchString] = useState('');
  const [posFilter, setPosFilter] = useState('ALL'); // ALL, RECENT
  const [posPage, setPosPage] = useState(1);
  const ITEMS_PER_PAGE = 12;

  // Checkout State
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [showClientModal, setShowClientModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodData, salesData] = await Promise.all([fetchProducts(), fetchSales()]);
      setProducts(prodData);
      setSales(salesData);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) {
          alert(`Cannot add more. Only ${product.stock} units available.`);
          return prev;
        }
        return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(item => item.id !== id));
  const clearCart = () => setCart([]);

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);

    const saleData = {
      totalAmount: total,
      taxAmount: tax,
      paymentMethod: 'CREDIT',
      customerName: customerName,
      items: cart.map(item => ({
        productId: item.id,
        quantity: item.qty,
        unitPrice: item.price
      }))
    };

    try {
      await createSale(saleData);
      clearCart();
      await loadData();
      alert(`Sale completed successfully for ${customerName}! Stock naturally decremented.`);
    } catch (err) {
      alert("Failed to complete sale. " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  // Process POS Grid Array
  let filteredPos = [...products];
  if (searchString) {
    const q = searchString.toLowerCase();
    filteredPos = filteredPos.filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }
  if (posFilter === 'RECENT') {
    filteredPos.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  } else {
    // Default alpha order for easier POS picking
    filteredPos.sort((a, b) => a.name.localeCompare(b.name));
  }

  const currentPosPageTotal = Math.ceil(filteredPos.length / ITEMS_PER_PAGE);
  const posDisplayProducts = filteredPos.slice((posPage - 1) * ITEMS_PER_PAGE, posPage * ITEMS_PER_PAGE);

  // Sync out-of-bounds pos page
  useEffect(() => {
    if (posPage > currentPosPageTotal && currentPosPageTotal > 0) setPosPage(1);
  }, [currentPosPageTotal, posPage]);

  return (
    <>
      <div className="p-8 grid grid-cols-1 md:grid-cols-12 gap-8 flex-1 items-start">
        {/* Product Selection (Left) */}
        <section className="col-span-12 lg:col-span-8 space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-1">Catalog Access</p>
              <h2 className="text-3xl font-extrabold tracking-tight">Add Items to Sale</h2>
            </div>

            <div className="flex flex-col md:flex-row gap-4 items-center">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">search</span>
                <input
                  type="text"
                  placeholder="Search POS..."
                  value={searchString}
                  onChange={(e) => setSearchString(e.target.value)}
                  className="pl-9 pr-4 py-2 border-none bg-surface-container-highest rounded-lg text-sm w-48 focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
              <div className="flex bg-surface-container-low rounded-lg p-1 border border-outline-variant/10">
                <button onClick={() => setPosFilter('ALL')} className={`px-4 py-1.5 rounded-md text-xs font-bold transition-colors ${posFilter === 'ALL' ? 'bg-surface-container-highest shadow-sm' : 'opacity-50 hover:bg-surface-container-high'}`}>ALL ITEMS</button>
                <button onClick={() => setPosFilter('RECENT')} className={`px-4 py-1.5 rounded-md text-xs font-bold transition-colors ${posFilter === 'RECENT' ? 'bg-surface-container-highest shadow-sm' : 'opacity-50 hover:bg-surface-container-high'}`}>RECENTLY EDITED</button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 min-h-[400px] content-start">
            {loading ? (
              <div className="col-span-3 py-10 flex flex-col justify-center items-center opacity-50"><span className="material-symbols-outlined animate-spin mb-2">refresh</span> Pulling Inventory Data...</div>
            ) : posDisplayProducts.length === 0 ? (
              <div className="col-span-3 py-10 text-center font-bold text-on-surface-variant italic">No products matching filters.</div>
            ) : posDisplayProducts.map((product) => (
              <div
                key={product.id}
                onClick={() => { if (product.stock > 0) addToCart(product); }}
                className={`group bg-surface-container-lowest p-5 rounded-xl transition-all border border-outline-variant/10 shadow-[0_4px_20px_rgba(0,0,0,0.02)] ${product.stock > 0 ? "hover:bg-surface-container-low cursor-pointer" : "opacity-60 grayscale cursor-not-allowed"}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center overflow-hidden">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="material-symbols-outlined text-primary">precision_manufacturing</span>
                    )}
                  </div>
                  {product.stock > 0 ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-secondary-fixed-dim/20 text-on-secondary-container rounded">STOCK: {product.stock}</span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-error-container text-on-error-container rounded">OOS</span>
                  )}
                </div>
                <h3 className="font-bold text-base mb-1 group-hover:text-secondary transition-colors line-clamp-1">{product.name}</h3>
                <p className="text-xs opacity-50 mb-4 tracking-tight font-mono">{product.sku}</p>
                <div className="flex justify-between items-center mt-auto">
                  <span className="text-lg font-black">${typeof product.price === 'number' ? product.price.toFixed(2) : parseFloat(product.price || 0).toFixed(2)}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                    disabled={product.stock <= 0}
                    className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform disabled:opacity-50 disabled:scale-100"
                  >
                    <span className="material-symbols-outlined text-sm">add</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center border-t border-outline-variant/10 pt-4">
            <button
              onClick={() => setPosPage(p => Math.max(1, p - 1))}
              disabled={posPage === 1 || currentPosPageTotal === 0}
              className="text-sm font-bold flex items-center gap-1 hover:text-secondary disabled:opacity-30 transition-colors"
            >
              <span className="material-symbols-outlined text-sm">arrow_left</span> Prev
            </button>
            <span className="text-xs font-bold tracking-widest opacity-50">PAGE {posPage} OF {currentPosPageTotal === 0 ? 1 : currentPosPageTotal}</span>
            <button
              onClick={() => setPosPage(p => Math.min(currentPosPageTotal, p + 1))}
              disabled={posPage >= currentPosPageTotal || currentPosPageTotal === 0}
              className="text-sm font-bold flex items-center gap-1 hover:text-secondary disabled:opacity-30 transition-colors"
            >
              Next <span className="material-symbols-outlined text-sm">arrow_right</span>
            </button>
          </div>

          {/* Recent Sales List (DYNAMIC) */}
          <div className="pt-10">
            <h3 className="text-xl font-bold mb-6">Recent Sales History Matrix</h3>
            <div className="bg-surface-container-low rounded-xl overflow-hidden shadow-sm border border-outline-variant/10">
              <table className="w-full text-left">
                <thead className="bg-surface-container-high/50">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-widest opacity-60">TRANSACTION ID</th>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-widest opacity-60">CLIENT / CONTACT</th>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-widest opacity-60">ITEMS (QTY)</th>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-widest opacity-60 text-right">GROSS REVENUE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/5">
                  {loading ? (
                    <tr><td colSpan="4" className="text-center py-6 opacity-50">Fetching global transactions...</td></tr>
                  ) : sales.length === 0 ? (
                    <tr><td colSpan="4" className="text-center py-6 font-bold italic opacity-60">No recent sales found in Postgres.</td></tr>
                  ) : sales.slice(0, 5).map((sale, i) => (
                    <tr key={sale.id || i} className="hover:bg-surface-container-highest/30 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs font-bold text-on-surface-variant max-w-[120px] truncate" title={sale.id}>{sale.id}</td>
                      <td className="px-6 py-4 font-bold text-sm text-primary">{sale.customerName || "Walk-in"}</td>
                      <td className="px-6 py-4 text-xs font-medium text-on-surface-variant">
                        <ul className="list-disc pl-4">
                          {sale.items?.map((item, idx) => (
                            <li key={idx} className="line-clamp-1">{item.product?.name || 'Unknown'} (x{item.quantity})</li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-6 py-4 font-black text-secondary text-right">${sale.totalAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="bg-surface-container-low/50 border-t border-outline-variant/10 px-6 py-3 flex justify-end">
                <button className="text-xs font-bold text-primary flex items-center gap-1 hover:underline">
                  EXPORT LEDGER <span className="material-symbols-outlined text-[10px]">download</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Checkout Dashboard (Right Side) */}
        <aside className="col-span-12 lg:col-span-4 bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/10 overflow-hidden sticky top-30">
          <div className="bg-primary p-6 text-on-primary relative overflow-hidden">
            <span className="material-symbols-outlined absolute -right-4 -top-4 text-8xl opacity-10 blur-sm">point_of_sale</span>
            <div className="relative z-10 flex justify-between items-start">
              <div>
                <h3 className="text-xl font-headline font-bold mb-1">Active Register</h3>
                <p className="text-xs font-medium text-on-primary-container">Currently compiling sale order.</p>
              </div>
              <button onClick={clearCart} className="text-[10px] font-bold uppercase tracking-widest hover:text-error-container transition-colors bg-white/10 px-3 py-1.5 rounded-full flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px]">delete_sweep</span> CLEAR
              </button>
            </div>
          </div>

          {/* Client Binding */}
          <div className="px-6 py-4 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low/30">
            <div>
              <p className="text-[10px] font-bold tracking-widest text-on-surface-variant uppercase mb-0.5">Assigned Client</p>
              <p className="text-sm font-bold text-primary">{customerName}</p>
            </div>
            <button onClick={() => setShowClientModal(true)} className="w-8 h-8 rounded-full hover:bg-surface-container-highest flex items-center justify-center text-on-surface-variant transition-colors">
              <span className="material-symbols-outlined text-sm">edit</span>
            </button>
          </div>

          <div className="p-6">
            <p className="text-xs font-bold tracking-widest uppercase mb-4 text-on-surface-variant">Line Items ({cart.length})</p>
            <div className="space-y-4 min-h-[150px] max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-on-surface-variant opacity-50 py-10">
                  <span className="material-symbols-outlined text-4xl mb-2">shopping_bag</span>
                  <p className="text-sm font-bold uppercase tracking-widest">Cart is Empty</p>
                </div>
              ) : (
                cart.map((item, index) => (
                  <div key={index} className="flex gap-4 items-center group">
                    <div className="bg-surface-container p-2 rounded text-[10px] font-bold w-10 text-center shrink-0">x{item.qty}</div>
                    <div className="flex-1">
                      <p className="font-bold text-sm text-on-surface leading-tight line-clamp-1">{item.name}</p>
                      <p className="text-xs text-on-surface-variant md:hidden lg:block">${(item.price * item.qty).toFixed(2)}</p>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="w-8 h-8 rounded-full hover:text-error hover:bg-error-container shrink-0 flex items-center justify-center transition-colors">
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-8 space-y-3 pt-6 border-t border-dashed border-outline-variant/30">
              <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-on-surface-variant">Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-on-surface-variant">State Tax (8%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center pt-3 mt-3 border-t border-outline-variant/20">
                <span className="font-bold">Total Due</span>
                <span className="text-2xl font-black text-secondary tracking-tight">${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={handleCompleteSale}
              disabled={cart.length === 0 || isProcessing}
              className="w-full mt-8 bg-secondary-fixed text-on-secondary-fixed font-bold py-4 rounded-xl shadow-lg hover:opacity-90 transition-opacity active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <><span className="material-symbols-outlined animate-spin text-lg">refresh</span> PROCESSING TRANSACTION...</>
              ) : (
                <><span className="material-symbols-outlined text-lg">credit_card</span> COMPLETE SALE NOW</>
              )}
            </button>
          </div>
        </aside>
      </div>

      {/* Customer Edit Modal */}
      <Modal isOpen={showClientModal} onClose={() => setShowClientModal(false)} title="Assign Customer or Client">
        <div className="space-y-4">
          <p className="text-sm text-on-surface-variant mb-4">Associate this point-of-sale transaction with a specific architectural firm or individual client for your backend records.</p>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full bg-surface-container px-4 py-3 rounded-lg border border-outline-variant/20 focus:outline-primary transition-colors font-bold text-primary"
            placeholder="E.g., AeroDynamics Ltd."
          />
          <div className="flex gap-2">
            <button onClick={() => { setCustomerName('Walk-in Customer'); setShowClientModal(false); }} className="flex-1 px-4 py-2 bg-surface-container hover:bg-surface-container-highest rounded-lg font-bold transition-colors">Set Walk-in</button>
            <button onClick={() => setShowClientModal(false)} className="flex-1 px-4 py-2 bg-primary text-white rounded-lg font-bold hover:opacity-90 transition-colors">Save Client</button>
          </div>
        </div>
      </Modal>

    </>
  );
};

export default SalesLogging;
