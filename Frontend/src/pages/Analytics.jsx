import { useEffect, useState, useRef } from 'react';
import { 
  BarChart, Bar, Area, AreaChart, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import { 
  TrendingUp, TrendingDown, Calendar, X, Target, Award, 
  BarChart3, CheckCircle2, CalendarRange, Activity, 
  ArrowRight, Check, AlertCircle, Flame, ShieldCheck, ShieldAlert,
  Printer, Sparkles
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { attendanceAPI, timetableAPI } from '../api';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';

const Analytics = () => {
  const { stats, attendance, timetable, fetchStats, fetchAttendance, fetchTimetable } = useData();
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [detailedStats, setDetailedStats] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [semesterStats, setSemesterStats] = useState(null);
  const [loadingSemester, setLoadingSemester] = useState(false);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [showSemesterAnalysis, setShowSemesterAnalysis] = useState(false);
  const [savingDates, setSavingDates] = useState(false);
  const modalRef = useRef(null);

  useEffect(() => {
    fetchStats();
    fetchAttendance();
    
    if (timetable?.semesterStartDate && timetable?.semesterEndDate) {
      const startDate = new Date(timetable.semesterStartDate).toISOString().split('T')[0];
      const endDate = new Date(timetable.semesterEndDate).toISOString().split('T')[0];
      setDateRange({ startDate, endDate });
      loadSemesterStats({ startDate, endDate });
    } else {
      loadSemesterStats();
    }
  }, [timetable]);

  const loadSemesterStats = async (customRange = null) => {
    setLoadingSemester(true);
    try {
      const params = customRange || dateRange;
      const response = await attendanceAPI.getSemesterStats(
        params.startDate && params.endDate ? params : {}
      );
      if (response.data.success && response.data.stats) {
        setSemesterStats(response.data.stats);
      } else {
        setSemesterStats(null);
      }
    } catch (error) {
      setSemesterStats(null);
    } finally {
      setLoadingSemester(false);
    }
  };

  const handleDateRangeChange = (field, value) => {
    setDateRange(prev => ({ ...prev, [field]: value }));
  };

  const applySemesterFilter = () => {
    if (dateRange.startDate && dateRange.endDate) {
      loadSemesterStats(dateRange);
    }
  };

  const saveSemesterDates = async () => {
    if (!timetable?._id || !dateRange.startDate || !dateRange.endDate) {
      alert('Please select both start and end dates');
      return;
    }

    setSavingDates(true);
    try {
      await timetableAPI.update(timetable._id, {
        semesterStartDate: new Date(dateRange.startDate),
        semesterEndDate: new Date(dateRange.endDate)
      });
      await fetchTimetable();
      loadSemesterStats(dateRange);
    } catch (error) {
      alert('Failed to save semester dates');
    } finally {
      setSavingDates(false);
    }
  };

  const fetchDetailedStats = async (subject) => {
    setLoadingDetails(true);
    try {
      const response = await attendanceAPI.getDetailedStats(subject);
      setDetailedStats(response.data.data);
      setSelectedSubject(subject);
    } catch (error) {
      console.error('Failed to fetch detailed stats:', error);
    } finally {
      setLoadingDetails(false);
    }
  };

  const closeModal = () => {
    setSelectedSubject(null);
    setDetailedStats(null);
  };

  // Chart data
  const subjectData = stats?.subjects?.map(s => ({
    name: s.subject,
    attendance: parseFloat(s.percentage),
    present: s.present,
    absent: s.absent
  })) || [];

  const trendData = attendance?.slice(0, 30).reverse().map(record => {
    const totalPresent = record.records.filter(r => r.status === 'present').length;
    const totalClasses = record.records.filter(r => r.status !== 'cancelled' && r.status !== 'holiday').length;
    return {
      date: new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      percentage: totalClasses > 0 ? parseFloat(((totalPresent / totalClasses) * 100).toFixed(1)) : 0
    };
  }) || [];

  const overallPercentage = parseFloat(stats?.overall?.percentage || 0);
  const isGood = overallPercentage >= 75;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-16">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Analytics & Insights
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Visual performance metrics, attendance trends, and target tracking
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold shadow-xs"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print Report</span>
            </button>

            <button
              onClick={() => setShowSemesterAnalysis(!showSemesterAnalysis)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold shadow-xs"
            >
              <CalendarRange className="w-4 h-4 text-indigo-600" />
              <span>{showSemesterAnalysis ? 'Close Filter' : 'Date Range Filter'}</span>
            </button>
          </div>
        </div>

        {/* Semester Analysis Bar (collapsible) */}
        {showSemesterAnalysis && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-8 shadow-xs animate-fade-in">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center">
              <Calendar className="w-4 h-4 mr-2 text-indigo-600" />
              Filter Analytics by Semester Window
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Semester Start Date
                </label>
                <input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => handleDateRangeChange('startDate', e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Semester End Date
                </label>
                <input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => handleDateRangeChange('endDate', e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex space-x-2">
                <Button onClick={applySemesterFilter} variant="outline" size="sm" className="flex-1">
                  Apply Filter
                </Button>
                <Button onClick={saveSemesterDates} disabled={savingDates} variant="primary" size="sm" className="flex-1">
                  {savingDates ? 'Saving...' : 'Save to Timetable'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Top 3 High Level KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <Card>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Overall Standing
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <div className="text-4xl font-extrabold text-slate-900 tracking-tight">
                {stats?.overall?.percentage || 0}%
              </div>
              <div className={`p-2 rounded-xl border ${isGood ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-rose-50 border-rose-200 text-rose-600'}`}>
                {isGood ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                {stats?.overall?.present || 0} of {stats?.overall?.total || 0} classes
              </span>
              <span className={`font-semibold px-2 py-0.5 rounded-md border ${isGood ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                {isGood ? 'Above 75%' : 'Below 75%'}
              </span>
            </div>
          </Card>

          <Card>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Safe Skip Allowance
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <div className="text-4xl font-extrabold text-indigo-600 tracking-tight">
                {stats?.overall?.classesCanSkip || 0}
              </div>
              <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 text-xs text-slate-500">
              Classes you can safely miss while keeping attendance &ge; 75%
            </div>
          </Card>

          <Card>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Enrolled Courses
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <div className="text-4xl font-extrabold text-violet-600 tracking-tight">
                {stats?.subjects?.length || 0}
              </div>
              <div className="p-2 rounded-xl bg-violet-50 border border-violet-100 text-violet-600">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 text-xs text-slate-500">
              Courses actively being monitored in your curriculum
            </div>
          </Card>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Trend Area Chart */}
          <Card title="Attendance Over Time" subtitle="Percentage trends across logged sessions">
            {trendData.length > 0 ? (
              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                        fontSize: '12px',
                        color: '#0f172a'
                      }}
                      formatter={(val) => [`${val}%`, 'Attendance']}
                    />
                    <Area type="monotone" dataKey="percentage" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorTrend)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                No attendance trend records found yet.
              </div>
            )}
          </Card>

          {/* Subject Comparison Bar Chart */}
          <Card title="Subject Comparison" subtitle="Percentage breakdown per course">
            {subjectData.length > 0 ? (
              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#94a3b8" 
                      tick={{ fill: '#64748b', fontSize: 11 }} 
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                    />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                        fontSize: '12px',
                        color: '#0f172a'
                      }}
                      formatter={(val) => [`${val}%`, 'Percentage']}
                    />
                    <Bar dataKey="attendance" radius={[6, 6, 0, 0]}>
                      {subjectData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.attendance >= 75 ? '#10b981' : entry.attendance >= 60 ? '#f59e0b' : '#ef4444'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                No subject statistics available.
              </div>
            )}
          </Card>
        </div>

        {/* Subject Breakdown Table */}
        <Card title="Course Health & Deep Dive" subtitle="Click on Inspect to open detailed target calculator and safe skip simulator">
          {stats?.subjects && stats.subjects.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Attended</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Rate</th>
                    <th className="py-3 px-4">Safe Skips / Needed</th>
                    <th className="py-3 px-4 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.subjects.map((s) => {
                    const pct = parseFloat(s.percentage);
                    const healthy = pct >= 75;
                    const warning = pct >= 60 && pct < 75;

                    return (
                      <tr key={s.subject} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {s.subject}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {s.present}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {s.total}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-2">
                            <span className="font-extrabold text-slate-900 w-12">{s.percentage}%</span>
                            <div className="w-24 bg-slate-200 rounded-full h-2 overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${healthy ? 'bg-emerald-500' : warning ? 'bg-amber-500' : 'bg-rose-500'}`}
                                style={{ width: `${Math.min(100, pct)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {healthy ? (
                            <span className="inline-flex text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Can miss {s.classesCanSkip || 0} class{s.classesCanSkip !== 1 ? 'es' : ''}
                            </span>
                          ) : (
                            <span className="inline-flex text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                              Need {s.classesNeeded || 0} class{s.classesNeeded !== 1 ? 'es' : ''}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => fetchDetailedStats(s.subject)}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 rounded-lg text-xs font-bold transition-colors shadow-2xs"
                          >
                            <span>Inspect</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              No subject data to display.
            </div>
          )}
        </Card>

        {/* Detailed Subject Modal */}
        {selectedSubject && detailedStats && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div 
              ref={modalRef}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 sm:p-7 max-h-[90vh] overflow-y-auto animate-scale-in"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900">
                    {detailedStats.subject}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Target analysis, streak tracking &amp; skip simulator
                  </p>
                </div>
                <button
                  onClick={closeModal}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Streaks Banner */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Flame className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Current Streak</span>
                    <div className="text-lg font-black text-amber-950">{detailedStats.overview?.currentStreak || 0} classes</div>
                  </div>
                </div>

                <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800">Best Streak</span>
                    <div className="text-lg font-black text-indigo-950">{detailedStats.overview?.longestStreak || 0} classes</div>
                  </div>
                </div>
              </div>

              {/* Target Simulation Grid */}
              <div className="mb-6">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-3">
                  Attendance Target Simulator
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <TargetCard 
                    label="For 75%" 
                    needed={detailedStats.targets?.for75} 
                    canSkip={detailedStats.canSkip?.for75} 
                  />
                  <TargetCard 
                    label="For 80%" 
                    needed={detailedStats.targets?.for80} 
                    canSkip={detailedStats.canSkip?.for80} 
                  />
                  <TargetCard 
                    label="For 85%" 
                    needed={detailedStats.targets?.for85} 
                    canSkip={detailedStats.canSkip?.for85} 
                  />
                  <TargetCard 
                    label="For 90%" 
                    needed={detailedStats.targets?.for90} 
                    canSkip={detailedStats.canSkip?.for90} 
                  />
                </div>
              </div>

              {/* Weekly Pattern */}
              {detailedStats.weeklyPattern && detailedStats.weeklyPattern.length > 0 && (
                <div className="mb-6">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-3">
                    Attendance by Day of the Week
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {detailedStats.weeklyPattern
                      .filter(d => d.total > 0)
                      .map(d => (
                        <div key={d.day} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                          <div className="text-xs font-bold text-slate-700">{d.day}</div>
                          <div className="text-lg font-black text-slate-900 mt-1">{d.percentage}%</div>
                          <div className="text-[11px] text-slate-500">{d.present} / {d.total} attended</div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Recent History Table */}
              {detailedStats.recentRecords && detailedStats.recentRecords.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                    Recent Sessions History
                  </span>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                    {detailedStats.recentRecords.map((r, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-white hover:bg-slate-50">
                        <div>
                          <span className="font-semibold text-slate-800">
                            {new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                          <span className="text-slate-400 ml-2">{r.period}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md font-bold uppercase text-[10px] ${
                          r.status === 'present' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : r.status === 'cancelled'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
                <Button onClick={closeModal} variant="secondary" size="sm">
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const TargetCard = ({ label, needed, canSkip }) => {
  const isReached = needed === 0;
  return (
    <div className={`p-3 rounded-xl border ${isReached ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
      <span className="text-[11px] font-bold text-slate-500 block">{label}</span>
      <div className={`text-base font-extrabold mt-1 ${isReached ? 'text-emerald-700' : 'text-slate-900'}`}>
        {isReached ? (canSkip > 0 ? `+${canSkip} skips` : '✓ At Goal') : `+${needed} classes`}
      </div>
      <span className="text-[10px] text-slate-400 block mt-0.5">
        {isReached ? (canSkip > 0 ? 'safe to bunk' : 'goal achieved') : 'need to attend'}
      </span>
    </div>
  );
};

export default Analytics;