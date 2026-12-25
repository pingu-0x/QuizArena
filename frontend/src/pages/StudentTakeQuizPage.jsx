import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, Clock, Loader2, Send, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { attemptsApi } from '../api/attempts';
import { extractErrorMessage } from '../api/client';
import { translate, useTranslation } from '../store/i18nStore';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { NavigationHeader } from '../components/NavigationHeader';
import { CategoryBadge } from '../components/CategoryBadge';

function formatCountdown(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function StudentTakeQuizPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [session, setSession] = useState(null);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [rejectedMessage, setRejectedMessage] = useState('');

  const clockOffsetMsRef = useRef(0);

  useEffect(() => {
    let active = true;
    const startQuiz = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await attemptsApi.start(quizId);
        if (!active) return;
        const serverNowMs = new Date(data.server_now).getTime();
        clockOffsetMsRef.current = serverNowMs - Date.now();
        setSession(data);
        const deadlineMs = new Date(data.deadline_at).getTime();
        setRemainingSeconds(Math.max(0, Math.floor((deadlineMs - serverNowMs) / 1000)));
      } catch (err) {
        if (active) {
          setError(extractErrorMessage(err, translate('app.errorUnexpected')));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    startQuiz();
    return () => {
      active = false;
    };
  }, [quizId]);

  useEffect(() => {
    if (!session) return;
    const deadlineMs = new Date(session.deadline_at).getTime();
    const timer = window.setInterval(() => {
      const estimatedServerNow = Date.now() + clockOffsetMsRef.current;
      const diffSec = Math.floor((deadlineMs - estimatedServerNow) / 1000);
      setRemainingSeconds(Math.max(0, diffSec));
    }, 500);
    return () => window.clearInterval(timer);
  }, [session]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => v !== null && v !== undefined).length,
    [answers]
  );

  const handleSelect = (questionId, choiceIndex) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: prev[questionId] === choiceIndex ? null : choiceIndex,
    }));
  };

  const handleSubmit = async () => {
    if (!session || submitting) return;
    const totalQuestions = session.questions.length;
    if (answeredCount < totalQuestions && remainingSeconds > 0) {
      const proceed = window.confirm(
        t('takeQuiz.confirmIncomplete', { answered: answeredCount, total: totalQuestions })
      );
      if (!proceed) return;
    }

    setError('');
    setSubmitting(true);
    try {
      const payload = session.questions.map((q) => ({
        question_id: q.id,
        selected_index: answers[q.id] ?? null,
      }));
      await attemptsApi.submit(session.attempt_id, payload);
      navigate(`/student/attempts/${session.attempt_id}/result`, { replace: true });
    } catch (err) {
      const code = err?.response?.data?.code;
      if (code === 'TIME_EXCEEDED') {
        setRejectedMessage(t('takeQuiz.rejectedDesc'));
        toast.error(t('takeQuiz.rejectedTitle'));
      } else {
        const msg = extractErrorMessage(err, t('app.errorUnexpected'));
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-10">
        <LoadingSpinner label={t('takeQuiz.loading')} />
      </main>
    );
  }

  if (rejectedMessage) {
    return (
      <main className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-2xl p-8 text-center shadow-sm">
          <div className="mx-auto w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {t('takeQuiz.rejectedTitle')}
          </h1>
          <p className="mt-2 text-sm text-rose-700 dark:text-rose-300">{rejectedMessage}</p>
          <Link
            to="/student"
            className="mt-6 inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            {t('takeQuiz.backToDashboard')}
          </Link>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="max-w-xl mx-auto px-4 py-14">
        <NavigationHeader backTo="/student" />
        <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-2xl p-8 text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-3" />
          <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
        </div>
      </main>
    );
  }

  const totalCount = session.questions.length;
  const progressPct = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;
  const isUrgent = remainingSeconds !== null && remainingSeconds <= 30;
  const isWarning = remainingSeconds !== null && remainingSeconds > 30 && remainingSeconds <= 60;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NavigationHeader
        backTo="/student"
        onBeforeBack={() => window.confirm(t('student.leaveConfirm'))}
        breadcrumbs={[
          { label: t('nav.dashboard'), to: '/student' },
          { label: session.quiz_title },
        ]}
      />

      {/* Sticky Chrono + Progress Header */}
      <div className="sticky top-16 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={session.quiz_category} size="xs" />
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                {session.quiz_title}
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('takeQuiz.answered', { answered: answeredCount, total: totalCount })} ·{' '}
              {t('teacher.gradingRule', {
                correct: Number(session.correct_points),
                wrong: Number(session.wrong_points),
              })}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-base font-bold tabular-nums border ${
                isUrgent
                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 animate-pulse'
                  : isWarning
                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                    : 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatCountdown(remainingSeconds ?? 0)}
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {t('takeQuiz.submit')}
            </button>
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>{t('takeQuiz.progress')}</span>
            <span className="tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {remainingSeconds === 0 && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-300 font-medium">
          {t('takeQuiz.timeUpBanner')}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Drawn Questions (strictly zero answer keys) */}
      <div className="space-y-4">
        {session.questions.map((q, index) => {
          const selected = answers[q.id];
          return (
            <div
              key={q.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {t('takeQuiz.questionIndex', { current: index + 1, total: totalCount })}
                </span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {t(`difficulty.${q.difficulty}`)}
                </span>
              </div>

              <p className="text-base font-semibold text-slate-900 dark:text-white mb-4">
                {q.text}
              </p>

              <div className="space-y-2.5">
                {q.choices.map((choice, cIdx) => {
                  const isSelected = selected === cIdx;
                  return (
                    <button
                      key={cIdx}
                      type="button"
                      onClick={() => handleSelect(q.id, cIdx)}
                      className={`w-full text-start px-4 py-3 rounded-xl border text-sm transition-all flex items-center gap-3 ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-950 dark:text-indigo-100 font-medium ring-1 ring-indigo-600'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {String.fromCharCode(65 + cIdx)}
                      </span>
                      <span>{choice}</span>
                    </button>
                  );
                })}
              </div>

              {selected !== null && selected !== undefined && (
                <button
                  type="button"
                  onClick={() => handleSelect(q.id, selected)}
                  className="mt-3 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 underline"
                >
                  {t('takeQuiz.clearAnswer')}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 shadow-sm"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {submitting ? t('takeQuiz.submitting') : t('takeQuiz.submitFull')}
        </button>
      </div>
    </main>
  );
}
