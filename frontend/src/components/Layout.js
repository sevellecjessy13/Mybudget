import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Target, BarChart3, Wallet } from "lucide-react";

const Layout = () => {
  const navItems = [
    { path: "/", label: "Tableau de bord", icon: LayoutDashboard, testId: "nav-dashboard" },
    { path: "/objectifs", label: "Objectifs", icon: Target, testId: "nav-objectifs" },
    { path: "/annuel", label: "Vue annuelle", icon: BarChart3, testId: "nav-annuel" },
  ];

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#F9F8F6' }}>
      {/* Sidebar */}
      <aside
        className="w-64 border-r flex-shrink-0 hidden lg:flex flex-col"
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
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all`
              }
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
          <div className="text-xs" style={{ color: '#6B6A65' }}>
            Règle 50/30/20
          </div>
          <div className="text-xs mt-1" style={{ color: '#6B6A65' }}>
            Personnel & Privé
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 border-b" style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: '#2C5E4E' }}
            >
              <Wallet className="h-4 w-4 text-white" />
            </div>
            <span className="font-semibold" style={{ color: '#2A2A2A' }}>Suivi Financier</span>
          </div>
        </div>
        <nav className="flex border-t" style={{ borderColor: '#E5E0D8' }}>
          {navItems.map(({ path, label, icon: Icon, testId }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              data-testid={`${testId}-mobile`}
              className="flex-1 flex flex-col items-center gap-1 py-2 text-xs"
              style={({ isActive }) => ({
                color: isActive ? '#2C5E4E' : '#6B6A65',
                fontWeight: isActive ? 600 : 400,
                borderTop: isActive ? '2px solid #2C5E4E' : '2px solid transparent',
              })}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden pt-24 lg:pt-0">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
