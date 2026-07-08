import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

const Navbar = () => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <nav className="fixed w-full bg-white/90 backdrop-blur-lg z-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-green-300 to-green-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">G</span>
            </div>
            <span className="text-slate-950 font-bold text-2xl">Grievio</span>
          </Link>
          
          <div className="hidden md:flex space-x-8">
            <a href="#features" className="text-slate-600 hover:text-slate-950 transition">Features</a>
            <a href="#about" className="text-slate-600 hover:text-slate-950 transition">About</a>
            <a href="#contact" className="text-slate-600 hover:text-slate-950 transition">Contact</a>
          </div>

          <div className="hidden md:flex space-x-4">
            <button 
              onClick={() => navigate('/login')}
              className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              Login
            </button>
            <button 
              onClick={() => navigate('/signup')}
              className="px-4 py-2 bg-slate-950 text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              Get Started
            </button>
          </div>

          <button className="md:hidden text-slate-900" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-slate-200">
          <div className="px-4 py-4 space-y-3">
            <a href="#features" className="block text-slate-700 hover:text-slate-950">Features</a>
            <a href="#about" className="block text-slate-700 hover:text-slate-950">About</a>
            <a href="#contact" className="block text-slate-700 hover:text-slate-950">Contact</a>
            <button onClick={() => navigate('/login')} className="block w-full text-left text-slate-700 hover:text-slate-950">Login</button>
            <button onClick={() => navigate('/signup')} className="block w-full text-left font-semibold text-slate-950">Get Started</button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
