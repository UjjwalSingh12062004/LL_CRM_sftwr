// Collapsible left sidebar (brand-dark #0C655C); becomes a slide-over drawer on mobile
import { ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { MENU_GROUPS, MENU_ITEMS } from './menuConfig';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { activeMenu, navigate, roleDefinition, resetDemoData } = useApp();

  const allowedMenus = MENU_ITEMS.filter((item) => roleDefinition.menus.includes(item.key));

  const renderContent = (isMobile: boolean) => {
    const isNarrow = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-brand-dark text-white">
        {/* Logo row */}
        <div className={`flex items-center gap-2 border-b border-white/15 px-3 py-4 ${isNarrow ? 'justify-center' : ''}`}>
          <div className={isNarrow ? '' : 'flex-1'}>
            <BrandLogo compact={isNarrow} />
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close menu"
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3.5">
          {MENU_GROUPS.map((group) => {
            const items = allowedMenus.filter((m) => m.group === group);
            if (items.length === 0) return null;

            return (
              <div key={group}>
                {!isNarrow && (
                  <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-brand-light/90">
                    {group}
                  </p>
                )}
                <ul className="space-y-1">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeMenu === item.key;

                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          onClick={() => {
                            navigate(item.key);
                            onCloseMobile();
                          }}
                          title={isNarrow ? item.label : undefined}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                            isNarrow ? 'justify-center' : ''
                          } ${
                            isActive
                              ? 'bg-brand-soft text-brand-dark shadow-sm'
                              : 'text-white/85 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <Icon
                            className={`h-[18px] w-[18px] shrink-0 ${
                              isActive ? 'text-brand-dark' : 'text-brand-light'
                            }`}
                          />
                          {!isNarrow && (
                            <span className="flex flex-1 items-center justify-between truncate">
                              <span>{item.label}</span>
                              {!item.built && (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                    isActive
                                      ? 'bg-brand-dark text-white'
                                      : 'bg-white/15 text-white/90'
                                  }`}
                                >
                                  Next
                                </span>
                              )}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Bottom actions: Reset Demo Data + Collapse toggle */}
        <div className="border-t border-white/15 p-3 space-y-2">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all demo orders and customers back to the starting sample?')) {
                resetDemoData();
                onCloseMobile();
              }
            }}
            title="Reset demo data"
            className={`flex w-full items-center gap-2.5 rounded-xl border border-white/20 px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/10 ${
              isNarrow ? 'justify-center' : ''
            }`}
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            {!isNarrow && <span>Reset demo data</span>}
          </button>

          {!isMobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4" />
                  <span>Collapse menu</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] shadow-2xl animate-fade-in">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
