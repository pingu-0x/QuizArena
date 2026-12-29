import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { ColdStartBanner } from './components/ColdStartBanner';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage';
import { TeacherQuizDetailPage } from './pages/TeacherQuizDetailPage';
import { TeacherQuestionBankPage } from './pages/TeacherQuestionBankPage';
import { TeacherProfilePage } from './pages/TeacherProfilePage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudentTakeQuizPage } from './pages/StudentTakeQuizPage';
import { StudentResultPage } from './pages/StudentResultPage';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';

function HomeRoute() {
  const { token, user } = useAuthStore();
  if (!token || !user) return <LandingPage />;
  return <Navigate to={user.role === 'ENSEIGNANT' ? '/teacher' : '/student'} replace />;
}

export function App() {
  const theme = useThemeStore((s) => s.theme);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
          <Toaster position="top-right" richColors theme={theme} />
          <ColdStartBanner />
          <Navbar />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomeRoute />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route
                path="/teacher"
                element={
                  <ProtectedRoute allowedRole="ENSEIGNANT">
                    <TeacherDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/quizzes/:quizId"
                element={
                  <ProtectedRoute allowedRole="ENSEIGNANT">
                    <TeacherQuizDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/question-bank"
                element={
                  <ProtectedRoute allowedRole="ENSEIGNANT">
                    <TeacherQuestionBankPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/profile"
                element={
                  <ProtectedRoute allowedRole="ENSEIGNANT">
                    <TeacherProfilePage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/student"
                element={
                  <ProtectedRoute allowedRole="ETUDIANT">
                    <StudentDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/profile"
                element={
                  <ProtectedRoute allowedRole="ETUDIANT">
                    <StudentProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/quizzes/:quizId/take"
                element={
                  <ProtectedRoute allowedRole="ETUDIANT">
                    <StudentTakeQuizPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/attempts/:attemptId/result"
                element={
                  <ProtectedRoute allowedRole="ETUDIANT">
                    <StudentResultPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/leaderboard"
                element={
                  <ProtectedRoute>
                    <LeaderboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
