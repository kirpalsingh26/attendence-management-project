import { useState, useRef, useEffect } from 'react';
import { Upload, FileJson, CheckCircle2, AlertCircle, Info, Code, FileUp, Eye, Image as ImageIcon, Sparkles, RefreshCw } from 'lucide-react';
import Button from '../components/Button';
import Card from '../components/Card';

const TimetableUpload = ({ onUploadSuccess, onUploadError }) => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [validationErrors, setValidationErrors] = useState([]);
    const [successMessage, setSuccessMessage] = useState('');
    const [previewData, setPreviewData] = useState(null);
    const [autoGenerateAttendance, setAutoGenerateAttendance] = useState(true);
    const [inputMethod, setInputMethod] = useState('file'); // 'file', 'text', or 'image'
    const [jsonText, setJsonText] = useState('');
    const [realTimeErrors, setRealTimeErrors] = useState([]);
    const [isValidJson, setIsValidJson] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [extracting, setExtracting] = useState(false);
    const fileInputRef = useRef(null);
    const textareaRef = useRef(null);
    const imageInputRef = useRef(null);

    // Real-time JSON validation as user types
    useEffect(() => {
        if (inputMethod === 'text' && jsonText.trim()) {
            const timer = setTimeout(() => {
                try {
                    const parsed = JSON.parse(jsonText);
                    setPreviewData(parsed);
                    setIsValidJson(true);
                    setRealTimeErrors([]);
                    validateStructure(parsed);
                } catch (error) {
                    setIsValidJson(false);
                    setPreviewData(null);
                    setRealTimeErrors([`JSON Syntax Error: ${error.message}`]);
                }
            }, 500);

            return () => clearTimeout(timer);
        } else if (inputMethod === 'text' && !jsonText.trim()) {
            setRealTimeErrors([]);
            setIsValidJson(false);
            setPreviewData(null);
        }
    }, [jsonText, inputMethod]);

    const parseUniversalTimetable = (data) => {
        const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const generateColor = () => {
            const colors = ['#2563EB', '#059669', '#D97706', '#DC2626', '#7C3AED', '#DB2777', '#0D9488', '#EA580C'];
            return colors[Math.floor(Math.random() * colors.length)];
        };

        let actualData = data;
        if (data.timetable && typeof data.timetable === 'object') {
            actualData = data.timetable;
        }

        const normalizeTime = (time) => {
            if (!time) return '';
            const timeStr = time.toString().trim();
            const timeRegex = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/;
            if (timeRegex.test(timeStr)) return timeStr;
            const match = timeStr.match(/(\d{1,2}):?(\d{2})?/);
            if (match) {
                const hours = match[1].padStart(2, '0');
                const minutes = match[2] || '00';
                return `${hours}:${minutes}`;
            }
            return timeStr;
        };

        const extractSubjectInfo = (obj) => {
            const info = { name: null, type: 'Lecture', faculty: '', room: '', code: '', section: '' };
            
            const nameFields = ['subject', 'name', 'course', 'courseName', 'subjectName', 'title'];
            for (const field of nameFields) {
                if (obj[field] && typeof obj[field] === 'string') {
                    info.name = obj[field].trim();
                    break;
                }
            }

            const typeMap = {
                'L': 'Lecture', 'P': 'Practical', 'T': 'Tutorial', 'Lab': 'Practical',
                'Lecture': 'Lecture', 'Practical': 'Practical', 'Tutorial': 'Tutorial',
                'L+P': 'Both', 'Both': 'Both'
            };
            const typeFields = ['type', 'classType', 'sessionType'];
            for (const field of typeFields) {
                if (obj[field]) {
                    info.type = typeMap[obj[field]] || 'Lecture';
                    break;
                }
            }

            const facultyFields = ['faculty', 'teacher', 'instructor', 'professor'];
            for (const field of facultyFields) {
                if (obj[field]) { info.faculty = obj[field].toString().trim(); break; }
            }

            const roomFields = ['room', 'location', 'venue', 'classroom'];
            for (const field of roomFields) {
                if (obj[field]) { info.room = obj[field].toString().trim(); break; }
            }

            const codeFields = ['code', 'courseCode', 'subjectCode'];
            for (const field of codeFields) {
                if (obj[field]) { info.code = obj[field].toString().trim(); break; }
            }

            const sectionFields = ['section', 'batch', 'group'];
            for (const field of sectionFields) {
                if (obj[field]) { info.section = obj[field].toString().trim(); break; }
            }

            return info;
        };

        const calculateEndTime = (startTime) => {
            if (!startTime) return '';
            const [hours, minutes] = startTime.split(':').map(Number);
            const endHours = (hours + 1) % 24;
            return `${endHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        };

        const parseTimeSlotFormat = (data) => {
            const subjectsMap = new Map();
            const schedule = [];

            DAYS.forEach(day => {
                if (!data[day]) return;
                const periods = [];
                const timeSlots = Object.keys(data[day]).sort();

                timeSlots.forEach((time) => {
                    const classes = data[day][time];
                    const classArray = Array.isArray(classes) ? classes : [classes];

                    classArray.forEach(cls => {
                        if (typeof cls === 'object' && cls !== null) {
                            const info = extractSubjectInfo(cls);
                            if (info.name) {
                                const subjectKey = `${info.name}_${info.type}`;
                                if (!subjectsMap.has(subjectKey)) {
                                    subjectsMap.set(subjectKey, {
                                        name: info.name,
                                        code: info.code || info.name.toUpperCase().replace(/\s+/g, '_'),
                                        type: info.type,
                                        color: generateColor(),
                                        teacher: info.faculty,
                                        room: info.room
                                    });
                                }
                                const startTime = normalizeTime(time);
                                periods.push({
                                    subject: info.name,
                                    startTime: startTime,
                                    endTime: calculateEndTime(startTime),
                                    room: info.room,
                                    type: info.type,
                                    section: info.section || 'All'
                                });
                            }
                        }
                    });
                });

                if (periods.length > 0) {
                    schedule.push({ day, periods });
                }
            });

            return { subjects: Array.from(subjectsMap.values()), schedule };
        };

        const parseArrayFormat = (data) => {
            const subjectsMap = new Map();
            const schedule = [];

            data.forEach(dayData => {
                if (!dayData || typeof dayData !== 'object') return;
                const day = dayData.day || dayData.name || dayData.dayName;
                if (!day || !DAYS.includes(day)) return;

                const periods = [];
                const periodsArray = dayData.periods || dayData.classes || dayData.schedule || [];

                periodsArray.forEach(period => {
                    const info = extractSubjectInfo(period);
                    if (info.name) {
                        const subjectKey = `${info.name}_${info.type}`;
                        if (!subjectsMap.has(subjectKey)) {
                            subjectsMap.set(subjectKey, {
                                name: info.name,
                                code: info.code || info.name.toUpperCase().replace(/\s+/g, '_'),
                                type: info.type,
                                color: generateColor(),
                                teacher: info.faculty,
                                room: info.room
                            });
                        }
                        const startTime = normalizeTime(period.startTime || period.time || period.start);
                        const endTime = normalizeTime(period.endTime || period.end || '') || calculateEndTime(startTime);
                        periods.push({
                            subject: info.name,
                            startTime: startTime,
                            endTime: endTime,
                            room: info.room,
                            type: info.type,
                            section: info.section || 'All'
                        });
                    }
                });

                if (periods.length > 0) {
                    schedule.push({ day, periods });
                }
            });

            return { subjects: Array.from(subjectsMap.values()), schedule };
        };

        const parseStandardFormat = (data) => {
            const subjectsArray = data.subjects || data.subject || [];
            const subjects = subjectsArray.map(s => ({
                name: s.name || s.subject || 'Unknown',
                code: s.code || (s.name || '').toUpperCase().replace(/\s+/g, '_'),
                type: s.type || 'Lecture',
                color: s.color || generateColor(),
                teacher: s.teacher || s.faculty || '',
                room: s.room || s.location || ''
            }));

            const scheduleArray = data.schedule || [];
            const schedule = scheduleArray.map(d => ({
                day: d.day || d.name,
                periods: (d.periods || []).map(p => {
                    const startTime = normalizeTime(p.startTime || p.time || p.start);
                    const endTime = normalizeTime(p.endTime || p.end || '') || calculateEndTime(startTime);
                    return {
                        subject: p.subject || p.name,
                        startTime: startTime,
                        endTime: endTime,
                        room: p.room || '',
                        type: p.type || 'L',
                        section: p.section || 'All'
                    };
                })
            }));

            return { subjects, schedule };
        };

        let result = null;

        if (actualData.subjects || actualData.subject) {
            result = parseStandardFormat(actualData);
        } else if (Array.isArray(actualData)) {
            if (actualData.length > 0 && actualData[0].day && (actualData[0].periods || actualData[0].classes)) {
                result = parseArrayFormat(actualData);
            } else {
                result = { subjects: [], schedule: [] };
            }
        } else if (DAYS.some(day => day in actualData)) {
            result = parseTimeSlotFormat(actualData);
        } else {
            throw new Error('Unable to detect timetable format');
        }

        return {
            name: data.name || actualData.name || 'Imported Timetable',
            semester: data.semester || actualData.semester || 'Current',
            academicYear: data.academicYear || actualData.academicYear || new Date().getFullYear().toString(),
            subjects: result.subjects,
            schedule: result.schedule
        };
    };

    const transformTimeSlotFormat = (data) => {
        try {
            return parseUniversalTimetable(data);
        } catch (error) {
            return data;
        }
    };

    const validateStructure = (data) => {
        const errors = [];
        const transformedData = transformTimeSlotFormat(data);
        
        if (transformedData !== data) {
            setPreviewData(transformedData);
        }

        const subjectsArray = transformedData.subjects || transformedData.subject;
        
        if (!subjectsArray) {
            errors.push('Missing "subjects" array.');
        } else if (!Array.isArray(subjectsArray)) {
            errors.push(`"subjects" must be an array.`);
        } else if (subjectsArray.length === 0) {
            errors.push('At least one subject is required.');
        } else {
            subjectsArray.forEach((subject, idx) => {
                if (!subject || typeof subject !== 'object') {
                    errors.push(`Subject #${idx + 1} must be an object`);
                } else if (!subject.name || typeof subject.name !== 'string') {
                    errors.push(`Subject #${idx + 1} is missing a required name`);
                }
            });
        }

        if (transformedData.schedule && !Array.isArray(transformedData.schedule)) {
            errors.push('"schedule" must be an array if provided');
        }

        setRealTimeErrors(errors);
    };

    const handleImageSelect = (event) => {
        const selectedFile = event.target.files[0];
        if (!selectedFile) return;
        
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(selectedFile.type)) {
            setValidationErrors(['Please select a valid image file (JPEG, PNG, WebP)']);
            return;
        }
        
        if (selectedFile.size > 10 * 1024 * 1024) {
            setValidationErrors(['Image size must be less than 10MB']);
            return;
        }
        
        setImageFile(selectedFile);
        setValidationErrors([]);
        setSuccessMessage('');
        
        const reader = new FileReader();
        reader.onload = (e) => setImagePreview(e.target.result);
        reader.readAsDataURL(selectedFile);
    };

    const handleExtractFromImage = async () => {
        if (!imageFile) {
            setValidationErrors(['Please select an image first']);
            return;
        }
        
        setExtracting(true);
        setValidationErrors([]);
        setSuccessMessage('');
        
        try {
            const token = localStorage.getItem('token');
            const formData = new FormData();
            formData.append('image', imageFile);
            
            const baseURL = window.location.hostname === 'localhost' ? 'http://localhost:5001' : '';
            const response = await fetch(`${baseURL}/api/timetable/upload-image`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                throw new Error(`Server returned non-JSON response: ${text.substring(0, 100)}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                let transformed;
                try {
                    transformed = transformTimeSlotFormat(data.data);
                } catch (transformError) {
                    transformed = data.data;
                }
                
                setJsonText(JSON.stringify(transformed, null, 2));
                setPreviewData(transformed);
                setIsValidJson(true);
                validateStructure(transformed);
                setSuccessMessage('Timetable extracted successfully! You can review or edit it below before saving.');
                setInputMethod('text');
            } else {
                setValidationErrors([data.message || 'Failed to extract timetable from image']);
            }
        } catch (error) {
            setValidationErrors([
                `Failed to process image: ${error.message}`,
                'Please make sure the backend is running and the image contains clear timetable text.'
            ]);
        } finally {
            setExtracting(false);
        }
    };

    const handleLoadTemplate = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/timetable/template', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();

            if (data.success) {
                setJsonText(JSON.stringify(data.template, null, 2));
                setInputMethod('text');
            }
        } catch (error) {
            setValidationErrors(['Failed to load template. Please try again.']);
        }
    };

    const handleFileSelect = (event) => {
        const selectedFile = event.target.files[0];
        if (!selectedFile) return;

        if (!selectedFile.name.endsWith('.json')) {
            setValidationErrors(['Please select a valid JSON file']);
            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            setValidationErrors(['File size must be less than 5MB']);
            return;
        }

        setFile(selectedFile);
        setValidationErrors([]);
        setSuccessMessage('');

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const jsonData = JSON.parse(e.target.result);
                const transformed = transformTimeSlotFormat(jsonData);
                setPreviewData(transformed);
                validateStructure(jsonData);
            } catch (error) {
                setValidationErrors(['Invalid JSON format. Please check your file.']);
                setPreviewData(null);
            }
        };
        reader.readAsText(selectedFile);
    };

    const handleUpload = async () => {
        if (inputMethod === 'file' && (!file || !previewData)) {
            setValidationErrors(['Please select a valid JSON file first']);
            return;
        }

        if (inputMethod === 'text' && (!jsonText.trim() || !isValidJson)) {
            setValidationErrors(['Please enter valid JSON code first']);
            return;
        }

        if (realTimeErrors.length > 0) {
            setValidationErrors(['Please fix the validation errors before uploading']);
            return;
        }

        setUploading(true);
        setValidationErrors([]);
        setSuccessMessage('');

        try {
            const token = localStorage.getItem('token');
            const baseURL = window.location.hostname === 'localhost' ? 'http://localhost:5001' : '';

            const response = await fetch(`${baseURL}/api/timetable/upload`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    timetableData: previewData,
                    autoGenerateAttendance: autoGenerateAttendance,
                    fileName: inputMethod === 'file' ? file.name : 'manual-entry.json'
                })
            });

            const data = await response.json();

            if (data.success) {
                setSuccessMessage('Timetable uploaded successfully!');
                setFile(null);
                setPreviewData(null);
                setJsonText('');
                setRealTimeErrors([]);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }

                if (onUploadSuccess) onUploadSuccess(data);
                setTimeout(() => setSuccessMessage(''), 5000);
            } else {
                setValidationErrors(data.errors || [data.message]);
                if (onUploadError) onUploadError(data);
            }
        } catch (error) {
            setValidationErrors([
                'Failed to upload timetable. Please try again.',
                `Error: ${error.message}`
            ]);
            if (onUploadError) onUploadError(error);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Upload Card */}
            <Card
                title="Import or Build Timetable"
                subtitle="Upload a file, paste JSON, or extract directly from a timetable photo"
            >
                <div className="space-y-6">
                    {/* Method Selector Tabs */}
                    <div className="flex gap-2 p-1.5 bg-slate-100/90 rounded-xl border border-slate-200/80">
                        <button
                            type="button"
                            onClick={() => {
                                setInputMethod('file');
                                setJsonText('');
                                setRealTimeErrors([]);
                                setPreviewData(null);
                                setImageFile(null);
                                setImagePreview(null);
                            }}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                                inputMethod === 'file'
                                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <FileUp className="w-4 h-4 text-blue-600" />
                            Upload JSON
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setInputMethod('text');
                                setFile(null);
                                setPreviewData(null);
                                setImageFile(null);
                                setImagePreview(null);
                            }}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                                inputMethod === 'text'
                                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Code className="w-4 h-4 text-indigo-600" />
                            Paste JSON
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setInputMethod('image');
                                setFile(null);
                                setJsonText('');
                                setPreviewData(null);
                                setRealTimeErrors([]);
                            }}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                                inputMethod === 'image'
                                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Sparkles className="w-4 h-4 text-amber-500" />
                            Scan from Image
                        </button>
                    </div>

                    {/* Method 1: Image Upload */}
                    {inputMethod === 'image' && (
                        <div className="space-y-4">
                            <div className="p-4 bg-amber-50/80 border border-amber-200/80 rounded-xl text-amber-900 text-xs">
                                <div className="flex items-start gap-2.5">
                                    <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-bold text-slate-900">AI OCR Extraction</p>
                                        <p className="text-slate-600 mt-0.5">
                                            Upload an image or screenshot of your college timetable schedule. Our OCR parses class slots and converts them into an editable timetable.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-8 text-center bg-slate-50/50 hover:bg-blue-50/30 transition-all cursor-pointer">
                                <input
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/jpeg,image/jpg,image/png,image/webp"
                                    onChange={handleImageSelect}
                                    className="hidden"
                                    id="timetable-image-upload"
                                />
                                <label htmlFor="timetable-image-upload" className="cursor-pointer block">
                                    <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-3 border border-amber-200/80 shadow-sm">
                                        {imageFile ? <CheckCircle2 className="w-7 h-7" /> : <ImageIcon className="w-7 h-7" />}
                                    </div>
                                    <p className="text-sm font-bold text-slate-900 mb-1">
                                        {imageFile ? imageFile.name : 'Choose a Timetable Photo or Screenshot'}
                                    </p>
                                    <p className="text-xs text-slate-500">Supports PNG, JPG, or WebP up to 10MB</p>
                                </label>
                            </div>

                            {imagePreview && (
                                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                            <Eye className="w-4 h-4 text-slate-500" /> Image Preview
                                        </span>
                                    </div>
                                    <img
                                        src={imagePreview}
                                        alt="Timetable preview"
                                        className="w-full max-h-80 object-contain rounded-xl border border-slate-200 bg-white"
                                    />
                                    <Button
                                        onClick={handleExtractFromImage}
                                        disabled={extracting}
                                        className="w-full mt-4 gap-2"
                                    >
                                        {extracting ? (
                                            <>
                                                <RefreshCw className="w-4 h-4 animate-spin" />
                                                Parsing Timetable with AI...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="w-4 h-4 text-amber-300" />
                                                Run OCR & Extract Timetable
                                            </>
                                        )}
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Method 2: File Upload */}
                    {inputMethod === 'file' && (
                        <div className="space-y-4">
                            <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-8 text-center bg-slate-50/50 hover:bg-blue-50/30 transition-all cursor-pointer">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".json"
                                    onChange={handleFileSelect}
                                    className="hidden"
                                    id="timetable-file-upload"
                                />
                                <label htmlFor="timetable-file-upload" className="cursor-pointer block">
                                    <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-3 border border-blue-200/80 shadow-sm">
                                        {file ? <CheckCircle2 className="w-7 h-7" /> : <Upload className="w-7 h-7" />}
                                    </div>
                                    <p className="text-sm font-bold text-slate-900 mb-1">
                                        {file ? file.name : 'Choose a JSON file or drag and drop here'}
                                    </p>
                                    <p className="text-xs text-slate-500">Standard timetable .json format up to 5MB</p>
                                </label>
                            </div>

                            {previewData && (
                                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                                        <FileJson className="w-4 h-4 text-blue-600" /> File Summary
                                    </h4>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                        <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                                            <span className="text-slate-500 block">Name</span>
                                            <span className="font-bold text-slate-900 truncate block">{previewData.name || 'Untitled'}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                                            <span className="text-slate-500 block">Subjects</span>
                                            <span className="font-bold text-slate-900">{previewData.subjects?.length || 0}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                                            <span className="text-slate-500 block">Days</span>
                                            <span className="font-bold text-slate-900">
                                                {previewData.schedule?.filter(d => d.periods?.length > 0).length || 0}
                                            </span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                                            <span className="text-slate-500 block">Periods</span>
                                            <span className="font-bold text-slate-900">
                                                {previewData.schedule?.reduce((sum, day) => sum + (day.periods?.length || 0), 0) || 0}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Method 3: JSON Text Editor */}
                    {inputMethod === 'text' && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                                    <Code className="w-4 h-4 text-indigo-600" /> JSON Code
                                </label>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleLoadTemplate}
                                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
                                    >
                                        Load Sample Template
                                    </button>
                                    {isValidJson && (
                                        <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                                            <CheckCircle2 className="w-3.5 h-3.5" /> Valid JSON
                                        </span>
                                    )}
                                </div>
                            </div>

                            <textarea
                                ref={textareaRef}
                                value={jsonText}
                                onChange={(e) => setJsonText(e.target.value)}
                                placeholder="Paste or edit your timetable JSON here..."
                                className="w-full h-80 px-4 py-3 font-mono text-xs bg-slate-900 text-slate-100 border border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none resize-y"
                                spellCheck={false}
                            />

                            <div className="flex items-center justify-between text-xs text-slate-500">
                                <span>Paste raw JSON from another timetable or edit directly</span>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setJsonText('');
                                            setPreviewData(null);
                                            setRealTimeErrors([]);
                                            setIsValidJson(false);
                                        }}
                                        className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-lg"
                                    >
                                        Clear
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            try {
                                                const formatted = JSON.stringify(JSON.parse(jsonText), null, 2);
                                                setJsonText(formatted);
                                            } catch (e) {}
                                        }}
                                        disabled={!isValidJson}
                                        className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-200/80 disabled:opacity-40 rounded-lg"
                                    >
                                        Format
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Auto-generate Attendance Checkbox */}
                    <div className="flex items-start gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
                        <input
                            type="checkbox"
                            id="auto-generate-attendance"
                            checked={autoGenerateAttendance}
                            onChange={(e) => setAutoGenerateAttendance(e.target.checked)}
                            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <label htmlFor="auto-generate-attendance" className="text-xs cursor-pointer">
                            <span className="font-bold text-slate-900 block">Auto-populate this week's attendance slots</span>
                            <span className="text-slate-500 block mt-0.5">
                                Automatically creates pending attendance entries for classes scheduled this week.
                            </span>
                        </label>
                    </div>

                    {/* Alerts */}
                    {(validationErrors.length > 0 || realTimeErrors.length > 0) && (
                        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
                            <div className="flex items-center gap-1.5 font-bold mb-1">
                                <AlertCircle className="w-4 h-4 text-rose-600" /> Please address the following issues:
                            </div>
                            {[...validationErrors, ...realTimeErrors].map((err, idx) => (
                                <p key={idx} className="pl-5">• {err}</p>
                            ))}
                        </div>
                    )}

                    {successMessage && (
                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            {successMessage}
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex justify-end gap-3 pt-2">
                        <Button
                            variant="primary"
                            onClick={handleUpload}
                            disabled={
                                uploading ||
                                (inputMethod === 'file' && !file) ||
                                (inputMethod === 'text' && (!jsonText.trim() || !isValidJson || realTimeErrors.length > 0)) ||
                                (inputMethod === 'image' && !previewData)
                            }
                            className="gap-2 px-6"
                        >
                            {uploading ? (
                                <>
                                    <RefreshCw className="w-4 h-4 animate-spin" /> Saving...
                                </>
                            ) : (
                                <>
                                    <Upload className="w-4 h-4" /> Save Timetable
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </Card>

            {/* JSON Format Guide */}
            <Card title="Quick JSON Reference" subtitle="Format specification for manual import">
                <div className="bg-slate-900 text-slate-200 rounded-xl p-4 font-mono text-xs overflow-x-auto leading-relaxed">
{`{
  "name": "Spring 2026 Timetable",
  "semester": "Semester 4",
  "academicYear": "2026",
  "subjects": [
    { "name": "Data Structures", "code": "CS201", "type": "Lecture", "color": "#2563EB" },
    { "name": "Algorithms Lab", "code": "CS202", "type": "Practical", "color": "#059669" }
  ],
  "schedule": [
    {
      "day": "Monday",
      "periods": [
        { "subject": "Data Structures", "startTime": "09:00", "endTime": "10:00", "room": "LH-1" }
      ]
    }
  ]
}`}
                </div>
            </Card>
        </div>
    );
};

export default TimetableUpload;