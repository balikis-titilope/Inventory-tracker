import React, { useState, useEffect } from 'react';
import { fetchProducts, fetchSales } from '../api';
import { AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const Analytics = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sales, setSales] = useState([]);
  const [timeFrame, setTimeFrame] = useState('Year'); // 'Year', 'Month', 'Week'

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [prodData, salesData] = await Promise.all([fetchProducts(), fetchSales()]);
        setProducts(prodData || []);
        setSales(salesData || []);
      } catch (e) {
        console.error("Failed loading analytics", e);
      }
      setLoading(false);
    };
    loadData();
  }, []);

  // Compute stats
  const totalValue = products.reduce((acc, p) => acc + (p.price * p.stock), 0);
  const outOfStock = products.filter(p => p.stock === 0).length;
  const criticalStock = products.filter(p => p.stock > 0 && p.stock <= 15).length;

  // Identify Top Valued Inventory
  const topInventoryLines = [...products]
    .sort((a, b) => (b.price * b.stock) - (a.price * a.stock))
    .slice(0, 10)
    .map(p => ({
      name: p.name,
      value: parseFloat((p.price * p.stock).toFixed(2))
    }));

  // --- DYNAMIC REVENUE DATA AGGREGATION ---
  const filteredSales = sales.filter(sale => {
    const d = new Date(sale.createdAt);
    const now = new Date();
    if (timeFrame === 'Year') return d.getFullYear() === now.getFullYear();
    if (timeFrame === 'Month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    if (timeFrame === 'Week') return (now - d) / (1000 * 60 * 60 * 24) <= 7;
    return true;
  });

  const revenueMap = {};
  filteredSales.forEach(sale => {
    const date = new Date(sale.createdAt);
    let key = '';
    if (timeFrame === 'Year') {
      key = date.toLocaleString('default', { month: 'short' });
    } else if (timeFrame === 'Month') {
      key = `Day ${date.getDate()}`;
    } else if (timeFrame === 'Week') {
      key = date.toLocaleString('default', { weekday: 'short' });
    }

    if (!revenueMap[key]) revenueMap[key] = { revenue: 0 };
    revenueMap[key].revenue += (sale.totalAmount || 0);
  });

  // Ordering logic
  const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const weekOrder = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const revenueData = Object.keys(revenueMap).map(k => ({
    name: k,
    revenue: parseFloat(revenueMap[k].revenue.toFixed(2)),
    cost: parseFloat((revenueMap[k].revenue * 0.65).toFixed(2)) // 65% cost estimate
  })).sort((a, b) => {
    if (timeFrame === 'Year') return monthOrder.indexOf(a.name) - monthOrder.indexOf(b.name);
    if (timeFrame === 'Week') return weekOrder.indexOf(a.name) - weekOrder.indexOf(b.name);
    return parseInt(a.name.replace('Day ', '')) - parseInt(b.name.replace('Day ', ''));
  });

  if (revenueData.length === 0) {
    revenueData.push({ name: 'No Sales in Period', revenue: 0, cost: 0 });
  }

  // --- REVENUE BASED CATEGORY PERFORMANCE ---
  const categoryRevenueMap = {};
  sales.forEach(sale => {
    if (!sale.items) return;
    sale.items.forEach(item => {
      const product = products.find(p => p.id === item.productId);
      const catName = product?.category?.name || "Uncategorized";
      if (!categoryRevenueMap[catName]) categoryRevenueMap[catName] = 0;
      categoryRevenueMap[catName] += (item.quantity * item.unitPrice);
    });
  });
  const categoryData = Object.keys(categoryRevenueMap)
    .map(key => ({ name: key, value: parseFloat(categoryRevenueMap[key].toFixed(2)) }))
    .sort((a, b) => b.value - a.value);

  // --- PAYMENT METHOD BREAKDOWN ---
  const paymentMap = {};
  sales.forEach(sale => {
    const pm = sale.paymentMethod || 'Unknown';
    if (!paymentMap[pm]) paymentMap[pm] = 0;
    paymentMap[pm] += (sale.totalAmount || 0);
  });
  const paymentData = Object.keys(paymentMap)
    .map(key => ({ name: key, value: parseFloat(paymentMap[key].toFixed(2)) }))
    .sort((a, b) => b.value - a.value);

  const COLORS = ['#006b5c', '#bae0d8', '#ffc107', '#ff8a65', '#90caf9', '#ba68c8'];

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto flex-1">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <p className="text-[10px] uppercase font-bold tracking-[0.1em] text-secondary mb-1">BI Engine</p>
          <h2 className="text-3xl font-headline font-extrabold tracking-tight text-primary">Precision Analytics</h2>
          <p className="text-on-surface-variant font-medium mt-1">Real-time macro overview of warehouse capital and logistics distribution.</p>
        </div>
        <div className="flex gap-2">
          <select
            value={timeFrame}
            onChange={e => setTimeFrame(e.target.value)}
            className="px-4 py-2.5 rounded-lg font-bold bg-surface-container-low text-on-surface border-none outline-none focus:ring-2 focus:ring-primary cursor-pointer hover:bg-surface-container"
          >
            <option value="Year">This Year</option>
            <option value="Month">This Month</option>
            <option value="Week">Past 7 Days</option>
          </select>
          <button className="px-5 py-2.5 rounded-lg font-bold bg-secondary text-white flex items-center gap-2 shadow-lg hover:opacity-90 transition-all">
            <span className="material-symbols-outlined text-xl">ios_share</span>
            Export PDF
          </button>
        </div>
      </div>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-primary text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
          <div className="relative z-10">
            <span className="material-symbols-outlined mb-2 opacity-80">account_balance</span>
            <p className="text-xs uppercase font-bold tracking-widest opacity-80">Total Capital Value</p>
            <h3 className="text-4xl font-black mt-1">${loading ? '...' : totalValue.toLocaleString()}</h3>
          </div>
          <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/10 p-6 rounded-xl shadow-sm">
          <span className="material-symbols-outlined text-error mb-2">warning</span>
          <p className="text-xs uppercase font-bold tracking-widest text-on-surface-variant">Out of Stock Lines</p>
          <h3 className="text-4xl font-black mt-1 text-primary">{loading ? '...' : outOfStock}</h3>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/10 p-6 rounded-xl shadow-sm">
          <span className="material-symbols-outlined text-[#ffc107] mb-2">trending_down</span>
          <p className="text-xs uppercase font-bold tracking-widest text-on-surface-variant">Critical Stock Items</p>
          <h3 className="text-4xl font-black mt-1 text-primary">{loading ? '...' : criticalStock}</h3>
        </div>
      </div>

      {/* Row 1: Revenue Timeline & Category Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-xl p-8 shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-bold mb-6">Revenue vs Cost Mapping</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006b5c" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#006b5c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }} />
                <Area type="monotone" dataKey="revenue" stroke="#006b5c" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                <Area type="monotone" dataKey="cost" stroke="#ff8a65" strokeWidth={3} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-1 bg-surface-container-lowest rounded-xl p-8 shadow-sm border border-outline-variant/10 flex flex-col justify-between">
          <div className="text-center">
            <h3 className="text-xl font-bold mb-2">Top Performing Categories</h3>
            <p className="text-xs text-on-surface-variant font-medium">Categorical contribution weighted by total revenue generated.</p>
          </div>
          {loading ? (
            <div className="h-48 flex items-center justify-center">Loading...</div>
          ) : categoryData.length === 0 ? (
            <div className="h-48 flex items-center justify-center font-bold text-on-surface-variant italic">No sales generated yet.</div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    nameKey="name"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `$${value.toLocaleString()}`} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-3 mt-4">
            {categoryData.slice(0, 4).map((cat, i) => (
              <div key={i} className="flex flex-col items-center gap-1 text-[10px] font-bold">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                  {cat.name}
                </div>
                <span className="text-primary">${cat.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Top Value Concentration & Payment Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-xl p-8 shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-bold mb-2">Capital Value Concentration (Top 10 SKUs)</h3>
          <p className="text-xs text-on-surface-variant mb-6 max-w-2xl">This index highlights products holding the most tied-up capital (Stock Quantity * Unit Price). Monitor these assets closely to optimize cash flow.</p>
          <div className="h-[350px] w-full">
            {loading ? (
              <div className="w-full h-full flex items-center justify-center">Loading...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topInventoryLines} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={180} axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 'bold' }} />
                  <Tooltip cursor={{ fill: '#f3f4f6' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }} formatter={(value) => `$${value.toLocaleString()}`} />
                  <Bar dataKey="value" fill="#bae0d8" radius={[0, 4, 4, 0]}>
                    {topInventoryLines.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index < 3 ? '#006b5c' : '#bae0d8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Executive Chart: Payment Methods */}
        <div className="lg:col-span-1 bg-surface-container-lowest rounded-xl p-8 shadow-sm border border-outline-variant/10 flex flex-col justify-between">
          <div className="text-center">
            <h3 className="text-xl font-bold mb-2">Revenue by Tender Type</h3>
            <p className="text-xs text-on-surface-variant font-medium">Payment gateway distribution for current cash-flow analytics.</p>
          </div>
          {loading ? (
            <div className="h-48 flex items-center justify-center">Loading...</div>
          ) : paymentData.length === 0 ? (
            <div className="h-48 flex items-center justify-center font-bold text-on-surface-variant italic">No data yet.</div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={0}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                  >
                    {paymentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `$${value.toLocaleString()}`} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-3 mt-4">
            {paymentData.map((pm, i) => (
              <div key={i} className="flex flex-col items-center gap-1 text-[10px] font-bold">
                <div className="flex items-center gap-1 uppercase tracking-widest text-on-surface-variant">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[(i + 2) % COLORS.length] }}></div>
                  {pm.name}
                </div>
                <span className="text-primary">${pm.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
};

export default Analytics;
