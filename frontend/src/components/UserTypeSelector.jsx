import React from 'react';
import { Users, Briefcase, Shield } from 'lucide-react';

const UserTypeSelector = ({ userType, setUserType }) => {
  return (
    <div className="flex gap-2 mb-6">
      <button
        onClick={() => setUserType('citizen')}
        className={`flex-1 py-3 rounded-lg flex flex-col items-center gap-2 transition cursor-pointer border ${
          userType === 'citizen' ? 'bg-cyan-50 border-cyan-200 text-cyan-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
        }`}
      >
        <Users size={20} />
        <span className="text-sm font-medium">Citizen</span>
      </button>
      <button
        onClick={() => setUserType('staff')}
        className={`flex-1 py-3 rounded-lg flex flex-col items-center gap-2 transition cursor-pointer border ${
          userType === 'staff' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
        }`}
      >
        <Briefcase size={20} />
        <span className="text-sm font-medium">Staff</span>
      </button>
      <button
        onClick={() => setUserType('admin')}
        className={`flex-1 py-3 rounded-lg flex flex-col items-center gap-2 transition cursor-pointer border ${
          userType === 'admin' ? 'bg-violet-50 border-violet-200 text-violet-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
        }`}
      >
        <Shield size={20} />
        <span className="text-sm font-medium">Admin</span>
      </button>
    </div>
  );
};

export default UserTypeSelector;