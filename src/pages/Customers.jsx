import React, { useState } from 'react';
import { Search, Plus, Filter, MoreVertical, Mail, Phone, MapPin, X, Receipt, Calendar as CalendarIcon, PackageOpen } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useData } from '../contexts/DataContext';

const Customers = () => {
  const { customers, invoices, loadingData } = useData();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = useState(null);
  const [newCustomer, setNewCustomer] = useState({
    name: '', type: 'Retail', contact: '', email: '', location: ''
  });

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'customers'), {
        ...newCustomer,
        totalOrders: 0,
        totalSpent: 0
      });
      setIsModalOpen(false);
      setNewCustomer({ name: '', type: 'Retail', contact: '', email: '', location: '' });
    } catch (error) {
      console.error("Error adding customer:", error);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in relative">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-apple-text tracking-tight">Customers</h2>
          <p className="text-apple-gray text-sm mt-1">Manage your wholesale and retail clients.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2 shadow-lg shadow-apple-blue/20">
          <Plus className="w-5 h-5" /> Add Customer
        </button>
      </div>

      <div className="card space-y-6 relative z-10">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center border-b border-apple-border/50 pb-6">
          <div className="relative w-full md:w-96">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-apple-gray" />
            <input 
              type="text" 
              placeholder="Search customers by name or phone..." 
              className="input-field pl-10 bg-apple-bg/50"
            />
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <button className="btn-secondary w-full md:w-auto bg-white">
              <Filter className="w-4 h-4" /> Filter
            </button>
          </div>
        </div>

        {loadingData ? (
          <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-apple-blue border-t-transparent rounded-full animate-spin"></div></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {customers.map((customer) => {
              const custInvoices = invoices.filter(inv => inv.customerId === customer.id);
              const totalOrders = custInvoices.length;
              const totalSpent = custInvoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);

              return (
                <div key={customer.id} className="glass-panel rounded-3xl p-6 hover:shadow-apple transition-all duration-300 transform hover:-translate-y-1">
                  <div className="flex justify-between items-start mb-5">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-apple-blue/10 to-apple-blue/5 text-apple-blue flex items-center justify-center font-bold text-xl border border-apple-blue/20 shadow-sm">
                        {(customer.name || '?').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-apple-text text-lg">{customer.name}</h3>
                        <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-apple-lightgray text-apple-gray mt-1.5 inline-block border border-apple-border/50">
                          {customer.type}
                        </span>
                      </div>
                    </div>
                    <button onClick={() => setSelectedCustomerForHistory(customer)} className="text-apple-gray hover:text-apple-text p-2 hover:bg-apple-bg rounded-full transition-colors" title="View Purchase History">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <div className="space-y-3 mb-6 bg-apple-bg/50 p-4 rounded-2xl border border-apple-border/30">
                    <div className="flex items-center gap-3 text-sm text-apple-gray">
                      <Phone className="w-4 h-4 text-apple-blue/70" /> <span className="font-medium">{customer.contact || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-apple-gray">
                      <Mail className="w-4 h-4 text-apple-blue/70" /> <span className="font-medium truncate">{customer.email || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-apple-gray">
                      <MapPin className="w-4 h-4 text-apple-blue/70" /> <span className="font-medium">{customer.location || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t border-apple-border/50">
                    <div>
                      <p className="text-xs font-medium text-apple-gray mb-0.5">Total Orders</p>
                      <p className="font-semibold text-apple-text text-lg">{totalOrders}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-apple-gray mb-0.5">Total Spent</p>
                      <p className="font-bold text-apple-blue text-lg">₹{totalSpent.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            {customers.length === 0 && <div className="col-span-full text-center py-12 text-apple-gray">No customers found.</div>}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60] flex items-center justify-center p-4 transition-opacity">
          <div className="bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-white/40">
            <div className="flex justify-between items-center p-6 border-b border-apple-border/50">
              <h2 className="text-xl font-bold text-apple-text tracking-tight">Add Customer</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-apple-gray hover:text-apple-text p-2 rounded-full hover:bg-apple-lightgray transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-apple-gray mb-1.5">Customer Name</label>
                <input type="text" required value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} className="input-field bg-apple-bg/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-apple-gray mb-1.5">Type</label>
                <select value={newCustomer.type} onChange={e => setNewCustomer({...newCustomer, type: e.target.value})} className="input-field bg-apple-bg/50">
                  <option value="Retail">Retail</option>
                  <option value="Wholesale">Wholesale</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-apple-gray mb-1.5">Contact Number</label>
                <input type="text" value={newCustomer.contact} onChange={e => setNewCustomer({...newCustomer, contact: e.target.value})} className="input-field bg-apple-bg/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-apple-gray mb-1.5">Email Address</label>
                <input type="email" value={newCustomer.email} onChange={e => setNewCustomer({...newCustomer, email: e.target.value})} className="input-field bg-apple-bg/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-apple-gray mb-1.5">Location</label>
                <input type="text" value={newCustomer.location} onChange={e => setNewCustomer({...newCustomer, location: e.target.value})} className="input-field bg-apple-bg/50" />
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary bg-white">Cancel</button>
                <button type="submit" className="btn-primary">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Purchase History Modal */}
      {selectedCustomerForHistory && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60] flex items-center justify-center p-4 transition-opacity">
          <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-white/40 flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center p-6 border-b border-apple-border/50 bg-apple-bg/30">
              <div>
                <h2 className="text-xl font-bold text-apple-text tracking-tight flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-apple-blue" /> Purchase History
                </h2>
                <p className="text-sm text-apple-gray mt-1">{selectedCustomerForHistory.name}</p>
              </div>
              <button onClick={() => setSelectedCustomerForHistory(null)} className="text-apple-gray hover:text-apple-text p-2 rounded-full hover:bg-white shadow-sm transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {(() => {
                const historyInvoices = invoices.filter(inv => inv.customerId === selectedCustomerForHistory.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
                
                if (historyInvoices.length === 0) {
                  return (
                    <div className="text-center py-12 text-apple-gray">
                      <PackageOpen className="w-12 h-12 mx-auto mb-3 text-apple-gray/50" />
                      <p>No purchase history found for this customer.</p>
                    </div>
                  );
                }

                return historyInvoices.map(inv => (
                  <div key={inv.id} className="bg-white p-5 rounded-2xl border border-apple-border/50 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-apple-blue"></div>
                    <div className="flex justify-between items-start mb-4 pb-4 border-b border-apple-border/30">
                      <div>
                        <span className="text-xs font-bold text-apple-blue tracking-wider uppercase mb-1 block">Invoice {inv.invoiceNumber}</span>
                        <div className="flex items-center gap-2 text-sm text-apple-gray">
                          <CalendarIcon className="w-4 h-4" /> {inv.date}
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
                ));
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
