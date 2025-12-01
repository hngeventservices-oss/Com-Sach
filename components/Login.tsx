import React, { useState } from 'react';
import { Employee } from '../types';
import * as storage from '../services/storageService';
import { Lock, User } from 'lucide-react';

interface LoginProps {
  onLogin: (user: Employee) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const employees = storage.getEmployees();
    const user = employees.find(
      (emp) => emp.username === username && emp.password === password
    );

    if (user) {
      onLogin(user);
    } else {
      setError('Tên đăng nhập hoặc mật khẩu không đúng');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-500 to-teal-700 p-4">
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-2xl w-full max-w-sm md:max-w-md transform transition-all">
        <div className="text-center mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-green-700">Cơm Sạch Pro</h1>
          <p className="text-sm md:text-base text-gray-500 mt-2">Đăng nhập hệ thống quản lý</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên đăng nhập</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
                placeholder="Nhập tên đăng nhập"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
                placeholder="Nhập mật khẩu"
                required
              />
            </div>
          </div>

          {error && <p className="text-red-500 text-xs md:text-sm text-center bg-red-50 p-2 rounded">{error}</p>}

          <button
            type="submit"
            className="w-full bg-green-600 text-white py-2.5 md:py-3 rounded-lg font-semibold hover:bg-green-700 shadow-lg hover:shadow-xl transition duration-200 text-sm md:text-base"
          >
            Đăng Nhập
          </button>
        </form>
        
        <div className="mt-6 text-center text-xs text-gray-400">
          <p className="mb-1 font-medium">Tài khoản mặc định:</p>
          <div className="flex justify-center gap-4">
             <span>Admin: admin / 123</span>
             <span>NV: chef / 123</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;