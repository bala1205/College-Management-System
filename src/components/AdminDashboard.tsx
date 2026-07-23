import { useEffect, useState, useCallback } from 'react';
import { Layout } from './Layout';
import { supabase, Profile, Student, Staff, Announcement, Subject } from '../lib/supabase';
import { Users, GraduationCap, Briefcase, BookOpen, Bell, Plus, Trash2, X, PieChart, TrendingUp } from 'lucide-react';

type Tab = 'overview' | 'students' | 'staff' | 'announcements' | 'subjects';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);

  const [stats, setStats] = useState({
    totalStudents: 0,
    totalStaff: 0,
    totalSubjects: 0,
    totalAnnouncements: 0,
    departmentStats: [] as { department: string; students: number; staff: number }[],
    semesterStats: [] as { semester: number; count: number }[],
  });

  const [allStudents, setAllStudents] = useState<(Student & { profiles?: Profile })[]>([]);
  const [allStaff, setAllStaff] = useState<(Staff & { profiles?: Profile })[]>([]);
  const [announcements, setAnnouncements] = useState<(Announcement & { profiles?: Profile })[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loadedTabs, setLoadedTabs] = useState<Set<Tab>>(new Set());

  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    content: '',
    targetAudience: 'all' as 'all' | 'students' | 'staff',
  });

  const [subjectForm, setSubjectForm] = useState({
    code: '',
    name: '',
    department: 'Computer Science',
    semester: 1,
    credits: 3,
  });

  const departments = [
    'Computer Science',
    'Electronics',
    'Mechanical',
    'Civil',
    'Electrical',
    'Chemical',
  ];

  const fetchStats = useCallback(async () => {
    try {
      const [studentsRes, staffRes, subjectsRes, announcementsRes] = await Promise.all([
        supabase.from('students').select('department, semester'),
        supabase.from('staff').select('department'),
        supabase.from('subjects').select('id', { count: 'exact', head: true }),
        supabase.from('announcements').select('id', { count: 'exact', head: true }),
      ]);

      const studentsData = studentsRes.data || [];
      const staffData = staffRes.data || [];

      const departmentStats = departments.map((dept) => ({
        department: dept,
        students: studentsData.filter(s => s.department === dept).length,
        staff: staffData.filter(s => s.department === dept).length,
      }));

      const semesterStats = [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({
        semester: sem,
        count: studentsData.filter(s => s.semester === sem).length,
      }));

      setStats({
        totalStudents: studentsData.length,
        totalStaff: staffData.length,
        totalSubjects: subjectsRes.count || 0,
        totalAnnouncements: announcementsRes.count || 0,
        departmentStats,
        semesterStats,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTabData = useCallback(async (tab: Tab) => {
    if (loadedTabs.has(tab)) return;
    setTabLoading(true);
    try {
      if (tab === 'students') {
        const { data } = await supabase
          .from('students')
          .select('id, user_id, profile_id, roll_number, department, semester, phone, address, created_at, profiles(id, user_id, email, full_name, role, created_at, updated_at)')
          .order('roll_number');
        const formatted = (data || []).map((s: any) => ({
          ...s,
          profiles: Array.isArray(s.profiles) ? s.profiles[0] : s.profiles,
        }));
        setAllStudents(formatted);
      } else if (tab === 'staff') {
        const { data } = await supabase
          .from('staff')
          .select('id, user_id, profile_id, employee_id, department, designation, phone, created_at, profiles(id, user_id, email, full_name, role, created_at, updated_at)')
          .order('employee_id');
        const formatted = (data || []).map((s: any) => ({
          ...s,
          profiles: Array.isArray(s.profiles) ? s.profiles[0] : s.profiles,
        }));
        setAllStaff(formatted);
      } else if (tab === 'announcements') {
        const { data } = await supabase
          .from('announcements')
          .select('id, title, content, target_audience, created_by, created_at, updated_at, profiles(id, user_id, email, full_name, role, created_at, updated_at)')
          .order('created_at', { ascending: false });
        const formatted = (data || []).map((a: any) => ({
          ...a,
          profiles: Array.isArray(a.profiles) ? a.profiles[0] : a.profiles,
        }));
        setAnnouncements(formatted);
      } else if (tab === 'subjects') {
        const { data } = await supabase
          .from('subjects')
          .select('*')
          .order('code');
        setSubjects(data || []);
      }
      setLoadedTabs(prev => new Set(prev).add(tab));
    } catch (error) {
      console.error('Error fetching tab data:', error);
    } finally {
      setTabLoading(false);
    }
  }, [loadedTabs]);

  const refreshTab = useCallback((tab: Tab) => {
    setLoadedTabs(prev => {
      const next = new Set(prev);
      next.delete(tab);
      return next;
    });
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchTabData(activeTab);
  }, [activeTab, fetchTabData]);

  const handleAddAnnouncement = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase.from('profiles').select('id').eq('user_id', user.id).maybeSingle();
    if (!profile) return;

    try {
      const { error } = await supabase.from('announcements').insert({
        title: announcementForm.title,
        content: announcementForm.content,
        target_audience: announcementForm.targetAudience,
        created_by: profile.id,
      });

      if (error) throw error;

      setShowAnnouncementModal(false);
      setAnnouncementForm({ title: '', content: '', targetAudience: 'all' });
      refreshTab('announcements');
      fetchStats();
    } catch (error) {
      console.error('Error adding announcement:', error);
      alert('Failed to add announcement');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm('Delete this announcement?')) return;
    try {
      await supabase.from('announcements').delete().eq('id', id);
      refreshTab('announcements');
      fetchStats();
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const handleAddSubject = async () => {
    try {
      const { error } = await supabase.from('subjects').insert({
        code: subjectForm.code,
        name: subjectForm.name,
        department: subjectForm.department,
        semester: subjectForm.semester,
        credits: subjectForm.credits,
      });

      if (error) throw error;

      setShowSubjectModal(false);
      setSubjectForm({ code: '', name: '', department: 'Computer Science', semester: 1, credits: 3 });
      refreshTab('subjects');
      fetchStats();
    } catch (error) {
      console.error('Error adding subject:', error);
      alert('Failed to add subject (code must be unique)');
    }
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('Delete this subject?')) return;
    try {
      await supabase.from('subjects').delete().eq('id', id);
      refreshTab('subjects');
      fetchStats();
    } catch (error) {
      console.error('Error deleting:', error);
      alert('Cannot delete - marks may exist for this subject');
    }
  };

  if (loading) {
    return (
      <Layout title="Admin Dashboard" subtitle="Complete system overview">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-lg p-5 border border-gray-100 animate-pulse">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                <div className="space-y-2">
                  <div className="h-3 w-16 bg-gray-200 rounded"></div>
                  <div className="h-5 w-12 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
          <div className="h-14 border-b bg-gray-50 animate-pulse"></div>
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-100 rounded animate-pulse"></div>
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Admin Dashboard" subtitle="Complete system overview">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Total Students</p>
              <p className="text-3xl font-bold">{stats.totalStudents}</p>
            </div>
            <GraduationCap className="w-12 h-12 text-white/30" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Total Staff</p>
              <p className="text-3xl font-bold">{stats.totalStaff}</p>
            </div>
            <Briefcase className="w-12 h-12 text-white/30" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Total Subjects</p>
              <p className="text-3xl font-bold">{stats.totalSubjects}</p>
            </div>
            <BookOpen className="w-12 h-12 text-white/30" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg p-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm">Announcements</p>
              <p className="text-3xl font-bold">{stats.totalAnnouncements}</p>
            </div>
            <Bell className="w-12 h-12 text-white/30" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        <div className="flex border-b overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview', icon: PieChart },
            { id: 'students', label: 'Students', icon: GraduationCap },
            { id: 'staff', label: 'Staff', icon: Briefcase },
            { id: 'subjects', label: 'Subjects', icon: BookOpen },
            { id: 'announcements', label: 'Announcements', icon: Bell },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as Tab)}
              className={`flex items-center space-x-2 py-4 px-6 font-medium text-sm whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-4">
          {tabLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
          {!tabLoading && (
          <>
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Department Stats */}
              <div className="bg-gray-50 rounded-xl p-5">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <Users className="w-5 h-5 mr-2 text-blue-500" />
                  Department-wise Strength
                </h3>
                <div className="space-y-3">
                  {stats.departmentStats.map((dept) => (
                    <div key={dept.department} className="bg-white rounded-lg p-3 border">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-gray-800">{dept.department}</span>
                      </div>
                      <div className="flex space-x-4 text-sm">
                        <div className="flex items-center space-x-1">
                          <GraduationCap className="w-4 h-4 text-blue-500" />
                          <span className="text-gray-600">{dept.students} Students</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Briefcase className="w-4 h-4 text-green-500" />
                          <span className="text-gray-600">{dept.staff} Staff</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Semester Stats */}
              <div className="bg-gray-50 rounded-xl p-5">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-green-500" />
                  Semester-wise Distribution
                </h3>
                <div className="space-y-2">
                  {stats.semesterStats.map((sem) => (
                    <div key={sem.semester} className="flex items-center space-x-3">
                      <span className="text-sm text-gray-600 w-20">Sem {sem.semester}</span>
                      <div className="flex-1 bg-gray-200 rounded-full h-6 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-end px-2 transition-all"
                          style={{
                            width: `${stats.totalStudents > 0
                              ? Math.max((sem.count / stats.totalStudents) * 100, 5)
                              : 0}%`
                          }}
                        >
                          {sem.count > 0 && (
                            <span className="text-xs text-white font-medium">{sem.count}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Students Tab */}
          {activeTab === 'students' && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase tracking-wider">
                    <th className="text-left py-3 px-4 bg-gray-50">Roll No</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Name</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Department</th>
                    <th className="text-center py-3 px-4 bg-gray-50">Semester</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {allStudents.map((student) => {
                    const studentProfile = student.profiles as Profile | null;
                    return (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-mono text-sm">{student.roll_number}</td>
                        <td className="py-3 px-4 font-medium">{studentProfile?.full_name}</td>
                        <td className="py-3 px-4 text-gray-600">{student.department}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs">Sem {student.semester}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">Active</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {allStudents.length === 0 && <p className="text-center text-gray-500 py-8">No students registered</p>}
            </div>
          )}

          {/* Staff Tab */}
          {activeTab === 'staff' && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase tracking-wider">
                    <th className="text-left py-3 px-4 bg-gray-50">Employee ID</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Name</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Department</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Designation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {allStaff.map((staff) => {
                    const staffProfile = staff.profiles as Profile | null;
                    return (
                      <tr key={staff.id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-mono text-sm">{staff.employee_id}</td>
                        <td className="py-3 px-4 font-medium">{staffProfile?.full_name}</td>
                        <td className="py-3 px-4 text-gray-600">{staff.department}</td>
                        <td className="py-3 px-4 text-gray-600">{staff.designation}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {allStaff.length === 0 && <p className="text-center text-gray-500 py-8">No staff registered</p>}
            </div>
          )}

          {/* Subjects Tab */}
          {activeTab === 'subjects' && (
            <div>
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => setShowSubjectModal(true)}
                  className="flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Subject</span>
                </button>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase">
                    <th className="text-left py-3 px-4 bg-gray-50">Code</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Subject Name</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Department</th>
                    <th className="text-center py-3 px-4 bg-gray-50">Semester</th>
                    <th className="text-center py-3 px-4 bg-gray-50">Credits</th>
                    <th className="text-center py-3 px-4 bg-gray-50">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {subjects.map((subject) => (
                    <tr key={subject.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-mono text-sm">{subject.code}</td>
                      <td className="py-3 px-4 font-medium">{subject.name}</td>
                      <td className="py-3 px-4 text-gray-600">{subject.department}</td>
                      <td className="py-3 px-4 text-center">Sem {subject.semester}</td>
                      <td className="py-3 px-4 text-center">{subject.credits}</td>
                      <td className="py-3 px-4 text-center">
                        <button onClick={() => handleDeleteSubject(subject.id)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {subjects.length === 0 && <p className="text-center text-gray-500 py-8">No subjects added</p>}
            </div>
          )}

          {/* Announcements Tab */}
          {activeTab === 'announcements' && (
            <div>
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => setShowAnnouncementModal(true)}
                  className="flex items-center space-x-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Announcement</span>
                </button>
              </div>
              <div className="space-y-3">
                {announcements.map((announcement) => {
                  const creatorProfile = announcement.profiles as Profile | null;
                  return (
                    <div key={announcement.id} className="bg-gray-50 rounded-lg p-4 border">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium">{announcement.title}</h3>
                          <p className="text-gray-600 text-sm mt-1">{announcement.content}</p>
                          <div className="flex items-center space-x-3 mt-2 text-xs text-gray-400">
                            <span className={`px-2 py-0.5 rounded-full ${
                              announcement.target_audience === 'all' ? 'bg-green-100 text-green-600' :
                              announcement.target_audience === 'students' ? 'bg-blue-100 text-blue-600' :
                              'bg-orange-100 text-orange-600'
                            }`}>
                              {announcement.target_audience === 'all' ? 'Everyone' :
                               announcement.target_audience === 'students' ? 'Students' : 'Staff'}
                            </span>
                            <span>{new Date(announcement.created_at).toLocaleDateString()}</span>
                            <span>by {creatorProfile?.full_name || 'Admin'}</span>
                          </div>
                        </div>
                        <button onClick={() => handleDeleteAnnouncement(announcement.id)} className="p-2 text-red-500 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {announcements.length === 0 && <p className="text-center text-gray-500 py-8">No announcements</p>}
              </div>
            </div>
          )}
          </>
          )}
        </div>
      </div>

      {/* Modals */}
      {showAnnouncementModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <h3 className="text-lg font-bold text-white">New Announcement</h3>
              <button onClick={() => setShowAnnouncementModal(false)} className="text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <input type="text" placeholder="Title" value={announcementForm.title} onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })} className="w-full border rounded-lg py-2 px-3" />
              <textarea placeholder="Content" value={announcementForm.content} onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })} className="w-full border rounded-lg py-2 px-3 min-h-[100px]" />
              <select value={announcementForm.targetAudience} onChange={(e) => setAnnouncementForm({ ...announcementForm, targetAudience: e.target.value as 'all' | 'students' | 'staff' })} className="w-full border rounded-lg py-2 px-3">
                <option value="all">Everyone</option>
                <option value="students">Students Only</option>
                <option value="staff">Staff Only</option>
              </select>
              <button onClick={handleAddAnnouncement} className="w-full bg-orange-600 text-white py-3 rounded-lg font-medium hover:bg-orange-700">Post Announcement</button>
            </div>
          </div>
        </div>
      )}

      {showSubjectModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="bg-gradient-to-r from-purple-500 to-indigo-500 px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <h3 className="text-lg font-bold text-white">Add Subject</h3>
              <button onClick={() => setShowSubjectModal(false)} className="text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <input type="text" placeholder="Subject Code (e.g., CS101)" value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} className="w-full border rounded-lg py-2 px-3" />
              <input type="text" placeholder="Subject Name" value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} className="w-full border rounded-lg py-2 px-3" />
              <select value={subjectForm.department} onChange={(e) => setSubjectForm({ ...subjectForm, department: e.target.value })} className="w-full border rounded-lg py-2 px-3">
                {departments.map((d) => (<option key={d} value={d}>{d}</option>))}
              </select>
              <div className="grid grid-cols-2 gap-4">
                <select value={subjectForm.semester} onChange={(e) => setSubjectForm({ ...subjectForm, semester: parseInt(e.target.value) })} className="w-full border rounded-lg py-2 px-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (<option key={s} value={s}>Semester {s}</option>))}
                </select>
                <input type="number" placeholder="Credits" value={subjectForm.credits} onChange={(e) => setSubjectForm({ ...subjectForm, credits: parseInt(e.target.value) })} className="w-full border rounded-lg py-2 px-3" min={1} max={5} />
              </div>
              <button onClick={handleAddSubject} className="w-full bg-purple-600 text-white py-3 rounded-lg font-medium hover:bg-purple-700">Add Subject</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
