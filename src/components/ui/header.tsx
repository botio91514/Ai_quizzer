import React from 'react'
import { Link } from 'react-router-dom'
import { Button } from './enhanced-button'
import { Navigation, UserNavigation } from './navigation'
import { ThemeToggle } from './theme-toggle'
import { Sparkles, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'

interface HeaderProps {
  className?: string
  showNavigation?: boolean
}

export const Header: React.FC<HeaderProps> = ({ className = '', showNavigation = true }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { isAuthenticated } = useAuth()

  return (
    <header className={`bg-background border-b border-border sticky top-0 z-40 backdrop-blur-sm ${className}`}>
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={isAuthenticated ? "/dashboard" : "/"} className="flex items-center space-x-3 group">
            <div className="bg-gradient-primary rounded-lg p-2 group-hover:scale-110 transition-transform duration-300">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold text-foreground">AI Quizzer</h1>
              <p className="text-xs text-muted-foreground">Learn Smarter</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          {showNavigation && (
            <div className="hidden lg:flex items-center space-x-8">
              <Navigation />
            </div>
          )}

          {/* Right Side Actions */}
          <div className="flex items-center space-x-4">
            <ThemeToggle />
            {showNavigation && (
              <>
                <Link to="/create-quiz" className="hidden sm:flex">
                <Button variant="corporate" size="sm" className="hidden sm:flex">
                  Create Quiz
                </Button>
                </Link>
                <UserNavigation />
              </>
            )}
            
            {/* Mobile Menu Toggle */}
            {showNavigation && (
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && showNavigation && (
          <div className="lg:hidden border-t border-border py-4">
            <div className="space-y-4">
              <Navigation />
              <div className="pt-4 border-t border-border">
                <Link to="/create-quiz">
                  <Button variant="corporate" size="sm" className="w-full">
                    Create Quiz
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

export const PageHeader: React.FC<{
  title: string
  description?: string
  children?: React.ReactNode
  breadcrumb?: { name: string; href?: string }[]
}> = ({ title, description, children, breadcrumb }) => {
  return (
    <div className="bg-background border-b border-border">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            {breadcrumb && (
              <nav className="flex items-center space-x-2 text-sm text-muted-foreground">
                {breadcrumb.map((item, index) => (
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
            )}
            <h1 className="text-3xl font-bold text-foreground">{title}</h1>
            {description && (
              <p className="text-lg text-muted-foreground max-w-2xl">{description}</p>
            )}
          </div>
          {children && (
            <div className="flex items-center space-x-4">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
