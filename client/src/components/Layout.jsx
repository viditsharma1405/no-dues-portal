import React from 'react';
import Navbar from './Navbar';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <footer style={{ backgroundColor: '#4a0a0a' }} className="py-3 text-center text-xs text-red-200">
        The LNM Institute of Information Technology &nbsp;·&nbsp; No Dues Portal
      </footer>
    </div>
  );
}
