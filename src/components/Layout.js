import { signOut } from 'firebase/auth';
import { auth } from '../firebase.js';

const Layout = (content) => {
  return `
    <div class="flex h-screen overflow-hidden bg-gray-50">
      <!-- Sidebar -->
      <aside class="w-64 bg-rsr-darkgreen text-white flex flex-col transition-all duration-300 z-20">
        <div class="flex items-center justify-center h-20 border-b border-white/10">
          <h1 class="text-2xl font-bold tracking-wider text-rsr-lightgreen">RSR TRADERS</h1>
        </div>
        
        <div class="overflow-y-auto overflow-x-hidden flex-grow">
          <ul class="flex flex-col py-4 space-y-1 px-4">
            <li>
              <a href="#dashboard" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition-colors">
                <i class="ph ph-squares-four text-xl"></i>
                <span class="font-medium">Dashboard</span>
              </a>
            </li>
            <li>
              <a href="#billing" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition-colors">
                <i class="ph ph-receipt text-xl"></i>
                <span class="font-medium">Billing</span>
              </a>
            </li>
            <li>
              <a href="#customers" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition-colors">
                <i class="ph ph-users text-xl"></i>
                <span class="font-medium">Customers</span>
              </a>
            </li>
            <li>
              <a href="#stock" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition-colors">
                <i class="ph ph-package text-xl"></i>
                <span class="font-medium">Stock</span>
              </a>
            </li>
          </ul>
        </div>
        
        <div class="p-4 border-t border-white/10">
          <button id="logout-btn" class="flex items-center gap-3 px-4 py-3 w-full rounded-lg hover:bg-red-500/20 text-red-300 hover:text-red-200 transition-colors">
            <i class="ph ph-sign-out text-xl"></i>
            <span class="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 flex flex-col overflow-hidden relative">
        <header class="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8 z-10">
          <h2 class="text-xl font-semibold text-gray-800" id="page-title">Dashboard</h2>
          <div class="flex items-center gap-4">
            <div class="flex items-center gap-2">
              <div class="w-10 h-10 rounded-full bg-rsr-lightgreen text-rsr-darkgreen flex items-center justify-center font-bold">
                RSR
              </div>
              <div class="text-sm">
                <p class="font-medium text-gray-800">Admin</p>
                <p class="text-xs text-gray-500">rsrtraderspvtltd</p>
              </div>
            </div>
          </div>
        </header>
        
        <div class="flex-1 overflow-y-auto p-8">
          ${content}
        </div>
      </main>
    </div>
  `;
};

Layout.afterRender = () => {
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await signOut(auth);
      } catch (error) {
        console.error('Logout error:', error);
      }
    });
  }

  // Update page title based on hash
  const hash = window.location.hash.replace('#', '') || 'dashboard';
  const titleEl = document.getElementById('page-title');
  if (titleEl) {
    titleEl.textContent = hash.charAt(0).toUpperCase() + hash.slice(1);
  }

  // Highlight active menu item
  const links = document.querySelectorAll('aside a');
  links.forEach(link => {
    if (link.getAttribute('href') === `#${hash}`) {
      link.classList.add('bg-white/10', 'border-l-4', 'border-rsr-lightgreen');
      link.classList.remove('px-4');
      link.classList.add('pl-3', 'pr-4');
    } else {
      link.classList.remove('bg-white/10', 'border-l-4', 'border-rsr-lightgreen');
      link.classList.remove('pl-3', 'pr-4');
      link.classList.add('px-4');
    }
  });
};

export default Layout;
