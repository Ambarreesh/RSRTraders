import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, doc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { useAuth } from './AuthContext';

const DataContext = createContext();

export function useData() {
  return useContext(DataContext);
}

export function DataProvider({ children }) {
  const { currentUser } = useAuth();
  
  const [settings, setSettings] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [stockLedger, setStockLedger] = useState([]);
  
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setSettings(null);
      setEmployees([]);
      setProducts([]);
      setCustomers([]);
      setInvoices([]);
      setStockLedger([]);
      setLoadingData(true);
      return;
    }

    setLoadingData(true);
    let unsubscribes = [];

    // 1. Settings & Employees
    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.companyInfo) setSettings(data.companyInfo);
        if (data.employees) setEmployees(data.employees);
      }
    });
    unsubscribes.push(unsubSettings);

    // 2. Products
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setProducts(data);
    });
    unsubscribes.push(unsubProducts);

    // 3. Customers
    const unsubCustomers = onSnapshot(collection(db, 'customers'), (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setCustomers(data);
    });
    unsubscribes.push(unsubCustomers);

    // 4. Invoices (useful for Dashboard)
    const unsubInvoices = onSnapshot(query(collection(db, 'invoices')), (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setInvoices(data);
    });
    unsubscribes.push(unsubInvoices);

    // 5. Stock Ledger
    const unsubLedger = onSnapshot(query(collection(db, 'stock_ledger')), (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setStockLedger(data);
      setLoadingData(false); // Assume done when this completes
    });
    unsubscribes.push(unsubLedger);

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [currentUser]);

  const value = {
    settings,
    employees,
    products,
    customers,
    invoices,
    stockLedger,
    loadingData
  };

  return (
    <DataContext.Provider value={value}>
      {/* If we want strict zero buffering on first load, we can render children immediately 
          and let them handle the `null` state, or we can show a global app-loader. 
          We will show children immediately and let them be lightning fast. */}
      {children}
    </DataContext.Provider>
  );
}
