import { createFileRoute, redirect } from '@tanstack/react-router'
import { isAuthenticated } from '../utils/auth'

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    if (typeof window !== 'undefined') {
      if (isAuthenticated()) {
        throw redirect({ to: '/dashboard' })
      } else {
        throw redirect({ to: '/login' })
      }
    }
  },
  component: () => null,
})
