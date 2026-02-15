import { StrictMode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createRouter, createRoute, createRootRoute, Outlet } from '@tanstack/react-router';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import Header from './components/layout/Header';
import RequireAuth from './components/auth/RequireAuth';
import RequireAdmin from './components/auth/RequireAdmin';
import ProfileSetupDialog from './components/auth/ProfileSetupDialog';
import GamesPage from './pages/GamesPage';
import WalletPage from './pages/WalletPage';
import WithdrawPage from './pages/WithdrawPage';
import WithdrawalsPage from './pages/WithdrawalsPage';
import AdminWithdrawalsPage from './pages/AdminWithdrawalsPage';
import AdminEsewaSettingsPage from './pages/AdminEsewaSettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function Layout() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Outlet />
      </main>
      <ProfileSetupDialog />
    </div>
  );
}

const rootRoute = createRootRoute({
  component: Layout,
});

const gamesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => (
    <RequireAuth>
      <GamesPage />
    </RequireAuth>
  ),
});

const walletRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/wallet',
  component: () => (
    <RequireAuth>
      <WalletPage />
    </RequireAuth>
  ),
});

const withdrawRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/withdraw',
  component: () => (
    <RequireAuth>
      <WithdrawPage />
    </RequireAuth>
  ),
});

const withdrawalsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/withdrawals',
  component: () => (
    <RequireAuth>
      <WithdrawalsPage />
    </RequireAuth>
  ),
});

const adminWithdrawalsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/withdrawals',
  component: () => (
    <RequireAuth>
      <RequireAdmin>
        <AdminWithdrawalsPage />
      </RequireAdmin>
    </RequireAuth>
  ),
});

const adminEsewaSettingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/esewa-settings',
  component: () => (
    <RequireAuth>
      <RequireAdmin>
        <AdminEsewaSettingsPage />
      </RequireAdmin>
    </RequireAuth>
  ),
});

const routeTree = rootRoute.addChildren([
  gamesRoute,
  walletRoute,
  withdrawRoute,
  withdrawalsRoute,
  adminWithdrawalsRoute,
  adminEsewaSettingsRoute,
]);

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <StrictMode>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
          <Toaster />
        </QueryClientProvider>
      </ThemeProvider>
    </StrictMode>
  );
}
