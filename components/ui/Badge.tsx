import { cn } from '@/lib/utils'

interface BadgeProps {
  variant?: 'approved' | 'rejected' | 'pending' | 'draft' | 'finalized'
  children: React.ReactNode
  className?: string
}

const variantClasses = {
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  pending: 'bg-yellow-100 text-yellow-800',
  draft: 'bg-gray-100 text-gray-700',
  finalized: 'bg-blue-100 text-blue-800',
}

export function Badge({ variant = 'pending', children, className }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', variantClasses[variant], className)}>
      {children}
    </span>
  )
}
