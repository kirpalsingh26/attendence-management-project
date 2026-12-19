const Input = ({ 
  label, 
  error, 
  icon, 
  className = '', 
  ...props 
}) => {
  return (
    <div className={className}>
      {label && (
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 z-10">
            {icon}
          </div>
        )}
        <input
          className={`
            w-full py-2.5 px-3.5 border rounded-xl bg-white text-slate-900 text-sm
            placeholder:text-slate-400 transition-colors shadow-xs
            focus:outline-none focus:ring-4
            ${icon ? 'pl-10' : ''}
            ${
              error 
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10' 
                : 'border-slate-300 hover:border-slate-400 focus:border-indigo-600 focus:ring-indigo-600/10'
            }
          `}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1.5 text-xs text-rose-600 font-medium flex items-center animate-fade-in">
          <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
