import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath, ROLE_LABELS } from '../utils/helpers';
import { LogOut, User, Menu, X } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const dashPath = getDashboardPath(user?.role);

  const navLinks = {
    student: [
      { to: '/student', label: 'Dashboard' },
      { to: '/student/applications', label: 'My Applications' },
    ],
    admin: [
      { to: '/admin', label: 'Dashboard' },
      { to: '/admin/users', label: 'Users' },
      { to: '/admin/departments', label: 'Departments' },
      { to: '/admin/applications', label: 'Applications' },
    ],
  };

  const DEPT_ROLES = [
    // Level 1
    'medical', 'sports_officer', 'administration', 'placement',
    'lucs', 'library_staff', 'hostel', 'hod',
    // Level 2
    'library_librarian', 'nad_cell', 'store',
    // Level 3
    'accounts',
  ];

  const links =
    navLinks[user?.role] ||
    (DEPT_ROLES.includes(user?.role)
      ? [
          { to: '/department', label: 'Dashboard' },
          { to: '/department/applications', label: 'Applications' },
        ]
      : []);

  return (
    <nav style={{ backgroundColor: '#4a0a0a' }} className="text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={dashPath} className="flex items-center gap-2 font-bold text-lg">
            <img src="/lnmiit-logo.png" alt="LNMIIT" className="h-8 object-contain brightness-0 invert" />
            <span className="hidden sm:block text-white">No Dues Portal</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-sm font-medium text-red-200 hover:text-white transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* User menu */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="h-8 w-8 rounded-full" />
              ) : (
                <div className="h-8 w-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#8b1a1a' }}>
                  <User className="h-4 w-4" />
                </div>
              )}
              <div className="text-sm">
                <p className="font-medium leading-none">{user?.name}</p>
                <p className="text-red-200 text-xs mt-0.5">{ROLE_LABELS[user?.role]}</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-sm text-red-200 hover:text-white transition-colors"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:block">Logout</span>
            </button>

            {/* Mobile menu toggle */}
            <button
              className="md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden pb-4 space-y-1">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-sm font-medium text-red-200 hover:text-white"
                style={{ ':hover': { backgroundColor: '#6b0f0f' } }}
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
