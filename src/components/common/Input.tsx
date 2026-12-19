import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...rest }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900',
        'border-slate-200 dark:border-slate-700',
        'text-sm text-slate-900 dark:text-slate-100',
        'placeholder:text-slate-400 dark:placeholder:text-slate-500',
        'transition-colors',
        'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
        'disabled:bg-slate-50 disabled:text-slate-400',
        className,
      )}
      {...rest}
    />
  ),
)
Input.displayName = 'Input'

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, rows = 4, ...rest }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        'w-full px-3 py-2 rounded-lg border bg-white dark:bg-slate-900',
        'border-slate-200 dark:border-slate-700',
        'text-sm text-slate-900 dark:text-slate-100',
        'placeholder:text-slate-400 dark:placeholder:text-slate-500',
        'transition-colors resize-y min-h-[80px]',
        'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
        className,
      )}
      {...rest}
    />
  ),
)
Textarea.displayName = 'Textarea'

export const Label = ({ children, htmlFor, required }: { children: React.ReactNode; htmlFor?: string; required?: boolean }) => (
  <label htmlFor={htmlFor} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
    {children}
    {required && <span className="ml-0.5 text-rose-500">*</span>}
  </label>
)
