/*
# Backend Audit Fixes Migration

1. Helper Functions
- `is_admin()`, `is_staff()`, `is_staff_or_admin()` - SECURITY DEFINER functions to eliminate RLS subquery performance bottlenecks.

2. Profiles Policies
- Update SELECT policy so staff and admin users can view student/staff profile details.

3. Missing Delete Policies
- Add DELETE policies on `subjects`, `students`, and `staff` for admin users.

4. Announcements Security
- Enforce `created_by` matches caller's profile ID in `announcements_insert_staff`.

5. Marks Update Policies
- Add `WITH CHECK` conditions to `internal_marks` and `semester_marks` UPDATE policies.

6. Indexes
- Add composite index on `profiles(user_id, role)` for fast RLS evaluation.
*/

-- Security Definer helper functions to optimize RLS queries
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM staff
    WHERE user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE user_id = auth.uid() AND role IN ('staff', 'admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Profiles RLS SELECT policy update
DROP POLICY IF EXISTS "select_own_profile" ON profiles;
DROP POLICY IF EXISTS "select_own_or_staff_admin_profile" ON profiles;
CREATE POLICY "select_own_or_staff_admin_profile" ON profiles FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id OR public.is_staff_or_admin()
  );

-- Missing DELETE policies for subjects, students, staff
DROP POLICY IF EXISTS "subjects_delete_admin" ON subjects;
CREATE POLICY "subjects_delete_admin" ON subjects FOR DELETE
  TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "students_delete_admin" ON students;
CREATE POLICY "students_delete_admin" ON students FOR DELETE
  TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "staff_delete_admin" ON staff;
CREATE POLICY "staff_delete_admin" ON staff FOR DELETE
  TO authenticated USING (public.is_admin());

-- Enforce created_by check on announcement inserts
DROP POLICY IF EXISTS "announcements_insert_staff" ON announcements;
CREATE POLICY "announcements_insert_staff" ON announcements FOR INSERT
  TO authenticated WITH CHECK (
    created_by IN (SELECT id FROM profiles WHERE user_id = auth.uid()) AND
    public.is_staff_or_admin()
  );

-- Marks UPDATE policies with WITH CHECK clause
DROP POLICY IF EXISTS "internal_marks_update_staff" ON internal_marks;
CREATE POLICY "internal_marks_update_staff" ON internal_marks FOR UPDATE
  TO authenticated USING (
    public.is_staff_or_admin()
  ) WITH CHECK (
    public.is_staff_or_admin()
  );

DROP POLICY IF EXISTS "semester_marks_update_staff" ON semester_marks;
CREATE POLICY "semester_marks_update_staff" ON semester_marks FOR UPDATE
  TO authenticated USING (
    public.is_staff_or_admin()
  ) WITH CHECK (
    public.is_staff_or_admin()
  );

-- Index for RLS authorization checks
CREATE INDEX IF NOT EXISTS idx_profiles_user_id_role ON profiles(user_id, role);
