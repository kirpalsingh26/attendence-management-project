import { useState, useEffect } from 'react';
import { User, Lock, Share2, Copy, Download, CheckCircle, LogOut, CheckCircle2, AlertCircle, Link as LinkIcon, Eye, Trash2, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userAPI, timetableAPI } from '../api';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';

const Settings = () => {
  const { user, updateUser, logout } = useAuth();
  
  const [profileData, setProfileData] = useState({
    username: '',
    semesterStartDate: '',
    semesterEndDate: ''
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Share Timetable state
  const [shareLoading, setShareLoading] = useState(false);
  const [shareSuccess, setShareSuccess] = useState('');
  const [shareError, setShareError] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [importLink, setImportLink] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [myShares, setMyShares] = useState([]);

  useEffect(() => {
    if (user) {
      setProfileData({
        username: user.username || '',
        semesterStartDate: user.semesterStartDate ? new Date(user.semesterStartDate).toISOString().split('T')[0] : '',
        semesterEndDate: user.semesterEndDate ? new Date(user.semesterEndDate).toISOString().split('T')[0] : ''
      });
      loadMyShares();
    }
  }, [user]);

  const loadMyShares = async () => {
    try {
      const res = await timetableAPI.getMyShares();
      if (res.data.success) {
        setMyShares(res.data.shares || []);
      }
    } catch (err) {
      console.warn('Could not fetch shares:', err.message);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await userAPI.updateProfile(profileData);
      updateUser(response.data.user);
      setSuccess('Profile and semester schedule updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await userAPI.updatePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      setSuccess('Password updated successfully!');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateShareLink = async () => {
    setShareLoading(true);
    setShareError('');
    setShareSuccess('');

    try {
      const response = await timetableAPI.generateShareLink({ permissions: 'import' });
      const fullShareUrl = `${window.location.origin}/share/${response.data.shareId}`;
      setGeneratedLink(fullShareUrl);
      setShareSuccess('Share link created! Copied to clipboard.');
      await navigator.clipboard.writeText(fullShareUrl);
      await loadMyShares();
      setTimeout(() => setShareSuccess(''), 3000);
    } catch (err) {
      setShareError(err.response?.data?.message || 'Failed to generate share link. Make sure you have created a timetable first.');
    } finally {
      setShareLoading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(generatedLink);
      setShareSuccess('Link copied to clipboard!');
      setTimeout(() => setShareSuccess(''), 2000);
    } catch (err) {
      setShareError('Failed to copy link');
    }
  };

  const handleRevokeShare = async (shareId) => {
    if (!window.confirm('Revoke this share link? Anyone with the link will no longer be able to access it.')) {
      return;
    }

    try {
      await timetableAPI.revokeShareLink(shareId);
      setShareSuccess('Share link revoked.');
      await loadMyShares();
      setTimeout(() => setShareSuccess(''), 3000);
    } catch (err) {
      setShareError(err.response?.data?.message || 'Failed to revoke link');
    }
  };

  const handleImportTimetable = async () => {
    if (!importLink.trim()) {
      setShareError('Please enter a share link');
      return;
    }

    const shareIdMatch = importLink.match(/\/share\/([^/?]+)/);
    if (!shareIdMatch) {
      setShareError('Invalid share link format. Expected format: .../share/<id>');
      return;
    }

    const shareId = shareIdMatch[1];
    if (!window.confirm('This will replace your current timetable with the shared one. Continue?')) {
      return;
    }

    setImportLoading(true);
    setShareError('');
    try {
      await timetableAPI.importSharedTimetable(shareId);
      setShareSuccess('Timetable imported successfully! Redirecting...');
      setImportLink('');
      setTimeout(() => {
        window.location.href = '/timetable';
      }, 1500);
    } catch (err) {
      setShareError(err.response?.data?.message || 'Failed to import timetable');
    } finally {
      setImportLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = '/login';
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-16">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Account Settings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your personal profile, semester calendar, and timetable sharing
          </p>
        </div>

        {/* Feedback alerts */}
        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center text-rose-800 text-xs font-semibold animate-fade-in shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 mr-2.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center text-emerald-800 text-xs font-semibold animate-fade-in shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-2.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="space-y-6">
          {/* Profile Card */}
          <Card title="Profile & Semester Setup" subtitle="Update your display name and academic term dates">
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <Input
                label="Username"
                value={profileData.username}
                onChange={(e) => setProfileData({ ...profileData, username: e.target.value })}
                icon={<User className="w-4 h-4 text-slate-400" />}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Semester Start Date
                  </label>
                  <input
                    type="date"
                    value={profileData.semesterStartDate}
                    onChange={(e) => setProfileData({ ...profileData, semesterStartDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Semester End Date
                  </label>
                  <input
                    type="date"
                    value={profileData.semesterEndDate}
                    onChange={(e) => setProfileData({ ...profileData, semesterEndDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                  />
                </div>
              </div>

              <div className="pt-2">
                <p className="text-xs text-slate-500 mb-4">
                  Account Email: <strong>{user?.email}</strong> (verified account)
                </p>
                <Button type="submit" disabled={loading} variant="primary" size="md">
                  {loading ? 'Saving...' : 'Update Profile'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Share & Import Timetable */}
          <Card title="Share & Import Timetable" subtitle="Collaborate with batchmates by sharing your class schedule">
            {shareError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                {shareError}
              </div>
            )}
            {shareSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-medium">
                {shareSuccess}
              </div>
            )}

            <div className="space-y-6">
              {/* Generate link */}
              <div>
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Create Shareable Link
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button 
                    onClick={handleGenerateShareLink} 
                    disabled={shareLoading} 
                    variant="outline" 
                    size="md"
                    className="gap-2 shrink-0"
                  >
                    <Share2 className="w-4 h-4 text-indigo-600" />
                    {shareLoading ? 'Generating...' : 'Generate New Link'}
                  </Button>

                  {generatedLink && (
                    <div className="flex-1 flex items-center space-x-2">
                      <input
                        type="text"
                        readOnly
                        value={generatedLink}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-700 font-mono select-all"
                      />
                      <Button onClick={handleCopyLink} variant="secondary" size="md" title="Copy to clipboard">
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Shares List */}
              {myShares.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Your Active Share Links ({myShares.filter(s => s.isValid).length})
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {myShares.map((s) => (
                      <div
                        key={s.shareId}
                        className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <LinkIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                          <div>
                            <span className="font-bold text-slate-900">{s.timetableName || 'Timetable'}</span>
                            <span className="text-slate-400 ml-2 font-mono">{s.shareId}</span>
                            <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                              <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {s.viewCount || 0} views</span>
                              <span className="flex items-center gap-1"><Download className="w-3 h-3" /> {s.importCount || 0} imports</span>
                              <span>{s.isValid ? 'Active' : 'Revoked'}</span>
                            </div>
                          </div>
                        </div>

                        {s.isValid && (
                          <button
                            onClick={() => handleRevokeShare(s.shareId)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                            title="Revoke link"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Import Link */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Import Friend's Timetable
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={importLink}
                    onChange={(e) => setImportLink(e.target.value)}
                    placeholder="Paste share link e.g. http://.../share/abc123xyz"
                    className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs font-mono"
                  />
                  <Button 
                    onClick={handleImportTimetable} 
                    disabled={importLoading} 
                    variant="primary" 
                    size="md"
                    className="gap-2 shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    {importLoading ? 'Importing...' : 'Import Timetable'}
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Password Card (Local Auth) */}
          {user?.authProvider === 'local' && (
            <Card title="Change Password" subtitle="Keep your credentials secure">
              <form onSubmit={handlePasswordUpdate} className="space-y-4">
                <Input
                  label="Current Password"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  icon={<Lock className="w-4 h-4 text-slate-400" />}
                  required
                />
                <Input
                  label="New Password"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  icon={<Lock className="w-4 h-4 text-slate-400" />}
                  required
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  icon={<Lock className="w-4 h-4 text-slate-400" />}
                  required
                />

                <Button type="submit" disabled={loading} variant="primary" size="md">
                  {loading ? 'Updating...' : 'Change Password'}
                </Button>
              </form>
            </Card>
          )}

          {/* Session & Logout */}
          <Card title="Current Session" subtitle="Account identity information">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Signed in as {user?.username}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Auth Method: <span className="capitalize font-semibold text-slate-700">{user?.authProvider}</span> • Email: <span className="font-semibold text-slate-700">{user?.email}</span>
                </p>
              </div>

              <button
                onClick={handleLogout}
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-xl text-xs font-bold transition-colors shadow-2xs"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Settings;