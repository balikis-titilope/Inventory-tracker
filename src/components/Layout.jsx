import React from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const SidebarLink = ({ to, icon, children }) => (
  <NavLink
    to={to}
    className={({ isActive }) => cn(
      "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ease-in-out",
      isActive
        ? "text-[#006b5c] dark:text-[#68fadd] font-bold border-l-4 border-[#006b5c] bg-[#e1e3e4] dark:bg-[#00234b]"
        : "text-[#191c1d] dark:text-[#c4c6d0] opacity-80 hover:bg-[#e1e3e4] dark:hover:bg-[#00234b] hover:opacity-100"
    )}
  >
    <span className="material-symbols-outlined">{icon}</span>
    <span>{children}</span>
  </NavLink>
);

const Layout = () => {
  const navigate = useNavigate();
  return (
    <div className="bg-background text-on-surface font-body selection:bg-secondary-container selection:text-on-secondary-container min-h-screen">
      {/* SideNavBar Shell */}
      <aside className="h-screen w-64 fixed left-0 top-0 z-50 bg-[#f2f4f5] dark:bg-[#000e24] flex flex-col py-6 px-4 gap-4 no-border shadow-[1px_0_0_0_rgba(0,0,0,0.05)] font-['Inter'] text-sm font-medium">
        <div className="flex items-center gap-3 px-2 mb-6">
          <div className="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center overflow-hidden">
            <img
              alt="Precision Architect Logo"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAabTzun8x_sjhmG8mxZ1hPw_5My-ZLDFcsEqILr9eXsxYisAx3HKpBOgwgv-Vmiv6EbZURumWGT91bnZjc7MzWyg67WyIjAwpAsD4LUaQSS1mg5c-bACh0Kwpj4-T3FfsYEB_2yv283D76CmBaFn1O7WShwtRA-kuJl9I9B2_s-oMaLK7Hs1pdes-wp8le-PykLhGRpQGhDVqQUvk10f8XX6__gttKcip59buN_kRBJfwQRZTC05H-yoTowkH9ulgLrU2v2UVj2tID"
            />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#000e24] dark:text-[#ffffff] leading-tight">Precision Architect</h1>
            <p className="text-[10px] uppercase tracking-widest text-secondary font-bold">Inventory Control</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          <SidebarLink to="/" icon="dashboard">Dashboard</SidebarLink>
          <SidebarLink to="/catalog" icon="inventory_2">Product Catalog</SidebarLink>
          <SidebarLink to="/stock" icon="warning">Stock Tracking</SidebarLink>
          <SidebarLink to="/sales" icon="receipt_long">Sales Logging</SidebarLink>
          <SidebarLink to="/analytics" icon="insights">Analytics Suite</SidebarLink>
        </nav>
        <div className="mt-auto pt-6 border-t border-outline-variant/10 space-y-1">
          <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ease-in-out text-[#191c1d] dark:text-[#c4c6d0] opacity-80 hover:bg-[#e1e3e4] dark:hover:bg-[#00234b] hover:opacity-100">
            <span className="material-symbols-outlined">settings</span>
            <span>Settings</span>
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ease-in-out text-[#191c1d] dark:text-[#c4c6d0] opacity-80 hover:bg-[#e1e3e4] dark:hover:bg-[#00234b] hover:opacity-100">
            <span className="material-symbols-outlined">help_outline</span>
            <span>Support</span>
          </button>
        </div>
      </aside>

      {/* Main Canvas */}
      <main className="ml-64 min-h-screen">
        {/* TopAppBar */}
        <header className="flex justify-between items-center px-8 py-4 w-full ml-auto bg-[#f8fafb] dark:bg-[#000e24] shadow-sm dark:shadow-none sticky top-0 z-40 font-['Manrope'] font-bold tracking-tight">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex items-center gap-4 bg-[#f2f4f5] dark:bg-[#00234b] px-4 py-2 rounded-full w-96">
            <span className="material-symbols-outlined text-outline">search</span>
            <input
              name="search"
              onChange={(e) => {
                const q = e.target.value;
                if (q.trim()) {
                  navigate(`/catalog?search=${encodeURIComponent(q)}`);
                } else if (window.location.pathname === '/catalog') {
                  navigate(`/catalog`);
                }
              }}
              className="bg-transparent border-none focus:ring-0 text-sm w-full text-on-surface outline-none"
              placeholder="Search inventory, sales or SKUs..."
              type="text"
            />
          </form>
          <div className="flex items-center gap-6">
            <button className="relative p-2 text-[#000e24] dark:text-[#68fadd] hover:bg-[#e1e3e4] dark:hover:bg-[#00234b] rounded-full transition-colors">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-2 right-2 w-2 h-2 bg-secondary rounded-full"></span>
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-outline-variant/20">
              <div className="text-right">
                <p className="text-sm font-bold text-on-surface leading-none">Admin Portal</p>
                <p className="text-[10px] text-on-surface-variant font-medium">Precision Master</p>
              </div>
              <span className="material-symbols-outlined text-3xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                account_circle
              </span>
            </div>
          </div>
        </header>

        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
