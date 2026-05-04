import React, { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Receipt, Package, Users, Settings, LogOut, Menu, UserCircle, BarChart3 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const SidebarItem = ({ to, icon: Icon, label }) => {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 px-4 py-3 rounded-2xl transition-all font-medium ${
          isActive
            ? 'bg-apple-blue text-white shadow-apple-sm transform scale-[1.02]'
            : 'text-apple-gray hover:bg-apple-lightgray/50 hover:text-apple-text'
        }`
      }
    >
      <Icon className="w-5 h-5" />
      <span>{label}</span>
    </NavLink>
  );
};

const Layout = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const profileRef = useRef();

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  return (
    <div className="flex h-screen bg-apple-bg overflow-hidden font-sans relative">
      {/* Decorative background blurs for the whole app */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-apple-blue/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white/70 backdrop-blur-2xl border-r border-white/40 shadow-[4px_0_24px_rgba(0,0,0,0.02)] transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static flex flex-col
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-20 flex items-center px-6 pt-2">
          <div className="w-10 h-10 bg-gradient-to-br from-apple-blue to-apple-darkblue rounded-xl flex items-center justify-center mr-3 shadow-apple-sm border border-white/20">
            <span className="text-white font-bold text-xl tracking-tighter">RSR</span>
          </div>
          <h1 className="text-xl font-bold text-apple-text tracking-tight">RSR Traders</h1>
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1.5">
          <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" />
          <SidebarItem to="/billing" icon={Receipt} label="Billing" />
          <SidebarItem to="/stock" icon={Package} label="Stock" />
          <SidebarItem to="/customers" icon={Users} label="Customers" />
          <SidebarItem to="/sales" icon={BarChart3} label="Sales" />
        </div>

        <div className="p-4 space-y-1.5 pb-6">
          <SidebarItem to="/settings" icon={Settings} label="Settings" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        {/* Header */}
        <header className="h-20 bg-white/60 backdrop-blur-2xl border-b border-white/40 shadow-[0_4px_24px_rgba(0,0,0,0.02)] flex items-center justify-between px-4 lg:px-8 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-4 lg:hidden">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="text-apple-gray hover:text-apple-text p-2 rounded-xl hover:bg-white/50 transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
          
          <div className="hidden lg:flex items-center text-sm text-apple-gray font-medium">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>

          <div className="flex items-center gap-4 relative" ref={profileRef}>
            <div className="hidden sm:block text-right">
              <p className="font-semibold text-apple-text text-sm">{currentUser?.displayName || 'Admin User'}</p>
              <p className="text-xs text-apple-gray truncate max-w-[150px]">{currentUser?.email || 'Administrator'}</p>
            </div>
            
            <button 
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="w-10 h-10 rounded-full bg-apple-lightgray text-apple-blue flex items-center justify-center shadow-apple-sm border border-white/50 hover:ring-2 hover:ring-apple-blue/50 transition-all overflow-hidden"
            >
              {currentUser?.photoURL ? (
                <img src={currentUser.photoURL} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <UserCircle className="w-6 h-6" />
              )}
            </button>

            {/* Profile Dropdown */}
            {isProfileOpen && (
              <div className="absolute top-14 right-0 w-64 glass-panel rounded-2xl shadow-apple p-2 animate-fade-in origin-top-right border border-white/40">
                <div className="px-4 py-3 border-b border-apple-border/50 mb-2">
                  <p className="text-sm font-semibold text-apple-text">{currentUser?.displayName || 'Admin User'}</p>
                  <p className="text-xs text-apple-gray truncate">{currentUser?.email}</p>
                </div>
                <button 
                  onClick={() => { setIsProfileOpen(false); navigate('/settings'); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-apple-text hover:bg-apple-lightgray/50 rounded-xl transition-colors"
                >
                  <Settings className="w-4 h-4" /> Settings
                </button>
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50 rounded-xl transition-colors mt-1"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-4 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;
