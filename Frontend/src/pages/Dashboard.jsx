import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar, CheckSquare, BarChart3, TrendingUp, Plus, ArrowRight, 
  AlertTriangle, CheckCircle2, ShieldCheck, ShieldAlert, Clock, 
  MapPin, Check, X, Sparkles, User, ChevronRight 
} from 'lucide-react';
import { format } from 'date-fns';
import { useData } from '../context/DataContext';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';

const Dashboard = () => {
  const { timetable, stats, fetchTimetable, fetchStats, markAttendance } = useData();
  const [typeFilter, setTypeFilter] = useState('all'); // 'all', 'Lecture', 'Practical', 'Tutorial'
  const [todayAttendanceState, setTodayAttendanceState] = useState({});
  const [quickSaveLoading, setQuickSaveLoading] = useState(false);
  const [quickSaveSuccess, setQuickSaveSuccess] = useState('');

  useEffect(() => {
    fetchTimetable();
    fetchStats();
  }, []);

  const overallPct = parseFloat(stats?.overall?.percentage || 0);
  const isBelowTarget = overallPct < 75;
  const overallNeeded = stats?.overall?.classesNeeded || (overallPct < 75 && stats?.overall?.total > 0
    ? Math.max(0, Math.ceil((75 * stats.overall.total - 100 * stats.overall.present) / 25))
    : 0);
  const overallCanSkip = stats?.overall?.classesCanSkip || (overallPct >= 75 && stats?.overall?.total > 0
    ? Math.max(0, Math.floor((100 * stats.overall.present - 75 * stats.overall.total) / 75))
    : 0);

  const todayDayName = format(new Date(), 'EEEE');
  const todaySchedule = timetable?.schedule?.find(s => s.day === todayDayName);
  const todayPeriods = todaySchedule?.periods || [];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-16">
      <Navbar />
      
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Welcome / Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Dashboard
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                {format(new Date(), 'EEEE, MMMM d')}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Your overall attendance standing, safe skip allowance, and subject progress
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            <Link to="/attendance">
              <Button variant="primary" size="md" className="gap-2 shadow-sm">
                <CheckSquare className="w-4 h-4" />
                <span>Mark Attendance</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Primary Insight Banner */}
        {stats?.overall?.total > 0 && (
          <div className={`p-4.5 rounded-2xl border mb-8 flex items-center justify-between gap-4 shadow-xs transition-all ${
            isBelowTarget 
              ? 'bg-rose-50/70 border-rose-200 text-rose-900' 
              : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                isBelowTarget 
                  ? 'bg-rose-100 border-rose-200 text-rose-700' 
                  : 'bg-emerald-100 border-emerald-200 text-emerald-700'
              }`}>
                {isBelowTarget ? <ShieldAlert className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {isBelowTarget ? 'Attendance Alert: Below 75% Requirement' : 'Attendance Status: High Standing (≥75%)'}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isBelowTarget ? (
                    <>You must attend the next <strong>{overallNeeded}</strong> class{overallNeeded > 1 ? 'es' : ''} continuously without missing to hit the 75% threshold.</>
                  ) : overallCanSkip > 0 ? (
                    <>You have a buffer of <strong>{overallCanSkip}</strong> class{overallCanSkip > 1 ? 'es' : ''} you can safely miss while remaining above 75%.</>
                  ) : (
                    <>Your attendance is currently on the border. Attend your next classes to build a comfortable buffer.</>
                  )}
                </p>
              </div>
            </div>
            
            <Link to="/analytics" className="shrink-0 hidden sm:block">
              <span className={`text-xs font-bold px-3 py-1.5 rounded-xl border flex items-center gap-1 ${
                isBelowTarget ? 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50' : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
              }`}>
                <span>Simulate Targets</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </div>
        )}

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <StatCard
            icon={<CheckSquare className="w-5 h-5 text-indigo-600" />}
            iconBg="bg-indigo-50 border-indigo-100 text-indigo-600"
            title="Overall Attendance"
            value={stats?.overall?.percentage ? `${stats.overall.percentage}%` : '0.00%'}
            subtitle={`${stats?.overall?.present || 0} / ${stats?.overall?.total || 0} classes`}
            badge={
              isBelowTarget ? (
                <span className="inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                  <AlertTriangle className="w-3 h-3 mr-1" /> &lt;75%
                </span>
              ) : (
                <span className="inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> On Track
                </span>
              )
            }
          />

          <StatCard
            icon={<TrendingUp className="w-5 h-5 text-emerald-600" />}
            iconBg="bg-emerald-50 border-emerald-100 text-emerald-600"
            title="Classes Attended"
            value={stats?.overall?.present || 0}
            subtitle="Total present sessions"
          />

          <StatCard
            icon={<Calendar className="w-5 h-5 text-blue-600" />}
            iconBg="bg-blue-50 border-blue-100 text-blue-600"
            title="Classes Missed"
            value={stats?.overall?.absent || 0}
            subtitle="Total absent sessions"
          />

          <StatCard
            icon={<BarChart3 className="w-5 h-5 text-violet-600" />}
            iconBg="bg-violet-50 border-violet-100 text-violet-600"
            title="Safe Skip Buffer"
            value={overallCanSkip > 0 ? `${overallCanSkip}` : '0'}
            subtitle={overallCanSkip > 0 ? 'Classes you can skip' : overallNeeded > 0 ? `Need ${overallNeeded} classes` : '0 buffer'}
          />
        </div>

        {/* Today's Schedule Mini-Widget */}
        {todayPeriods.length > 0 && (
          <div className="mb-8 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  Today's Schedule ({todayDayName})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {todayPeriods.length} classes scheduled today
                </p>
              </div>

              <Link
                to="/attendance"
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                <span>Full Attendance Sheet</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {todayPeriods.map((period, idx) => {
                const subInfo = timetable?.subjects?.find(s => s.name === period.subject);
                const color = subInfo?.color || '#3B82F6';

                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <div className="truncate">
                        <p className="text-xs font-bold text-slate-900 truncate">{period.subject}</p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {period.startTime} – {period.endTime}
                          {period.room && <span className="ml-1 text-slate-400 font-mono">({period.room})</span>}
                        </p>
                      </div>
                    </div>

                    <Link
                      to="/attendance"
                      className="px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:text-indigo-600 bg-white border border-slate-200 rounded-lg shrink-0 shadow-2xs"
                    >
                      Mark
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Subject Breakdown Section */}
        <div className="mb-8">
          <Card
            title="Subject-wise Attendance"
            subtitle="Track progress, targets, and safe skips per course"
            action={
              stats?.subjects && stats.subjects.length > 0 && (
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                  <button
                    onClick={() => setTypeFilter('all')}
                    className={`px-3 py-1 rounded-lg font-bold transition-all ${
                      typeFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setTypeFilter('Lecture')}
                    className={`px-3 py-1 rounded-lg font-bold transition-all ${
                      typeFilter === 'Lecture' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Lectures
                  </button>
                  <button
                    onClick={() => setTypeFilter('Practical')}
                    className={`px-3 py-1 rounded-lg font-bold transition-all ${
                      typeFilter === 'Practical' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Labs
                  </button>
                </div>
              )
            }
          >
            {stats?.subjects && stats.subjects.length > 0 ? (
              <div className="space-y-4">
                {stats.subjects
                  .filter((subject) => {
                    if (typeFilter === 'all') return true;
                    const timetableSubject = timetable?.subjects?.find(
                      (s) => s.name === subject.subject
                    );
                    return timetableSubject?.type === typeFilter;
                  })
                  .map((subject) => (
                    <SubjectProgress key={subject.subject} data={subject} timetable={timetable} />
                  ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mx-auto mb-4">
                  <Calendar className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1">
                  No Subjects or Attendance Yet
                </h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto mb-6">
                  Set up your timetable to see your enrolled subjects, attendance rates, and targets.
                </p>
                <Link to="/timetable">
                  <Button variant="primary" size="md">
                    <Plus className="w-4 h-4 mr-2" />
                    Configure Timetable
                  </Button>
                </Link>
              </div>
            )}
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <QuickActionCard
            to="/attendance"
            icon={<CheckSquare className="w-6 h-6 text-indigo-600" />}
            title="Mark Attendance"
            description="Log today's presence and check off attended classes with one tap"
          />
          <QuickActionCard
            to="/timetable"
            icon={<Calendar className="w-6 h-6 text-blue-600" />}
            title="View Timetable"
            description="Configure weekly class slots, teachers, subject codes and rooms"
          />
          <QuickActionCard
            to="/analytics"
            icon={<BarChart3 className="w-6 h-6 text-violet-600" />}
            title="Deep Analytics"
            description="Explore streak counters, monthly patterns, and semester simulations"
          />
        </div>
      </main>
    </div>
  );
};

const StatCard = ({ icon, iconBg, title, value, subtitle, badge }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-sm transition-all duration-150">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {title}
        </span>
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${iconBg}`}>
          {icon}
        </div>
      </div>
      
      <div className="flex items-baseline justify-between">
        <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
          {value}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">
          {subtitle}
        </span>
        {badge && <div>{badge}</div>}
      </div>
    </div>
  );
};

const SubjectProgress = ({ data, timetable }) => {
  const percentage = parseFloat(data.percentage || 0);
  const isHealthy = percentage >= 75;
  const isWarning = percentage >= 60 && percentage < 75;
  
  const progressBarColor = isHealthy 
    ? 'bg-emerald-500' 
    : isWarning 
    ? 'bg-amber-500' 
    : 'bg-rose-500';

  const badgeColor = isHealthy
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : isWarning
    ? 'bg-amber-50 text-amber-700 border-amber-200'
    : 'bg-rose-50 text-rose-700 border-rose-200';

  const subInfo = timetable?.subjects?.find(s => s.name === data.subject);
  const color = subInfo?.color || data.color || '#3B82F6';

  const classesNeeded = data.classesNeeded ?? (percentage < 75 && data.total > 0
    ? Math.max(0, Math.ceil((75 * data.total - 100 * data.present) / 25))
    : 0);

  const classesCanSkip = data.classesCanSkip ?? (percentage >= 75 && data.total > 0
    ? Math.max(0, Math.floor((100 * data.present - 75 * data.total) / 75))
    : 0);

  return (
    <div className="p-4 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-all shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center space-x-2.5">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
          <span className="text-sm font-bold text-slate-900">
            {data.subject}
          </span>
          {subInfo?.type && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
              {subInfo.type}
            </span>
          )}
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${badgeColor}`}>
            {data.percentage}%
          </span>
        </div>

        <span className="text-xs text-slate-500 font-medium">
          {data.present} of {data.total} attended
        </span>
      </div>

      {/* Progress Bar with 75% guide */}
      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden relative border border-slate-200/60">
        <div 
          className="absolute left-[75%] top-0 bottom-0 w-0.5 bg-slate-400/80 z-10" 
          title="75% Target Threshold"
        />
        <div
          className={`${progressBarColor} h-full rounded-full transition-all duration-300`}
          style={{ width: `${Math.min(100, percentage)}%` }}
        />
      </div>

      {/* Insights / Targets */}
      <div className="mt-2.5 flex items-center justify-between text-xs flex-wrap gap-2">
        {classesNeeded > 0 ? (
          <p className="text-rose-600 font-medium flex items-center">
            <AlertTriangle className="w-3.5 h-3.5 mr-1 text-rose-500 shrink-0" />
            Attend next <strong>{classesNeeded}</strong> class{classesNeeded > 1 ? 'es' : ''} to reach 75%
          </p>
        ) : classesCanSkip > 0 ? (
          <p className="text-emerald-700 font-medium flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600 shrink-0" />
            Can safely miss <strong>{classesCanSkip}</strong> class{classesCanSkip > 1 ? 'es' : ''} &amp; stay &ge; 75%
          </p>
        ) : (
          <p className="text-slate-500 font-medium">
            {data.total === 0 ? 'No classes recorded yet' : 'At target (attend next classes to build buffer)'}
          </p>
        )}

        <Link
          to={`/analytics`}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
        >
          <span>Deep Dive</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
};

const QuickActionCard = ({ to, icon, title, description }) => {
  return (
    <Link 
      to={to} 
      className="group block p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all duration-200"
    >
      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
        {icon}
      </div>
      <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors flex items-center justify-between">
        <span>{title}</span>
        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
      </h3>
      <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
        {description}
      </p>
    </Link>
  );
};

export default Dashboard;