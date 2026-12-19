import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Share2, Download, Eye, Clock, User, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { timetableAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';

const ShareImport = () => {
  const { shareId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [sharedData, setSharedData] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadSharedTimetable();
  }, [shareId, user]);

  const loadSharedTimetable = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await timetableAPI.getSharedTimetable(shareId);
      setSharedData(response.data.sharedTimetable);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shared timetable. The link may be invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!window.confirm('This will replace your current timetable. Do you want to continue?')) {
      return;
    }

    setImporting(true);
    setError('');
    
    try {
      await timetableAPI.importSharedTimetable(shareId);
      setSuccess('Timetable imported successfully! Redirecting to your timetable...');
      setTimeout(() => {
        navigate('/timetable');
      }, 1600);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to import timetable');
    } finally {
      setImporting(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
          <div className="text-center p-8 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <svg className="animate-spin h-10 w-10 text-blue-600 mx-auto mb-3" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-sm font-semibold text-slate-700">Loading shared timetable...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error && !sharedData) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="max-w-md mx-auto px-4 py-20">
          <Card className="text-center p-8">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-200/80">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Timetable Not Found</h2>
            <p className="text-sm text-slate-600 mb-6">{error}</p>
            <Button onClick={() => navigate('/dashboard')} className="w-full">
              Back to Dashboard
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Link */}
        <button
          onClick={() => navigate('/timetable')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Timetable
        </button>

        {/* Hero header */}
        <div className="mb-8 text-center sm:text-left sm:flex sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/60 text-blue-700 text-xs font-semibold mb-3">
              <Share2 className="w-3.5 h-3.5" /> Shared Schedule
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {sharedData?.timetableData?.name || 'Shared Timetable'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Preview this class schedule and import it directly into your account.
            </p>
          </div>

          {!sharedData?.isOwner && sharedData?.permissions === 'import' && (
            <div className="mt-4 sm:mt-0 flex-shrink-0">
              <Button
                variant="primary"
                onClick={handleImport}
                disabled={importing || sharedData?.alreadyImported}
                className="gap-2 px-6 py-2.5 shadow-sm"
              >
                {importing ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Importing...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" /> Import to My Account
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Alerts */}
        {success && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span className="font-semibold">{success}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {sharedData && (
          <div className="space-y-6">
            {/* Meta Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  <User className="w-4 h-4 text-blue-600" /> Shared By
                </div>
                <p className="text-base font-bold text-slate-900">{sharedData.owner.username}</p>
                <p className="text-xs text-slate-500 mt-0.5">{sharedData.owner.email}</p>
                {sharedData.isOwner && (
                  <span className="inline-block mt-3 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200/60">
                    Your Timetable
                  </span>
                )}
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  <Clock className="w-4 h-4 text-slate-500" /> Share Details
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Total Views</span>
                    <span className="text-sm font-bold text-slate-800">{sharedData.viewCount || 0}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Imports</span>
                    <span className="text-sm font-bold text-slate-800">{sharedData.importCount || 0}</span>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-slate-500">Expires:</span>
                    <span className="font-semibold text-slate-700">{formatDate(sharedData.expiresAt)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Timetable Details */}
            <Card title="Timetable Summary">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 font-medium block">Semester</span>
                  <span className="text-sm font-bold text-slate-900">{sharedData.timetableData.semester || '—'}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 font-medium block">Academic Year</span>
                  <span className="text-sm font-bold text-slate-900">{sharedData.timetableData.academicYear || '—'}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 font-medium block">Subjects</span>
                  <span className="text-sm font-bold text-slate-900">{sharedData.timetableData.subjects?.length || 0}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 font-medium block">Weekly Days</span>
                  <span className="text-sm font-bold text-slate-900">{sharedData.timetableData.schedule?.length || 0}</span>
                </div>
              </div>

              {/* Subjects List */}
              {sharedData.timetableData.subjects?.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Enrolled Subjects</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {sharedData.timetableData.subjects.map((sub, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{sub.name}</p>
                          {sub.teacher && <p className="text-xs text-slate-500">{sub.teacher}</p>}
                        </div>
                        {sub.code && (
                          <span className="text-xs font-mono font-bold px-2 py-0.5 bg-white border border-slate-200 text-slate-700 rounded">
                            {sub.code}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Weekly Schedule */}
              {sharedData.timetableData.schedule?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Schedule by Day</h4>
                  <div className="space-y-3">
                    {sharedData.timetableData.schedule.map((dayPlan, idx) => (
                      <div key={idx} className="border border-slate-200/80 rounded-xl overflow-hidden bg-white">
                        <div className="bg-slate-100/70 px-4 py-2 flex items-center justify-between border-b border-slate-200/70">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">{dayPlan.day}</span>
                          <span className="text-xs text-slate-500 font-medium">{dayPlan.periods?.length || 0} classes</span>
                        </div>
                        <div className="p-3 divide-y divide-slate-100">
                          {dayPlan.periods?.length > 0 ? (
                            dayPlan.periods.map((p, pIdx) => (
                              <div key={pIdx} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                                <div>
                                  <p className="text-sm font-semibold text-slate-900">{p.subject}</p>
                                  {p.teacher && <p className="text-xs text-slate-500">{p.teacher}</p>}
                                </div>
                                <div className="text-right">
                                  <span className="text-xs font-mono font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                                    {p.startTime} – {p.endTime}
                                  </span>
                                  {p.room && <p className="text-[11px] text-slate-500 mt-0.5">Room: {p.room}</p>}
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-slate-400 italic py-2">No scheduled classes</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Import Bottom Button */}
              {!sharedData.isOwner && sharedData.permissions === 'import' && (
                <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <p className="text-xs text-slate-500 text-center sm:text-left">
                    Importing this timetable will replace your active timetable.
                  </p>
                  <Button
                    variant="primary"
                    onClick={handleImport}
                    disabled={importing || sharedData.alreadyImported}
                    className="w-full sm:w-auto px-6 py-2.5 shadow-sm"
                  >
                    {importing ? 'Importing...' : 'Confirm & Import Timetable'}
                  </Button>
                </div>
              )}
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default ShareImport;