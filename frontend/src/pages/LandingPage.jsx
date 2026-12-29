import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  GraduationCap,
  Languages,
  Lock,
  LogIn,
  Moon,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { useTranslation } from '../store/i18nStore';

const GITHUB_REPO_URL = 'https://github.com/pingu-0x/QuizArena';
const SWAGGER_DOCS_URL = 'https://quizarena-backend-5led.onrender.com/docs';

function formatDemoClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function LandingPage() {
  const { t } = useTranslation();
  const [demoSeconds, setDemoSeconds] = useState(287);

  // Subtle ticking clock in the hero preview card to illustrate server-synced chrono
  useEffect(() => {
    const id = setInterval(() => {
      setDemoSeconds((prev) => (prev <= 15 ? 300 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const features = [
    {
      key: 'chrono',
      icon: Timer,
      accent: 'from-indigo-500 to-violet-600',
      badgeBg: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
      featured: true,
    },
    {
      key: 'stratified',
      icon: Shuffle,
      accent: 'from-violet-500 to-fuchsia-600',
      badgeBg: 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300',
      featured: true,
    },
    {
      key: 'import',
      icon: FileSpreadsheet,
      accent: 'from-emerald-500 to-teal-600',
      badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    },
    {
      key: 'opentdb',
      icon: Globe,
      accent: 'from-sky-500 to-blue-600',
      badgeBg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
    },
    {
      key: 'leaderboard',
      icon: Trophy,
      accent: 'from-amber-500 to-orange-600',
      badgeBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
    },
    {
      key: 'analytics',
      icon: BarChart3,
      accent: 'from-cyan-500 to-indigo-600',
      badgeBg: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300',
    },
    {
      key: 'i18n',
      icon: Languages,
      accent: 'from-rose-500 to-pink-600',
      badgeBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
    },
    {
      key: 'theme',
      icon: Moon,
      accent: 'from-slate-600 to-indigo-700',
      badgeBg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    },
    {
      key: 'categories',
      icon: BookOpen,
      accent: 'from-teal-500 to-emerald-600',
      badgeBg: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300',
    },
    {
      key: 'avatars',
      icon: Camera,
      accent: 'from-fuchsia-500 to-violet-600',
      badgeBg: 'bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-700 dark:text-fuchsia-300',
    },
  ];

  const steps = [
    {
      number: '01',
      key: 'step1',
      icon: BookOpen,
      ring: 'ring-indigo-500/20 bg-indigo-600 text-white',
    },
    {
      number: '02',
      key: 'step2',
      icon: Clock,
      ring: 'ring-violet-500/20 bg-violet-600 text-white',
    },
    {
      number: '03',
      key: 'step3',
      icon: Trophy,
      ring: 'ring-emerald-500/20 bg-emerald-600 text-white',
    },
  ];

  const heroStats = [
    { value: '11', label: t('landing.stats.categories') },
    { value: '+2 / -0.5', label: t('landing.stats.scoring') },
    { value: 'FR · EN · AR', label: t('landing.stats.languages') },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* ==================== HERO SECTION ==================== */}
      <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 bg-dot-grid border-b border-slate-200/80 dark:border-slate-800/80">
        {/* Ambient animated gradient blobs (CSS only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -start-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full bg-indigo-500/20 dark:bg-indigo-500/15 blur-3xl animate-blob"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-24 -end-24 w-72 h-72 sm:w-[26rem] sm:h-[26rem] rounded-full bg-violet-500/20 dark:bg-violet-500/15 blur-3xl animate-blob-delayed"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 start-1/3 w-72 h-72 rounded-full bg-sky-400/15 dark:bg-sky-500/10 blur-3xl animate-blob"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left: Editorial Copy & CTAs */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-indigo-200/80 dark:border-indigo-800/80 shadow-sm text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{t('landing.hero.badge')}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.08]">
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 dark:from-indigo-400 dark:via-violet-400 dark:to-sky-400 bg-clip-text text-transparent">
                  {t('landing.hero.title')}
                </span>
              </h1>

              <p className="text-lg sm:text-xl font-medium text-slate-700 dark:text-slate-200 max-w-2xl leading-relaxed">
                {t('landing.hero.subtitle')}
              </p>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                {t('landing.hero.description')}
              </p>

              {/* Prominent Dual CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/login"
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold text-sm sm:text-base shadow-lg shadow-indigo-600/25 hover:shadow-xl hover:shadow-indigo-600/30 hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t('auth.loginBtn')}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                </Link>

                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-slate-800/80 font-semibold text-sm sm:text-base shadow-sm hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
                >
                  <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>{t('auth.createAccount')}</span>
                </Link>
              </div>

              {/* Compact Trust / Proof Metrics */}
              <div className="pt-4 grid grid-cols-3 gap-4 max-w-lg border-t border-slate-200/80 dark:border-slate-800/80">
                {heroStats.map((stat) => (
                  <div key={stat.label}>
                    <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {stat.value}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Live Anti-Cheat Server Chrono Arena Preview Card */}
            <div className="lg:col-span-5">
              <div className="relative animate-float-slow">
                <div
                  aria-hidden="true"
                  className="absolute -inset-1 rounded-3xl bg-gradient-to-tr from-indigo-600/30 via-violet-500/20 to-sky-500/30 blur-lg"
                />
                <div className="relative rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
                  {/* Top telemetry bar */}
                  <div className="px-5 py-3.5 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                      <span className="text-xs font-semibold tracking-wide uppercase text-slate-200 truncate">
                        {t('landing.preview.header')}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-mono font-bold tabular-nums shrink-0">
                      <Timer className="w-3.5 h-3.5 text-indigo-300" />
                      {formatDemoClock(demoSeconds)}
                    </span>
                  </div>

                  {/* Card body */}
                  <div className="p-5 sm:p-6 space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                          {t('categories.CYBERSECURITE')}
                        </span>
                        <h2 className="mt-2 font-bold text-slate-900 dark:text-white text-base">
                          {t('landing.preview.sampleQuizTitle')}
                        </h2>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                        {t('landing.preview.answerLocked')}
                      </span>
                    </div>

                    {/* Stratified mix visualization */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{t('landing.preview.stratifiedMix')}</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                          10 Q
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl p-2.5 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 text-center">
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            {t('difficulty.FACILE')}
                          </p>
                          <p className="text-sm font-bold text-emerald-900 dark:text-emerald-100 tabular-nums">
                            4 Q
                          </p>
                        </div>
                        <div className="rounded-xl p-2.5 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-center">
                          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            {t('difficulty.MOYEN')}
                          </p>
                          <p className="text-sm font-bold text-amber-900 dark:text-amber-100 tabular-nums">
                            4 Q
                          </p>
                        </div>
                        <div className="rounded-xl p-2.5 bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-800/60 text-center">
                          <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                            {t('difficulty.DIFFICILE')}
                          </p>
                          <p className="text-sm font-bold text-rose-900 dark:text-rose-100 tabular-nums">
                            2 Q
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Anti-cheat guarantees list */}
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 p-3.5 space-y-2.5">
                      {[
                        t('landing.preview.check1'),
                        t('landing.preview.check2'),
                        t('landing.preview.check3'),
                      ].map((item) => (
                        <div
                          key={item}
                          className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>

                    {/* Bottom scoring pill */}
                    <div className="flex items-center justify-between pt-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400">
                        <ShieldCheck className="w-4 h-4" />
                        {t('landing.preview.serverVerified')}
                      </span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        +2.0 / -0.5 / 0
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FEATURES BENTO GRID ==================== */}
      <section className="py-16 sm:py-24 bg-white dark:bg-slate-950 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
              {t('landing.features.eyebrow')}
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t('landing.features.title')}
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-base">
              {t('landing.features.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.key}
                  className={`group relative rounded-2xl p-6 bg-slate-50/70 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-white dark:hover:bg-slate-900 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 ${
                    feature.featured ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl bg-gradient-to-br ${feature.accent} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${feature.badgeBg}`}
                    >
                      {t(`landing.features.items.${feature.key}.tag`)}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {t(`landing.features.items.${feature.key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {t(`landing.features.items.${feature.key}.desc`)}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== HOW IT WORKS (3 STEPS) ==================== */}
      <section className="py-16 sm:py-24 bg-slate-50 dark:bg-slate-900/40 border-y border-slate-200/80 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-violet-50 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300">
              {t('landing.howItWorks.eyebrow')}
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t('landing.howItWorks.title')}
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-base">
              {t('landing.howItWorks.subtitle')}
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* Connector line on desktop */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-11 start-[16%] end-[16%] h-0.5 bg-gradient-to-r from-indigo-300 via-violet-300 to-emerald-300 dark:from-indigo-800 dark:via-violet-800 dark:to-emerald-800"
            />

            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.key}
                  className="relative rounded-2xl p-6 sm:p-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-12 h-12 rounded-2xl ring-8 ${step.ring} flex items-center justify-center shadow-sm`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-3xl font-black text-slate-200 dark:text-slate-800 tabular-nums select-none">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {t(`landing.howItWorks.${step.key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {t(`landing.howItWorks.${step.key}.desc`)}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA Banner */}
          <div className="mt-14 rounded-3xl p-8 sm:p-10 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {t('landing.cta.title')}
              </h3>
              <p className="text-indigo-100 text-sm sm:text-base">{t('landing.cta.subtitle')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-semibold text-sm shadow-sm transition-colors"
              >
                <LogIn className="w-4 h-4" />
                {t('auth.loginBtn')}
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-500/30 hover:bg-indigo-500/40 text-white border border-white/25 font-semibold text-sm transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                {t('auth.createAccount')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            {/* Brand & Academic Context */}
            <div className="md:col-span-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 dark:text-white text-lg block leading-tight">
                    {t('app.name')}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t('landing.hero.subtitle')}
                  </span>
                </div>
              </div>

              <div className="pt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
                <p className="flex items-start gap-2">
                  <GraduationCap className="w-4 h-4 mt-0.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>{t('landing.footer.academicContext')}</span>
                </p>
                <p className="flex items-start gap-2">
                  <Users className="w-4 h-4 mt-0.5 text-violet-600 dark:text-violet-400 shrink-0" />
                  <span>{t('landing.footer.team')}</span>
                </p>
              </div>
            </div>

            {/* Links */}
            <div className="md:col-span-6 flex flex-col sm:flex-row md:justify-end gap-4 sm:gap-6">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-600 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm font-semibold transition-colors"
              >
                <span>{t('landing.footer.github')}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <a
                href={SWAGGER_DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-600 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm font-semibold transition-colors"
              >
                <span>{t('landing.footer.swagger')}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <p>{t('landing.footer.copyright')}</p>
            <div className="flex items-center gap-4">
              <Link
                to="/login"
                className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
              >
                {t('auth.loginBtn')}
              </Link>
              <Link
                to="/register"
                className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
              >
                {t('auth.createAccount')}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
