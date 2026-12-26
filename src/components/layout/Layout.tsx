// Main app shell combining Sidebar, TopBar, active page content, and toast banner
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { toastMessage } = useApp();

  return (
    <div className="flex min-h-screen bg-page text-ink">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 lg:p-6 animate-fade-in">{children}</main>
      </div>

      {/* Subtle feedback toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-3 text-sm font-medium text-white shadow-xl border border-white/15 animate-fade-in"
        >
          <CheckCircle2 className="h-4 w-4 text-brand-light shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
