import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AcademyProvider } from './context/AcademyContext';
import { ThemeProvider } from './context/ThemeContext';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { PWAInstallBanner, PWAUpdateBanner } from './components/common/PWAInstallBanner';

import { HomePage } from './pages/public/HomePage';
import { AboutPage, ContactPage, GalleryPage, InstructorsPage as PublicInstructorsPage, ProgramsPage, TimetablePage } from './pages/public/PublicPages';
import { ForgotPasswordPage, LoginPage, ResetPasswordPage } from './pages/auth/AuthPages';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { StudentsPage } from './pages/admin/StudentsPage';
import { StudentDetailPage } from './pages/admin/StudentDetailPage';
import { BatchesPage, InstructorsPage } from './pages/admin/AdminPeoplePages';
import { AttendancePage, BeltsAndExamsPage, PracticeProgressPage } from './pages/admin/AdminTrainingPages';
import { ViewAttendancePage } from './pages/admin/ViewAttendancePage';
import { FeesSheetPage } from './pages/admin/FeesSheetPage';
import { DailyWorkoutPlansPage } from './pages/admin/DailyWorkoutPlansPage';
import { FeeRemindersPage, FeesPaymentsPage } from './pages/admin/AdminFinancePages';
import { AcademySettingsPage, AnnouncementsPage, CertificatesMedalsPage, CompetitionsPage, ReportsPage } from './pages/admin/AdminMorePages';
import { InstructorBatchesPage, InstructorDashboard, ProfileSettingsPage } from './pages/instructor/InstructorPages';
import { StudentDashboard, StudentSectionView } from './pages/student/StudentPages';
import { StudentCompetitionsPage } from './pages/student/StudentCompetitionsPage';
import { ParentChildSectionView, ParentDashboard } from './pages/parent/ParentPages';

export function App() {
  return (
    <ThemeProvider>
    <BrowserRouter>
      <ToastProvider>
        <AcademyProvider>
          <AuthProvider>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/programs" element={<ProgramsPage />} />
                <Route path="/instructors" element={<PublicInstructorsPage />} />
                <Route path="/timetable" element={<TimetablePage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/contact" element={<ContactPage />} />
              </Route>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="/admin" element={<DashboardLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="students" element={<StudentsPage />} />
                  <Route path="students/:id" element={<StudentDetailPage />} />
                  <Route path="instructors" element={<InstructorsPage />} />
                  <Route path="attendance" element={<AttendancePage />} />
                  <Route path="view-attendance" element={<ViewAttendancePage />} />
                  <Route path="belts" element={<BeltsAndExamsPage />} />
                  <Route path="practice" element={<PracticeProgressPage />} />
                  <Route path="workout-plans" element={<DailyWorkoutPlansPage />} />
                  <Route path="fees" element={<FeesPaymentsPage />} />
                  <Route path="reminders" element={<FeeRemindersPage />} />
                  <Route path="certificates" element={<CertificatesMedalsPage />} />
                  <Route path="announcements" element={<AnnouncementsPage />} />
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="settings" element={<AcademySettingsPage />} />
                  <Route path="profile" element={<ProfileSettingsPage />} />
                </Route>
              </Route>
              <Route element={<ProtectedRoute allowedRoles={['instructor']} />}>
                <Route path="/instructor" element={<DashboardLayout />}>
                  <Route index element={<InstructorDashboard />} />
                  <Route path="students" element={<StudentsPage />} />
                  <Route path="students/:id" element={<StudentDetailPage />} />
                  <Route path="attendance" element={<AttendancePage />} />
                  <Route path="view-attendance" element={<ViewAttendancePage />} />
                  <Route path="practice" element={<PracticeProgressPage />} />
                  <Route path="workout-plans" element={<DailyWorkoutPlansPage />} />
                  <Route path="fees" element={<FeesSheetPage />} />
                  <Route path="reminders" element={<FeeRemindersPage />} />
                  <Route path="examinations" element={<BeltsAndExamsPage />} />
                  <Route path="profile" element={<ProfileSettingsPage />} />
                </Route>
              </Route>
              <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                <Route path="/student" element={<DashboardLayout />}>
                  <Route index element={<StudentDashboard />} />
                  <Route path="attendance" element={<StudentSectionView section="attendance" />} />
                  <Route path="belts" element={<StudentSectionView section="belts" />} />
                  <Route path="practice" element={<StudentSectionView section="practice" />} />
                  <Route path="fees" element={<StudentSectionView section="fees" />} />
                  <Route path="timetable" element={<StudentSectionView section="timetable" />} />
                  <Route path="achievements" element={<StudentSectionView section="achievements" />} />
                  <Route path="announcements" element={<StudentSectionView section="announcements" />} />
                  <Route path="profile" element={<ProfileSettingsPage />} />
                </Route>
              </Route>
              <Route element={<ProtectedRoute allowedRoles={['parent']} />}>
                <Route path="/parent" element={<DashboardLayout />}>
                  <Route index element={<ParentDashboard />} />
                  <Route path="children" element={<ParentChildSectionView section="children" />} />
                  <Route path="attendance" element={<ParentChildSectionView section="attendance" />} />
                  <Route path="belts" element={<ParentChildSectionView section="belts" />} />
                  <Route path="practice" element={<ParentChildSectionView section="practice" />} />
                  <Route path="fees" element={<ParentChildSectionView section="fees" />} />
                  <Route path="timetable" element={<ParentChildSectionView section="timetable" />} />
                  <Route path="achievements" element={<ParentChildSectionView section="achievements" />} />
                  <Route path="notifications" element={<ParentChildSectionView section="notifications" />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <PWAUpdateBanner />
            <PWAInstallBanner />
          </AuthProvider>
        </AcademyProvider>
      </ToastProvider>
    </BrowserRouter>
    </ThemeProvider>
  );
}
export default App;
