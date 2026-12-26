// Root App routing across all Laundry Legend screens (Phase 1 + Phase 2 complete)
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/layout/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { NewOrderPage } from './pages/NewOrderPage';
import { CustomersPage } from './pages/CustomersPage';
import { OrdersPage } from './pages/OrdersPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { PickupDeliveryPage } from './pages/PickupDeliveryPage';
import { ChallansPage } from './pages/ChallansPage';
import { WorkshopPage } from './pages/WorkshopPage';
import { RoyaltyPage } from './pages/RoyaltyPage';
import { InventoryPage } from './pages/InventoryPage';
import { PriceListPage } from './pages/PriceListPage';
import { StoresStaffPage } from './pages/StoresStaffPage';
import { ReportsPage } from './pages/ReportsPage';

function AppRouter() {
  const { activeMenu } = useApp();

  switch (activeMenu) {
    case 'dashboard':
      return <DashboardPage />;
    case 'new_order':
      return <NewOrderPage />;
    case 'customers':
      return <CustomersPage />;
    case 'orders':
      return <OrdersPage />;
    case 'payments':
      return <PaymentsPage />;
    case 'pickup_delivery':
      return <PickupDeliveryPage />;
    case 'challans':
      return <ChallansPage />;
    case 'workshop':
      return <WorkshopPage />;
    case 'royalty':
      return <RoyaltyPage />;
    case 'inventory':
      return <InventoryPage />;
    case 'price_list':
      return <PriceListPage />;
    case 'stores_staff':
      return <StoresStaffPage />;
    case 'reports':
      return <ReportsPage />;
    default:
      return <DashboardPage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <AppRouter />
      </Layout>
    </AppProvider>
  );
}
