import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useData } from '../contexts/DataContext';

const Settings = () => {
  const { settings: globalSettings, employees: globalEmployees, loadingData } = useData();
  const [saving, setSaving] = useState(false);
  
  const [settings, setSettings] = useState({
    companyName: 'RSR TRADERS',
    address: 'DOOR NO.45 WARD NO.13/ST-1, CUMBAM ROAD, Pudupatti, Theni, Tamil Nadu 625556',
    phone: '+91 9876543210',
    email: 'contact@rsrtraders.com',
    invoicePrefix: 'RSR/26-27/',
    gstNumber: '33BGBPR8429Q1ZP',
    taxRate: 5,
    bankName: 'FEDERAL BANK',
    accountNumber: '1234567890',
    ifscCode: 'FDRL0001234'
  });

  const [employees, setEmployees] = useState([]);
  const [newEmployeeName, setNewEmployeeName] = useState('');

  // Sync local form state with global data when it loads
  useEffect(() => {
    if (globalSettings) setSettings(globalSettings);
    if (globalEmployees) setEmployees(globalEmployees);
  }, [globalSettings, globalEmployees]);

  const handleChange = (e) => {
    setSettings({ ...settings, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'global'), {
        companyInfo: settings,
        employees: employees
      });
      alert('Settings saved successfully!');
    } catch (error) {
      console.error("Error saving settings:", error);
      alert('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const addEmployee = () => {
    if (newEmployeeName.trim()) {
      setEmployees([...employees, { id: Date.now().toString(), name: newEmployeeName }]);
      setNewEmployeeName('');
    }
  };

  const removeEmployee = (id) => {
    setEmployees(employees.filter(e => e.id !== id));
  };

  if (loadingData) return <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-apple-blue border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-apple-text tracking-tight">Settings</h2>
        <p className="text-apple-gray text-sm mt-1">Configure your application formats, company details, and team.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card space-y-6">
            <h3 className="text-lg font-semibold text-apple-text border-b border-apple-lightgray pb-3">Company Information</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-apple-gray mb-1.5">Company Name</label>
                <input type="text" name="companyName" value={settings.companyName} onChange={handleChange} className="input-field bg-apple-bg/50" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-apple-gray mb-1.5">Phone Number</label>
                  <input type="text" name="phone" value={settings.phone} onChange={handleChange} className="input-field bg-apple-bg/50" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-apple-gray mb-1.5">GST Number</label>
                  <input type="text" name="gstNumber" value={settings.gstNumber} onChange={handleChange} className="input-field bg-apple-bg/50" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-apple-gray mb-1.5">Address</label>
                <textarea rows="3" name="address" value={settings.address} onChange={handleChange} className="input-field resize-none bg-apple-bg/50" />
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="card space-y-6">
              <h3 className="text-lg font-semibold text-apple-text border-b border-apple-lightgray pb-3">Invoice & Bank Details</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-apple-gray mb-1.5">Invoice Prefix</label>
                  <input type="text" name="invoicePrefix" value={settings.invoicePrefix} onChange={handleChange} className="input-field bg-apple-bg/50" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-apple-gray mb-1.5">Bank Name</label>
                  <input type="text" name="bankName" value={settings.bankName} onChange={handleChange} className="input-field bg-apple-bg/50" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-apple-gray mb-1.5">A/C Number</label>
                  <input type="text" name="accountNumber" value={settings.accountNumber} onChange={handleChange} className="input-field bg-apple-bg/50" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-apple-gray mb-1.5">IFSC Code</label>
                  <input type="text" name="ifscCode" value={settings.ifscCode} onChange={handleChange} className="input-field bg-apple-bg/50" />
                </div>
              </div>
            </div>

            <div className="card space-y-6">
              <h3 className="text-lg font-semibold text-apple-text border-b border-apple-lightgray pb-3">Employees (Sold By)</h3>
              
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Employee Name" 
                  className="input-field bg-apple-bg/50"
                  value={newEmployeeName}
                  onChange={(e) => setNewEmployeeName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addEmployee())}
                />
                <button type="button" onClick={addEmployee} className="btn-secondary px-3 bg-white">
                  <Plus className="w-5 h-5 text-apple-blue" />
                </button>
              </div>

              <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                {employees.map(emp => (
                  <div key={emp.id} className="flex items-center justify-between bg-apple-bg/80 p-3 rounded-xl border border-apple-border/50 shadow-sm">
                    <span className="font-medium text-apple-text text-sm">{emp.name}</span>
                    <button type="button" onClick={() => removeEmployee(emp.id)} className="text-red-500 hover:text-red-600 p-1 bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {employees.length === 0 && <p className="text-sm text-apple-gray text-center py-2">No employees added.</p>}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 sticky bottom-6 z-20">
          <button type="submit" disabled={saving} className="btn-primary px-8 shadow-lg shadow-apple-blue/20">
            {saving ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <><Save className="w-5 h-5" /> Save Changes</>}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
