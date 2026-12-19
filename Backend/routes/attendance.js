const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const Timetable = require('../models/Timetable');

// Helper to normalize any date into start-of-day UTC and end-of-day UTC
const getDayBounds = (dateInput) => {
  const base = new Date(dateInput);
  const start = new Date(base);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(base);
  end.setUTCHours(23, 59, 59, 999);
  return { start, end };
};

// @route   GET /api/attendance
// @desc    Get all attendance records for user
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { startDate, endDate, subject } = req.query;
    
    let query = { user: req.user.id };

    if (startDate && endDate) {
      const { start } = getDayBounds(startDate);
      const { end } = getDayBounds(endDate);
      query.date = {
        $gte: start,
        $lte: end
      };
    }

    const attendance = await Attendance.find(query).sort({ date: -1 });

    // Filter by subject if provided
    let filteredAttendance = attendance;
    if (subject) {
      filteredAttendance = attendance.filter(record => 
        record.records.some(r => r.subject === subject)
      );
    }

    res.status(200).json({
      success: true,
      count: filteredAttendance.length,
      attendance: filteredAttendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/attendance/daily-status
// @desc    Get daily attendance status for calendar coloring
// @access  Private
router.get('/daily-status', protect, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'startDate and endDate are required' });
    }

    const { start } = getDayBounds(startDate);
    const { end } = getDayBounds(endDate);

    const attendanceRecords = await Attendance.find({
      user: req.user.id,
      date: { $gte: start, $lte: end }
    }).sort({ date: 1 });

    const statusMap = {};
    attendanceRecords.forEach(record => {
      const dateStr = record.date.toISOString().slice(0, 10);
      
      const isHoliday = record.records.some(r => r.status === 'holiday' || r.subject === 'Holiday');
      if (isHoliday) {
        statusMap[dateStr] = { status: 'holiday', present: 0, absent: 0, total: 0 };
        return;
      }

      // Valid classes (excluding cancelled and holidays)
      const validRecords = record.records.filter(r => r.status !== 'cancelled');
      const total = validRecords.length;
      const present = validRecords.filter(r => r.status === 'present').length;
      const absent = validRecords.filter(r => r.status === 'absent').length;

      let status = 'absent';
      if (total === 0) {
        status = 'cancelled';
      } else if (present === total && total > 0) {
        status = 'full_present';
      } else if (present > 0 && present < total) {
        status = 'partial';
      } else {
        status = 'absent';
      }

      statusMap[dateStr] = { status, present, absent, total };
    });

    res.status(200).json({ success: true, data: statusMap });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/attendance
// @desc    Create or update attendance for a date
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { date, day, records } = req.body;
    if (!date) {
      return res.status(400).json({ success: false, message: 'Date is required' });
    }

    const { start, end } = getDayBounds(date);

    // Check if attendance already exists for this date (within same UTC day)
    let attendance = await Attendance.findOne({
      user: req.user.id,
      date: { $gte: start, $lte: end }
    });

    if (attendance) {
      attendance.records = records || [];
      attendance.day = day;
      attendance.date = start;
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        user: req.user.id,
        date: start,
        day,
        records: records || []
      });
    }

    res.status(200).json({
      success: true,
      attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/attendance/stats/summary
// @desc    Get attendance statistics (overall and subject-wise with targets)
// @access  Private
router.get('/stats/summary', protect, async (req, res) => {
  try {
    const [attendance, activeTimetable] = await Promise.all([
      Attendance.find({ user: req.user.id }),
      Timetable.findOne({ user: req.user.id, isActive: true })
    ]);

    const stats = {};
    let totalPresent = 0;
    let totalAbsent = 0;

    // Seed enrolled subjects from timetable so user sees 0/0 for courses without logs yet
    if (activeTimetable && Array.isArray(activeTimetable.subjects)) {
      activeTimetable.subjects.forEach(sub => {
        if (sub.name) {
          stats[sub.name] = { 
            present: 0, 
            absent: 0, 
            total: 0,
            code: sub.code || '',
            type: sub.type || 'Lecture',
            color: sub.color || '#3B82F6'
          };
        }
      });
    }

    attendance.forEach(record => {
      record.records.forEach(({ subject, status }) => {
        // Exclude holidays and cancelled classes from academic totals
        if (status === 'holiday' || status === 'cancelled' || subject === 'Holiday') {
          return;
        }

        if (!stats[subject]) {
          stats[subject] = { present: 0, absent: 0, total: 0 };
        }
        
        stats[subject].total++;
        if (status === 'present') {
          stats[subject].present++;
          totalPresent++;
        } else if (status === 'absent') {
          stats[subject].absent++;
          totalAbsent++;
        }
      });
    });

    // Calculate percentages and target indicators
    const subjectStats = Object.entries(stats).map(([subject, data]) => {
      const percentage = data.total > 0 
        ? ((data.present / data.total) * 100).toFixed(2) 
        : '0.00';
      
      const pctNum = parseFloat(percentage);
      
      // Classes to attend to reach 75%
      const classesNeeded = pctNum < 75 
        ? Math.max(0, Math.ceil((75 * data.total - 100 * data.present) / 25))
        : 0;

      // Classes student can afford to skip and remain >= 75%
      const classesCanSkip = pctNum >= 75 && data.total > 0
        ? Math.max(0, Math.floor((100 * data.present - 75 * data.total) / 75))
        : 0;

      return {
        subject,
        present: data.present,
        absent: data.absent,
        total: data.total,
        percentage,
        classesNeeded,
        classesCanSkip,
        code: data.code,
        type: data.type,
        color: data.color
      };
    });

    const totalClasses = totalPresent + totalAbsent;
    const overallPercentage = totalClasses > 0 
      ? ((totalPresent / totalClasses) * 100).toFixed(2)
      : '0.00';

    const overallPctNum = parseFloat(overallPercentage);
    const overallNeeded = overallPctNum < 75 
      ? Math.max(0, Math.ceil((75 * totalClasses - 100 * totalPresent) / 25))
      : 0;
    const overallCanSkip = overallPctNum >= 75 && totalClasses > 0
      ? Math.max(0, Math.floor((100 * totalPresent - 75 * totalClasses) / 75))
      : 0;

    res.status(200).json({
      success: true,
      stats: {
        overall: {
          present: totalPresent,
          absent: totalAbsent,
          total: totalClasses,
          percentage: overallPercentage,
          classesNeeded: overallNeeded,
          classesCanSkip: overallCanSkip
        },
        subjects: subjectStats
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/attendance/stats/semester
// @desc    Get semester-based attendance analytics
// @access  Private
router.get('/stats/semester', protect, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let query = { user: req.user.id };
    
    if (startDate && endDate) {
      const { start } = getDayBounds(startDate);
      const { end } = getDayBounds(endDate);
      query.date = {
        $gte: start,
        $lte: end
      };
    }

    const attendance = await Attendance.find(query).sort({ date: 1 });

    const weeklyTrends = {};
    const monthlyTrends = {};
    const subjectTrends = {};
    
    attendance.forEach(record => {
      const date = new Date(record.date);
      const weekKey = `${date.getFullYear()}-W${Math.ceil((date.getDate() + 6 - date.getDay()) / 7)}`;
      const monthKey = `${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
      
      if (!weeklyTrends[weekKey]) {
        weeklyTrends[weekKey] = { present: 0, absent: 0, total: 0 };
      }
      
      if (!monthlyTrends[monthKey]) {
        monthlyTrends[monthKey] = { present: 0, absent: 0, total: 0 };
      }

      record.records.forEach(({ subject, status }) => {
        if (status === 'holiday' || status === 'cancelled' || subject === 'Holiday') return;

        if (!subjectTrends[subject]) {
          subjectTrends[subject] = {};
        }
        
        if (!subjectTrends[subject][monthKey]) {
          subjectTrends[subject][monthKey] = { present: 0, absent: 0, total: 0 };
        }

        const isPresent = status === 'present';
        
        weeklyTrends[weekKey].total++;
        monthlyTrends[monthKey].total++;
        subjectTrends[subject][monthKey].total++;
        
        if (isPresent) {
          weeklyTrends[weekKey].present++;
          monthlyTrends[monthKey].present++;
          subjectTrends[subject][monthKey].present++;
        } else if (status === 'absent') {
          weeklyTrends[weekKey].absent++;
          monthlyTrends[monthKey].absent++;
          subjectTrends[subject][monthKey].absent++;
        }
      });
    });

    const weeklyData = Object.entries(weeklyTrends).map(([week, data]) => ({
      week,
      percentage: data.total > 0 ? ((data.present / data.total) * 100).toFixed(2) : 0,
      present: data.present,
      absent: data.absent,
      total: data.total
    }));

    const monthlyData = Object.entries(monthlyTrends).map(([month, data]) => ({
      month,
      percentage: data.total > 0 ? ((data.present / data.total) * 100).toFixed(2) : 0,
      present: data.present,
      absent: data.absent,
      total: data.total
    }));

    const subjectProgressData = Object.entries(subjectTrends).map(([subject, months]) => ({
      subject,
      months: Object.entries(months).map(([month, data]) => ({
        month,
        percentage: data.total > 0 ? ((data.present / data.total) * 100).toFixed(2) : 0,
        present: data.present,
        absent: data.absent,
        total: data.total
      }))
    }));

    const totalDays = attendance.length;
    const avgAttendanceRate = monthlyData.length > 0 
      ? monthlyData.reduce((sum, month) => sum + parseFloat(month.percentage), 0) / monthlyData.length
      : 0;

    res.status(200).json({
      success: true,
      stats: {
        weeklyTrends: weeklyData,
        monthlyTrends: monthlyData,
        subjectProgress: subjectProgressData,
        summary: {
          totalDays,
          averageAttendance: avgAttendanceRate.toFixed(2),
          trend: avgAttendanceRate >= 75 ? 'good' : avgAttendanceRate >= 60 ? 'warning' : 'critical'
        }
      }
    });
  } catch (error) {
    console.error('Semester stats error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/attendance/stats/detailed/:subject
// @desc    Get detailed analytics and target calculations for a specific subject
// @access  Private
router.get('/stats/detailed/:subject', protect, async (req, res) => {
  try {
    const { subject } = req.params;
    const attendance = await Attendance.find({ user: req.user.id }).sort({ date: 1 });

    const subjectRecords = [];
    let totalPresent = 0;
    let totalAbsent = 0;
    let longestStreak = 0;
    let currentStreak = 0;
    const monthlyData = {};
    const weeklyPattern = { Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 0, Friday: 0, Saturday: 0, Sunday: 0 };
    const weeklyTotal = { Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 0, Friday: 0, Saturday: 0, Sunday: 0 };

    attendance.forEach(record => {
      const matchingRecords = record.records.filter(r => r.subject === subject);
      
      matchingRecords.forEach(classRecord => {
        if (classRecord.status === 'holiday' || classRecord.status === 'cancelled') return;

        const isPres = classRecord.status === 'present';
        totalPresent += isPres ? 1 : 0;
        totalAbsent += !isPres ? 1 : 0;

        // Streak calculation
        if (isPres) {
          currentStreak++;
          longestStreak = Math.max(longestStreak, currentStreak);
        } else {
          currentStreak = 0;
        }

        const month = new Date(record.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
        if (!monthlyData[month]) {
          monthlyData[month] = { present: 0, absent: 0, total: 0 };
        }
        monthlyData[month].total++;
        monthlyData[month][classRecord.status]++;

        if (record.day && weeklyTotal[record.day] !== undefined) {
          weeklyTotal[record.day]++;
          if (isPres) {
            weeklyPattern[record.day]++;
          }
        }

        subjectRecords.push({
          date: record.date,
          day: record.day,
          status: classRecord.status,
          period: classRecord.period,
          notes: classRecord.notes
        });
      });
    });

    const total = totalPresent + totalAbsent;
    const percentage = total > 0 ? ((totalPresent / total) * 100).toFixed(2) : '0.00';
    const pctNum = parseFloat(percentage);

    // Target calculators (safeguarded against division by zero)
    const calculateClassesNeeded = (targetPercentage) => {
      if (pctNum >= targetPercentage) return 0;
      if (targetPercentage >= 100) return totalAbsent > 0 ? -1 : 0;
      return Math.max(0, Math.ceil((targetPercentage * total - 100 * totalPresent) / (100 - targetPercentage)));
    };

    const calculateClassesCanSkip = (targetPercentage) => {
      if (pctNum < targetPercentage || targetPercentage <= 0) return 0;
      return Math.max(0, Math.floor((100 * totalPresent - targetPercentage * total) / targetPercentage));
    };

    const monthlyTrend = Object.entries(monthlyData).map(([month, data]) => ({
      month,
      present: data.present,
      absent: data.absent,
      total: data.total,
      percentage: ((data.present / data.total) * 100).toFixed(2)
    }));

    const weeklyPatternPercentage = Object.entries(weeklyPattern).map(([day, present]) => ({
      day,
      present,
      total: weeklyTotal[day],
      percentage: weeklyTotal[day] > 0 ? ((present / weeklyTotal[day]) * 100).toFixed(2) : 0
    }));

    res.status(200).json({
      success: true,
      data: {
        subject,
        overview: {
          present: totalPresent,
          absent: totalAbsent,
          total,
          percentage,
          longestStreak,
          currentStreak
        },
        targets: {
          for75: calculateClassesNeeded(75),
          for80: calculateClassesNeeded(80),
          for85: calculateClassesNeeded(85),
          for90: calculateClassesNeeded(90)
        },
        canSkip: {
          for75: calculateClassesCanSkip(75),
          for80: calculateClassesCanSkip(80),
          for85: calculateClassesCanSkip(85),
          for90: calculateClassesCanSkip(90)
        },
        monthlyTrend,
        weeklyPattern: weeklyPatternPercentage,
        recentRecords: subjectRecords.slice(-10).reverse()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/attendance/:date
// @desc    Get attendance for a specific date
// @access  Private
router.get('/:date', protect, async (req, res) => {
  try {
    const { start, end } = getDayBounds(req.params.date);

    const attendance = await Attendance.findOne({
      user: req.user.id,
      date: { $gte: start, $lte: end }
    });

    res.status(200).json({
      success: true,
      attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   DELETE /api/attendance/:id
// @desc    Delete attendance record
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id);

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    if (attendance.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this record'
      });
    }

    await attendance.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Attendance deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;