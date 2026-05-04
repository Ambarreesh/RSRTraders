import React from 'react';
import { IndianRupee, Package, TrendingUp, Users } from 'lucide-react';
import { useData } from '../contexts/DataContext';

const StatCard = ({ title, value, icon: Icon, trend }) => (
  <div className="card">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-apple-gray">{title}</p>
        <p className="text-2xl font-bold text-apple-text mt-1">{value}</p>
      </div>
      <div className="w-12 h-12 rounded-xl bg-apple-lightgray text-apple-blue flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </div>
    </div>
    <div className="mt-4 flex items-center text-sm">
      <span className="text-green-500 font-medium flex items-center gap-1">
        <TrendingUp className="w-4 h-4" />
        {trend}
      </span>
      <span className="text-apple-gray ml-2">vs last month</span>
    </div>
  </div>
);

const Dashboard = () => {
  const { invoices, customers, products } = useData();

  const today = new Date().toISOString().split('T')[0];
  
  const todaysInvoices = invoices?.filter(inv => inv.date === today) || [];
  const todaysSales = todaysInvoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
  
  const lowStockProducts = products?.reduce((count, p) => {
    const lowVars = p.variants.filter(v => v.stock < 20).length;
    return count + lowVars;
  }, 0) || 0;

  return (
    <div className="space-y-6 animate-fade-in relative z-10">
      <div>
        <h2 className="text-2xl font-bold text-apple-text tracking-tight">Dashboard</h2>
        <p className="text-apple-gray text-sm mt-1">Welcome back. Here's what's happening today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Today's Sales" value={`₹${todaysSales.toLocaleString()}`} icon={IndianRupee} trend="Active" />
        <StatCard title="Today's Orders" value={todaysInvoices.length} icon={Package} trend="Active" />
        <StatCard title="Total Customers" value={customers?.length || 0} icon={Users} trend="Active" />
        <StatCard title="Low Stock Items" value={lowStockProducts} icon={TrendingUp} trend="Active" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <h3 className="text-lg font-semibold text-apple-text border-b border-apple-lightgray pb-4 mb-4">Recent Transactions</h3>
          <div className="space-y-3">
            {todaysInvoices.slice(0, 5).map(inv => (
              <div key={inv.id} className="flex justify-between items-center p-3 hover:bg-apple-bg rounded-xl transition-colors border border-apple-border/50">
                <div>
                  <p className="font-semibold text-apple-text">{inv.customerName}</p>
                  <p className="text-xs text-apple-gray">{inv.invoiceNumber}</p>
                </div>
                <p className="font-bold text-apple-blue">₹{inv.grandTotal.toFixed(2)}</p>
              </div>
            ))}
            {todaysInvoices.length === 0 && (
              <div className="text-center py-8 text-apple-gray text-sm">No transactions today yet.</div>
            )}
          </div>
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold text-apple-text border-b border-apple-lightgray pb-4 mb-4">Top Products</h3>
          <div className="space-y-4">
            {products?.slice(0, 5).map((product, i) => (
              <div key={product.id} className="flex items-center justify-between p-3 hover:bg-apple-bg rounded-xl transition-colors border border-apple-border/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-apple-lightgray flex items-center justify-center text-apple-gray font-bold">
                    {i + 1}
                  </div>
                  <div>
                    <span className="font-medium text-sm text-apple-text block">{product.name}</span>
                    <span className="text-xs text-apple-gray block">{product.category}</span>
                  </div>
                </div>
              </div>
            ))}
            {(!products || products.length === 0) && (
              <div className="text-center py-8 text-apple-gray text-sm">No products found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
