/*
# Engineering College Management System - Initial Schema

1. New Tables
- `profiles` - Extends auth.users with role (student/staff/admin), name, and role-specific info
- `students` - Student details including roll number, department, semester
- `staff` - Staff details including employee ID, department, designation
- `subjects` - Subjects offered with code, name, department, semester
- `internal_marks` - Internal assessment marks (student, subject, marks, exam type)
- `semester_marks` - Semester exam marks (student, subject, marks, semester)
- `announcements` - System announcements with title, content, target audience

2. Security
- Enable RLS on all tables
- Owner-scoped policies for students viewing their own marks
- Staff-scoped policies for marks entry
- Admin full access for announcements

3. Notes
- Uses auth.uid() for user identification
- Role stored in profiles table for authorization
- DEFAULT auth.uid() on user_id columns for automatic ownership
*/

-- Profiles table to extend auth.users with role information
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  email text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('student', 'staff', 'admin')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Students table for student-specific details
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  roll_number text UNIQUE NOT NULL,
  department text NOT NULL,
  semester integer NOT NULL CHECK (semester BETWEEN 1 AND 8),
  phone text,
  address text,
  created_at timestamptz DEFAULT now()
);

-- Staff table for staff-specific details
CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  employee_id text UNIQUE NOT NULL,
  department text NOT NULL,
  designation text NOT NULL,
  phone text,
  created_at timestamptz DEFAULT now()
);

-- Subjects table
CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  department text NOT NULL,
  semester integer NOT NULL CHECK (semester BETWEEN 1 AND 8),
  credits integer NOT NULL DEFAULT 3,
  created_at timestamptz DEFAULT now()
);

-- Internal marks table
CREATE TABLE IF NOT EXISTS internal_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  marks decimal(5,2) NOT NULL CHECK (marks >= 0 AND marks <= 100),
  exam_type text NOT NULL CHECK (exam_type IN ('internal1', 'internal2', 'internal3', 'assignment')),
  entered_by uuid NOT NULL REFERENCES staff(id),
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, subject_id, exam_type)
);

-- Semester marks table
CREATE TABLE IF NOT EXISTS semester_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  marks decimal(5,2) NOT NULL CHECK (marks >= 0 AND marks <= 100),
  semester integer NOT NULL CHECK (semester BETWEEN 1 AND 8),
  entered_by uuid NOT NULL REFERENCES staff(id),
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, subject_id, semester)
);

-- Announcements table
CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  target_audience text NOT NULL CHECK (target_audience IN ('all', 'students', 'staff')),
  created_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE internal_marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE semester_marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Students policies (students see own data, staff can see all)
DROP POLICY IF EXISTS "students_select_own" ON students;
CREATE POLICY "students_select_own" ON students FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "students_insert_own" ON students;
CREATE POLICY "students_insert_own" ON students FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "students_update_own" ON students;
CREATE POLICY "students_update_own" ON students FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Staff policies (staff see own data, admin can see all)
DROP POLICY IF EXISTS "staff_select_own" ON staff;
CREATE POLICY "staff_select_own" ON staff FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "staff_insert_own" ON staff;
CREATE POLICY "staff_insert_own" ON staff FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "staff_update_own" ON staff;
CREATE POLICY "staff_update_own" ON staff FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Subjects policies (all authenticated users can read)
DROP POLICY IF EXISTS "subjects_select_all" ON subjects;
CREATE POLICY "subjects_select_all" ON subjects FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "subjects_insert_staff" ON subjects;
CREATE POLICY "subjects_insert_staff" ON subjects FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Internal marks policies
DROP POLICY IF EXISTS "internal_marks_select_own" ON internal_marks;
CREATE POLICY "internal_marks_select_own" ON internal_marks FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM students WHERE user_id = auth.uid() AND id = internal_marks.student_id) OR
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "internal_marks_insert_staff" ON internal_marks;
CREATE POLICY "internal_marks_insert_staff" ON internal_marks FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "internal_marks_update_staff" ON internal_marks;
CREATE POLICY "internal_marks_update_staff" ON internal_marks FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid())
  );

-- Semester marks policies
DROP POLICY IF EXISTS "semester_marks_select_own" ON semester_marks;
CREATE POLICY "semester_marks_select_own" ON semester_marks FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM students WHERE user_id = auth.uid() AND id = semester_marks.student_id) OR
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "semester_marks_insert_staff" ON semester_marks;
CREATE POLICY "semester_marks_insert_staff" ON semester_marks FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "semester_marks_update_staff" ON semester_marks;
CREATE POLICY "semester_marks_update_staff" ON semester_marks FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid())
  );

-- Announcements policies
DROP POLICY IF EXISTS "announcements_select_all" ON announcements;
CREATE POLICY "announcements_select_all" ON announcements FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "announcements_insert_staff" ON announcements;
CREATE POLICY "announcements_insert_staff" ON announcements FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "announcements_update_staff" ON announcements;
CREATE POLICY "announcements_update_staff" ON announcements FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "announcements_delete_staff" ON announcements;
CREATE POLICY "announcements_delete_staff" ON announcements FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_department ON students(department);
CREATE INDEX IF NOT EXISTS idx_staff_user_id ON staff(user_id);
CREATE INDEX IF NOT EXISTS idx_staff_department ON staff(department);
CREATE INDEX IF NOT EXISTS idx_internal_marks_student ON internal_marks(student_id);
CREATE INDEX IF NOT EXISTS idx_internal_marks_subject ON internal_marks(subject_id);
CREATE INDEX IF NOT EXISTS idx_semester_marks_student ON semester_marks(student_id);
CREATE INDEX IF NOT EXISTS idx_semester_marks_subject ON semester_marks(subject_id);
CREATE INDEX IF NOT EXISTS idx_announcements_created_at ON announcements(created_at DESC);