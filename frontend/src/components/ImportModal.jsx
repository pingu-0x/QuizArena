import { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileUp, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { quizzesApi } from '../api/quizzes';
import { extractErrorMessage } from '../api/client';
import { useTranslation } from '../store/i18nStore';

const SAMPLE_DIRTY_CSV = [
  'text,choice_a,choice_b,choice_c,choice_d,correct_index,difficulty,points,category',
  '  Quel protocole securise HTTP ? , HTTPS , FTP , SMTP , Telnet , 0 , facile , 2.0 , CYBERSECURITE ',
  'Ligne avec choix dupliques,A,a,B,C,0,MOYEN,2,INFORMATIQUE',
  'Index hors limites,Oui,Non,Peut-etre,Jamais,9,DIFFICILE,2,MATHEMATIQUES',
  'Quel SGBD utilise Supabase ?,PostgreSQL,MongoDB,Redis,Oracle,0,moyen,2.5,BASES_DE_DONNEES',
].join('\n');

export function ImportModal({ quizId, onClose, onImported }) {
  const { t } = useTranslation();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_DIRTY_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'exemple_import_sale.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError(t('import.selectFile'));
      return;
    }
    setError('');
    setUploading(true);
    try {
      const data = await quizzesApi.importFile(quizId, file);
      setReport(data);
      if (data.accepted_count > 0) {
        toast.success(t('import.successToast', { count: data.accepted_count }));
        if (onImported) onImported();
      }
    } catch (err) {
      const msg = extractErrorMessage(err, t('app.errorUnexpected'));
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-3xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {t('import.title')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('import.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <form onSubmit={handleUpload} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-5 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1">
                    {t('import.selectFile')}
                  </label>
                  <input
                    type="file"
                    accept=".csv,.json"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-slate-600 dark:text-slate-300 file:me-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 dark:file:bg-indigo-950 file:text-indigo-700 dark:file:text-indigo-300 hover:file:bg-indigo-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleDownloadSample}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 px-3 py-2 rounded-lg shrink-0 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('import.downloadSample')}
                </button>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {t('import.expectedColumns')}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploading || !file}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('import.analyzing')}
                  </>
                ) : (
                  <>
                    <FileUp className="w-4 h-4" />
                    {t('import.launch')}
                  </>
                )}
              </button>
            </div>
          </form>

          {report && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                {t('import.reportTitle')} — {report.filename}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('import.totalRows')}
                  </p>
                  <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {report.total_rows}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-center">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    {t('import.accepted')}
                  </p>
                  <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {report.accepted_count}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-center">
                  <p className="text-xs text-rose-700 dark:text-rose-400">
                    {t('import.rejected')}
                  </p>
                  <p className="text-xl font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                    {report.rejected_count}
                  </p>
                </div>
              </div>

              {report.rejected_rows.length > 0 ? (
                <div className="border border-rose-200 dark:border-rose-900 rounded-xl overflow-hidden">
                  <div className="bg-rose-50 dark:bg-rose-950/50 px-4 py-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
                    {t('import.rejectedDetails', { count: report.rejected_rows.length })}
                  </div>
                  <div className="overflow-x-auto max-h-60">
                    <table className="min-w-full divide-y divide-rose-100 dark:divide-slate-800 text-xs">
                      <thead className="bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 text-start">
                        <tr>
                          <th className="px-3 py-2 text-start w-16">{t('import.line')}</th>
                          <th className="px-3 py-2 text-start">{t('import.rawContent')}</th>
                          <th className="px-3 py-2 text-start">{t('import.reason')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                        {report.rejected_rows.map((row, idx) => (
                          <tr key={`${row.line_number}-${idx}`}>
                            <td className="px-3 py-2 font-mono font-semibold text-slate-700 dark:text-slate-300">
                              L{row.line_number}
                            </td>
                            <td className="px-3 py-2 text-slate-600 dark:text-slate-400 max-w-xs truncate font-mono">
                              {row.raw_content}
                            </td>
                            <td className="px-3 py-2 text-rose-700 dark:text-rose-400 font-medium">
                              {row.error_reason}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3">
                  {t('import.allValid')}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
