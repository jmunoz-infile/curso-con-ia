import React from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  maxLength?: number
  currentLength?: number
}

export function Input({ label, error, helperText, maxLength, currentLength, className = '', id, ...props }: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={inputId} className="text-label-md text-on-surface-variant">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded border px-3 py-2 text-body-md text-on-surface bg-surface-container-lowest outline-none transition-colors
          border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20
          disabled:opacity-50 ${error ? 'border-error' : ''} ${className}`}
        maxLength={maxLength}
        {...props}
      />
      {maxLength && currentLength !== undefined && (
        <span className="text-label-sm text-on-surface-variant text-right">{currentLength} / {maxLength}</span>
      )}
      {error && <span className="text-label-sm text-error">{error}</span>}
      {helperText && !error && <span className="text-label-sm text-on-surface-variant">{helperText}</span>}
    </div>
  )
}
