'use client'

import type { InputHTMLAttributes } from 'react'

type BeCheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: string
  disabled?: boolean
}

export function BeCheckbox({ label, disabled, className, id, ...inputProps }: BeCheckboxProps) {
  const inputId = id ?? inputProps.name
  return (
    <label
      className={`be-checkbox${disabled ? ' be-checkbox-disabled' : ''}${className ? ` ${className}` : ''}`}
      htmlFor={inputId}
    >
      <input type="checkbox" id={inputId} disabled={disabled} {...inputProps} />
      <span className="be-checkbox-box" aria-hidden />
      {label != null && <span className="be-checkbox-label">{label}</span>}
    </label>
  )
}