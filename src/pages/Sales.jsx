import React, { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { TrendingUp, Users, Receipt, Calendar, PackageOpen, X, ChevronRight, BarChart3 } from 'lucide-react';

const Sales = () => {
  const { employees, invoices, loadingData } = useData();
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  if (loadingData) {
    return <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-apple-blue border-t-transparent rounded-full animate-spin"></div></div>;
  }

  // Calculate stats for each employee + unassigned
  const employeeStats = (employees || []).map(emp => {
    const empInvoices = invoices.filter(inv => inv.soldBy === emp.id);
    const totalRevenue = empInvoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
    return {
      ...emp,
      invoiceCount: empInvoices.length,
      totalRevenue,
      invoices: empInvoices.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
    };
  });

  const unassignedInvoices = invoices.filter(inv => !inv.soldBy);
  const unassignedRevenue = unassignedInvoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
  const unassignedStats = {
    id: 'unassigned',
    name: 'Direct Sales / Unassigned',
    role: 'System',
    invoiceCount: unassignedInvoices.length,
    totalRevenue: unassignedRevenue,
    invoices: unassignedInvoices.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
  };

  const allStats = [...employeeStats, unassignedStats].filter(stat => stat.invoiceCount > 0 || stat.id !== 'unassigned');

  // Total Company Sales
  const totalCompanyRevenue = allStats.reduce((sum, stat) => sum + stat.totalRevenue, 0);
  const totalCompanyInvoices = invoices.length;

  return (
    <div className="space-y-6 animate-fade-in relative z-10">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-apple-text tracking-tight">Sales Tracking</h2>
          <p className="text-apple-gray text-sm mt-1">Monitor employee performance and sales revenue.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-3xl flex items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-green-500/20 to-green-600/10 text-green-600 flex items-center justify-center">
            <TrendingUp className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-medium text-apple-gray mb-1">Total Revenue</p>
            <h3 className="text-3xl font-bold text-apple-text">₹{totalCompanyRevenue.toLocaleString()}</h3>
          </div>
        </div>
        <div className="glass-panel p-6 rounded-3xl flex items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-apple-blue/20 to-apple-blue/10 text-apple-blue flex items-center justify-center">
            <Receipt className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-medium text-apple-gray mb-1">Total Invoices</p>
            <h3 className="text-3xl font-bold text-apple-text">{totalCompanyInvoices}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {allStats.map(stat => (
          <div key={stat.id} className="glass-panel rounded-3xl p-6 hover:shadow-apple transition-all duration-300 transform hover:-translate-y-1">
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg shadow-sm border ${stat.id === 'unassigned' ? 'bg-gray-100 text-gray-500 border-gray-200' : 'bg-gradient-to-br from-apple-blue/10 to-apple-blue/5 text-apple-blue border-apple-blue/20'}`}>
                  {stat.id === 'unassigned' ? <Users className="w-5 h-5" /> : (stat.name || '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-semibold text-apple-text text-lg">{stat.name}</h3>
                  {stat.role && <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-apple-lightgray text-apple-gray mt-1 inline-block border border-apple-border/50">{stat.role}</span>}
                </div>
              </div>
            </div>
            
            <div className="space-y-4 mb-6">
              <div className="bg-apple-bg/50 p-4 rounded-2xl border border-apple-border/30 flex justify-between items-center">
                <span className="text-sm text-apple-gray font-medium flex items-center gap-2"><Receipt className="w-4 h-4" /> Invoices</span>
                <span className="font-bold text-apple-text">{stat.invoiceCount}</span>
              </div>
              <div className="bg-apple-bg/50 p-4 rounded-2xl border border-apple-border/30 flex justify-between items-center">
                <span className="text-sm text-apple-gray font-medium flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Revenue</span>
                <span className="font-bold text-green-600">₹{stat.totalRevenue.toLocaleString()}</span>
              </div>
            </div>

            <button onClick={() => setSelectedEmployee(stat)} className="w-full btn-secondary bg-white flex items-center justify-center gap-2 shadow-sm border-apple-border/50">
              View Sales History <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Employee Sales History Modal */}
      {selectedEmployee && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60] flex items-center justify-center p-4 transition-opacity">
          <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-white/40 flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center p-6 border-b border-apple-border/50 bg-apple-bg/30">
              <div>
                <h2 className="text-xl font-bold text-apple-text tracking-tight flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-apple-blue" /> Sales History
                </h2>
                <p className="text-sm text-apple-gray mt-1">{selectedEmployee.name}</p>
              </div>
              <button onClick={() => setSelectedEmployee(null)} className="text-apple-gray hover:text-apple-text p-2 rounded-full hover:bg-white shadow-sm transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {selectedEmployee.invoices.length === 0 ? (
                <div className="text-center py-12 text-apple-gray">
                  <PackageOpen className="w-12 h-12 mx-auto mb-3 text-apple-gray/50" />
                  <p>No sales history found.</p>
                </div>
              ) : (
                selectedEmployee.invoices.map(inv => (
                  <div key={inv.id} className="bg-white p-5 rounded-2xl border border-apple-border/50 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-apple-blue"></div>
                    <div className="flex justify-between items-start mb-4 pb-4 border-b border-apple-border/30">
                      <div>
                        <span className="text-xs font-bold text-apple-blue tracking-wider uppercase mb-1 block">Invoice {inv.invoiceNumber}</span>
                        <div className="flex items-center gap-2 text-sm text-apple-gray">
                          <Calendar className="w-4 h-4" /> {inv.date}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-apple-text text-lg">₹{inv.grandTotal?.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {inv.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-apple-bg flex items-center justify-center text-xs font-medium text-apple-gray border border-apple-border/50">{item.qty}</div>
                            <span className="font-medium text-apple-text">{item.item}</span>
                          </div>
                          <span className="text-apple-gray font-medium">₹{item.total?.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sales;
