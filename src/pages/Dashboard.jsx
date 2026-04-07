import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchProducts, fetchSales } from '../api';
import Modal from '../components/Modal';

const Dashboard = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Dashboard states
  const [viewBy, setViewBy] = useState('VOLUME'); // VOLUME or REVENUE

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [prodData, salesData] = await Promise.all([fetchProducts(), fetchSales()]);
        setProducts(prodData);
        setSales(salesData);
      } catch (e) { console.error(e) }
      setLoading(false);
    };
    loadData();
  }, []);

  const totalProducts = products.length;
  // Compute low stock items
  const lowStockCount = products.filter(p => p.stock > 0 && p.stock <= 10).length;
  // Inventory value 
  const inventoryValue = products.reduce((acc, curr) => acc + (curr.price * curr.stock), 0);

  // Sales Today
  const today = new Date().toDateString();
  const salesToday = sales.filter(s => new Date(s.createdAt).toDateString() === today);
  const revenueToday = salesToday.reduce((acc, curr) => acc + curr.totalAmount, 0);
  const totalSalesCount = sales.length;

  // Best Sellers Aggregation
  const productPerformance = {};
  sales.forEach(sale => {
      sale.items.forEach(item => {
          if (!productPerformance[item.productId]) {
              productPerformance[item.productId] = { volume: 0, revenue: 0 };
          }
          productPerformance[item.productId].volume += item.quantity;
          productPerformance[item.productId].revenue += (item.quantity * item.unitPrice);
      });
  });

  const bestSellersArr = products.map(p => {
      const perf = productPerformance[p.id] || { volume: 0, revenue: 0 };
      return {
          ...p,
          volume: perf.volume,
          revenue: perf.revenue
      };
  }).filter(p => p.volume > 0);

  if (viewBy === 'VOLUME') {
      bestSellersArr.sort((a,b) => b.volume - a.volume);
  } else {
      bestSellersArr.sort((a,b) => b.revenue - a.revenue);
  }

  const top3Sellers = bestSellersArr.slice(0, 3);
  const maxMetric = top3Sellers.length > 0 ? top3Sellers[0][viewBy.toLowerCase()] : 0;

  // Recent Activity Mapping
  const recentActivities = sales.slice(0, 4).map(sale => {
      const totalVol = sale.items.reduce((acc, i) => acc + i.quantity, 0);
      const isLarge = totalVol >= 10;
      
      return {
          title: isLarge ? "Bulk Order Completed" : "Standard Retail Sale",
          desc: `${totalVol} units shipped to ${sale.customerName || "Walk-in"}.`,
          time: new Date(sale.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          icon: "shopping_cart",
          colorClass: isLarge ? "bg-secondary text-white" : "bg-primary text-white"
      };
  });

  return (
    <>
      <div className="p-8 space-y-8 max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-3xl font-extrabold font-headline tracking-tight text-primary">Dashboard Overview</h2>
            <p className="text-on-surface-variant mt-1">Surgical precision in stock intelligence.</p>
          </div>
          <button onClick={() => navigate('/catalog')} className="bg-primary text-on-primary px-6 py-2.5 rounded-lg flex items-center gap-2 font-semibold shadow-lg hover:opacity-90 transition-opacity">
            <span className="material-symbols-outlined text-xl">database</span>
            <span>View Full Catalog</span>
          </button>
        </div>

        {/* Stats Grid: Bento Style */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.06)] border border-outline-variant/10">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-primary-fixed rounded-lg text-primary">
                <span className="material-symbols-outlined">inventory_2</span>
              </div>
            </div>
            <p className="text-on-surface-variant text-xs font-bold uppercase tracking-widest">Total Products</p>
            <h3 className="text-3xl font-black font-headline mt-1">{loading ? '...' : totalProducts}</h3>
          </div>
          <div className="bg-primary-container p-6 rounded-xl shadow-lg relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-secondary-container rounded-lg text-on-secondary-container">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>payments</span>
                </div>
              </div>
              <p className="text-on-primary-container text-xs font-bold uppercase tracking-widest">Inventory Value</p>
              <h3 className="text-3xl font-black font-headline mt-1 text-white">${loading ? '...' : (inventoryValue / 1000).toFixed(1) + 'k'}</h3>
            </div>
            <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-secondary/10 rounded-full blur-3xl"></div>
          </div>
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.06)] border border-outline-variant/10">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-error-container rounded-lg text-error">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
              </div>
              {lowStockCount > 0 && (
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-error animate-pulse"></span>
                    <span className="text-[10px] font-bold text-error uppercase">Urgent</span>
                  </div>
              )}
            </div>
            <p className="text-on-surface-variant text-xs font-bold uppercase tracking-widest">Low Stock Items</p>
            <h3 className="text-3xl font-black font-headline mt-1">{loading ? '...' : lowStockCount}</h3>
          </div>
          <div className="bg-secondary p-6 rounded-xl shadow-lg">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-secondary-fixed-dim/20 rounded-lg text-white">
                <span className="material-symbols-outlined">trending_up</span>
              </div>
            </div>
            <p className="text-white/70 text-xs font-bold uppercase tracking-widest">Sales Revenue Today</p>
            <h3 className="text-3xl font-black font-headline mt-1 text-white">${loading ? '...' : revenueToday.toFixed(2)}</h3>
          </div>
        </div>

        {/* Dashboard Body: Asymmetric Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Best Sellers Chart & List (2/3 Wide) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0px_20px_40px_rgba(25,28,29,0.06)] border border-outline-variant/10 h-full">
              <div className="flex justify-between items-center mb-8">
                <h4 className="text-xl font-extrabold font-headline text-primary">All-Time Best Sellers</h4>
                <div className="flex gap-2">
                  <button onClick={() => setViewBy('VOLUME')} className={`text-xs font-bold px-3 py-1.5 rounded transition-colors ${viewBy === 'VOLUME' ? 'bg-surface-container-high text-primary shadow-sm' : 'hover:bg-surface-container-low opacity-60'}`}>Volume</button>
                  <button onClick={() => setViewBy('REVENUE')} className={`text-xs font-bold px-3 py-1.5 rounded transition-colors ${viewBy === 'REVENUE' ? 'bg-surface-container-high text-primary shadow-sm' : 'hover:bg-surface-container-low opacity-60'}`}>Revenue</button>
                </div>
              </div>
              <div className="space-y-6 min-h-[300px]">
                {loading ? (
                   <p className="text-on-surface-variant italic py-8 text-center opacity-50">Calculating analytics matrix...</p>
                ) : top3Sellers.length === 0 ? (
                   <p className="text-on-surface-variant font-bold py-8 text-center opacity-50">No sales data recorded yet.</p>
                ) : top3Sellers.map((item, i) => {
                  const metricValue = viewBy === 'VOLUME' ? item.volume : item.revenue;
                  let progress = (metricValue / maxMetric) * 100;
                  if (progress < 5) progress = 5; // ensure visual sliver

                  return (
                    <div key={i} className={`group flex items-center gap-6 p-2 rounded-lg hover:bg-surface-container-low transition-all duration-300 ${i > 0 ? "border-t border-outline-variant/5 pt-6" : ""}`}>
                      <div className="w-16 h-16 rounded-lg bg-surface-container-high overflow-hidden shrink-0">
                         {item.imageUrl ? (
                             <img alt={item.name} className="w-full h-full object-cover" src={item.imageUrl} />
                         ) : (
                             <div className="w-full h-full flex items-center justify-center text-on-surface-variant opacity-50">
                                <span className="material-symbols-outlined">precision_manufacturing</span>
                             </div>
                         )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h5 className="font-bold text-primary truncate hover:text-secondary cursor-pointer transition-colors" onClick={() => navigate('/catalog')}>{item.name}</h5>
                        <p className="text-xs text-on-surface-variant font-mono truncate">{item.sku}</p>
                      </div>
                      <div className="text-right pr-4 shrink-0">
                        <p className="font-black text-lg text-secondary">
                           {viewBy === 'REVENUE' ? `$${item.revenue.toFixed(2)}` : `${item.volume} `}<span className="text-xs text-on-surface-variant font-medium">{viewBy === 'VOLUME' ? 'units' : ''}</span>
                        </p>
                        <div className="w-48 h-1.5 bg-surface-container-high rounded-full mt-2 overflow-hidden flex justify-end">
                          <div className="h-full bg-secondary rounded-full transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div className="mt-10 p-6 bg-surface-container-low rounded-xl flex items-center justify-between border border-outline-variant/10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container shrink-0">
                    <span className="material-symbols-outlined">auto_awesome</span>
                  </div>
                  <div>
                    <p className="font-bold text-primary">System Insight</p>
                    {top3Sellers.length > 0 ? (
                        <p className="text-xs text-on-surface-variant">"{top3Sellers[0].name}" generates the most {viewBy.toLowerCase()} matrix efficiency.</p>
                    ) : (
                        <p className="text-xs text-on-surface-variant">Insufficient data mappings. Log more point of sale transactions.</p>
                    )}
                  </div>
                </div>
                <button onClick={() => navigate('/sales')} className="text-secondary font-bold text-sm hover:underline shrink-0 pl-4 border-l border-outline-variant/10">Launch POS</button>
              </div>
            </div>
          </div>

          {/* Recent Activity Feed (1/3 Narrow) */}
          <div className="lg:col-span-1">
            <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0px_20px_40px_rgba(25,28,29,0.06)] border border-outline-variant/10 h-full">
              <div className="flex justify-between items-center mb-8">
                <h4 className="text-xl font-extrabold font-headline text-primary">Recent Activity</h4>
                <span className="material-symbols-outlined text-on-surface-variant cursor-pointer hover:text-primary transition-colors hover:rotate-90">sync</span>
              </div>
              
              <div className="relative space-y-8 before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-px before:bg-outline-variant/20">
                {loading ? (
                    <p className="text-center opacity-50 text-xs font-medium py-10">Pulling telemetry...</p>
                ) : recentActivities.length === 0 ? (
                    <p className="text-center opacity-50 text-xs font-bold py-10 italic">No events recorded.</p>
                ) : recentActivities.map((act, i) => (
                  <div key={i} className="relative flex gap-4 pl-10">
                    <div className={`absolute left-0 top-1 w-7 h-7 rounded-full flex items-center justify-center z-10 border-4 border-surface-container-lowest ${act.colorClass}`}>
                      <span className="material-symbols-outlined text-[14px]">{act.icon}</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-on-surface">{act.title}</p>
                      <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{act.desc}</p>
                      <span className="text-[10px] font-bold text-secondary uppercase tracking-widest mt-2 block">{act.time}</span>
                    </div>
                  </div>
                ))}
              </div>
              
              <button onClick={() => navigate('/stock-tracking')} className="w-full mt-10 py-3 text-sm font-bold text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-all rounded-lg border border-outline-variant/30 flex justify-center items-center gap-2">
                <span className="material-symbols-outlined text-sm">visibility</span> View Full Audit Log
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Contextual Pulse Indicator (Bottom Right) */}
      <div className="fixed bottom-8 right-8 flex items-center gap-3 bg-primary text-white px-4 py-3 rounded-full shadow-2xl z-50">
        <div className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary"></span>
        </div>
        <span className="text-xs font-bold tracking-tight">System Live: {totalSalesCount} recorded sales</span>
      </div>
    </>
  );
};

export default Dashboard;
