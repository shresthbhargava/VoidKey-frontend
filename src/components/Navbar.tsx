import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VoidKeyLogo } from './VoidKeyLogo';
import { LogOut, Plus, LayoutDashboard } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <header className="w-full bg-[#F8F8F9]/90 backdrop-blur-md border-b border-neutral-200/80 sticky top-0 z-40 transition-all">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <VoidKeyLogo size={30} variant="full" color="dark" />
        </Link>

        {/* Center Navigation Links */}
        <nav className="hidden md:flex items-center gap-2 bg-neutral-100/80 p-1.5 rounded-full border border-neutral-200/60 text-xs font-medium text-neutral-600">
          <Link
            to="/"
            className={`px-4 py-1.5 rounded-full transition-all ${
              location.pathname === '/'
                ? 'bg-white text-neutral-950 font-semibold shadow-xs'
                : 'hover:text-neutral-900'
            }`}
          >
            Product
          </Link>
          {isAuthenticated && (
            <Link
              to="/dashboard"
              className={`px-4 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                location.pathname.startsWith('/dashboard')
                  ? 'bg-white text-neutral-950 font-semibold shadow-xs'
                  : 'hover:text-neutral-900'
              }`}
            >
              <LayoutDashboard size={13} />
              My forms
            </Link>
          )}
        </nav>

        {/* Right Section: Auth State / Actions */}
        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2.5 bg-white border border-neutral-200/80 px-4 py-1.5 rounded-full shadow-xs">
                <div className="w-6 h-6 rounded-full bg-neutral-900 text-white flex items-center justify-center text-xs font-bold">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-xs font-semibold text-neutral-900">
                    {user.name}
                  </span>
                  <span className="text-[10px] text-neutral-500 truncate max-w-[130px]">
                    {user.email}
                  </span>
                </div>
              </div>

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-medium rounded-full shadow-xs transition-all"
              >
                <Plus size={14} />
                <span>New Form</span>
              </Link>

              <button
                onClick={handleLogout}
                title="Log out"
                className="p-2 rounded-full text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 border border-neutral-200/80 transition-all"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/auth?mode=login"
                className="text-xs font-medium text-neutral-700 hover:text-neutral-950 px-4 py-2 rounded-full hover:bg-neutral-100 transition-all"
              >
                Sign in
              </Link>
              <Link
                to="/auth?mode=signup"
                className="text-xs font-medium bg-[#0A0A0A] hover:bg-neutral-800 text-white px-5 py-2.5 rounded-full shadow-xs transition-all"
              >
                Sign up free
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
