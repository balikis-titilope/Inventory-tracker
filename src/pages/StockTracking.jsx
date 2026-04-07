import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchProducts, fetchSales } from '../api';
import Modal from '../components/Modal';

const StockTracking = () => {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showReplenish, setShowReplenish] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [prodData, salesData] = await Promise.all([fetchProducts(), fetchSales()]);
        setProducts(prodData);
        setSales(salesData);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    };
    loadData();
  }, []);

  const handleDownloadLog = () => {
    if (sales.length === 0) return alert("No stock history to log.");
    const headers = ["Date", "Transaction ID", "Client", "Items", "Type"];
    const rows = sales.map(s => {
      const itemsStr = s.items.map(i => `${i.product?.sku} (x${i.quantity})`).join("; ");
      return [new Date(s.createdAt).toISOString(), s.id, `"${s.customerName}"`, `"${itemsStr}"`, "OUTBOUND"];
    });

    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Stock_Audit_Log_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExport(false);
  };

  const totalProducts = products.length;
  const inStockProducts = products.filter(p => p.stock > 0).length;
  const optimalLevel = totalProducts === 0 ? 0 : Math.round((inStockProducts / totalProducts) * 1000) / 10;
  
  // Get critical stocks (stock <= 10, sorted by lowest first)
  const criticalStocks = [...products].filter(p => p.stock <= 10 && p.stock > 0).sort((a, b) => a.stock - b.stock);
  const lowStockAlertsCount = criticalStocks.length;

  return (
    <>
      <div className="p-8 max-w-7xl mx-auto space-y-8">
        {/* Hero Stats / Health Pulse */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="col-span-2 bg-surface-container-lowest p-8 rounded-xl flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700">
              <span className="material-symbols-outlined text-9xl">analytics</span>
            </div>
            <div className="relative z-10">
              <h2 className="text-display-sm text-primary font-extrabold tracking-tight mb-2">Inventory Health</h2>
              <p className="text-on-surface-variant font-medium mb-6">Real-time pulse of your warehouse distribution.</p>
              <div className="flex items-end gap-12">
                <div>
                  <div className="text-4xl font-black text-secondary flex items-center gap-2">
                    {loading ? '...' : `${optimalLevel}%`}
                    <span className="w-3 h-3 bg-secondary rounded-full animate-pulse"></span>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest text-outline">Optimum Level</span>
                </div>
                <div>
                  <div className="text-4xl font-black text-primary">{loading ? '...' : totalProducts}</div>
                  <span className="text-xs font-bold uppercase tracking-widest text-outline">Active SKUs</span>
                </div>
                <div>
                  <div className="text-4xl font-black text-error">{loading ? '...' : lowStockAlertsCount}</div>
                  <span className="text-xs font-bold uppercase tracking-widest text-outline">Low Stock Alerts</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-primary text-white p-8 rounded-xl flex flex-col justify-center relative overflow-hidden">
             {lowStockAlertsCount > 0 ? (
                 <>
                    <h3 className="text-xl font-bold mb-4 z-10 relative text-error-container">Critical Restock Requested</h3>
                    <p className="text-primary-fixed-dim text-sm mb-6 leading-relaxed z-10 relative">System has identified suppliers with optimized lead times for your pending {lowStockAlertsCount} low-stock SKUs.</p>
                    <button onClick={() => setShowReplenish(true)} className="relative z-10 bg-error text-white text-error-container px-6 py-3 rounded-lg font-bold flex items-center justify-center gap-2 hover:scale-[0.98] transition-transform shadow-[0_4px_12px_rgba(186,26,26,0.3)]">
                      <span className="material-symbols-outlined">local_shipping</span>
                      Auto-Replenish All
                    </button>
                 </>
             ) : (
                 <>
                    <h3 className="text-xl font-bold mb-4 z-10 relative">System Optimized</h3>
                    <p className="text-primary-fixed-dim text-sm mb-6 leading-relaxed z-10 relative">All inbound stock levels are currently within safe thresholds. No immediate replenishments required.</p>
                    <button disabled className="relative z-10 bg-surface-container opacity-50 text-on-surface-variant px-6 py-3 rounded-lg font-bold flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined">check_circle</span>
                      Replenish Idle
                    </button>
                 </>
             )}
          </div>
        </section>

        {/* Main Asymmetric Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Low Stock Alerts (Bento Style) */}
          <section className="lg:col-span-8 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-black text-primary tracking-tight">Critical Stock Levels</h3>
              <Link to="/catalog" className="text-secondary font-bold text-sm flex items-center gap-1 hover:underline">
                View Full Catalog <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {loading ? (
                  <p className="p-4 text-on-surface-variant font-medium">Analyzing stock levels...</p>
              ) : criticalStocks.slice(0, 4).map((item, i) => {
                const isCritical = item.stock <= 5;
                const percentage = Math.round((item.stock / 50) * 100); // Target 50
                return (
                  <div key={i} className="bg-surface-container-lowest p-6 rounded-xl group hover:shadow-xl hover:shadow-primary/5 transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-12 h-12 bg-surface-container rounded-lg flex items-center justify-center overflow-hidden">
                        {item.imageUrl ? (
                           <img className="w-full h-full object-cover" src={item.imageUrl} alt={item.name} />
                        ) : (
                           <span className="material-symbols-outlined text-outline">precision_manufacturing</span>
                        )}
                      </div>
                      {isCritical ? (
                          <span className="px-3 py-1 bg-error-container text-on-error-container text-[10px] font-black uppercase rounded-full">CRITICAL: {item.stock} LEFT</span>
                      ) : (
                          <span className="px-3 py-1 bg-[#fff1cc] text-[#664d03] text-[10px] font-black uppercase rounded-full">LOW: {item.stock} LEFT</span>
                      )}
                    </div>
                    <h4 className="font-bold text-primary mb-1">{item.name}</h4>
                    <p className="text-xs text-outline mb-4 font-mono truncate">SKU: {item.sku}</p>
                    <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden mb-2">
                      <div className={isCritical ? "bg-error h-full transition-all" : "bg-[#ffc107] h-full transition-all"} style={{ width: `${percentage}%` }}></div>
                    </div>
                    <div className="flex justify-between text-[10px] font-bold text-outline">
                      <span>MIN: 10</span>
                      <span>TARGET: 50</span>
                    </div>
                  </div>
                );
              })}
              
              {!loading && criticalStocks.length === 0 && (
                  <div className="col-span-2 p-8 text-center border-2 border-dashed border-outline-variant/30 rounded-xl">
                      <span className="material-symbols-outlined text-4xl text-secondary opacity-50 mb-2">check_circle</span>
                      <p className="text-sm font-bold text-on-surface-variant">All stock levels are optimal.</p>
                  </div>
              )}
            </div>
            
            {/* Stock In/Out History (Dynamic) */}
            <div className="bg-surface-container-low rounded-xl overflow-hidden shadow-sm">
              <div className="p-6 border-b border-outline-variant/10 flex items-center justify-between bg-surface-container-lowest">
                <h3 className="font-bold text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary">history</span>
                  Stock Decrement Log
                </h3>
                <button onClick={() => setShowExport(true)} className="text-xs font-bold uppercase tracking-widest text-secondary hover:opacity-70 transition-opacity flex items-center gap-1">
                   <span className="material-symbols-outlined text-[14px]">download</span> Export Ledger
                </button>
              </div>
              <div className="divide-y divide-outline-variant/5">
                 {loading ? (
                    <div className="p-6 text-center text-sm font-medium opacity-50">Syncing telemetry...</div>
                 ) : sales.length === 0 ? (
                    <div className="p-6 text-center text-sm font-bold opacity-60 italic">No backend decrement logs detected.</div>
                 ) : sales.slice(0, 5).map((sale) => {
                     // Calculate total items decremented
                     const totalItems = sale.items.reduce((acc, item) => acc + item.quantity, 0);
                     const date = new Date(sale.createdAt);
                     return (
                        <div key={sale.id} className="p-4 flex items-center gap-4 hover:bg-surface-container transition-colors">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center bg-error-container/20 text-error shrink-0">
                            <span className="material-symbols-outlined">north_east</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-primary truncate">Outbound: {sale.customerName}</p>
                            <p className="text-xs text-on-surface-variant truncate font-mono">Ref {sale.id.split('-')[0]} • {date.toLocaleDateString()} {date.toLocaleTimeString()}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-sm font-black text-error">-{totalItems} Units</p>
                            <p className="text-[10px] text-outline font-medium uppercase tracking-wider">{sale.paymentMethod || "Storefront"}</p>
                          </div>
                        </div>
                     );
                 })}
              </div>
            </div>
          </section>
          
          {/* Sidebar column */}
          <section className="lg:col-span-4 space-y-6">
            {/* Upcoming Restocks */}
            <div className="bg-surface-container-highest p-6 rounded-xl border-l-4 border-secondary">
              <h3 className="font-bold text-primary mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined">pending_actions</span>
                Pending Inbound Maps
              </h3>
              <div className="space-y-4">
                {criticalStocks.slice(0, 2).map((item, idx) => (
                    <div key={idx} className="p-4 bg-surface-container-lowest rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase text-secondary animate-pulse">Awaiting Restock</span>
                        <span className="w-2 h-2 bg-secondary rounded-full shadow-[0_0_8px_rgba(0,107,92,0.8)]"></span>
                      </div>
                      <p className="text-sm font-bold text-primary mb-1 line-clamp-1">{item.name}</p>
                      <p className="text-[10px] text-on-surface-variant flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">inventory</span>
                        Suggested Inbound: {50 - item.stock} Units
                      </p>
                    </div>
                ))}
                {criticalStocks.length === 0 && !loading && (
                    <p className="text-sm opacity-60 italic py-2 text-center">No missing stock maps to fulfill.</p>
                )}
              </div>
              <button 
                onClick={() => setShowSchedule(true)} 
                disabled={criticalStocks.length===0}
                className="w-full mt-4 py-2 text-sm font-bold text-secondary border border-secondary/20 rounded-lg hover:bg-secondary/10 transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
              >
                Schedule Freight Protocol
              </button>
            </div>
            
            {/* Visual Health Map */}
            <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/10 shadow-lg relative overflow-hidden group">
              <span className="material-symbols-outlined absolute -bottom-6 -right-6 text-9xl opacity-5 transition-transform group-hover:scale-110">warehouse</span>
              <h3 className="font-bold text-primary mb-4 z-10 relative">System Heatmap Diagnostic</h3>
              <div className="aspect-square bg-surface-container-highest rounded-lg relative overflow-hidden border border-outline-variant/10 z-10">
                <img className="w-full h-full object-cover mix-blend-multiply opacity-50 group-hover:scale-105 transition-transform duration-1000" src="https://lh3.googleusercontent.com/aida-public/AB6AXuD4X6laoFiFL0Y1E7rYQdhJqoPSvtpqBgv2nwAoVawyPyUIB5q02SRNmrOC4aSBo2Bq8_hzlLUprznX187v61tia740tWF1HqjnnNLHhgIj6ib8bpwd843h5CfiXSF79amVY4Huqm2W01tR2C7Mc3X-XEghVEPoLZ-r0BzMA4dGrmXelrf_Wr5LeXGJtaLTl67F6McTtY8qkuJBOeTM94peFu6WouV6ABNRHqBCht0ceiPhxU8yfLYqEkbXkvccyMOaIzjk5__oZIik" alt="Aisle Heatmap" />
                <div className="absolute inset-0 p-4 grid grid-cols-3 grid-rows-3 gap-2">
                  <div className="bg-secondary/20 border border-secondary/40 rounded transition-colors hover:bg-secondary/50 cursor-crosshair"></div>
                  <div className="bg-secondary/40 border border-secondary/60 rounded transition-colors hover:bg-secondary/50 cursor-crosshair"></div>
                  <div className="bg-secondary/10 border border-secondary/20 rounded transition-colors hover:bg-secondary/50 cursor-crosshair"></div>
                  <div className="bg-error/30 border border-error/50 rounded transition-colors hover:bg-error/60 cursor-crosshair animate-pulse"></div>
                  <div className="bg-secondary/60 border border-secondary/80 rounded transition-colors hover:bg-secondary/50 cursor-crosshair"></div>
                  <div className="bg-secondary/20 border border-secondary/40 rounded transition-colors hover:bg-secondary/50 cursor-crosshair"></div>
                  <div className="bg-secondary/30 border border-secondary/50 rounded transition-colors hover:bg-secondary/50 cursor-crosshair"></div>
                  <div className="bg-error/40 border border-error/60 rounded transition-colors hover:bg-error/60 cursor-crosshair shadow-[0_0_15px_rgba(186,26,26,0.5)]"></div>
                  <div className="bg-secondary/10 border border-secondary/20 rounded transition-colors hover:bg-secondary/50 cursor-crosshair"></div>
                </div>
              </div>
              <p className="mt-4 text-[10px] text-on-surface-variant text-center font-medium leading-relaxed bg-surface-container p-2 rounded-lg z-10 relative">
                 <span className="font-bold text-error">Aisle H9</span> and <span className="font-bold text-error">Zone B2</span> register elevated extraction speeds. Re-bin structural components immediately.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* MODALS */}
      <Modal isOpen={showReplenish} onClose={() => setShowReplenish(false)} title="Master Auto-Replenishment">
        <div className="space-y-4">
          <p className="text-sm font-medium text-on-surface-variant">Engaging this protocol will formally submit purchase orders (POs) to your linked logistics and supply vendors.</p>
          <div className="p-4 bg-error-container/20 border border-error-container/50 rounded-lg">
             <div className="flex justify-between items-center mb-1">
                 <span className="font-bold text-error">Requires Critical Restock: {lowStockAlertsCount} SKUs</span>
                 <span className="text-error font-black bg-white/50 px-2 py-0.5 rounded text-[10px] uppercase">Urgent Request</span>
             </div>
             <p className="text-xs text-on-surface-variant font-mono mt-2">Sys AI projected delivery: 48-72 hrs</p>
          </div>
          <button onClick={() => { setShowReplenish(false); alert("Replenishment protocols engaged and POs transmitted."); }} className="w-full bg-error text-white font-bold py-3 text-sm rounded-lg shadow hover:opacity-90 transition-opacity">Transmute Purchase Orders</button>
        </div>
      </Modal>

      <Modal isOpen={showExport} onClose={() => setShowExport(false)} title="Export Audit Ledger">
        <div className="space-y-4">
          <p className="text-xs text-on-surface-variant mb-2">Generate a cryptographic-ready snapshot of your stock activity.</p>
          <label className="flex items-center gap-3 p-3 bg-surface-container rounded-lg cursor-pointer hover:bg-surface-container-high transition-colors">
              <input type="radio" name="format" defaultChecked className="accent-primary" />
              <div>
                 <span className="block text-sm font-bold text-on-surface">Standard CSV Engine</span>
                 <span className="block text-[10px] text-on-surface-variant font-mono">Compatible with strictly typed spreadsheets</span>
              </div>
          </label>
          <label className="flex items-center gap-3 p-3 bg-surface-container rounded-lg cursor-pointer hover:bg-surface-container-high transition-colors opacity-50">
              <input type="radio" name="format" disabled className="accent-primary" />
              <div>
                 <span className="block text-sm font-bold text-on-surface">PDF Analytics <span className="text-[8px] bg-primary text-white px-1 rounded ml-1">PRO</span></span>
                 <span className="block text-[10px] text-on-surface-variant">Premium tier only.</span>
              </div>
          </label>
          <button onClick={handleDownloadLog} className="w-full bg-primary text-white font-bold py-3 mt-4 rounded-lg hover:opacity-90 transition-opacity flex justify-center items-center gap-2">
             <span className="material-symbols-outlined text-sm">download</span> Compile & Download .CSV
          </button>
        </div>
      </Modal>

      <Modal isOpen={showSchedule} onClose={() => setShowSchedule(false)} title="Freight Schedule Engine">
        <div className="space-y-4 flex flex-col items-center py-8 px-4">
            <span className="material-symbols-outlined text-6xl text-outline-variant mb-2 animate-bounce">calendar_month</span>
            <p className="text-center text-sm font-medium text-on-surface-variant max-w-sm mb-4">You have selected {lowStockAlertsCount} critical SKUs. Please lock your preferred docking bay timeline.</p>
            <button onClick={() => { setShowSchedule(false); alert("Bay reserved successfully."); }} className="px-6 py-3 bg-secondary text-white rounded-lg font-bold shadow-lg hover:opacity-90 transition">
                Reserve Docking Slot
            </button>
        </div>
      </Modal>

    </>
  );
};

export default StockTracking;
