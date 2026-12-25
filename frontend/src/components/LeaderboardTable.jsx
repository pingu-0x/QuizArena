import { Medal, Trophy } from 'lucide-react';
import { useTranslation } from '../store/i18nStore';

export function LeaderboardTable({ entries, currentUserId = null }) {
  const { t, locale } = useTranslation();

  if (!entries || entries.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
        <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {t('leaderboard.emptyTitle')}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {t('leaderboard.emptySubtitle')}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-start text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 text-start w-20">{t('leaderboard.rank')}</th>
              <th className="px-4 py-3 text-start">{t('leaderboard.student')}</th>
              <th className="px-4 py-3 text-end">{t('leaderboard.score')}</th>
              <th className="px-4 py-3 text-end">{t('leaderboard.submittedAt')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry) => {
              const isMe = currentUserId && entry.student_id === currentUserId;
              return (
                <tr
                  key={entry.attempt_id}
                  className={
                    isMe
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/40 font-medium'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors'
                  }
                >
                  <td className="px-4 py-3 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                      {entry.rank <= 3 && (
                        <Medal
                          className={`w-4 h-4 ${
                            entry.rank === 1
                              ? 'text-amber-500'
                              : entry.rank === 2
                                ? 'text-slate-400'
                                : 'text-amber-700'
                          }`}
                        />
                      )}
                      #{entry.rank}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-900 dark:text-slate-100">
                    {entry.student_name}
                    {isMe && (
                      <span className="ms-2 text-xs px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                        {t('leaderboard.you')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
                    {Number(entry.score).toFixed(2)} pts
                  </td>
                  <td className="px-4 py-3 text-end text-slate-500 dark:text-slate-400 tabular-nums">
                    {new Date(entry.submitted_at).toLocaleString(locale)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
