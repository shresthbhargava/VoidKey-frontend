import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VoidKeyLogo } from './VoidKeyLogo';
import { Button } from './ui/Button';

export const Navbar: React.FC = () => {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <header className="w-full bg-[#FAFAF9] border-b border-[#E4E4E7] sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link to="/" className="hover:opacity-85 transition-opacity">
          <VoidKeyLogo size={20} variant="full" color="dark" />
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                Log out
              </Button>
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center h-8 px-3.5 rounded-[6px] bg-[#CC4A33] hover:bg-[#B23D27] text-white text-[13px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors"
              >
                My forms
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=login"
                className="inline-flex items-center justify-center h-8 px-3 rounded-[6px] text-[13px] font-medium text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/auth?mode=signup"
                className="inline-flex items-center justify-center h-8 px-3.5 rounded-[6px] bg-[#CC4A33] hover:bg-[#B23D27] text-white text-[13px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
