import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Home, 
  Calendar, 
  CheckSquare, 
  BarChart3, 
  Menu,
  X,
  User,
  Settings as SettingsIcon
} from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs sticky top-0 z-50 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 sm:h-18">
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center space-x-3 group">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-105 group-hover:shadow-indigo-500/30 transition-all duration-200">
                <CheckSquare className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-none group-hover:text-indigo-600 transition-colors">
                Attendance<span className="text-indigo-600">Pro</span>
              </span>
              <span className="text-[11px] text-slate-500 font-medium tracking-wide mt-0.5">
                Track • Manage • Analyze
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center space-x-1.5 bg-slate-100/70 p-1.5 rounded-2xl border border-slate-200/60">
            <NavLink to="/dashboard" icon={<Home className="w-4 h-4" />} currentPath={location.pathname}>
              Dashboard
            </NavLink>
            <NavLink to="/timetable" icon={<Calendar className="w-4 h-4" />} currentPath={location.pathname}>
              Timetable
            </NavLink>
            <NavLink to="/attendance" icon={<CheckSquare className="w-4 h-4" />} currentPath={location.pathname}>
              Attendance
            </NavLink>
            <NavLink to="/analytics" icon={<BarChart3 className="w-4 h-4" />} currentPath={location.pathname}>
              Analytics
            </NavLink>
          </div>

          {/* Right Side Controls */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* User Profile / Settings */}
            <Link 
              to="/settings" 
              className="flex items-center space-x-2.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-slate-50 transition-all duration-200 group"
              title="Settings & Profile"
            >
              <div className="relative">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold text-xs group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  {user?.username ? user.username.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></div>
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-slate-800 leading-none group-hover:text-indigo-600 transition-colors">
                  {user?.username}
                </p>
                <p className="text-[10px] text-slate-500 font-medium leading-none mt-1">
                  Settings
                </p>
              </div>
              <SettingsIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:rotate-45 transition-all hidden sm:block" />
            </Link>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200 animate-fade-in">
            <div className="flex flex-col space-y-1">
              <MobileNavLink to="/dashboard" icon={<Home className="w-5 h-5" />} onClick={() => setMobileMenuOpen(false)} currentPath={location.pathname}>
                Dashboard
              </MobileNavLink>
              <MobileNavLink to="/timetable" icon={<Calendar className="w-5 h-5" />} onClick={() => setMobileMenuOpen(false)} currentPath={location.pathname}>
                Timetable
              </MobileNavLink>
              <MobileNavLink to="/attendance" icon={<CheckSquare className="w-5 h-5" />} onClick={() => setMobileMenuOpen(false)} currentPath={location.pathname}>
                Attendance
              </MobileNavLink>
              <MobileNavLink to="/analytics" icon={<BarChart3 className="w-5 h-5" />} onClick={() => setMobileMenuOpen(false)} currentPath={location.pathname}>
                Analytics
              </MobileNavLink>
              <MobileNavLink to="/settings" icon={<SettingsIcon className="w-5 h-5" />} onClick={() => setMobileMenuOpen(false)} currentPath={location.pathname}>
                Settings
              </MobileNavLink>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

const NavLink = ({ to, icon, children, currentPath }) => {
  const isActive = currentPath === to;
  return (
    <Link
      to={to}
      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 ${
        isActive
          ? 'bg-white text-indigo-600 shadow-xs font-bold border border-slate-200/80'
          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
      }`}
    >
      <span className={isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}>
        {icon}
      </span>
      <span>{children}</span>
    </Link>
  );
};

const MobileNavLink = ({ to, icon, children, onClick, currentPath }) => {
  const isActive = currentPath === to;
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
        isActive
          ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-100'
          : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      <span className={isActive ? 'text-indigo-600' : 'text-slate-400'}>
        {icon}
      </span>
      <span>{children}</span>
    </Link>
  );
};

export default Navbar;
