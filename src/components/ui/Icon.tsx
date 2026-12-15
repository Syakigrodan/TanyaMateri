import type { ComponentPropsWithoutRef } from 'react'
import type { LucideIcon } from 'lucide-react'

export type IconProps = Omit<ComponentPropsWithoutRef<'svg'>, 'strokeWidth'> & {
  icon: LucideIcon
  size?: number
  strokeWidth?: number
}

/** Unified lucide wrapper: one stroke weight and one sizing rule everywhere. */
export function Icon({
  icon: Glyph,
  size = 18,
  strokeWidth = 1.8,
  className,
  ...rest
}: IconProps) {
  return (
    <Glyph
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden="true"
      {...rest}
    />
  )
}
