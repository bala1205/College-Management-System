import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layout } from './Layout';
import { supabase, InternalMark, SemesterMark, Subject } from '../lib/supabase';
import { BookOpen, Award, TrendingUp, User, Building2, Hash, FileText, Calendar } from 'lucide-react';

export default function StudentDashboard() {
  const { student, profile } = useAuth();
  const [internalMarks, setInternalMarks] = useState<InternalMark[]>([]);
  const [semesterMarks, setSemesterMarks] = useState<SemesterMark[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [_loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'internal' | 'semester'>('internal');

  useEffect(() => {
    if (student?.id && student?.department && student?.semester) {
      fetchAllData();
    }
  }, [student?.id, student?.department, student?.semester]);

  const fetchAllData = async () => {
    if (!student) return;

    try {
      setLoading(true);
      // Fetch all data in parallel
      const [subjectsRes, internalRes, semesterRes] = await Promise.all([
        supabase
          .from('subjects')
          .select('*')
          .eq('department', student.department)
          .eq('semester', student.semester),
        supabase
          .from('internal_marks')
          .select('id, student_id, subject_id, marks, entered_by, exam_type, created_at, subjects(id, code, name, department, semester, credits, created_at)')
          .eq('student_id', student.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('semester_marks')
          .select('id, student_id, subject_id, marks, semester, entered_by, created_at, subjects(id, code, name, department, semester, credits, created_at)')
          .eq('student_id', student.id)
          .order('created_at', { ascending: false }),
      ]);

      setSubjects(subjectsRes.data || []);
      setInternalMarks(internalRes.data || []);
      setSemesterMarks(semesterRes.data || []);
    } catch (error) {
      console.error('Error fetching marks:', error);
    } finally {
      setLoading(false);
    }
  };

  const getExamTypeLabel = (type: string) => {
    switch (type) {
      case 'internal1': return 'Internal I';
      case 'internal2': return 'Internal II';
      case 'internal3': return 'Internal III';
      case 'assignment': return 'Assignment';
      default: return type;
    }
  };

  const getGrade = (marks: number) => {
    if (marks >= 90) return { grade: 'O', color: 'text-green-600' };
    if (marks >= 80) return { grade: 'A+', color: 'text-green-500' };
    if (marks >= 70) return { grade: 'A', color: 'text-blue-500' };
    if (marks >= 60) return { grade: 'B+', color: 'text-blue-400' };
    if (marks >= 50) return { grade: 'B', color: 'text-yellow-600' };
    return { grade: 'F', color: 'text-red-500' };
  };

  const calculateStats = () => {
    if (internalMarks.length === 0) return { avg: 0, total: 0, passed: 0 };

    const total = internalMarks.length;
    const sum = internalMarks.reduce((acc, m) => acc + m.marks, 0);
    const avg = Math.round(sum / total);
    const passed = internalMarks.filter(m => m.marks >= 50).length;

    return { avg, total, passed };
  };

  const stats = calculateStats();

  return (
    <Layout title="Student Dashboard" subtitle="View your academic progress">
      {/* Profile Card */}
      <div className="bg-gradient-to-br from-slate-800 to-blue-900 rounded-2xl shadow-xl p-6 mb-6 text-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center text-2xl font-bold">
              {profile?.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-2xl font-bold">{profile?.full_name}</h2>
              <p className="text-blue-300">{student?.roll_number}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-white/10 rounded-lg p-3 text-center">
              <User className="w-5 h-5 mx-auto mb-1 text-blue-300" />
              <p className="text-xs text-blue-300">Role</p>
              <p className="font-semibold capitalize">Student</p>
            </div>
            <div className="bg-white/10 rounded-lg p-3 text-center">
              <Building2 className="w-5 h-5 mx-auto mb-1 text-blue-300" />
              <p className="text-xs text-blue-300">Department</p>
              <p className="font-semibold">{student?.department}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-3 text-center">
              <Hash className="w-5 h-5 mx-auto mb-1 text-blue-300" />
              <p className="text-xs text-blue-300">Semester</p>
              <p className="font-semibold">{student?.semester}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition-shadow">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 rounded-lg p-2.5">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Subjects</p>
              <p className="text-2xl font-bold text-gray-900">{subjects.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition-shadow">
          <div className="flex items-center space-x-3">
            <div className="bg-green-100 rounded-lg p-2.5">
              <Award className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Average Score</p>
              <p className="text-2xl font-bold text-gray-900">{stats.avg}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition-shadow">
          <div className="flex items-center space-x-3">
            <div className="bg-purple-100 rounded-lg p-2.5">
              <FileText className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Exams Taken</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition-shadow">
          <div className="flex items-center space-x-3">
            <div className="bg-orange-100 rounded-lg p-2.5">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Pass Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.total > 0 ? Math.round((stats.passed / stats.total) * 100) : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Marks Tabs */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('internal')}
            className={`flex-1 py-4 px-6 font-medium text-sm transition-colors ${
              activeTab === 'internal'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Internal Marks
          </button>
          <button
            onClick={() => setActiveTab('semester')}
            className={`flex-1 py-4 px-6 font-medium text-sm transition-colors ${
              activeTab === 'semester'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Semester Marks
          </button>
        </div>

        <div className="p-4">
          {activeTab === 'internal' ? (
            internalMarks.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No internal marks available yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-xs text-gray-500 uppercase tracking-wider">
                      <th className="text-left py-3 px-4 bg-gray-50 rounded-tl-lg">Subject</th>
                      <th className="text-left py-3 px-4 bg-gray-50">Exam Type</th>
                      <th className="text-center py-3 px-4 bg-gray-50">Marks</th>
                      <th className="text-center py-3 px-4 bg-gray-50 rounded-tr-lg">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {internalMarks.map((mark) => {
                      const grade = getGrade(mark.marks);
                      const subject = mark.subjects as Subject | null;
                      return (
                        <tr key={mark.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-4 px-4">
                            <div>
                              <p className="font-medium text-gray-900">{subject?.name || 'Unknown'}</p>
                              <p className="text-xs text-gray-400">{subject?.code}</p>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                              {getExamTypeLabel(mark.exam_type)}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className={`font-bold text-lg ${mark.marks >= 50 ? 'text-green-600' : 'text-red-500'}`}>
                              {mark.marks}
                            </span>
                            <span className="text-gray-400 text-sm">/100</span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className={`font-bold ${grade.color}`}>{grade.grade}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            semesterMarks.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No semester marks available yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-xs text-gray-500 uppercase tracking-wider">
                      <th className="text-left py-3 px-4 bg-gray-50 rounded-tl-lg">Subject</th>
                      <th className="text-left py-3 px-4 bg-gray-50">Semester</th>
                      <th className="text-center py-3 px-4 bg-gray-50">Marks</th>
                      <th className="text-center py-3 px-4 bg-gray-50 rounded-tr-lg">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {semesterMarks.map((mark) => {
                      const grade = getGrade(mark.marks);
                      const subject = mark.subjects as Subject | null;
                      return (
                        <tr key={mark.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-4 px-4">
                            <div>
                              <p className="font-medium text-gray-900">{subject?.name || 'Unknown'}</p>
                              <p className="text-xs text-gray-400">{subject?.code}</p>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className="px-2.5 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                              Sem {mark.semester}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className={`font-bold text-lg ${mark.marks >= 50 ? 'text-green-600' : 'text-red-500'}`}>
                              {mark.marks}
                            </span>
                            <span className="text-gray-400 text-sm">/100</span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className={`font-bold ${grade.color}`}>{grade.grade}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </div>
    </Layout>
  );
}
