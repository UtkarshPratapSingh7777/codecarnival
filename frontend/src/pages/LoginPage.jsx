import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock } from 'lucide-react';
import UserTypeSelector from '../components/UserTypeSelector';
import NotificationBanner from '../components/NotificationBanner';
import { apiCall, extractErrorMessage } from '../utils/api';

const LoginPage = () => {
  const navigate = useNavigate();
  const [userType, setUserType] = useState('citizen');
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [notification, setNotification] = useState(null);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    try {
      const endpoint = userType === 'citizen' ? '/citizen/login' : 
                      userType === 'staff' ? '/staff/login' : 
                      '/admin/login';
      
      const response = await apiCall(endpoint, 'POST', {
        email: formData.email,
        password: formData.password
      });

      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('userType', userType);
        setNotification({ type: 'success', message: data.msg || `Welcome back, ${userType}!` });
        
        if(userType === 'citizen') navigate('/dashboard/citizen', { state: { userData: data.Citizen } });
        if(userType === 'staff') navigate('/dashboard/staff', { state: { staffData: data.Staff } });
        if(userType === 'admin') navigate('/dashboard/admin', { state: { adminData: data.admin } });
      } else {
        setNotification({ type: 'error', message: extractErrorMessage({ response: { data } }, 'Login failed') });
      }
    } catch (error) {
      console.error('Login error:', error);
      setNotification({ type: 'error', message: extractErrorMessage(error, 'Network error. Please try again.') });
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] flex items-center justify-center px-4 py-12">
      <NotificationBanner message={notification?.message} type={notification?.type} onClose={() => setNotification(null)} />
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <button 
            onClick={() => navigate('/')}
            className="mb-6 text-slate-500 hover:text-slate-950 transition cursor-pointer"
          >
            Back to Home 
          </button>
          <h2 className="text-4xl font-bold text-slate-950 mb-2">Welcome Back</h2>
          <p className="text-slate-600">Sign in to your account</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <UserTypeSelector userType={userType} setUserType={setUserType} />

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-slate-700 mb-2 text-sm">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition"
                  placeholder="your.email@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 mb-2 text-sm">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition"
                  placeholder="Password"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center text-slate-600">
                <input type="checkbox" className="mr-2 cursor-pointer" />
                Remember me
              </label>
              <a href="#" className="text-cyan-600 hover:text-cyan-700">Forgot password?</a>
            </div>

            <button
              type="submit"
              className="w-full bg-slate-950 text-white py-3 rounded-lg font-semibold hover:bg-slate-800 transition cursor-pointer"
            >
              Sign In as {userType.charAt(0).toUpperCase() + userType.slice(1)}
            </button>
          </form>

          <div className="mt-6 text-center text-slate-600 text-sm">
            Don't have an account?{' '}
            <button 
              onClick={() => navigate('/signup')}
              className="text-cyan-600 hover:text-cyan-700 font-semibold cursor-pointer"
            >
              Sign up
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
