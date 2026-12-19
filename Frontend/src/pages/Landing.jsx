import { Link } from 'react-router-dom';
import { CheckSquare, Calendar, BarChart3, Users, ArrowRight, Sparkles, Zap, Shield, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Landing = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <CheckSquare className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-none">
                Attendance<span className="text-indigo-600">Pro</span>
              </span>
              <span className="text-[11px] text-slate-500 font-medium mt-0.5">
                Track • Manage • Analyze
              </span>
            </div>
          </Link>

          <div className="flex items-center space-x-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-indigo-600 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                >
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28 text-center bg-white border-b border-slate-200/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold mb-6 animate-fade-in">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Built Specifically for College Students</span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-6">
            Never Fall Below Your <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600">
              75% Attendance Goal
            </span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed mb-8">
            Manage your weekly class timetable, record presence with one tap, and get instant calculations on how many classes you can skip or must attend.
          </p>

          {!isAuthenticated && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-12">
              <Link
                to="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>Start Free Today</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-bold border border-slate-200 transition-colors"
              >
                Sign In to Account
              </Link>
            </div>
          )}

          {/* Stat Badges */}
          <div className="grid grid-cols-3 gap-4 max-w-xl mx-auto pt-6 border-t border-slate-100">
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">75%</div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Threshold Guardian</p>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-indigo-600">1-Tap</div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Quick Marking</p>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">100%</div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Free & Secure</p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Features</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1 mb-3">
            Designed for Speed and Peace of Mind
          </h2>
          <p className="text-sm text-slate-500">
            Everything you need to stay on top of your attendance requirements with zero stress.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <FeatureCard
            icon={<Calendar className="w-6 h-6 text-blue-600" />}
            iconBg="bg-blue-50 border-blue-100"
            title="Interactive Timetable"
            description="Build your custom weekly class matrix with start/end times, faculty names, and lecture halls."
          />
          <FeatureCard
            icon={<CheckSquare className="w-6 h-6 text-emerald-600" />}
            iconBg="bg-emerald-50 border-emerald-100"
            title="Instant Tap Marking"
            description="Mark attended or missed classes with satisfying one-click buttons. Quick, clean, and reliable."
          />
          <FeatureCard
            icon={<BarChart3 className="w-6 h-6 text-indigo-600" />}
            iconBg="bg-indigo-50 border-indigo-100"
            title="Target Calculator"
            description="Simulates exactly how many more classes you need to attend consecutively to hit 75%, 80%, or 90%."
          />
          <FeatureCard
            icon={<Users className="w-6 h-6 text-violet-600" />}
            iconBg="bg-violet-50 border-violet-100"
            title="Share with Classmates"
            description="Export and generate one-click share links for friends in your section to import the entire timetable."
          />
        </div>

        {/* Benefits Row */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Zero Lag</h4>
              <p className="text-xs text-slate-500">Optimized for fast daily logging</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Private & Secure</h4>
              <p className="text-xs text-slate-500">JWT-secured database isolation</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Holiday Detection</h4>
              <p className="text-xs text-slate-500">Flag off-days without harming averages</p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      {!isAuthenticated && (
        <section className="bg-white border-t border-slate-200 py-16">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-extrabold text-slate-900 mb-3">
              Ready to Upgrade Your Academic Routine?
            </h2>
            <p className="text-sm text-slate-500 max-w-lg mx-auto mb-6">
              Create your account in 30 seconds and take total control over your attendance numbers.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center space-x-2 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-600/20 transition-all"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 py-8 bg-white text-center text-xs text-slate-400">
        <p>&copy; 2026 AttendancePro. Built for students with precision.</p>
      </footer>
    </div>
  );
};

const FeatureCard = ({ icon, iconBg, title, description }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between">
      <div>
        <div className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-4 ${iconBg}`}>
          {icon}
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-2">
          {title}
        </h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
};

export default Landing;
