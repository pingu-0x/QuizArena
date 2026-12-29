import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  ChevronDown,
  Database,
  Flame,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sun,
  Trophy,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { useTranslation } from '../store/i18nStore';
import { UserAvatar } from './UserAvatar';
import { EditProfileModal } from './EditProfileModal';

export function Navbar() {
  const { token, user, setUser, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { t, lang, setLang } = useTranslation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const menuRef = useRef(null);

  // Keep user profile & total_points fresh in Navbar when dropdown opens
  useEffect(() => {
    if (!token || !userMenuOpen) return undefined;
    let active = true;
    authApi
      .me()
      .then((freshUser) => {
        if (active) setUser(freshUser);
      })
      .catch(() => {
        // handled silently; existing authStore state remains visible
      });
    return () => {
      active = false;
    };
  }, [token, userMenuOpen, setUser]);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen]);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    setUserMenuOpen(false);
    setShowEditProfile(false);
    navigate('/login');
  };

  const handleOpenEdit = () => {
    setUserMenuOpen(false);
    setMobileOpen(false);
    setShowEditProfile(true);
  };

  const homePath = user ? (user.role === 'ENSEIGNANT' ? '/teacher' : '/student') : '/';

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
    }`;

  return (
    <>
      <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Brand Logo + Home Link */}
          <div className="flex items-center gap-2 sm:gap-4">
            <Link to={homePath} className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow">
                <Award className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <span className="font-bold text-slate-900 dark:text-white tracking-tight text-lg block">
                  {t('app.name')}
                </span>
                <span className="hidden md:block text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {t('app.tagline')}
                </span>
              </div>
            </Link>

            <Link
              to={homePath}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={t('nav.home')}
            >
              <Home className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{t('nav.home')}</span>
            </Link>
          </div>

          {/* Center: Authenticated Role Navigation */}
          {user && (
            <nav className="hidden lg:flex items-center gap-1">
              {user.role === 'ENSEIGNANT' ? (
                <>
                  <NavLink to="/teacher" end className={navLinkClass}>
                    <LayoutDashboard className="w-4 h-4" />
                    {t('nav.dashboard')}
                  </NavLink>
                  <NavLink to="/teacher/question-bank" className={navLinkClass}>
                    <Database className="w-4 h-4" />
                    {t('nav.questionBank')}
                  </NavLink>
                  <NavLink to="/teacher/profile" className={navLinkClass}>
                    <User className="w-4 h-4" />
                    {t('nav.profile')}
                  </NavLink>
                  <NavLink to="/leaderboard" className={navLinkClass}>
                    <Trophy className="w-4 h-4" />
                    {t('nav.leaderboard')}
                  </NavLink>
                </>
              ) : (
                <>
                  <NavLink to="/student" end className={navLinkClass}>
                    <LayoutDashboard className="w-4 h-4" />
                    {t('nav.dashboard')}
                  </NavLink>
                  <NavLink to="/student/profile" className={navLinkClass}>
                    <User className="w-4 h-4" />
                    {t('nav.profile')}
                  </NavLink>
                  <NavLink to="/leaderboard" className={navLinkClass}>
                    <Trophy className="w-4 h-4" />
                    {t('nav.leaderboard')}
                  </NavLink>
                </>
              )}
            </nav>
          )}

          {/* Right: Language Switcher + Dark Mode Toggle + User Account Menu */}
          <div className="flex items-center gap-2">
            <div
              className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5"
              role="group"
              aria-label="Language switcher"
            >
              {['fr', 'en', 'ar'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 rounded-md text-xs font-semibold uppercase transition-colors ${
                    lang === code
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
              aria-label={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            {!user && (
              <>
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                  >
                    <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>{t('auth.createAccount')}</span>
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t('auth.loginBtn')}</span>
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileOpen((prev) => !prev)}
                  className="sm:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Toggle menu"
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            )}

            {user && (
              <>
                {/* Desktop User Pill & Account Dropdown */}
                <div className="relative hidden sm:block" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-expanded={userMenuOpen}
                    aria-haspopup="menu"
                    className="inline-flex items-center gap-2 ps-1.5 pe-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-600 bg-white dark:bg-slate-900 transition-colors"
                  >
                    <UserAvatar fullName={user.full_name} avatarUrl={user.avatar_url} size="xs" />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[110px] truncate">
                      {user.full_name}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                        userMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {userMenuOpen && (
                    <div
                      role="menu"
                      className="absolute end-0 mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50"
                    >
                      {/* Quick Identity & Points Summary */}
                      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-start gap-3">
                        <UserAvatar
                          fullName={user.full_name}
                          avatarUrl={user.avatar_url}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {user.full_name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {user.email}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                              {user.role === 'ENSEIGNANT' ? t('nav.teacher') : t('nav.student')}
                            </span>
                            {user.role === 'ETUDIANT' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 tabular-nums">
                                <Flame className="w-3 h-3" />
                                {Number(user.total_points || 0).toFixed(2)} pts
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Account Actions: ONLY My Profile (Edit) + Log out */}
                      <div className="py-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleOpenEdit}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                        >
                          <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          {t('nav.profile')}
                        </button>
                      </div>

                      <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          {t('nav.logout')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setMobileOpen((prev) => !prev)}
                  className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Toggle menu"
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Navigation Drawer (Guest) */}
        {!user && mobileOpen && (
          <div className="sm:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Home className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              {t('nav.home')}
            </Link>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <LogIn className="w-4 h-4" />
                {t('auth.loginBtn')}
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors"
              >
                <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                {t('auth.createAccount')}
              </Link>
            </div>
          </div>
        )}

        {/* Mobile Navigation Drawer */}
        {user && mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1.5">
            {user.role === 'ENSEIGNANT' ? (
              <>
                <NavLink
                  to="/teacher"
                  end
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  {t('nav.dashboard')}
                </NavLink>
                <NavLink
                  to="/teacher/question-bank"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <Database className="w-4 h-4" />
                  {t('nav.questionBank')}
                </NavLink>
                <NavLink
                  to="/teacher/profile"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <User className="w-4 h-4" />
                  {t('nav.profile')}
                </NavLink>
                <NavLink
                  to="/leaderboard"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <Trophy className="w-4 h-4" />
                  {t('nav.leaderboard')}
                </NavLink>
              </>
            ) : (
              <>
                <NavLink
                  to="/student"
                  end
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  {t('nav.dashboard')}
                </NavLink>
                <NavLink
                  to="/student/profile"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <User className="w-4 h-4" />
                  {t('nav.profile')}
                </NavLink>
                <NavLink
                  to="/leaderboard"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <Trophy className="w-4 h-4" />
                  {t('nav.leaderboard')}
                </NavLink>
              </>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleOpenEdit}
                className="flex items-center gap-2 min-w-0 px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <UserAvatar fullName={user.full_name} avatarUrl={user.avatar_url} size="xs" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {user.full_name}
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <LogOut className="w-4 h-4" />
                {t('nav.logout')}
              </button>
            </div>
          </div>
        )}
      </header>

      {showEditProfile && user && (
        <EditProfileModal user={user} onClose={() => setShowEditProfile(false)} />
      )}
    </>
  );
}
