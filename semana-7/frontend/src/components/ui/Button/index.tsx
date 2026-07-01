import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
}

const variantClasses = {
  primary: 'bg-primary text-on-primary hover:bg-primary-container active:opacity-90',
  secondary: 'bg-surface-container text-on-surface hover:bg-surface-container-high',
  ghost: 'bg-transparent text-primary hover:bg-surface-container-low',
}

const sizeClasses = {
  sm: 'px-3 py-1.5 text-label-md',
  md: 'px-4 py-2 text-body-md',
  lg: 'px-6 py-3 text-body-lg',
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center gap-2 rounded font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
