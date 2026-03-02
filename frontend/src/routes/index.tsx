import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { isAuthenticated } from '../utils/auth'

export const Route = createFileRoute('/')({ component: IndexRedirect })

function IndexRedirect() {
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated()) {
      navigate({ to: '/dashboard' })
    } else {
      navigate({ to: '/login' })
    }
  }, [navigate])

  return null
}
