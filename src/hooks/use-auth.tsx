import { useState, useEffect } from 'react'
import { getToken, clearToken } from '@/lib/api'

interface User {
  id: string
  email: string
  username: string
  firstName?: string
  lastName?: string
  role: string
}

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    if (token) {
      try {
        // Decode the JWT token to get user information (browser-compatible)
        const base64Url = token.split('.')[1]
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
        }).join(''))
        
        const decoded = JSON.parse(jsonPayload)
        if (decoded && decoded.userId) {
          setUser({
            id: decoded.userId,
            email: decoded.email,
            username: decoded.username || '',
            firstName: decoded.firstName,
            lastName: decoded.lastName,
            role: decoded.role
          })
          setIsAuthenticated(true)
        } else {
          setIsAuthenticated(false)
          setUser(null)
          clearToken() // Clear invalid token
        }
      } catch (error) {
        console.error('Error decoding token:', error)
        setIsAuthenticated(false)
        setUser(null)
        clearToken() // Clear invalid token
      }
    } else {
      setIsAuthenticated(false)
      setUser(null)
    }
    setIsLoading(false)
  }, [])

  const logout = () => {
    clearToken()
    setIsAuthenticated(false)
    setUser(null)
    window.location.href = '/'
  }

  return {
    isAuthenticated,
    user,
    isLoading,
    logout
  }
}
