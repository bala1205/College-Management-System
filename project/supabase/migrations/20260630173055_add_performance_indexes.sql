-- Composite indexes for common dashboard query patterns
-- Subjects filtered by department + semester (StudentDashboard, StaffDashboard)
CREATE INDEX IF NOT EXISTS idx_subjects_department_semester ON subjects(department, semester);

-- Marks filtered by student_id with created_at ordering (StudentDashboard)
CREATE INDEX IF NOT EXISTS idx_internal_marks_student_created ON internal_marks(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_semester_marks_student_created ON semester_marks(student_id, created_at DESC);

-- Students filtered by department with roll_number ordering (StaffDashboard)
CREATE INDEX IF NOT EXISTS idx_students_department_roll ON students(department, roll_number);

-- Staff filtered by department with employee_id ordering
CREATE INDEX IF NOT EXISTS idx_staff_department_employee ON staff(department, employee_id);

-- Announcements limited by created_at (already indexed DESC, ensure limit-friendly)
-- idx_announcements_created_at already exists from initial schema
