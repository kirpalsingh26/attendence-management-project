import { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths, addDays, subDays, isToday, isSameDay } from 'date-fns';
import { 
  Check, X, Calendar as CalendarIcon, Clock, User, MapPin, 
  ChevronLeft, ChevronRight, RefreshCw, Palmtree, CheckCircle2, 
  AlertCircle, Ban, MinusCircle, CheckCheck, RotateCcw, Sparkles 
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { attendanceAPI } from '../api';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';

const Attendance = () => {
  const { timetable, markAttendance, loading, fetchTimetable, fetchStats } = useData();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showCalendar, setShowCalendar] = useState(false);
  const [attendance, setAttendance] = useState({});
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all'); // 'all', 'Lecture', 'Practical', 'Tutorial'
  const [isHoliday, setIsHoliday] = useState(false);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [calendarStatus, setCalendarStatus] = useState({});

  useEffect(() => {
    fetchCalendarStatus();
  }, [currentMonth]);

  const fetchCalendarStatus = async () => {
    const monthStart = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(currentMonth), 'yyyy-MM-dd');
    try {
      const res = await attendanceAPI.getDailyStatus(monthStart, monthEnd);
      if (res.data.success) {
        setCalendarStatus(res.data.data || {});
      }
    } catch (err) {
      setCalendarStatus({});
    }
  };

  const selectedDay = format(selectedDate, 'EEEE');

  const formatTime12Hour = (time24) => {
    if (!time24) return '';
    const [hours, minutes] = time24.split(':');
    let hour = parseInt(hours, 10);
    const min = (minutes || '00').padStart(2, '0');
    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12;
    if (hour === 0) hour = 12;
    return `${hour}:${min} ${ampm}`;
  };

  const generateCalendarDays = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startDay = monthStart.getDay();
    const paddingDays = Array(startDay).fill(null);
    return [...paddingDays, ...days];
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setShowCalendar(false);
  };

  const jumpToToday = () => {
    const today = new Date();
    setSelectedDate(today);
    setCurrentMonth(today);
    setShowCalendar(false);
  };

  const loadAttendanceForDate = async () => {
    try {
      setLoadingAttendance(true);
      setError('');
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      const response = await attendanceAPI.getByDate(formattedDate);
      
      if (response.data.attendance && response.data.attendance.records) {
        const isHolidayRecord = response.data.attendance.records.some(
          record => record.subject === 'Holiday' || record.status === 'holiday'
        );
        
        setIsHoliday(isHolidayRecord);
        
        if (!isHolidayRecord) {
          const attendanceState = {};
          const daySchedule = timetable?.schedule?.find(s => s.day === selectedDay);
          
          if (daySchedule) {
            daySchedule.periods.forEach((period, index) => {
              const record = response.data.attendance.records.find(
                r => r.subject === period.subject && r.period === `${period.startTime} - ${period.endTime}`
              );
              if (record) {
                const key = `${period.subject}-${index}`;
                attendanceState[key] = record.status;
              }
            });
          }
          setAttendance(attendanceState);
        } else {
          setAttendance({});
        }
      } else {
        setAttendance({});
        setIsHoliday(false);
      }
    } catch (err) {
      setAttendance({});
      setIsHoliday(false);
    } finally {
      setLoadingAttendance(false);
    }
  };

  useEffect(() => {
    handleRefreshTimetable();
  }, []);

  useEffect(() => {
    if (timetable) {
      loadAttendanceForDate();
    }
  }, [selectedDate, timetable]);

  const handleRefreshTimetable = async () => {
    setIsRefreshing(true);
    try {
      await fetchTimetable();
    } catch (err) {
      console.error('Error refreshing timetable:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const todaySchedule = timetable?.schedule?.find(s => s.day === selectedDay);

  const setStatus = (subject, periodIndex, status) => {
    const key = `${subject}-${periodIndex}`;
    setAttendance(prev => ({
      ...prev,
      [key]: prev[key] === status ? undefined : status
    }));
  };

  const markAll = (status) => {
    if (!todaySchedule || isHoliday) return;
    const newState = {};
    todaySchedule.periods.forEach((period, index) => {
      const key = `${period.subject}-${index}`;
      newState[key] = status;
    });
    setAttendance(newState);
  };

  const clearAll = () => {
    setAttendance({});
  };

  const handleHolidayToggle = () => {
    const nextState = !isHoliday;
    setIsHoliday(nextState);
    if (nextState) {
      setAttendance({});
    }
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');

    if (isHoliday) {
      const records = [{
        subject: 'Holiday',
        status: 'holiday',
        period: 'All Day',
        notes: 'College Holiday - No Classes'
      }];

      const result = await markAttendance({
        date: format(selectedDate, 'yyyy-MM-dd'),
        day: selectedDay,
        records
      });

      if (result.success) {
        setSuccess('College holiday recorded successfully!');
        setTimeout(() => setSuccess(''), 3000);
        await Promise.all([loadAttendanceForDate(), fetchCalendarStatus(), fetchStats()]);
      } else {
        setError(result.message || 'Failed to save holiday');
      }
      return;
    }

    if (!todaySchedule || todaySchedule.periods.length === 0) {
      setError('No classes scheduled for this day to save.');
      return;
    }

    const records = todaySchedule.periods.map((period, index) => {
      const key = `${period.subject}-${index}`;
      return {
        subject: period.subject,
        status: attendance[key] || 'absent',
        period: `${period.startTime} - ${period.endTime}`,
        notes: ''
      };
    });

    const result = await markAttendance({
      date: format(selectedDate, 'yyyy-MM-dd'),
      day: selectedDay,
      records
    });

    if (result.success) {
      setSuccess('Attendance saved and analytics updated! ✨');
      setTimeout(() => setSuccess(''), 3000);
      await Promise.all([loadAttendanceForDate(), fetchCalendarStatus(), fetchStats()]);
    } else {
      setError(result.message || 'Failed to save attendance');
    }
  };

  if (!timetable) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Card className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mx-auto mb-4">
              <CalendarIcon className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">No Timetable Found</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto mb-6">
              Create or import your weekly timetable first to start logging attendance.
            </p>
            <Button onClick={() => window.location.href = '/timetable'}>
              Set Up Timetable
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  // Filter periods by subject type
  const periods = todaySchedule?.periods || [];
  const filteredPeriods = periods.filter((period) => {
    if (typeFilter === 'all') return true;
    const subInfo = timetable.subjects?.find(s => s.name === period.subject);
    return subInfo?.type === typeFilter;
  });

  // Calculate day summary counts
  let presentCount = 0;
  let absentCount = 0;
  let cancelledCount = 0;

  periods.forEach((period, idx) => {
    const st = attendance[`${period.subject}-${idx}`];
    if (st === 'present') presentCount++;
    else if (st === 'absent') absentCount++;
    else if (st === 'cancelled') cancelledCount++;
  });

  const totalClasses = periods.length;
  const markedClasses = presentCount + absentCount + cancelledCount;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-16">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Daily Attendance
              </h1>
              {isToday(selectedDate) && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Today
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Select date, mark periods as Present, Absent, or Cancelled, then hit Save.
            </p>
          </div>

          {/* Quick Date Navigation Toolbar */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-xl p-1 shadow-xs">
              <button
                onClick={() => setSelectedDate(prev => subDays(prev, 1))}
                className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                title="Previous Day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                onClick={() => setShowCalendar(!showCalendar)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-800 hover:text-indigo-600 transition-colors"
              >
                <CalendarIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span>{format(selectedDate, 'EEE, MMM d, yyyy')}</span>
              </button>

              <button
                onClick={() => setSelectedDate(prev => addDays(prev, 1))}
                className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                title="Next Day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {!isToday(selectedDate) && (
              <button
                onClick={jumpToToday}
                className="px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200/90 rounded-xl shadow-xs transition-colors"
              >
                Today
              </button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={loading || loadingAttendance}
              className="gap-2 px-4 shadow-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" /> Save Changes
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center text-rose-800 text-xs font-semibold animate-fade-in shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 mr-2 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center text-emerald-800 text-xs font-semibold animate-fade-in shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-2 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Interactive Calendar Dropdown Modal */}
        {showCalendar && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-8 shadow-md animate-fade-in max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-indigo-600" />
                {format(currentMonth, 'MMMM yyyy')}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentMonth(prev => subMonths(prev, 1))}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-600"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentMonth(prev => addMonths(prev, 1))}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-600"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2 text-slate-400 font-bold uppercase tracking-wider">
              <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {generateCalendarDays().map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} className="h-8" />;
                const dateKey = format(day, 'yyyy-MM-dd');
                const isSelected = isSameDay(day, selectedDate);
                const dayStatus = calendarStatus[dateKey]?.status;

                let indicatorDot = null;
                if (dayStatus === 'full_present') indicatorDot = 'bg-emerald-500';
                else if (dayStatus === 'partial') indicatorDot = 'bg-amber-500';
                else if (dayStatus === 'absent') indicatorDot = 'bg-rose-500';
                else if (dayStatus === 'holiday') indicatorDot = 'bg-purple-500';

                return (
                  <button
                    key={dateKey}
                    onClick={() => handleDateSelect(day)}
                    className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs font-semibold relative transition-all ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs font-bold'
                        : isToday(day)
                        ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{format(day, 'd')}</span>
                    {indicatorDot && (
                      <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${indicatorDot} ${isSelected ? 'ring-1 ring-white' : ''}`} />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Present</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Partial</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> Absent</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" /> Holiday</span>
            </div>
          </div>
        )}

        {/* Day Metric KPIs & Holiday Card */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Scheduled</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalClasses}</div>
            <span className="text-xs text-slate-500 mt-0.5 block">{selectedDay} class periods</span>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Present</span>
            <div className="text-2xl font-extrabold text-emerald-600 mt-1">{presentCount}</div>
            <span className="text-xs text-slate-500 mt-0.5 block">Attended sessions</span>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
            <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block">Absent</span>
            <div className="text-2xl font-extrabold text-rose-600 mt-1">{absentCount}</div>
            <span className="text-xs text-slate-500 mt-0.5 block">Missed sessions</span>
          </div>

          {/* Holiday Toggle Card */}
          <div className={`border rounded-2xl p-4 transition-all shadow-xs flex items-center justify-between ${
            isHoliday 
              ? 'bg-purple-50 border-purple-200 text-purple-900' 
              : 'bg-white border-slate-200/80 text-slate-800'
          }`}>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider block flex items-center gap-1.5">
                <Palmtree className="w-3.5 h-3.5 text-purple-600" />
                College Holiday
              </span>
              <p className="text-xs text-slate-500 mt-0.5">
                {isHoliday ? 'No classes scheduled' : 'Mark entire day off'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleHolidayToggle}
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                isHoliday ? 'bg-purple-600' : 'bg-slate-200'
              }`}
            >
              <span className={`block w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
                isHoliday ? 'translate-x-5.5' : 'translate-x-0.5'
              }`} />
            </button>
          </div>
        </div>

        {/* Holiday Banner if enabled */}
        {isHoliday && (
          <div className="mb-6 p-4.5 bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 border border-purple-200 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Palmtree className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">College Holiday Enabled for {format(selectedDate, 'EEEE, MMMM d')}</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Classes on this day are excused and will not count against your overall attendance record.
                </p>
              </div>
            </div>
            <Button variant="primary" size="sm" onClick={handleSave}>
              Save Holiday
            </Button>
          </div>
        )}

        {/* Periods List */}
        {!isHoliday && (
          <Card
            title={`${selectedDay}'s Classes (${filteredPeriods.length})`}
            subtitle="Click Present, Absent, or Cancelled for each subject"
            action={
              <div className="flex items-center gap-2 flex-wrap">
                {/* Type Filter */}
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                  <button
                    onClick={() => setTypeFilter('all')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                      typeFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setTypeFilter('Lecture')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                      typeFilter === 'Lecture' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Lectures
                  </button>
                  <button
                    onClick={() => setTypeFilter('Practical')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                      typeFilter === 'Practical' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Labs
                  </button>
                </div>

                {/* Bulk Actions */}
                <button
                  onClick={() => markAll('present')}
                  className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> All Present
                </button>
                <button
                  onClick={() => markAll('absent')}
                  className="px-2.5 py-1 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> All Absent
                </button>
                <button
                  onClick={clearAll}
                  className="p-1.5 text-xs font-medium text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Reset Day"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            }
          >
            {filteredPeriods.length > 0 ? (
              <div className="space-y-3 pt-2">
                {filteredPeriods.map((period, index) => {
                  const key = `${period.subject}-${index}`;
                  const currentStatus = attendance[key];
                  const subInfo = timetable.subjects?.find(s => s.name === period.subject);
                  const subColor = subInfo?.color || '#3B82F6';

                  return (
                    <div
                      key={key}
                      className={`p-4 rounded-xl border transition-all ${
                        currentStatus === 'present'
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : currentStatus === 'absent'
                          ? 'bg-rose-50/40 border-rose-200'
                          : currentStatus === 'cancelled'
                          ? 'bg-amber-50/40 border-amber-200'
                          : 'bg-white border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        {/* Class Info */}
                        <div className="flex items-start gap-3">
                          <span
                            className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                            style={{ backgroundColor: subColor }}
                          />
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-base font-bold text-slate-900">
                                {period.subject}
                              </h4>
                              {subInfo?.type && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                                  {subInfo.type}
                                </span>
                              )}
                              {subInfo?.code && (
                                <span className="text-xs font-mono text-slate-400">
                                  {subInfo.code}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-4 text-xs text-slate-500 mt-1 flex-wrap">
                              <span className="flex items-center gap-1 font-medium text-slate-700">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {formatTime12Hour(period.startTime)} – {formatTime12Hour(period.endTime)}
                              </span>
                              {period.teacher && (
                                <span className="flex items-center gap-1">
                                  <User className="w-3.5 h-3.5 text-slate-400" />
                                  {period.teacher}
                                </span>
                              )}
                              {period.room && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                  {period.room}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Three Action Pills */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {/* Present */}
                          <button
                            type="button"
                            onClick={() => setStatus(period.subject, index, 'present')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                              currentStatus === 'present'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Present</span>
                          </button>

                          {/* Absent */}
                          <button
                            type="button"
                            onClick={() => setStatus(period.subject, index, 'absent')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                              currentStatus === 'absent'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700'
                            }`}
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Absent</span>
                          </button>

                          {/* Cancelled */}
                          <button
                            type="button"
                            onClick={() => setStatus(period.subject, index, 'cancelled')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                              currentStatus === 'cancelled'
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-700'
                            }`}
                            title="Class was cancelled"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Cancelled</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Bottom Save Bar */}
                <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100 mt-6">
                  <span className="text-xs text-slate-500">
                    {markedClasses} of {totalClasses} classes marked for {selectedDay}.
                  </span>
                  <Button variant="primary" onClick={handleSave} disabled={loading} className="gap-2 px-6">
                    <Check className="w-4 h-4" /> Save Attendance
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <CalendarIcon className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">No classes scheduled for {selectedDay}</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Enjoy your day off or update your weekly timetable schedule in the Timetable Setup tab.
                </p>
              </div>
            )}
          </Card>
        )}
      </main>
    </div>
  );
};

export default Attendance;