import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Receipt, BarChart3, LogOut, Wallet } from "lucide-react";

function Layout({ user, onLogout, children }) {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                FinanceFlow
              </span>
            </div>

            <nav className="hidden md:flex items-center space-x-1">
              <Link to="/dashboard">
                <Button
                  variant={isActive("/dashboard") ? "default" : "ghost"}
                  className={isActive("/dashboard") ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                  data-testid="nav-dashboard"
                >
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Dashboard
                </Button>
              </Link>
              <Link to="/transactions">
                <Button
                  variant={isActive("/transactions") ? "default" : "ghost"}
                  className={isActive("/transactions") ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                  data-testid="nav-transactions"
                >
                  <Receipt className="w-4 h-4 mr-2" />
                  Transactions
                </Button>
              </Link>
              <Link to="/analytics">
                <Button
                  variant={isActive("/analytics") ? "default" : "ghost"}
                  className={isActive("/analytics") ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                  data-testid="nav-analytics"
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Analytics
                </Button>
              </Link>
            </nav>

            <div className="flex items-center space-x-4">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-gray-800">{user?.name}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>
              <Button
                variant="outline"
                onClick={onLogout}
                className="border-red-200 text-red-600 hover:bg-red-50"
                data-testid="logout-button"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation */}
      <nav className="md:hidden bg-white border-b border-gray-200 sticky top-16 z-40 shadow-sm">
        <div className="flex items-center justify-around py-2">
          <Link to="/dashboard" className="flex-1">
            <Button
              variant="ghost"
              size="sm"
              className={`w-full ${
                isActive("/dashboard") ? "bg-emerald-50 text-emerald-600" : ""
              }`}
              data-testid="mobile-nav-dashboard"
            >
              <LayoutDashboard className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/transactions" className="flex-1">
            <Button
              variant="ghost"
              size="sm"
              className={`w-full ${
                isActive("/transactions") ? "bg-emerald-50 text-emerald-600" : ""
              }`}
              data-testid="mobile-nav-transactions"
            >
              <Receipt className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/analytics" className="flex-1">
            <Button
              variant="ghost"
              size="sm"
              className={`w-full ${
                isActive("/analytics") ? "bg-emerald-50 text-emerald-600" : ""
              }`}
              data-testid="mobile-nav-analytics"
            >
              <BarChart3 className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}

export default Layout;
