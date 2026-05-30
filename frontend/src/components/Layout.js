import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Target, BarChart3, Wallet } from "lucide-react";
import NotificationSettings from "@/components/NotificationSettings";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

const Layout = () => {
  const isOnline = useOnlineStatus();
  const navItems = [
    { path: "/", label: "Tableau de bord", shortLabel: "Accueil", icon: LayoutDashboard, testId: "nav-dashboard" },
    { path: "/objectifs", label: "Objectifs", shortLabel: "Objectifs", icon: Target, testId: "nav-objectifs" },
    { path: "/annuel", label: "Vue annuelle", shortLabel: "Annuel", icon: BarChart3, testId: "nav-annuel" },
  ];

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#F9F8F6' }}>
      {/* Desktop Sidebar */}
      <aside
        className="w-64 border-r flex-shrink-0 hidden lg:flex flex-col fixed h-screen"
        style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
        data-testid="sidebar"
      >
        <div className="p-6 border-b" style={{ borderColor: '#E5E0D8' }}>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: '#2C5E4E' }}
            >
              <Wallet className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-lg" style={{ color: '#2A2A2A' }}>
                Suivi Financier
              </div>
              <div className="text-xs" style={{ color: '#6B6A65' }}>
                Gestion mensuelle
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ path, label, icon: Icon, testId }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              data-testid={testId}
              className="flex items-center gap-3 px-4 py-3 rounded-lg transition-all min-h-[48px]"
              style={({ isActive }) => ({
                backgroundColor: isActive ? '#2C5E4E' : 'transparent',
                color: isActive ? '#FFFFFF' : '#6B6A65',
                fontWeight: isActive ? 500 : 400,
              })}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t" style={{ borderColor: '#E5E0D8' }}>
          <NotificationSettings />
          <div className="text-xs mt-3 px-4" style={{ color: '#6B6A65' }}>
            {isOnline ? '● En ligne' : '● Hors ligne'}
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div
        className="lg:hidden fixed top-0 left-0 right-0 z-50 border-b safe-top"
        style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: '#2C5E4E' }}
            >
              <Wallet className="h-4 w-4 text-white" />
            </div>
            <span className="font-semibold text-base" style={{ color: '#2A2A2A' }}>Suivi Financier</span>
          </div>
          <div className="flex items-center">
            <div className="w-8 h-8">
              <NotificationSettings />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content with offset for mobile bottom-nav */}
      <main
        className="flex-1 overflow-x-hidden lg:ml-64 pt-16 pb-20 lg:pt-0 lg:pb-0"
        style={{ minHeight: '100vh' }}
      >
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t safe-bottom"
        style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
        data-testid="mobile-bottom-nav"
      >
        <div className="flex">
          {navItems.map(({ path, shortLabel, icon: Icon, testId }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              data-testid={`${testId}-mobile`}
              className="flex-1 flex flex-col items-center justify-center py-2.5 min-h-[60px] active:opacity-60 transition-opacity"
              style={({ isActive }) => ({
                color: isActive ? '#2C5E4E' : '#6B6A65',
                fontWeight: isActive ? 600 : 400,
              })}
            >
              {({ isActive }) => (
                <>
                  <div
                    className="flex items-center justify-center w-10 h-7 rounded-full mb-0.5 transition-all"
                    style={{
                      backgroundColor: isActive ? '#F0F4F2' : 'transparent'
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[11px]">{shortLabel}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default Layout;
