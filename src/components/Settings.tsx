import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Layout } from './Layout';
import { Mail, User, Building2, Hash, Phone, MapPin, Save, Check, AlertCircle } from 'lucide-react';

export default function Settings() {
  const { user, profile, student, staff, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: profile?.full_name || '',
    phone: student?.phone || staff?.phone || '',
    address: student?.address || '',
  });

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSaved(false);

    try {
      await supabase
        .from('profiles')
        .update({ full_name: formData.fullName, updated_at: new Date().toISOString() })
        .eq('user_id', user?.id);

      if (profile?.role === 'student') {
        await supabase
          .from('students')
          .update({ phone: formData.phone, address: formData.address })
          .eq('user_id', user?.id);
      } else if (profile?.role === 'staff') {
        await supabase
          .from('staff')
          .update({ phone: formData.phone })
          .eq('user_id', user?.id);
      }

      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError('Failed to save changes');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Settings" subtitle="Manage your account">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-800 to-blue-800 px-6 py-5">
            <h2 className="text-xl font-bold text-white">Profile Settings</h2>
          </div>

          <div className="p-6 space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center space-x-2 text-red-700">
                <AlertCircle className="w-5 h-5" />
                <span>{error}</span>
              </div>
            )}

            {saved && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center space-x-2 text-green-700">
                <Check className="w-5 h-5" />
                <span>Settings saved successfully!</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Mail className="w-4 h-4 inline mr-2" />
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full border rounded-lg py-2.5 px-4 bg-gray-50 text-gray-500 cursor-not-allowed"
                />
                <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <User className="w-4 h-4 inline mr-2" />
                  Full Name
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full border rounded-lg py-2.5 px-4 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {profile?.role === 'student' && student && (
                <>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    <div className="flex items-center text-sm">
                      <Hash className="w-4 h-4 mr-2 text-gray-400" />
                      <span className="text-gray-600">Roll Number:</span>
                      <span className="ml-2 font-medium">{student.roll_number}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <Building2 className="w-4 h-4 mr-2 text-gray-400" />
                      <span className="text-gray-600">Department:</span>
                      <span className="ml-2 font-medium">{student.department}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <Hash className="w-4 h-4 mr-2 text-gray-400" />
                      <span className="text-gray-600">Semester:</span>
                      <span className="ml-2 font-medium">{student.semester}</span>
                    </div>
                  </div>
                </>
              )}

              {profile?.role === 'staff' && staff && (
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div className="flex items-center text-sm">
                    <Hash className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-gray-600">Employee ID:</span>
                    <span className="ml-2 font-medium">{staff.employee_id}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Building2 className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-gray-600">Department:</span>
                    <span className="ml-2 font-medium">{staff.department}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <User className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-gray-600">Designation:</span>
                    <span className="ml-2 font-medium">{staff.designation}</span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Phone className="w-4 h-4 inline mr-2" />
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full border rounded-lg py-2.5 px-4 focus:ring-2 focus:ring-blue-500"
                  placeholder="+91 9876543210"
                />
              </div>

              {profile?.role === 'student' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <MapPin className="w-4 h-4 inline mr-2" />
                    Address
                  </label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full border rounded-lg py-2.5 px-4 focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Your address"
                  />
                </div>
              )}
            </div>

            <button
              onClick={handleSave}
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white py-3 rounded-lg font-medium hover:from-blue-600 hover:to-cyan-600 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
