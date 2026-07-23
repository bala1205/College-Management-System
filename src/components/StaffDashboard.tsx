import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layout } from './Layout';
import { supabase, Student, Subject, Announcement, Profile } from '../lib/supabase';
import { Users, BookOpen, Plus, FileText, Bell, Trash2, X, Check } from 'lucide-react';

type Tab = 'marks' | 'semester' | 'students' | 'announcements';

export default function StaffDashboard() {
  const { staff, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('marks');
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [_loading, setLoading] = useState(false);
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [stats, setStats] = useState({ students: 0, marksEntered: 0, announcements: 0 });

  const [markForm, setMarkForm] = useState({
    studentId: '',
    subjectId: '',
    marks: '',
    examType: 'internal1' as 'internal1' | 'internal2' | 'internal3' | 'assignment',
    markType: 'internal' as 'internal' | 'semester',
    semester: 1,
  });

  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    content: '',
    targetAudience: 'all' as 'all' | 'students' | 'staff',
  });

 const fetchData = useCallback(async () => {
  console.log("Fetch Started");
  console.log("Staff:", staff);

  if (!staff?.department || !staff?.id) return;

    try {
      // Fetch all data in parallel
      const [studentsRes, subjectsRes, announcementsRes] = await Promise.all([
        supabase
          .from('students')
          .select('id, user_id, profile_id, roll_number, department, semester, phone, address, created_at, profiles(id, user_id, email, full_name, role, created_at, updated_at)')
          .eq('department', staff.department)
          .order('roll_number'),
        supabase
          .from('subjects')
          .select('*')
          .eq('department', staff.department)
          .order('semester'),
        supabase
          .from('announcements')
          .select('id, title, content, target_audience, created_by, created_at, updated_at, profiles(id, user_id, email, full_name, role, created_at, updated_at)')
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      const studentsData = (studentsRes.data || []).map((student: any) => ({
        ...student,
        profiles: Array.isArray(student.profiles) ? student.profiles[0] : student.profiles,
      })) as Student[];

      const announcementsData = (announcementsRes.data || []).map((announcement: any) => ({
        ...announcement,
        profiles: Array.isArray(announcement.profiles) ? announcement.profiles[0] : announcement.profiles,
      })) as Announcement[];

      setStudents(studentsData);
      setSubjects(subjectsRes.data || []);
      setAnnouncements(announcementsData);

      setStats({
        students: studentsRes.data?.length || 0,
        marksEntered: 0,
        announcements: announcementsRes.data?.length || 0,
      });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      console.log("Fetch Completed");
      setLoading(false);
}
  }, [staff?.department, staff?.id]);

  useEffect(() => {
    if (staff?.id) {
      fetchData();
    }
  }, [staff?.id, fetchData]);

  const handleAddMark = async () => {
    if (!staff || !markForm.studentId || !markForm.subjectId || !markForm.marks) return;

    try {
      if (markForm.markType === 'internal') {
        const { error } = await supabase
          .from('internal_marks')
          .upsert({
            student_id: markForm.studentId,
            subject_id: markForm.subjectId,
            marks: parseFloat(markForm.marks),
            exam_type: markForm.examType,
            entered_by: staff.id,
          }, { onConflict: 'student_id,subject_id,exam_type' });

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('semester_marks')
          .upsert({
            student_id: markForm.studentId,
            subject_id: markForm.subjectId,
            marks: parseFloat(markForm.marks),
            semester: markForm.semester,
            entered_by: staff.id,
          }, { onConflict: 'student_id,subject_id,semester' });

        if (error) throw error;
      }

      setShowMarkModal(false);
      setMarkForm({
        studentId: '',
        subjectId: '',
        marks: '',
        examType: 'internal1',
        markType: 'internal',
        semester: 1,
      });
    } catch (error) {
      console.error('Error adding mark:', error);
      alert('Failed to add/update mark');
    }
  };

  const handleAddAnnouncement = async () => {
    if (!profile || !announcementForm.title || !announcementForm.content) return;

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
      fetchData();
    } catch (error) {
      console.error('Error adding announcement:', error);
      alert('Failed to add announcement');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm('Are you sure you want to delete this announcement?')) return;

    try {
      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
      fetchData();
    } catch (error) {
      console.error('Error deleting announcement:', error);
      alert('Failed to delete announcement');
    }
  };

  const getFilteredSubjects = () => {
    if (markForm.markType === 'semester') {
      return subjects.filter(s => s.semester === markForm.semester);
    }
    const student = students.find(s => s.id === markForm.studentId);
    if (student) {
      return subjects.filter(s => s.semester === student.semester);
    }
    return subjects;
  };

  return (
    <Layout title="Staff Dashboard" subtitle="Manage student marks and announcements">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 rounded-lg p-2.5">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">{stats.students}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="bg-green-100 rounded-lg p-2.5">
              <BookOpen className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Subjects</p>
              <p className="text-2xl font-bold text-gray-900">{subjects.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="bg-purple-100 rounded-lg p-2.5">
              <FileText className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Marks Entered</p>
              <p className="text-2xl font-bold text-gray-900">{stats.marksEntered}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="bg-orange-100 rounded-lg p-2.5">
              <Bell className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Announcements</p>
              <p className="text-2xl font-bold text-gray-900">{stats.announcements}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        <div className="flex border-b overflow-x-auto">
          {[
            { id: 'marks', label: 'Internal Marks', icon: FileText },
            { id: 'semester', label: 'Semester Marks', icon: BookOpen },
            { id: 'students', label: 'Students List', icon: Users },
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
          {/* Internal Marks Tab */}
          {activeTab === 'marks' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <p className="text-gray-500">Enter internal assessment marks for students</p>
                <button
                  onClick={() => {
                    setMarkForm({ ...markForm, markType: 'internal' });
                    setShowMarkModal(true);
                  }}
                  className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Marks</span>
                </button>
              </div>
              <p className="text-sm text-gray-400">Click "Add Marks" to enter internal marks for students</p>
            </div>
          )}

          {/* Semester Marks Tab */}
          {activeTab === 'semester' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <p className="text-gray-500">Enter semester examination marks for students</p>
                <button
                  onClick={() => {
                    setMarkForm({ ...markForm, markType: 'semester' });
                    setShowMarkModal(true);
                  }}
                  className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Semester Marks</span>
                </button>
              </div>
              <p className="text-sm text-gray-400">Click "Add Semester Marks" to enter end-semester marks for students</p>
            </div>
          )}

          {/* Students Tab */}
          {activeTab === 'students' && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase tracking-wider">
                    <th className="text-left py-3 px-4 bg-gray-50 rounded-tl-lg">Roll No</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Name</th>
                    <th className="text-left py-3 px-4 bg-gray-50">Department</th>
                    <th className="text-center py-3 px-4 bg-gray-50">Semester</th>
                    <th className="text-left py-3 px-4 bg-gray-50 rounded-tr-lg">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {students.map((student) => {
                    const studentProfile = student.profiles as Profile | null;
                    return (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="py-4 px-4 font-mono text-sm text-gray-600">{student.roll_number}</td>
                        <td className="py-4 px-4 font-medium text-gray-900">{studentProfile?.full_name}</td>
                        <td className="py-4 px-4 text-gray-600">{student.department}</td>
                        <td className="py-4 px-4 text-center">
                          <span className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                            Sem {student.semester}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-gray-600">{student.phone || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {students.length === 0 && (
                <p className="text-center text-gray-500 py-8">No students in your department</p>
              )}
            </div>
          )}

          {/* Announcements Tab */}
          {activeTab === 'announcements' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <p className="text-gray-500">Create and manage system announcements</p>
                <button
                  onClick={() => setShowAnnouncementModal(true)}
                  className="flex items-center space-x-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Announcement</span>
                </button>
              </div>

              <div className="space-y-3 mt-4">
                {announcements.map((announcement) => {
                  const creatorProfile = announcement.profiles as Profile | null;
                  return (
                    <div key={announcement.id} className="bg-gray-50 rounded-lg p-4 border">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{announcement.title}</h3>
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
                            {creatorProfile?.full_name && (
                              <span>By {creatorProfile.full_name}</span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteAnnouncement(announcement.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {announcements.length === 0 && (
                  <p className="text-center text-gray-500 py-8">No announcements yet</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Mark Modal */}
      {showMarkModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {markForm.markType === 'internal' ? 'Add Internal Marks' : 'Add Semester Marks'}
              </h3>
              <button onClick={() => setShowMarkModal(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
                <select
                  value={markForm.studentId}
                  onChange={(e) => setMarkForm({ ...markForm, studentId: e.target.value })}
                  className="w-full border rounded-lg py-2 px-3 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Student</option>
                  {students.map((s) => {
                    const sProfile = s.profiles as Profile | null;
                    return (
                      <option key={s.id} value={s.id}>
                        {s.roll_number} - {sProfile?.full_name}
                      </option>
                    );
                  })}
                </select>
              </div>

              {markForm.markType === 'semester' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <select
                    value={markForm.semester}
                    onChange={(e) => setMarkForm({ ...markForm, semester: parseInt(e.target.value) })}
                    className="w-full border rounded-lg py-2 px-3 focus:ring-2 focus:ring-blue-500"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
              )}

              {markForm.markType === 'internal' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Exam Type</label>
                  <select
                    value={markForm.examType}
                    onChange={(e) => setMarkForm({ ...markForm, examType: e.target.value as 'internal1' | 'internal2' | 'internal3' | 'assignment' })}
                    className="w-full border rounded-lg py-2 px-3 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="internal1">Internal I</option>
                    <option value="internal2">Internal II</option>
                    <option value="internal3">Internal III</option>
                    <option value="assignment">Assignment</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <select
                  value={markForm.subjectId}
                  onChange={(e) => setMarkForm({ ...markForm, subjectId: e.target.value })}
                  className="w-full border rounded-lg py-2 px-3 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Subject</option>
                  {getFilteredSubjects().map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Marks (out of 100)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={markForm.marks}
                  onChange={(e) => setMarkForm({ ...markForm, marks: e.target.value })}
                  className="w-full border rounded-lg py-2 px-3 focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter marks"
                />
              </div>

              <button
                onClick={handleAddMark}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
              >
                <Check className="w-4 h-4" />
                <span>Save Marks</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Announcement Modal */}
      {showAnnouncementModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">New Announcement</h3>
              <button onClick={() => setShowAnnouncementModal(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  className="w-full border rounded-lg py-2 px-3 focus:ring-2 focus:ring-orange-500"
                  placeholder="Announcement title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
                <textarea
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  className="w-full border rounded-lg py-2 px-3 focus:ring-2 focus:ring-orange-500 min-h-[100px]"
                  placeholder="Announcement details..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Target Audience</label>
                <select
                  value={announcementForm.targetAudience}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, targetAudience: e.target.value as 'all' | 'students' | 'staff' })}
                  className="w-full border rounded-lg py-2 px-3 focus:ring-2 focus:ring-orange-500"
                >
                  <option value="all">Everyone</option>
                  <option value="students">Students Only</option>
                  <option value="staff">Staff Only</option>
                </select>
              </div>

              <button
                onClick={handleAddAnnouncement}
                className="w-full bg-orange-600 text-white py-3 rounded-lg font-medium hover:bg-orange-700 transition-colors flex items-center justify-center space-x-2"
              >
                <Check className="w-4 h-4" />
                <span>Post Announcement</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
