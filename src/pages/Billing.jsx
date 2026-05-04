import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Printer, Save, Trash2, Plus, Receipt, FileText, ArrowLeft } from 'lucide-react';
import { numberToWords } from '../utils/numberToWords';
import { db } from '../firebase';
import { collection, doc, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useData } from '../contexts/DataContext';

const Billing = () => {
  const { settings, employees, customers, products, invoices, loadingData } = useData();
  const [view, setView] = useState('list'); // 'list' | 'new'
  const [isSaving, setIsSaving] = useState(false);

  // New Invoice State
  const initialInvoiceData = {
    customerId: '',
    customerName: '',
    phone: '',
    date: new Date().toISOString().split('T')[0],
    billingAddress: '',
    shippingAddress: '',
    soldBy: ''
  };
  const [invoiceData, setInvoiceData] = useState(initialInvoiceData);

  const initialItems = [
    { id: Date.now(), productId: '', variantId: '', item: '', hsn: '0000', unit: 'KG', qty: 1, rate: 0, gst: 5, taxableValue: 0, taxAmount: 0, total: 0 }
  ];
  const [items, setItems] = useState(initialItems);

  // Calculate totals for NEW invoice
  const subtotal = items.reduce((sum, item) => sum + (item.taxableValue || 0), 0);
  const totalGST = items.reduce((sum, item) => sum + (item.taxAmount || 0), 0);
  const grandTotal = items.reduce((sum, item) => sum + (item.total || 0), 0);
  const invoiceNumber = `${settings?.invoicePrefix || 'INV-'}${Math.floor(Math.random() * 1000)}`;

  const handleInvoiceChange = (e) => {
    const { name, value } = e.target;
    if (name === 'customerId') {
      const cust = customers.find(c => c.id === value);
      if (cust) {
        setInvoiceData(prev => ({
          ...prev,
          customerId: value,
          customerName: cust.name,
          phone: cust.contact || '',
          billingAddress: cust.location || '',
          shippingAddress: cust.location || ''
        }));
      } else {
        setInvoiceData(prev => ({ ...prev, customerId: '', customerName: '' }));
      }
    } else {
      setInvoiceData({ ...invoiceData, [name]: value });
    }
  };

  const handleItemChange = (id, field, value) => {
    setItems(items.map(item => {
      if (item.id === id) {
        let updatedItem = { ...item, [field]: value };
        
        if (field === 'productId') {
          const prod = products.find(p => p.id === value);
          updatedItem.item = prod ? prod.name : '';
          updatedItem.hsn = prod ? (prod.hsnCode || '') : '';
          updatedItem.variantId = '';
        }

        if (field === 'variantId') {
          const prod = products.find(p => p.id === updatedItem.productId);
          const variant = prod?.variants.find(v => v.id === value);
          if (variant) {
            updatedItem.item = `${prod.name} (${variant.size} ${variant.unit})`;
            updatedItem.unit = variant.unit;
            updatedItem.rate = variant.rate;
          }
        }

        // INCLUSIVE GST CALCULATION LOGIC
        const rate = parseFloat(updatedItem.rate) || 0;
        const qty = parseFloat(updatedItem.qty) || 0;
        const gstRate = parseFloat(updatedItem.gst) || 0;
        
        const finalTotal = rate * qty; // Total inclusive of GST
        const taxable = finalTotal / (1 + (gstRate / 100)); // Reverse calculate taxable value
        const taxAmt = finalTotal - taxable; // The GST amount

        updatedItem.taxableValue = taxable;
        updatedItem.taxAmount = taxAmt;
        updatedItem.total = finalTotal;

        return updatedItem;
      }
      return item;
    }));
  };

  const addItem = () => setItems([...items, { id: Date.now(), productId: '', variantId: '', item: '', hsn: '0000', unit: 'KG', qty: 1, rate: 0, gst: 5, taxableValue: 0, taxAmount: 0, total: 0 }]);
  
  const removeItem = (id) => {
    if (items.length > 1) setItems(items.filter(item => item.id !== id));
  };

  // ---- PDF Generation Logic (Reusable) ----
  const generatePDF = (inv) => {
    const docPdf = new jsPDF();
    
    // --- Header ---
    docPdf.setFontSize(16);
    docPdf.setFont("helvetica", "bold");
    docPdf.text(settings?.companyName || "RSR TRADERS", 14, 20);
    
    docPdf.setFontSize(9);
    docPdf.setFont("helvetica", "normal");
    const addressLines = docPdf.splitTextToSize(settings?.address || 'DOOR NO.45 WARD NO.13/ST-1, CUMBAM ROAD, Pudupatti, Theni, Tamil Nadu 625556', 80);
    docPdf.text(addressLines, 14, 26);
    docPdf.text(`GSTIN: ${settings?.gstNumber || '33BGBPR8429Q1ZP'}`, 14, 26 + (addressLines.length * 4) + 2);

    docPdf.setFontSize(14);
    docPdf.setFont("helvetica", "bold");
    docPdf.text("TAX INVOICE", 140, 20);
    
    docPdf.setFontSize(10);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`Invoice No: ${inv.invoiceNumber}`, 140, 28);
    docPdf.text(`Date: ${inv.date}`, 140, 34);

    // --- Bill To / Ship To Boxes ---
    const startY = 26 + (addressLines.length * 4) + 10;
    
    docPdf.setDrawColor(0);
    docPdf.setLineWidth(0.5);
    docPdf.rect(14, startY, 182, 35);
    docPdf.line(105, startY, 105, startY + 35);

    docPdf.setFontSize(9);
    docPdf.setFont("helvetica", "bold");
    docPdf.text("Bill To:", 16, startY + 5);
    docPdf.text("Ship To:", 107, startY + 5);
    
    docPdf.setFont("helvetica", "normal");
    docPdf.text(inv.customerName || '', 16, startY + 11);
    if (inv.phone) docPdf.text(inv.phone, 16, startY + 16);
    if (inv.billingAddress) {
      const bAddr = docPdf.splitTextToSize(inv.billingAddress, 85);
      docPdf.text(bAddr, 16, startY + 22);
    }
    
    if (inv.shippingAddress) {
      const sAddr = docPdf.splitTextToSize(inv.shippingAddress, 85);
      docPdf.text(sAddr, 107, startY + 11);
    }

    // --- Items Table ---
    const tableData = inv.items.map((item, index) => [
      index + 1,
      item.item,
      item.hsn || '',
      `${item.gst}%`,
      item.qty,
      parseFloat(item.rate || 0).toFixed(2),
      item.unit || '',
      parseFloat(item.taxableValue || 0).toFixed(2)
    ]);

    autoTable(docPdf, {
      startY: startY + 40,
      head: [['SI', 'Description', 'HSN', 'GST', 'Qty', 'Rate(Inc)', 'Unit', 'Taxable Val']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', lineWidth: 0.5, lineColor: [0, 0, 0] },
      bodyStyles: { lineWidth: 0.5, lineColor: [0, 0, 0] },
      foot: [['', '', '', '', '', '', 'Total Taxable', `₹ ${parseFloat(inv.subtotal || 0).toFixed(2)}`]],
      footStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', lineWidth: 0.5, lineColor: [0, 0, 0] },
      margin: { top: 10, left: 14, right: 14 }
    });

    let currentY = docPdf.lastAutoTable.finalY;

    // --- Amount in Words ---
    docPdf.setFontSize(9);
    docPdf.setFont("helvetica", "bold");
    docPdf.text(`Amount (in words): ${numberToWords(Math.round(inv.grandTotal || 0))}`, 14, currentY + 7);
    
    currentY += 12;

    // --- Tax Breakdown Table ---
    const taxTableData = inv.items.map(item => {
      const gstRate = parseFloat(item.gst || 0);
      const csgtRate = gstRate / 2;
      const cgstAmt = parseFloat(item.taxAmount || 0) / 2;
      return [
        item.hsn || '',
        parseFloat(item.taxableValue || 0).toFixed(2),
        `${csgtRate}%`, cgstAmt.toFixed(2),
        `${csgtRate}%`, cgstAmt.toFixed(2),
        parseFloat(item.taxAmount || 0).toFixed(2)
      ];
    });

    const subTotalNum = parseFloat(inv.subtotal || 0);
    const totalGSTNum = parseFloat(inv.totalGST || 0);

    taxTableData.push([
      'Total',
      subTotalNum.toFixed(2),
      '', (totalGSTNum/2).toFixed(2),
      '', (totalGSTNum/2).toFixed(2),
      totalGSTNum.toFixed(2)
    ]);

    autoTable(docPdf, {
      startY: currentY,
      head: [
        [{ content: 'HSN/SAC', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } }, { content: 'Taxable Value', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } }, { content: 'CGST', colSpan: 2, styles: { halign: 'center' } }, { content: 'SGST', colSpan: 2, styles: { halign: 'center' } }, { content: 'Total Tax', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } }],
        ['Rate', 'Amt', 'Rate', 'Amt']
      ],
      body: taxTableData,
      theme: 'grid',
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', lineWidth: 0.5, lineColor: [0, 0, 0], fontSize: 8 },
      bodyStyles: { lineWidth: 0.5, lineColor: [0, 0, 0], fontSize: 8, halign: 'center' },
      margin: { top: 10, left: 14, right: 14 }
    });

    currentY = docPdf.lastAutoTable.finalY + 5;

    // --- Bank Details ---
    docPdf.rect(14, currentY, 182, 35);
    docPdf.setFontSize(9);
    docPdf.setFont("helvetica", "bold");
    docPdf.text("Bank Details:", 16, currentY + 5);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`Bank: ${settings?.bankName || 'FEDERAL BANK'}`, 16, currentY + 11);
    docPdf.text(`A/c: ${settings?.accountNumber || '1234567890'}`, 16, currentY + 17);
    docPdf.text(`IFSC: ${settings?.ifscCode || 'FDRL0001234'}`, 16, currentY + 23);

    docPdf.setFont("helvetica", "bold");
    docPdf.text("Grand Total:", 120, currentY + 11);
    docPdf.setFontSize(12);
    docPdf.text(`₹ ${inv.grandTotal.toFixed(2)}`, 150, currentY + 11);
    
    docPdf.setFontSize(9);
    docPdf.setFont("helvetica", "normal");
    docPdf.text("Authorised Signatory", 150, currentY + 30);

    docPdf.setFontSize(8);
    docPdf.text("SUBJECT TO JURISDICTION", 105, currentY + 42, { align: "center" });

    window.open(URL.createObjectURL(docPdf.output('blob')));
  };

  // ---- Save New Invoice ----
  const handleSaveInvoice = async () => {
    if (!invoiceData.customerName) return alert("Please enter a customer name.");
    for (let i of items) {
      if (!i.item || i.qty <= 0) return alert("Please ensure all items are filled correctly.");
    }

    setIsSaving(true);
    const invoiceToSave = {
      invoiceNumber,
      ...invoiceData,
      items,
      subtotal,
      totalGST,
      grandTotal,
      createdAt: new Date().toISOString()
    };

    try {
      // 1. Update Stock in Firestore and log to Ledger
      for (let item of items) {
        if (item.productId && item.variantId) {
          const prod = products.find(p => p.id === item.productId);
          if (prod) {
            const qtyInt = parseInt(item.qty);
            const updatedVariants = prod.variants.map(v => {
              if (v.id === item.variantId) {
                return { ...v, stock: v.stock - qtyInt };
              }
              return v;
            });
            await updateDoc(doc(db, 'products', item.productId), { variants: updatedVariants });

            // Log OUT movement to ledger
            await addDoc(collection(db, 'stock_ledger'), {
              date: new Date().toISOString().split('T')[0],
              timestamp: new Date().toISOString(),
              productId: item.productId,
              variantId: item.variantId,
              type: 'OUT',
              quantity: qtyInt,
              reference: `Invoice ${invoiceNumber}`
            });
          }
        }
      }

      // 2. Save Invoice
      await addDoc(collection(db, 'invoices'), invoiceToSave);
      
      // 3. Print
      try {
        generatePDF(invoiceToSave);
      } catch (pdfError) {
        console.error("PDF Generation Error:", pdfError);
        alert("Invoice saved, but PDF failed to generate: " + pdfError.message);
      }
      
      // 4. Reset & Go Back
      setInvoiceData(initialInvoiceData);
      setItems(initialItems);
      setView('list');

    } catch (error) {
      console.error("Error saving invoice/stock:", error);
      alert("Failed to save invoice to database: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if(window.confirm("Are you sure you want to delete this invoice? (Stock will NOT be automatically reverted)")) {
      try {
        await deleteDoc(doc(db, 'invoices', id));
      } catch (error) {
        console.error("Error deleting invoice:", error);
      }
    }
  };

  if (loadingData) return <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-apple-blue border-t-transparent rounded-full animate-spin"></div></div>;

  // ================= LIST VIEW =================
  if (view === 'list') {
    return (
      <div className="space-y-6 animate-fade-in relative z-10">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-apple-text tracking-tight flex items-center gap-2">
              <FileText className="w-6 h-6 text-apple-blue" /> Invoices
            </h2>
            <p className="text-apple-gray text-sm mt-1">Manage and print past invoices.</p>
          </div>
          <button onClick={() => setView('new')} className="btn-primary shadow-lg shadow-apple-blue/20 flex items-center gap-2">
            <Plus className="w-5 h-5" /> Create Invoice
          </button>
        </div>

        <div className="card">
          <div className="overflow-x-auto rounded-2xl border border-apple-border/50 bg-white/50 backdrop-blur-md">
            <table className="min-w-full divide-y divide-apple-border/50">
              <thead className="bg-apple-bg/80">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-apple-gray uppercase tracking-wider">Invoice No.</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-apple-gray uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-apple-gray uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-apple-gray uppercase tracking-wider">Total</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-apple-gray uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-border/50">
                {invoices.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).map(inv => (
                  <tr key={inv.id} className="hover:bg-white/60 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-apple-blue">{inv.invoiceNumber}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-apple-text">{inv.date}</td>
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-apple-text">{inv.customerName}</td>
                    <td className="px-6 py-4 whitespace-nowrap font-bold text-apple-text">₹{inv.grandTotal?.toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button onClick={() => generatePDF(inv)} className="text-apple-blue hover:bg-apple-blue/10 p-2 rounded-xl transition-colors mx-1" title="Print PDF">
                        <Printer className="w-5 h-5" />
                      </button>
                      <button onClick={() => handleDelete(inv.id)} className="text-red-500 hover:bg-red-50 p-2 rounded-xl transition-colors" title="Delete">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {invoices.length === 0 && (
                  <tr><td colSpan="5" className="text-center py-12 text-apple-gray">No invoices generated yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ================= NEW INVOICE VIEW =================
  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto relative z-10">
      <div className="flex justify-between items-center">
        <div>
          <button onClick={() => setView('list')} className="text-apple-gray hover:text-apple-text flex items-center gap-1 text-sm font-medium mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Invoices
          </button>
          <h2 className="text-2xl font-bold text-apple-text tracking-tight flex items-center gap-2">
            <Receipt className="w-6 h-6 text-apple-blue" /> New Invoice
          </h2>
          <p className="text-apple-gray text-sm mt-1">No: <span className="font-medium text-apple-blue">{invoiceNumber}</span></p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setView('list')} className="btn-secondary bg-white shadow-sm">Cancel</button>
          <button onClick={handleSaveInvoice} disabled={isSaving} className="btn-primary shadow-lg shadow-apple-blue/20">
            {isSaving ? 'Saving...' : 'Save & Print Invoice'}
          </button>
        </div>
      </div>

      <div className="glass-panel p-6 rounded-3xl space-y-8 shadow-apple-sm">
        {/* Same New Invoice Form UI as before */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-apple-gray mb-1.5">Select Existing Customer</label>
            <select name="customerId" value={invoiceData.customerId} onChange={handleInvoiceChange} className="input-field bg-white/60">
              <option value="">-- Custom (Walk-in) --</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-apple-gray mb-1.5">Customer Name / Walk-in</label>
            <input type="text" name="customerName" value={invoiceData.customerName} onChange={handleInvoiceChange} className="input-field bg-white/60" placeholder="Type name..." />
          </div>
          <div>
            <label className="block text-sm font-medium text-apple-gray mb-1.5">Date</label>
            <input type="date" name="date" value={invoiceData.date} onChange={handleInvoiceChange} className="input-field bg-white/60" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-apple-gray mb-1.5">Billing Address</label>
            <textarea name="billingAddress" value={invoiceData.billingAddress} onChange={handleInvoiceChange} className="input-field resize-none bg-white/60" rows="2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-apple-gray mb-1.5">Shipping Address</label>
            <textarea name="shippingAddress" value={invoiceData.shippingAddress} onChange={handleInvoiceChange} className="input-field resize-none bg-white/60" rows="2" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-apple-gray mb-1.5">Sold By (Employee)</label>
          <select name="soldBy" value={invoiceData.soldBy} onChange={handleInvoiceChange} className="input-field w-full md:w-1/3 bg-white/60">
            <option value="">Select Employee</option>
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
          </select>
        </div>

        <div className="border border-apple-border/50 rounded-2xl overflow-hidden bg-white/40 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/60 border-b border-apple-border/50">
                <tr>
                  <th className="px-4 py-3 font-semibold text-apple-gray uppercase text-xs w-1/4">Select Product</th>
                  <th className="px-4 py-3 font-semibold text-apple-gray uppercase text-xs w-1/4">Variant</th>
                  <th className="px-4 py-3 font-semibold text-apple-gray uppercase text-xs w-20">HSN</th>
                  <th className="px-4 py-3 font-semibold text-apple-gray uppercase text-xs w-20">Qty</th>
                  <th className="px-4 py-3 font-semibold text-apple-gray uppercase text-xs w-28">Rate(Inc)</th>
                  <th className="px-4 py-3 font-semibold text-apple-gray uppercase text-xs w-24">GST %</th>
                  <th className="px-4 py-3 font-semibold text-apple-gray uppercase text-xs w-28 text-right">Total</th>
                  <th className="px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-border/50">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-white/30">
                    <td className="px-2 py-2">
                      <select className="input-field bg-white/50 border-transparent py-1.5 text-sm" value={item.productId} onChange={(e) => handleItemChange(item.id, 'productId', e.target.value)}>
                        <option value="">- Manual/Custom -</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      {!item.productId && (
                        <input type="text" className="input-field bg-white/50 border-transparent py-1.5 mt-1 text-sm" placeholder="Custom item..." value={item.item} onChange={(e) => handleItemChange(item.id, 'item', e.target.value)} />
                      )}
                    </td>
                    <td className="px-2 py-2">
                      <select className="input-field bg-white/50 border-transparent py-1.5 text-sm" value={item.variantId} onChange={(e) => handleItemChange(item.id, 'variantId', e.target.value)} disabled={!item.productId}>
                        <option value="">- Variant -</option>
                        {item.productId && products.find(p => p.id === item.productId)?.variants.map(v => (
                          <option key={v.id} value={v.id}>{v.size} {v.unit} (₹{v.rate})</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2"><input type="text" className="input-field bg-white/50 border-transparent py-1.5 text-sm" value={item.hsn} onChange={(e) => handleItemChange(item.id, 'hsn', e.target.value)} placeholder="HSN" /></td>
                    <td className="px-2 py-2"><input type="number" className="input-field bg-white/50 border-transparent py-1.5" value={item.qty} onChange={(e) => handleItemChange(item.id, 'qty', e.target.value)} min="1" /></td>
                    <td className="px-2 py-2"><input type="number" className="input-field bg-white/50 border-transparent py-1.5" value={item.rate} onChange={(e) => handleItemChange(item.id, 'rate', e.target.value)} /></td>
                    <td className="px-2 py-2">
                      <select className="input-field bg-white/50 border-transparent py-1.5" value={item.gst} onChange={(e) => handleItemChange(item.id, 'gst', e.target.value)}>
                        <option value="0">0%</option>
                        <option value="5">5%</option>
                        <option value="12">12%</option>
                        <option value="18">18%</option>
                        <option value="28">28%</option>
                      </select>
                    </td>
                    <td className="px-4 py-2 text-right font-medium text-apple-text">₹{item.total.toFixed(2)}</td>
                    <td className="px-2 py-2 text-center">
                      <button onClick={() => removeItem(item.id)} className="text-red-400 hover:text-red-600 p-1.5 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white/60 p-3 border-t border-apple-border/50">
            <button onClick={addItem} className="text-apple-blue font-medium text-sm flex items-center gap-1 hover:text-apple-darkblue px-2 transition-colors">
              <Plus className="w-4 h-4" /> Add Line
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <div className="w-full md:w-1/3 space-y-3 bg-white/40 p-5 rounded-2xl border border-apple-border/50">
            <div className="flex justify-between text-sm font-medium text-apple-gray">
              <span>Taxable Value:</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-medium text-apple-gray">
              <span>GST Included:</span>
              <span>₹{totalGST.toFixed(2)}</span>
            </div>
            <div className="pt-3 border-t border-apple-border/50 flex justify-between text-lg font-bold text-apple-text">
              <span>Grand Total:</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Billing;
