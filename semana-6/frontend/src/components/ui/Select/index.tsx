import React from 'react'

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
}

export function Select({ label, error, options, className = '', id, ...props }: SelectProps) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={selectId} className="text-label-md text-on-surface-variant">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full rounded border px-3 py-2 text-body-md text-on-surface bg-surface-container-lowest outline-none transition-colors
          border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20
          disabled:opacity-50 ${error ? 'border-error' : ''} ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <span className="text-label-sm text-error">{error}</span>}
    </div>
  )
}
