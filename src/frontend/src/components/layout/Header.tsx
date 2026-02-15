import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useInternetIdentity } from '../../hooks/useInternetIdentity';
import { useIsAdmin } from '../../hooks/useQueries';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu, Gamepad2, Wallet, ArrowDownToLine, History, Shield, Settings, LogOut } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

export default function Header() {
  const navigate = useNavigate();
  const { identity, clear, login, loginStatus } = useInternetIdentity();
  const { data: isAdmin } = useIsAdmin();
  const queryClient = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthenticated = !!identity;
  const isLoggingIn = loginStatus === 'logging-in';

  const handleAuth = async () => {
    if (isAuthenticated) {
      await clear();
      queryClient.clear();
      navigate({ to: '/' });
    } else {
      try {
        await login();
      } catch (error: any) {
        console.error('Login error:', error);
        if (error.message === 'User is already authenticated') {
          await clear();
          setTimeout(() => login(), 300);
        }
      }
    }
  };

  const navItems = [
    { label: 'Games', path: '/', icon: Gamepad2 },
    { label: 'Wallet', path: '/wallet', icon: Wallet },
    { label: 'Withdraw', path: '/withdraw', icon: ArrowDownToLine },
    { label: 'My Withdrawals', path: '/withdrawals', icon: History },
  ];

  const adminNavItems = isAdmin
    ? [
        { label: 'Manage Withdrawals', path: '/admin/withdrawals', icon: Shield },
        { label: 'eSewa Settings', path: '/admin/esewa-settings', icon: Settings },
      ]
    : [];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <img src="/assets/generated/app-logo.dim_512x512.png" alt="Logo" className="h-8 w-8" />
          <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Arcade Wallet
          </span>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {isAuthenticated && (
            <>
              {navItems.map((item) => (
                <Button
                  key={item.path}
                  variant="ghost"
                  onClick={() => navigate({ to: item.path })}
                  className="gap-2"
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Button>
              ))}
              {isAdmin && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="gap-2">
                      <Shield className="h-4 w-4" />
                      Admin
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {adminNavItems.map((item) => (
                      <DropdownMenuItem
                        key={item.path}
                        onClick={() => navigate({ to: item.path })}
                        className="gap-2 cursor-pointer"
                      >
                        <item.icon className="h-4 w-4" />
                        {item.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </>
          )}
        </nav>

        {/* Auth Button & Mobile Menu */}
        <div className="flex items-center gap-2">
          <Button
            onClick={handleAuth}
            disabled={isLoggingIn}
            variant={isAuthenticated ? 'outline' : 'default'}
            className="hidden md:flex"
          >
            {isLoggingIn ? 'Logging in...' : isAuthenticated ? 'Logout' : 'Login'}
          </Button>

          {/* Mobile Menu */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <div className="flex flex-col gap-4 mt-8">
                {isAuthenticated ? (
                  <>
                    {navItems.map((item) => (
                      <Button
                        key={item.path}
                        variant="ghost"
                        onClick={() => {
                          navigate({ to: item.path });
                          setMobileMenuOpen(false);
                        }}
                        className="justify-start gap-2"
                      >
                        <item.icon className="h-4 w-4" />
                        {item.label}
                      </Button>
                    ))}
                    {isAdmin && (
                      <>
                        <div className="border-t my-2" />
                        <div className="text-xs font-semibold text-muted-foreground px-3">
                          Admin
                        </div>
                        {adminNavItems.map((item) => (
                          <Button
                            key={item.path}
                            variant="ghost"
                            onClick={() => {
                              navigate({ to: item.path });
                              setMobileMenuOpen(false);
                            }}
                            className="justify-start gap-2"
                          >
                            <item.icon className="h-4 w-4" />
                            {item.label}
                          </Button>
                        ))}
                      </>
                    )}
                    <div className="border-t my-2" />
                    <Button
                      variant="outline"
                      onClick={() => {
                        handleAuth();
                        setMobileMenuOpen(false);
                      }}
                      className="justify-start gap-2"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </Button>
                  </>
                ) : (
                  <Button onClick={handleAuth} disabled={isLoggingIn} className="w-full">
                    {isLoggingIn ? 'Logging in...' : 'Login'}
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
