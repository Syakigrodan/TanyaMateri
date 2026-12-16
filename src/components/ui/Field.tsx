'use client'

import { cloneElement, forwardRef, isValidElement, useId } from 'react'
import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'

type ControlProps = {
  id?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export type FieldProps = {
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
  className?: string
}

export function Field({ label, hint, error, children, className = '' }: FieldProps) {
  const generatedId = useId()
  const childProps = isValidElement<ControlProps>(children) ? children.props : null
  const controlId = childProps?.id ?? generatedId
  const describedBy = error
    ? `${controlId}-error`
    : hint
      ? `${controlId}-hint`
      : undefined

  const control = isValidElement<ControlProps>(children)
    ? cloneElement(children, {
        id: controlId,
        'aria-invalid': error ? true : undefined,
        'aria-describedby':
          [childProps?.['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined,
      })
    : children

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={controlId} className="text-sm font-medium text-ink">
        {label}
      </label>
      {control}
      {hint && !error && (
        <p id={`${controlId}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${controlId}-error`} role="alert" className="text-xs text-[var(--danger)]">
          {error}
        </p>
      )}
    </div>
  )
}

const controlBase =
  'w-full rounded-md border border-border bg-surface px-3 py-2 text-base sm:text-sm text-ink placeholder:text-muted transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[var(--danger)]'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = '', ...rest }, ref) {
    return <input ref={ref} className={`${controlBase} ${className}`} {...rest} />
  },
)

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className = '', rows = 4, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`${controlBase} resize-y ${className}`}
      {...rest}
    />
  )
})
