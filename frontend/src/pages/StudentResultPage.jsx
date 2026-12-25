import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  MinusCircle,
  Printer,
  ShieldAlert,
  Trophy,
  XCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { toast } from 'sonner';
import { attemptsApi } from '../api/attempts';
import { quizzesApi } from '../api/quizzes';
import { extractErrorMessage } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { translate, useTranslation } from '../store/i18nStore';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { NavigationHeader } from '../components/NavigationHeader';
import { LeaderboardTable } from '../components/LeaderboardTable';

export function StudentResultPage() {
  const { attemptId } = useParams();
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();

  const [result, setResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadResult = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await attemptsApi.get(attemptId);
        if (!active) return;
        setResult(data);

        if (data.status === 'CORRIGEE' && Number(data.max_possible_score) > 0) {
          const pct = (Number(data.score) / Number(data.max_possible_score)) * 100;
          if (pct >= 75) {
            toast.success(translate('result.greatScoreToast'));
            try {
              confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
            } catch {
              // ignore confetti errors in restricted environments
            }
          }
        }

        const lb = await quizzesApi.getLeaderboard(data.quiz_id);
        if (active) setLeaderboard(lb);
      } catch (err) {
        if (active) {
          setError(extractErrorMessage(err, translate('app.errorUnexpected')));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadResult();
    return () => {
      active = false;
    };
  }, [attemptId]);

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-10">
        <LoadingSpinner />
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="max-w-xl mx-auto px-4 py-14 text-center">
        <NavigationHeader backTo="/student" />
        <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-2xl p-8">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-3" />
          <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
        </div>
      </main>
    );
  }

  const pieData = [
    { name: t('result.correct'), value: result.correct_count, color: '#10b981' },
    { name: t('result.wrong'), value: result.wrong_count, color: '#f43f5e' },
    { name: t('result.unanswered'), value: result.unanswered_count, color: '#94a3b8' },
  ].filter((d) => d.value > 0);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <NavigationHeader
        backTo="/student"
        breadcrumbs={[
          { label: t('nav.dashboard'), to: '/student' },
          { label: result.quiz_title },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t('result.title', { quiz: result.quiz_title })}
        </h1>
        {result.status === 'CORRIGEE' && (
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Printer className="w-4 h-4" />
            {t('result.printSummary')}
          </button>
        )}
      </div>

      {result.status === 'REJETEE' ? (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-2xl p-6 flex items-start gap-4">
          <ShieldAlert className="w-7 h-7 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold text-rose-900 dark:text-rose-200">
              {t('result.rejectedTitle')}
            </h2>
            <p className="text-sm text-rose-700 dark:text-rose-300 mt-1">
              {t('result.rejectedReason', { reason: result.rejection_reason })}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-2xl p-5 shadow-sm">
              <p className="text-xs text-indigo-100">{t('result.finalScore')}</p>
              <p className="text-2xl font-bold mt-1 tabular-nums">
                {result.score !== null ? Number(result.score).toFixed(2) : '—'}
                <span className="text-sm font-normal text-indigo-200">
                  {' '}
                  / {Number(result.max_possible_score).toFixed(2)}
                </span>
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('result.rank')}</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {result.rank ? `#${result.rank}` : '—'}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  {' '}
                  / {result.total_participants}
                </span>
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-emerald-600 dark:text-emerald-400">{t('result.correct')}</p>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                {result.correct_count}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('result.wrong')} / {t('result.unanswered')}
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                <span className="text-rose-600 dark:text-rose-400">{result.wrong_count}</span>
                <span className="text-slate-300 dark:text-slate-600 mx-1">/</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {result.unanswered_count}
                </span>
              </p>
            </div>
          </div>

          {pieData.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t('result.distributionTitle')}
              </p>
              <div className="w-full h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={32}
                      outerRadius={54}
                      paddingAngle={3}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Breakdown strictly ONLY when CORRIGEE */}
      {result.status === 'CORRIGEE' && result.breakdown.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('result.breakdownTitle')}
          </h2>
          {result.breakdown.map((item, idx) => (
            <div
              key={item.question_id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {idx + 1}. {item.text}
                </p>
                <span
                  className={`shrink-0 inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums ${
                    item.is_correct === true
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : item.is_correct === false
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.is_correct === true ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : item.is_correct === false ? (
                    <XCircle className="w-3.5 h-3.5" />
                  ) : (
                    <MinusCircle className="w-3.5 h-3.5" />
                  )}
                  {Number(item.points_awarded) > 0 ? '+' : ''}
                  {Number(item.points_awarded).toFixed(2)} pts
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {item.choices.map((choice, cIdx) => {
                  const isCorrectChoice = cIdx === item.correct_index;
                  const isStudentChoice = cIdx === item.selected_index;
                  let style =
                    'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300';
                  if (isCorrectChoice) {
                    style =
                      'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-semibold';
                  } else if (isStudentChoice && !isCorrectChoice) {
                    style =
                      'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 font-semibold';
                  }
                  return (
                    <div key={cIdx} className={`px-3 py-2 rounded-lg border text-xs ${style}`}>
                      {choice}
                      {isStudentChoice && (
                        <span className="ms-2 opacity-75">{t('result.yourChoice')}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          {t('result.quizLeaderboard')}
        </h2>
        <LeaderboardTable entries={leaderboard} currentUserId={user?.id} />
      </section>
    </main>
  );
}
