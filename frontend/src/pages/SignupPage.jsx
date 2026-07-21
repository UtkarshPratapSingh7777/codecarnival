import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User, MapPin, Briefcase, Shield } from 'lucide-react';
import UserTypeSelector from '../components/UserTypeSelector';
import NotificationBanner from '../components/NotificationBanner';
import { apiCall, extractErrorMessage } from '../utils/api';

const SignupPage = () => {
  const navigate = useNavigate();
  const [userType, setUserType] = useState('citizen');
  const [notification, setNotification] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    dept: '',
    city: ''
  });

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setNotification({ type: 'error', message: 'Passwords do not match!' });
      return;
    }

    try {
      const endpoint = userType === 'citizen' ? '/citizen/register' : 
                      userType === 'staff' ? '/staff/register' : 
                      '/admin/register';
      
      let requestBody = {
        name: formData.name,
        email: formData.email,
        password: formData.password
      };

      if (userType === 'staff') {
        requestBody.dept = formData.dept;
        requestBody.location = { city: formData.city.toLowerCase() };
      } else if (userType === 'admin') {
        requestBody.dept = formData.dept;
        requestBody.location = { city: formData.city.toLowerCase() };
      }
      
      const response = await apiCall(endpoint, 'POST', requestBody);

      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('userType', userType);
        setNotification({ type: 'success', message: data.msg || 'Registration successful!' });
        
        if(userType === 'citizen') navigate('/dashboard/citizen', { state: { userData: data.Citizen } });
        if(userType === 'staff') navigate('/dashboard/staff', { state: { staffData: data.Staff } });
        if(userType === 'admin') navigate('/dashboard/admin', { state: { adminData: data.admin } });
      } else {
        setNotification({ type: 'error', message: extractErrorMessage({ response: { data } }, 'Registration failed') });
      }
    } catch (error) {
      console.error('Signup error:', error);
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
          <h2 className="text-4xl font-bold text-slate-950 mb-2">Create Account</h2>
          <p className="text-slate-600">Join Grievio</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <UserTypeSelector userType={userType} setUserType={setUserType} />

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-slate-700 mb-2 text-sm">
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition"
                  placeholder="John Doe"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 mb-2 text-sm">
                Email <span className="text-red-500">*</span>
              </label>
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

            {(userType === 'staff' || userType === 'admin') && (
              <>
                <div>
                  <label className="block text-slate-700 mb-2 text-sm">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    {userType === 'staff' ? <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} /> : <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />}
                    <select
                      name="dept"
                      value={formData.dept}
                      onChange={handleInputChange}
                      className="w-full border border-slate-200 rounded-lg py-3 pl-12 pr-4 text-slate-900 focus:outline-none focus:border-cyan-500 transition"
                      required
                    >
                      <option value="" className="bg-gray-800">Select Department</option>
                      <option value="roads" className="bg-gray-800">Roads</option>
                      <option value="water" className="bg-gray-800">Water</option>
                      <option value="waste" className="bg-gray-800">Waste Management</option>
                      <option value="electricity" className="bg-gray-800">Electricity</option>
                      <option value="other" className="bg-gray-800">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 mb-2 text-sm">
                    City <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition"
                      placeholder="e.g., Mumbai"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-slate-700 mb-2 text-sm">
                Password <span className="text-red-500">*</span>
              </label>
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

            <div>
              <label className="block text-slate-700 mb-2 text-sm">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition"
                  placeholder="Confirm password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-slate-950 text-white py-3 rounded-lg font-semibold hover:bg-slate-800 transition cursor-pointer"
            >
              Create {userType.charAt(0).toUpperCase() + userType.slice(1)} Account
            </button>
          </form>

          <div className="mt-6 text-center text-slate-600 text-sm">
            Already have an account?{' '}
            <button 
              onClick={() => navigate('/login')}
              className="text-cyan-600 hover:text-cyan-700 font-semibold cursor-pointer"
            >
              Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
