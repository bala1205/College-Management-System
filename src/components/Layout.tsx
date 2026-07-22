import { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, LogOut, Bell, LayoutDashboard, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import AnnouncementsList from './AnnouncementsList';

type Props = {
  children: ReactNode;
  title: string;
  subtitle?: string;
};

export function Layout({ children, title, subtitle }: Props) {
  const { profile, student, staff, signOut } = useAuth();
  const [showAnnouncements, setShowAnnouncements] = useState(false);

  const initials = profile?.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'U';

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-blue-900 to-slate-900 text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg p-2 shadow-md">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold hidden sm:block">Engineering College</h1>
                <p className="text-xs text-gray-400 hidden sm:block">Management Portal</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowAnnouncements(true)}
                className="relative p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
              </button>

              <div className="flex items-center space-x-2 bg-white/10 rounded-lg px-3 py-1.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center text-sm font-bold">
                  {initials}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium">{profile?.full_name}</p>
                  <p className="text-xs text-gray-400 capitalize">{profile?.role}</p>
                </div>
              </div>

              <button
                onClick={signOut}
                className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm">
              <LayoutDashboard className="w-4 h-4 text-gray-400" />
              <ChevronRight className="w-4 h-4 text-gray-300" />
              <span className="text-gray-600 font-medium">{title}</span>
            </div>
            <div className="text-sm text-gray-500">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {subtitle && (
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
            <p className="text-gray-500 mt-1">{subtitle}</p>
          </div>
        )}
        {children}
      </main>

      {/* Announcements Modal */}
      {showAnnouncements && (
        <AnnouncementsList onClose={() => setShowAnnouncements(false)} />
      )}
    </div>
  );
}
