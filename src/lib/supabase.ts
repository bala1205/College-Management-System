import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  console.warn('Supabase environment variables VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY are missing. Using fallback configuration.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: 'student' | 'staff' | 'admin';
  created_at: string;
  updated_at: string;
};

export type Student = {
  id: string;
  user_id: string;
  profile_id: string;
  roll_number: string;
  department: string;
  semester: number;
  phone?: string;
  address?: string;
  created_at: string;
  profiles?: Profile;
};

export type Staff = {
  id: string;
  user_id: string;
  profile_id: string;
  employee_id: string;
  department: string;
  designation: string;
  phone?: string;
  created_at: string;
  profiles?: Profile;
};

export type Subject = {
  id: string;
  code: string;
  name: string;
  department: string;
  semester: number;
  credits: number;
  created_at: string;
};

export type InternalMark = {
  id: string;
  student_id: string;
  subject_id: string;
  marks: number;
  exam_type: 'internal1' | 'internal2' | 'internal3' | 'assignment';
  entered_by: string;
  created_at: string;
  subjects?: Subject | Subject[] | null;
  students?: Student | Student[] | null;
};

export type SemesterMark = {
  id: string;
  student_id: string;
  subject_id: string;
  marks: number;
  semester: number;
  entered_by: string;
  created_at: string;
  subjects?: Subject | Subject[] | null;
  students?: Student | Student[] | null;
};

export type Announcement = {
  id: string;
  title: string;
  content: string;
  target_audience: 'all' | 'students' | 'staff';
  created_by: string;
  created_at: string;
  updated_at: string;
  profiles?: Profile | Profile[] | null;
};
