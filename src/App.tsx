import { AuthProvider, useAuth } from './context/AuthContext';
import { useState } from 'react';
import { Login } from './components/Login';
import { Signup } from './components/Signup';
import StudentDashboard from './components/StudentDashboard';
import StaffDashboard from './components/StaffDashboard';
import AdminDashboard from './components/AdminDashboard';
import Settings from './components/Settings';

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'signup'>('login');
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'settings'>('dashboard');

  if (!user || !profile) {
    return authView === 'login' ? (
      <Login onSwitchToSignup={() => setAuthView('signup')} />
    ) : (
      <Signup onSwitchToLogin={() => setAuthView('login')} />
    );
  }

  if (currentPage === 'settings') {
    return (
      <div className="min-h-screen bg-slate-100">
        <Settings />
        <div className="fixed bottom-4 right-4 z-50">
          <button
            onClick={() => setCurrentPage('dashboard')}
            className="bg-blue-600 text-white px-6 py-3 rounded-full shadow-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  if (profile.role === 'student') {
    return (
      <div className="min-h-screen bg-slate-100">
        <StudentDashboard />
        <div className="fixed bottom-4 right-4 z-50 flex space-x-2">
          <button
            onClick={() => setCurrentPage('settings')}
            className="bg-white text-gray-700 px-6 py-3 rounded-full shadow-lg hover:bg-gray-50 transition-colors border"
          >
            Settings
          </button>
        </div>
      </div>
    );
  }

  if (profile.role === 'staff') {
    return (
      <div className="min-h-screen bg-slate-100">
        <StaffDashboard />
        <div className="fixed bottom-4 right-4 z-50 flex space-x-2">
          <button
            onClick={() => setCurrentPage('settings')}
            className="bg-white text-gray-700 px-6 py-3 rounded-full shadow-lg hover:bg-gray-50 transition-colors border"
          >
            Settings
          </button>
        </div>
      </div>
    );
  }

  if (profile.role === 'admin') {
    return (
      <div className="min-h-screen bg-slate-100">
        <AdminDashboard />
        <div className="fixed bottom-4 right-4 z-50 flex space-x-2">
          <button
            onClick={() => setCurrentPage('settings')}
            className="bg-white text-gray-700 px-6 py-3 rounded-full shadow-lg hover:bg-gray-50 transition-colors border"
          >
            Settings
          </button>
        </div>
      </div>
    );
  }

  return null;
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
<h1>Hello Test</h1>

export default App;
