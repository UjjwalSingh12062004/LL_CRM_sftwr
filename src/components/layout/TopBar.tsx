// Top bar: mobile menu button, search, store selector, role switcher, New Order button, Demo label
import { Menu, Plus, Search, Store, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ROLE_DEFINITIONS } from '../../data';
import { RoleId } from '../../types';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const {
    retailStores,
    activeRole,
    roleDefinition,
    activeStoreId,
    globalSearch,
    setActiveRole,
    setActiveStoreId,
    setGlobalSearch,
    navigate,
    getStoreName,
  } = useApp();

  const canCreateOrder = roleDefinition.menus.includes('new_order');

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      if (roleDefinition.menus.includes('orders')) {
        navigate('orders');
      }
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur-sm">
      <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 px-4 py-3 lg:px-6">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-ink transition hover:bg-brand-soft md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Search input */}
        <div className="relative min-w-[160px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search order ID, phone or customer..."
            className="w-full rounded-xl border border-gray-200 bg-page/70 py-2 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-gray-400 focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/20"
          />
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 ml-auto shrink-0">
          {/* Small Demo data badge */}
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand-dark border border-brand-light/40 whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-brand" />
            Demo data
          </span>

          {/* Store selector */}
          <div className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5">
            <Store className="h-4 w-4 text-brand-dark shrink-0" />
            {roleDefinition.canSwitchStore ? (
              <select
                value={activeStoreId}
                onChange={(e) => setActiveStoreId(e.target.value)}
                aria-label="Select store"
                className="bg-transparent text-xs sm:text-sm font-medium text-ink outline-none cursor-pointer pr-1"
              >
                {activeRole === 'head_office' && <option value="all">All Stores</option>}
                {retailStores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs sm:text-sm font-medium text-ink pr-1 whitespace-nowrap">
                {activeStoreId === 'all' ? 'All Stores' : getStoreName(activeStoreId)}
              </span>
            )}
          </div>

          {/* Role switcher */}
          <div className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5">
            <UserCheck className="h-4 w-4 text-brand-dark shrink-0" />
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as RoleId)}
              aria-label="Switch role"
              className="bg-transparent text-xs sm:text-sm font-medium text-ink outline-none cursor-pointer pr-1"
            >
              {ROLE_DEFINITIONS.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          {/* Primary New Order shortcut (visible only when the role can create orders) */}
          {canCreateOrder && (
            <button
              type="button"
              onClick={() => navigate('new_order')}
              className="btn-primary py-2 text-xs sm:text-sm whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Order</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
