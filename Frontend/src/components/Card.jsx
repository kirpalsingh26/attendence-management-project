const Card = ({ children, className = '', title, subtitle, action }) => {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 sm:p-7 transition-all duration-200 ${className}`}>
      {(title || subtitle || action) && (
        <div className="mb-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            {title && (
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-500 mt-1 font-normal leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};

export default Card;
