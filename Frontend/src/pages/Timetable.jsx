import { useState, useEffect } from 'react';
import { 
  Plus, Trash2, Calendar as CalendarIcon, FileUp, Edit3, 
  CheckCircle2, AlertCircle, Clock, User, MapPin, Sparkles, 
  BookOpen, Check, Layers, ChevronRight 
} from 'lucide-react';
import { useData } from '../context/DataContext';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import TimetableUpload from '../components/TimetableUpload';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const COLORS = [
  '#2563EB', '#059669', '#D97706', '#DC2626', 
  '#7C3AED', '#DB2777', '#0D9488', '#EA580C'
];

const LECTURE_TIMINGS = [
  { startTime: '08:30', endTime: '09:30' },
  { startTime: '09:30', endTime: '10:30' },
  { startTime: '10:30', endTime: '11:30' },
  { startTime: '11:30', endTime: '12:30' },
  { startTime: '12:30', endTime: '13:30' },
  { startTime: '13:30', endTime: '14:30' },
  { startTime: '14:30', endTime: '15:30' },
  { startTime: '15:30', endTime: '16:30' }
];

const PRACTICAL_TIMINGS = [
  { startTime: '08:30', endTime: '10:30' },
  { startTime: '10:30', endTime: '12:30' },
  { startTime: '12:30', endTime: '14:30' },
  { startTime: '14:30', endTime: '16:30' }
];

const TimetableCreator = () => {
  const { timetable, saveTimetable, loading, fetchTimetable } = useData();
  const [activeDay, setActiveDay] = useState('Monday');
  
  const [formData, setFormData] = useState({
    name: 'My Timetable',
    semester: '',
    academicYear: '',
    semesterStartDate: '',
    semesterEndDate: '',
    subjects: [],
    schedule: DAYS.map(day => ({ day, periods: [] }))
  });

  const [newSubject, setNewSubject] = useState({ 
    name: '', 
    code: '',
    type: 'Lecture', 
    color: COLORS[0],
    classTime: '',
    teacher: '',
    room: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showUploadSection, setShowUploadSection] = useState(false);

  useEffect(() => {
    fetchTimetable();
  }, []);

  useEffect(() => {
    if (timetable) {
      setFormData({
        name: timetable.name || 'My Timetable',
        semester: timetable.semester || '',
        academicYear: timetable.academicYear || '',
        semesterStartDate: timetable.semesterStartDate ? new Date(timetable.semesterStartDate).toISOString().split('T')[0] : '',
        semesterEndDate: timetable.semesterEndDate ? new Date(timetable.semesterEndDate).toISOString().split('T')[0] : '',
        subjects: timetable.subjects || [],
        schedule: timetable.schedule || DAYS.map(day => ({ day, periods: [] }))
      });
    }
  }, [timetable]);

  const addSubject = () => {
    if (!newSubject.name.trim()) {
      setError('Please enter a subject name');
      return;
    }

    if (formData.subjects.some(s => s.name.toLowerCase() === newSubject.name.trim().toLowerCase())) {
      setError('A subject with this name already exists');
      return;
    }

    const updatedSubjects = [...formData.subjects, { 
      ...newSubject, 
      name: newSubject.name.trim(),
      code: newSubject.code.trim() 
    }];

    setFormData(prev => ({
      ...prev,
      subjects: updatedSubjects
    }));
    
    const usedColors = updatedSubjects.map(s => s.color);
    const available = COLORS.filter(c => !usedColors.includes(c));
    const nextColor = available.length > 0 ? available[0] : COLORS[updatedSubjects.length % COLORS.length];

    setNewSubject({ 
      name: '', 
      code: '',
      type: 'Lecture', 
      color: nextColor,
      classTime: '',
      teacher: '',
      room: ''
    });
    setError('');
  };

  const removeSubject = (subjectName) => {
    if (!window.confirm(`Delete "${subjectName}" and all its scheduled periods?`)) {
      return;
    }
    const updatedFormData = {
      ...formData,
      subjects: formData.subjects.filter(s => s.name !== subjectName),
      schedule: formData.schedule.map(day => ({
        ...day,
        periods: day.periods.filter(p => p.subject !== subjectName)
      }))
    };
    setFormData(updatedFormData);
    setError('');
  };

  const activeDayIndex = DAYS.indexOf(activeDay);

  const addPeriod = (dayIdx) => {
    if (formData.subjects.length === 0) {
      setError('Please add at least one subject in the Course Manager above first');
      return;
    }

    const newSchedule = [...formData.schedule];
    const firstSubject = formData.subjects[0];
    const isPractical = firstSubject?.type === 'Practical';
    const defaultTiming = isPractical ? PRACTICAL_TIMINGS[0] : LECTURE_TIMINGS[0];
    
    newSchedule[dayIdx].periods.push({
      subject: firstSubject?.name || '',
      startTime: defaultTiming.startTime,
      endTime: defaultTiming.endTime,
      teacher: firstSubject?.teacher || '',
      room: firstSubject?.room || ''
    });
    setFormData(prev => ({ ...prev, schedule: newSchedule }));
    setError('');
  };

  const updatePeriod = (dayIdx, periodIndex, field, value) => {
    const newSchedule = [...formData.schedule];
    newSchedule[dayIdx].periods[periodIndex][field] = value;
    
    // Auto-update teacher and room if subject changes
    if (field === 'subject') {
      const match = formData.subjects.find(s => s.name === value);
      if (match) {
        if (match.teacher) newSchedule[dayIdx].periods[periodIndex].teacher = match.teacher;
        if (match.room) newSchedule[dayIdx].periods[periodIndex].room = match.room;
      }
    }

    setFormData(prev => ({ ...prev, schedule: newSchedule }));
  };

  const removePeriod = (dayIdx, periodIndex) => {
    const newSchedule = [...formData.schedule];
    newSchedule[dayIdx].periods.splice(periodIndex, 1);
    setFormData(prev => ({ ...prev, schedule: newSchedule }));
  };

  const handleSave = async () => {
    if (formData.subjects.length === 0) {
      setError('Please add at least one subject to your timetable');
      return;
    }

    // Validate periods
    for (const day of formData.schedule) {
      for (const p of day.periods) {
        if (p.startTime >= p.endTime) {
          setError(`Invalid time in ${day.day}: ${p.subject} ends (${p.endTime}) before or at start time (${p.startTime})`);
          return;
        }
      }
    }

    setError('');
    const result = await saveTimetable(formData);
    if (result.success) {
      setSuccess('Timetable saved successfully! All schedule links are up to date. ✨');
      setTimeout(() => setSuccess(''), 4000);
    } else {
      setError(result.message || 'Failed to save timetable');
    }
  };

  const handleUploadSuccess = () => {
    setSuccess('Timetable imported and synced successfully! 🎉');
    setShowUploadSection(false);
    fetchTimetable();
    setTimeout(() => setSuccess(''), 5000);
  };

  const handleUploadError = () => {
    setError('Failed to process timetable. Please try again.');
    setTimeout(() => setError(''), 5000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-16">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Timetable Setup
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Configure course schedule, time slots, teachers, and classroom locations
            </p>
          </div>

          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              onClick={() => setShowUploadSection(false)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg font-bold transition-all ${
                !showUploadSection
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Edit3 className="w-4 h-4" />
              <span>Manual Editor</span>
            </button>
            <button
              onClick={() => setShowUploadSection(true)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg font-bold transition-all ${
                showUploadSection
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileUp className="w-4 h-4" />
              <span>Import / OCR</span>
            </button>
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

        {/* Upload Mode */}
        {showUploadSection ? (
          <div className="animate-fade-in mb-8">
            <TimetableUpload 
              onUploadSuccess={handleUploadSuccess}
              onUploadError={handleUploadError}
            />
          </div>
        ) : (
          <div className="space-y-8 animate-fade-in">
            {/* Timetable Metadata Card */}
            <Card title="Timetable Details" subtitle="Semester and session details">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Timetable Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Fall 2026 Semester"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Semester
                  </label>
                  <input
                    type="text"
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    placeholder="e.g. Semester 5"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    placeholder="e.g. 2026-2027"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                  />
                </div>
              </div>
            </Card>

            {/* Subject Manager Card */}
            <Card title="Course Subjects" subtitle="Define subjects, types, faculty, and assign custom colors">
              <div className="space-y-6">
                {/* Add Subject Form */}
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-3">
                    Add New Course
                  </span>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                    <div className="lg:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Subject Name *</label>
                      <input
                        type="text"
                        value={newSubject.name}
                        onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                        placeholder="e.g. Database Systems"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Code</label>
                      <input
                        type="text"
                        value={newSubject.code}
                        onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
                        placeholder="CS301"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Type</label>
                      <select
                        value={newSubject.type}
                        onChange={(e) => setNewSubject({ ...newSubject, type: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                      >
                        <option value="Lecture">Lecture</option>
                        <option value="Practical">Practical / Lab</option>
                        <option value="Tutorial">Tutorial</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Faculty</label>
                      <input
                        type="text"
                        value={newSubject.teacher}
                        onChange={(e) => setNewSubject({ ...newSubject, teacher: e.target.value })}
                        placeholder="Prof. Davis"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Room / Lab</label>
                      <input
                        type="text"
                        value={newSubject.room}
                        onChange={(e) => setNewSubject({ ...newSubject, room: e.target.value })}
                        placeholder="Hall 204"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Badge Color</label>
                      <div className="flex items-center gap-2 pt-1">
                        {COLORS.map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setNewSubject({ ...newSubject, color: col })}
                            className={`w-6 h-6 rounded-full border-2 transition-transform ${
                              newSubject.color === col ? 'scale-125 border-slate-800 ring-2 ring-indigo-200' : 'border-white'
                            }`}
                            style={{ backgroundColor: col }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <Button onClick={addSubject} variant="primary" size="sm" className="w-full gap-1">
                        <Plus className="w-3.5 h-3.5" /> Add Course
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Enrolled Subjects List */}
                {formData.subjects.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {formData.subjects.map((sub) => (
                      <div
                        key={sub.name}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between shadow-2xs hover:border-slate-300 transition-colors"
                      >
                        <div className="flex items-center gap-3 overflow-hidden">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: sub.color }} />
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-900 truncate">{sub.name}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {sub.type} {sub.code && `• ${sub.code}`}
                              {sub.room && ` • ${sub.room}`}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeSubject(sub.name)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded-md transition-colors"
                          title="Remove subject"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No courses added yet. Add your courses above.</p>
                )}
              </div>
            </Card>

            {/* Weekly Schedule Editor */}
            <Card
              title="Weekly Class Schedule"
              subtitle="Assign periods, timing, and classroom rooms for each day of the week"
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => addPeriod(activeDayIndex)}
                  disabled={formData.subjects.length === 0}
                  className="gap-1 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Class to {activeDay}
                </Button>
              }
            >
              {/* Day Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200/80 mb-6">
                {DAYS.map((day) => {
                  const count = formData.schedule.find(s => s.day === day)?.periods?.length || 0;
                  const isActive = activeDay === day;

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setActiveDay(day)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <span>{day}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isActive ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Day's Periods Editor */}
              {formData.schedule[activeDayIndex]?.periods?.length > 0 ? (
                <div className="space-y-3">
                  {formData.schedule[activeDayIndex].periods.map((period, pIdx) => {
                    const subInfo = formData.subjects.find(s => s.name === period.subject);
                    const color = subInfo?.color || '#3B82F6';

                    return (
                      <div
                        key={pIdx}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-all shadow-2xs"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                          {/* Subject selection */}
                          <div className="sm:col-span-4 flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
                            <select
                              value={period.subject}
                              onChange={(e) => updatePeriod(activeDayIndex, pIdx, 'subject', e.target.value)}
                              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                            >
                              {formData.subjects.map((s) => (
                                <option key={s.name} value={s.name}>
                                  {s.name} ({s.type})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Start Time */}
                          <div className="sm:col-span-2">
                            <input
                              type="time"
                              value={period.startTime}
                              onChange={(e) => updatePeriod(activeDayIndex, pIdx, 'startTime', e.target.value)}
                              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                            />
                          </div>

                          {/* End Time */}
                          <div className="sm:col-span-2">
                            <input
                              type="time"
                              value={period.endTime}
                              onChange={(e) => updatePeriod(activeDayIndex, pIdx, 'endTime', e.target.value)}
                              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                            />
                          </div>

                          {/* Room */}
                          <div className="sm:col-span-2">
                            <input
                              type="text"
                              value={period.room || ''}
                              onChange={(e) => updatePeriod(activeDayIndex, pIdx, 'room', e.target.value)}
                              placeholder="Room"
                              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                            />
                          </div>

                          {/* Teacher & Delete */}
                          <div className="sm:col-span-2 flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={period.teacher || ''}
                              onChange={(e) => updatePeriod(activeDayIndex, pIdx, 'teacher', e.target.value)}
                              placeholder="Teacher"
                              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                            />
                            <button
                              type="button"
                              onClick={() => removePeriod(activeDayIndex, pIdx)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Delete Period"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-10 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">No classes scheduled on {activeDay}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addPeriod(activeDayIndex)}
                    disabled={formData.subjects.length === 0}
                    className="mt-3 gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Schedule Class
                  </Button>
                </div>
              )}

              {/* Bottom Save Bar */}
              <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {formData.subjects.length} courses, {formData.schedule.reduce((acc, d) => acc + d.periods.length, 0)} total weekly periods
                </span>
                <Button variant="primary" onClick={handleSave} disabled={loading} className="gap-2 px-6 shadow-sm">
                  <Check className="w-4 h-4" /> Save Timetable
                </Button>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default TimetableCreator;