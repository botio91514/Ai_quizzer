import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from './enhanced-button'
import { 
  LayoutDashboard, 
  BookOpen, 
  Trophy, 
  History, 
  User, 
  Settings, 
  LogOut,
  Menu,
  X,
  BarChart3
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'

interface NavigationItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  description?: string
}

const navigation: NavigationItem[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, description: 'Overview and progress' },
  { name: 'Quizzes', href: '/quizzes', icon: BookOpen, description: 'Take and create quizzes' },
  { name: 'Leaderboard', href: '/leaderboard', icon: Trophy, description: 'Global rankings' },
  { name: 'History', href: '/history', icon: History, description: 'Past performances' },
  { name: 'Analytics', href: '/analytics', icon: BarChart3, description: 'Performance insights' },
]

interface NavigationProps {
  className?: string
}

export const Navigation: React.FC<NavigationProps> = ({ className }) => {
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <>
      {/* Desktop Navigation */}
      <nav className={`hidden lg:flex flex-row space-x-2 ${className}`}>
        {navigation.map((item) => {
          const isActive = location.pathname === item.href
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
            >
              <item.icon className="h-5 w-5" />
              <span>{item.name}</span>
            </Link>
          )
        })}
      </nav>

      {/* Mobile Navigation Toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>

      {/* Mobile Navigation Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 bg-background border-b border-border shadow-lg z-50">
          <div className="container mx-auto px-4 py-4">
            <nav className="space-y-2">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
                  >
                    <item.icon className="h-5 w-5" />
                    <div className="flex-1 text-left">
                      <span className="font-medium">{item.name}</span>
                      {item.description && (
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      )}
                    </div>
                  </Link>
                )
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  )
}

export const UserNavigation: React.FC = () => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const { logout } = useAuth()

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
        className="relative"
      >
        <User className="h-5 w-5" />
      </Button>

      {isUserMenuOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-background border border-border rounded-lg shadow-lg z-50">
          <div className="p-2 space-y-1">
            <Link
              to="/profile"
              className="nav-item"
              onClick={() => setIsUserMenuOpen(false)}
            >
              <User className="h-4 w-4" />
              <span>Profile</span>
            </Link>
            <Link
              to="/settings"
              className="nav-item"
              onClick={() => setIsUserMenuOpen(false)}
            >
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </Link>
            <div className="border-t border-border my-1" />
            <button
              className="nav-item text-destructive hover:text-destructive"
              onClick={() => {
                logout()
                setIsUserMenuOpen(false)
              }}
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export const Breadcrumb: React.FC<{ items: { name: string; href?: string }[] }> = ({ items }) => {
  return (
    <nav className="flex items-center space-x-2 text-sm text-muted-foreground">
      {items.map((item, index) => (
        <React.Fragment key={item.name}>
          {index > 0 && <span>/</span>}
          {item.href ? (
            <Link
              to={item.href}
              className="hover:text-foreground transition-colors"
            >
              {item.name}
            </Link>
          ) : (
            <span className="text-foreground font-medium">{item.name}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  )
}
