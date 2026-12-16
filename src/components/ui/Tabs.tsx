'use client'

import type { KeyboardEvent } from 'react'

export type TabItem = { id: string; label: string }

export type TabsProps = {
  items: TabItem[]
  value: string
  onChange: (id: string) => void
  className?: string
  'aria-label'?: string
}

export function Tabs({
  items,
  value,
  onChange,
  className = '',
  'aria-label': ariaLabel = 'Tab',
}: TabsProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const delta = event.key === 'ArrowRight' ? 1 : -1
    const nextIndex = (index + delta + items.length) % items.length
    const next = items[nextIndex]
    if (!next) return
    onChange(next.id)
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [nextIndex]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap gap-1 rounded-lg border border-border bg-surface p-1 ${className}`}
    >
      {items.map((item, index) => {
        const selected = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              selected
                ? 'bg-accent-soft text-accent shadow-sm'
                : 'text-muted hover:bg-surface-alt hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
