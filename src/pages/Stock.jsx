import React, { useState } from 'react';
import { Plus, Edit2, Trash2, X, PackageOpen, Download, Calendar, BarChart3, ShoppingCart } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db } from '../firebase';
import { collection, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useData } from '../contexts/DataContext';

const Stock = () => {
  const { products, stockLedger, loadingData } = useData();
  const [activeTab, setActiveTab] = useState('products');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editProductId, setEditProductId] = useState(null);
  const [reportDates, setReportDates] = useState({
    start: new Date().toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  
  // New Product Form State
  const initialProductState = {
    name: '',
    category: 'Solid',
    hsnCode: '',
    variants: [{ id: Date.now().toString(), size: '', unit: 'KG', rate: '', stock: '' }]
  };
  const [newProduct, setNewProduct] = useState(initialProductState);

  // Manual Sell / Stock Entry State
  const [stockOp, setStockOp] = useState({
    productId: '',
    variantId: '',
    quantity: ''
  });

  const handleAddVariant = () => {
    setNewProduct({
      ...newProduct,
      variants: [...newProduct.variants, { id: Date.now().toString(), size: '', unit: newProduct.category === 'Solid' ? 'KG' : 'Ltr', rate: '', stock: '' }]
    });
  };

  const handleRemoveVariant = (id) => {
    setNewProduct({
      ...newProduct,
      variants: newProduct.variants.filter(v => v.id !== id)
    });
  };

  const handleVariantChange = (id, field, value) => {
    setNewProduct({
      ...newProduct,
      variants: newProduct.variants.map(v => v.id === id ? { ...v, [field]: value } : v)
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!newProduct.name) return alert('Product name is required');
    
    const validVariants = newProduct.variants.filter(v => v.size && v.rate && v.stock);
    if (validVariants.length === 0) return alert('Please add at least one valid variant');

    const productToSave = {
      name: newProduct.name,
      category: newProduct.category,
      hsnCode: newProduct.hsnCode || '',
      variants: validVariants.map(v => ({
        ...v,
        rate: parseFloat(v.rate),
        stock: parseInt(v.stock || 0)
      }))
    };

    try {
      if (isEditMode && editProductId) {
        // Update existing product
        const oldProduct = products.find(p => p.id === editProductId);
        // We need to keep old stock values if stock input was disabled, 
        // but since we keep the same variant objects we already have their current stock.
        await updateDoc(doc(db, 'products', editProductId), productToSave);
      } else {
        // Create new product
        const docRef = await addDoc(collection(db, 'products'), productToSave);
        
        // Log opening stock to ledger ONLY FOR NEW PRODUCTS
        for (let v of validVariants) {
          if (v.stock > 0) {
            await addDoc(collection(db, 'stock_ledger'), {
              date: new Date().toISOString().split('T')[0],
              timestamp: new Date().toISOString(),
              productId: docRef.id,
              variantId: v.id,
              type: 'IN',
              quantity: parseInt(v.stock),
              reference: 'Opening Stock'
            });
          }
        }
      }

      closeModal();
    } catch (error) {
      console.error("Error saving product:", error);
    }
  };

  const openEditModal = (product) => {
    setIsEditMode(true);
    setEditProductId(product.id);
    setNewProduct({
      name: product.name,
      category: product.category,
      hsnCode: product.hsnCode || '',
      // Ensure all variants have IDs and required string fields
      variants: product.variants.map(v => ({...v, id: v.id || Date.now().toString(), size: v.size.toString(), rate: v.rate.toString(), stock: v.stock.toString()}))
    });
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setIsEditMode(false);
    setEditProductId(null);
    setNewProduct(initialProductState);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setIsEditMode(false);
    setEditProductId(null);
    setNewProduct(initialProductState);
  };

  const handleDeleteProduct = async (id) => {
    if(window.confirm("Are you sure you want to delete this product?")) {
      try {
        await deleteDoc(doc(db, "products", id));
      } catch (error) {
        console.error("Error deleting product:", error);
      }
    }
  };

  const handleStockOperation = async (type) => {
    if(!stockOp.productId || !stockOp.variantId || !stockOp.quantity) return alert("Fill all fields");
    
    const product = products.find(p => p.id === stockOp.productId);
    if(!product) return;
    
    const qty = parseInt(stockOp.quantity);
    if(type === 'out') {
      const v = product.variants.find(v => v.id === stockOp.variantId);
      if(v && v.stock < qty) return alert("Not enough stock available!");
    }

    const updatedVariants = product.variants.map(v => {
      if(v.id === stockOp.variantId) {
        return { ...v, stock: type === 'in' ? v.stock + qty : v.stock - qty };
      }
      return v;
    });

    try {
      await updateDoc(doc(db, 'products', stockOp.productId), { variants: updatedVariants });
      
      // Log movement to ledger
      await addDoc(collection(db, 'stock_ledger'), {
        date: new Date().toISOString().split('T')[0],
        timestamp: new Date().toISOString(),
        productId: stockOp.productId,
        variantId: stockOp.variantId,
        type: type === 'in' ? 'IN' : 'OUT',
        quantity: qty,
        reference: type === 'in' ? 'Manual Entry' : 'Manual Sell'
      });

      alert(`Stock successfully ${type === 'in' ? 'added' : 'deducted'}!`);
      setStockOp({ productId: '', variantId: '', quantity: '' });
    } catch (error) {
      console.error("Error updating stock:", error);
    }
  };

  const generateStockReportPDF = () => {
    if (!reportDates.start || !reportDates.end) return alert("Please select both start and end dates.");
    
    const start = new Date(reportDates.start);
    start.setHours(0,0,0,0);
    const end = new Date(reportDates.end);
    end.setHours(23,59,59,999);

    const reportData = [];
    products.forEach(p => {
      p.variants.forEach(v => {
        // All ledger logs for this variant
        const variantLogs = (stockLedger || []).filter(l => l.productId === p.id && l.variantId === v.id);
        
        let postStartIn = 0;
        let postStartOut = 0;
        let periodIn = 0;
        let periodOut = 0;

        variantLogs.forEach(l => {
          const logDate = new Date(l.timestamp || l.date);
          const qty = parseInt(l.quantity || 0);
          
          // All movements since start date (used to calculate Opening Stock)
          if (logDate >= start) {
            if (l.type === 'IN') postStartIn += qty;
            if (l.type === 'OUT') postStartOut += qty;
          }

          // Movements exactly within the selected period
          if (logDate >= start && logDate <= end) {
            if (l.type === 'IN') periodIn += qty;
            if (l.type === 'OUT') periodOut += qty;
          }
        });

        // Reverse math to find Opening Stock at the start of the period
        const openingStock = v.stock - postStartIn + postStartOut;
        
        // Closing stock at the end of the period
        const closingStock = openingStock + periodIn - periodOut;

        // Include if there was movement in the period OR if there is any stock
        if (periodIn > 0 || periodOut > 0 || openingStock > 0 || closingStock > 0 || v.stock > 0) {
          reportData.push([
            p.name,
            `${v.size} ${v.unit}`,
            openingStock.toString(),
            periodIn.toString(),
            periodOut.toString(),
            closingStock.toString()
          ]);
        }
      });
    });

    const docPdf = new jsPDF();
    docPdf.setFontSize(16);
    docPdf.setFont("helvetica", "bold");
    docPdf.text("Date-Wise Stock Movement Report", 14, 20);
    
    docPdf.setFontSize(10);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`Period: ${reportDates.start} to ${reportDates.end}`, 14, 28);
    docPdf.text(`Generated On: ${new Date().toLocaleDateString()}`, 14, 34);
    
    autoTable(docPdf, {
      startY: 40,
      head: [['Product Name', 'Variant', 'Opening Stock', 'Total Inward', 'Total Outward', 'Closing Balance']],
      body: reportData,
      theme: 'grid',
      headStyles: { fillColor: [0, 122, 255], textColor: [255,255,255], fontStyle: 'bold' }
    });

    window.open(URL.createObjectURL(docPdf.output('blob')));
  };

  return (
    <div className="space-y-6 animate-fade-in relative z-10">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-apple-text tracking-tight">Stock Management</h2>
          <p className="text-apple-gray text-sm mt-1">Manage your fertilizer products, variants, and stock availability.</p>
        </div>
      </div>

      <div className="border-b border-apple-border/50">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'products', label: 'Products & Variants' },
            { id: 'entry', label: 'Stock Entry (In)' },
            { id: 'sell', label: 'Manual Sell (Out)' },
            { id: 'reports', label: 'Stock Reports' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-apple-blue text-apple-blue'
                  : 'border-transparent text-apple-gray hover:text-apple-text hover:border-apple-border'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="glass-panel p-6 rounded-3xl">
        {loadingData ? (
          <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-apple-blue border-t-transparent rounded-full animate-spin"></div></div>
        ) : (
          <>
            {activeTab === 'products' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-semibold text-apple-text">Product List</h3>
                  <button onClick={openAddModal} className="btn-primary text-sm flex items-center gap-2 shadow-lg shadow-apple-blue/20">
                    <Plus className="w-4 h-4" /> New Product
                  </button>
                </div>
                
                <div className="overflow-x-auto rounded-2xl border border-apple-border/50 bg-white/50 backdrop-blur-md">
                  <table className="min-w-full divide-y divide-apple-border/50">
                    <thead className="bg-apple-bg/80">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-apple-gray uppercase tracking-wider">Product Name</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-apple-gray uppercase tracking-wider">HSN Code</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-apple-gray uppercase tracking-wider">Category</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-apple-gray uppercase tracking-wider">Variants & Stock</th>
                        <th className="px-6 py-4 text-right text-xs font-semibold text-apple-gray uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-apple-border/50">
                      {products.map(p => (
                        <tr key={p.id} className="hover:bg-white/60 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap font-semibold text-apple-text">{p.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-apple-gray text-sm">{p.hsnCode || 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2.5 py-1 inline-flex text-xs leading-4 font-bold rounded-lg border ${p.category === 'Liquid' ? 'bg-blue-50/50 text-apple-blue border-apple-blue/20' : 'bg-green-50/50 text-green-600 border-green-200'}`}>
                              {p.category}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-2">
                              {p.variants.map(v => (
                                <div key={v.id} className="flex items-center text-sm gap-3 bg-white/40 p-1.5 rounded-lg border border-white/50 shadow-sm w-max">
                                  <span className="text-apple-gray font-medium w-16 bg-white px-2 py-1 rounded-md text-center shadow-sm">{v.size} {v.unit}</span>
                                  <span className="text-apple-text w-20 font-medium">₹{v.rate}</span>
                                  <span className={`font-semibold px-2 py-0.5 rounded-md ${v.stock < 20 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>Stock: {v.stock}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button onClick={() => openEditModal(p)} className="text-apple-blue hover:bg-apple-blue/10 p-2 rounded-xl transition-colors mx-1"><Edit2 className="w-4 h-4" /></button>
                            <button onClick={() => handleDeleteProduct(p.id)} className="text-red-500 hover:bg-red-50 p-2 rounded-xl transition-colors"><Trash2 className="w-4 h-4" /></button>
                          </td>
                        </tr>
                      ))}
                      {products.length === 0 && (
                        <tr><td colSpan="4" className="text-center py-8 text-apple-gray">No products found. Add one!</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'entry' && (
              <div className="space-y-6 max-w-2xl mx-auto py-8">
                <h3 className="text-xl font-semibold text-apple-text border-b border-apple-border/50 pb-3 flex items-center gap-2">
                  <PackageOpen className="w-6 h-6 text-apple-blue" /> Record Stock Inwards
                </h3>
                <form className="space-y-5 bg-white/50 p-6 rounded-3xl border border-white/40 shadow-sm">
                  <div>
                    <label className="block text-sm font-medium text-apple-gray mb-1.5">Select Product</label>
                    <select className="input-field bg-white" value={stockOp.productId} onChange={e => setStockOp({...stockOp, productId: e.target.value, variantId: ''})}>
                      <option value="">-- Choose Product --</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-apple-gray mb-1.5">Variant Size</label>
                      <select className="input-field bg-white" value={stockOp.variantId} onChange={e => setStockOp({...stockOp, variantId: e.target.value})}>
                        <option value="">Select variant</option>
                        {stockOp.productId && products.find(p => p.id === stockOp.productId)?.variants.map(v => (
                          <option key={v.id} value={v.id}>{v.size} {v.unit} (Stock: {v.stock})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-apple-gray mb-1.5">Quantity Added</label>
                      <input type="number" min="1" className="input-field bg-white" placeholder="0" value={stockOp.quantity} onChange={e => setStockOp({...stockOp, quantity: e.target.value})} />
                    </div>
                  </div>
                  <div className="pt-4 flex justify-end gap-3">
                    <button type="button" onClick={() => handleStockOperation('in')} className="btn-primary shadow-lg shadow-apple-blue/20">Save Stock Entry</button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'sell' && (
              <div className="space-y-6 max-w-2xl mx-auto py-8">
                <h3 className="text-xl font-semibold text-apple-text border-b border-apple-border/50 pb-3 flex items-center gap-2">
                  <ShoppingCart className="w-6 h-6 text-green-500" /> Manual Sell (Deduct Stock)
                </h3>
                <p className="text-sm text-apple-gray mb-4">Use this to manually deduct stock without generating an invoice.</p>
                <form className="space-y-5 bg-white/50 p-6 rounded-3xl border border-white/40 shadow-sm">
                  <div>
                    <label className="block text-sm font-medium text-apple-gray mb-1.5">Select Product</label>
                    <select className="input-field bg-white" value={stockOp.productId} onChange={e => setStockOp({...stockOp, productId: e.target.value, variantId: ''})}>
                      <option value="">-- Choose Product --</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-apple-gray mb-1.5">Variant Size</label>
                      <select className="input-field bg-white" value={stockOp.variantId} onChange={e => setStockOp({...stockOp, variantId: e.target.value})}>
                        <option value="">Select variant</option>
                        {stockOp.productId && products.find(p => p.id === stockOp.productId)?.variants.map(v => (
                          <option key={v.id} value={v.id}>{v.size} {v.unit} (Current: {v.stock})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-apple-gray mb-1.5">Quantity Sold</label>
                      <input type="number" min="1" className="input-field bg-white" placeholder="0" value={stockOp.quantity} onChange={e => setStockOp({...stockOp, quantity: e.target.value})} />
                    </div>
                  </div>
                  <div className="pt-4 flex justify-end gap-3">
                    <button type="button" onClick={() => handleStockOperation('out')} className="btn-primary bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/20">Deduct Stock</button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'reports' && (
              <div className="max-w-4xl mx-auto py-12 space-y-8 animate-fade-in">
                <div className="text-center">
                  <BarChart3 className="w-16 h-16 mx-auto mb-4 text-apple-blue" />
                  <h3 className="text-2xl font-bold text-apple-text mb-2">Date-Wise Stock Report</h3>
                  <p className="text-apple-gray text-sm">Generate a detailed PDF report of all stock inward and outward movements for a specific period.</p>
                </div>
                
                <div className="bg-white p-6 rounded-3xl border border-apple-border/50 shadow-sm">
                  <div className="flex flex-col md:flex-row items-end gap-6">
                    <div className="flex-1 w-full">
                      <label className="block text-sm font-medium text-apple-gray mb-2">Start Date</label>
                      <input type="date" className="input-field bg-apple-bg/50" value={reportDates.start} onChange={e => setReportDates({...reportDates, start: e.target.value})} />
                    </div>
                    <div className="flex-1 w-full">
                      <label className="block text-sm font-medium text-apple-gray mb-2">End Date</label>
                      <input type="date" className="input-field bg-apple-bg/50" value={reportDates.end} onChange={e => setReportDates({...reportDates, end: e.target.value})} />
                    </div>
                    <button onClick={generateStockReportPDF} className="btn-primary w-full md:w-auto flex items-center justify-center gap-2 shadow-lg shadow-apple-blue/20">
                      <Download className="w-5 h-5" /> Generate PDF Report
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-md z-[60] flex items-center justify-center p-4 transition-opacity">
          <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] border border-white/50">
            <div className="flex justify-between items-center p-6 border-b border-apple-border/50 bg-apple-bg/30">
              <h2 className="text-xl font-bold text-apple-text tracking-tight">{isEditMode ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={closeModal} className="text-apple-gray hover:text-apple-text p-2 rounded-full hover:bg-white transition-colors shadow-sm">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form id="add-product-form" onSubmit={handleSaveProduct} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-apple-gray mb-1.5">Product Name</label>
                    <input 
                      type="text" 
                      required
                      className="input-field bg-apple-bg/50" 
                      placeholder="e.g. Organic Compost"
                      value={newProduct.name}
                      onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-apple-gray mb-1.5">HSN Code</label>
                    <input 
                      type="text" 
                      className="input-field bg-apple-bg/50" 
                      placeholder="e.g. 3101"
                      value={newProduct.hsnCode}
                      onChange={e => setNewProduct({...newProduct, hsnCode: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-apple-gray mb-1.5">Category / Type</label>
                    <select 
                      className="input-field bg-apple-bg/50"
                      value={newProduct.category}
                      onChange={e => {
                        const newCat = e.target.value;
                        setNewProduct({
                          ...newProduct, 
                          category: newCat,
                          variants: newProduct.variants.map(v => ({...v, unit: newCat === 'Solid' ? 'KG' : 'Ltr'}))
                        });
                      }}
                    >
                      <option value="Solid">Solid</option>
                      <option value="Liquid">Liquid</option>
                    </select>
                  </div>
                </div>

                <div className="mt-8">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-md font-semibold text-apple-text">Product Variants</h3>
                    <button type="button" onClick={handleAddVariant} className="text-sm text-apple-blue font-medium hover:text-apple-darkblue flex items-center gap-1 bg-apple-blue/10 px-3 py-1.5 rounded-lg">
                      <Plus className="w-4 h-4" /> Add Variant
                    </button>
                  </div>
                  
                  <div className="bg-apple-bg/30 p-4 rounded-2xl border border-apple-border/50 space-y-4">
                    {newProduct.variants.map((variant, index) => (
                      <div key={variant.id} className="flex items-center gap-3 bg-white p-4 rounded-xl border border-white shadow-sm">
                        <div className="w-24">
                          <label className="block text-xs font-medium text-apple-gray mb-1">Size</label>
                          <input type="number" required placeholder="e.g. 5" className="input-field py-2 bg-apple-bg/50" value={variant.size} onChange={e => handleVariantChange(variant.id, 'size', e.target.value)} />
                        </div>
                        <div className="w-20">
                          <label className="block text-xs font-medium text-apple-gray mb-1">Unit</label>
                          <input type="text" disabled className="input-field py-2 bg-transparent border-transparent text-apple-text font-bold px-0 text-center" value={variant.unit} />
                        </div>
                        <div className="flex-1">
                          <label className="block text-xs font-medium text-apple-gray mb-1">Rate (₹)</label>
                          <input type="number" required placeholder="0.00" className="input-field py-2 bg-apple-bg/50" value={variant.rate} onChange={e => handleVariantChange(variant.id, 'rate', e.target.value)} />
                        </div>
                        <div className="flex-1">
                          <label className="block text-xs font-medium text-apple-gray mb-1">Stock</label>
                          <input type="number" required placeholder="0" disabled={isEditMode && products.find(p => p.id === editProductId)?.variants.some(oldV => oldV.id === variant.id)} className="input-field py-2 bg-apple-bg/50 disabled:opacity-50 disabled:cursor-not-allowed" value={variant.stock} onChange={e => handleVariantChange(variant.id, 'stock', e.target.value)} title={isEditMode ? "Cannot edit stock directly. Use Stock Entry / Manual Sell." : ""} />
                        </div>
                        {newProduct.variants.length > 1 && (
                          <div className="pt-5">
                            <button type="button" onClick={() => handleRemoveVariant(variant.id)} className="text-red-400 hover:text-red-600 p-2 bg-red-50 rounded-lg ml-2 hover:bg-red-100 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-apple-border/50 bg-apple-bg/30 flex justify-end gap-3 shrink-0">
              <button type="button" onClick={closeModal} className="btn-secondary bg-white">Cancel</button>
              <button type="submit" form="add-product-form" className="btn-primary shadow-lg shadow-apple-blue/20">{isEditMode ? 'Update Product' : 'Save Product'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stock;
