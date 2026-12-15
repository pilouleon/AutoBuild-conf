// Utilitaire de classes de shadcn/ui : fusionne les classes Tailwind en résolvant les conflits.
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
