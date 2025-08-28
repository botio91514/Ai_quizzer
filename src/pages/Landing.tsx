import { Button } from "@/components/ui/enhanced-button"
import { Card, CardContent } from "@/components/ui/card"
import { Header } from "@/components/ui/header"
import { Footer } from "@/components/ui/footer"
import { Sparkles, Brain, Trophy, Users, ArrowRight, Zap, Target, BookOpen, CheckCircle, Star } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useEffect } from "react"
import { getToken } from "@/lib/api"
import heroImage from "@/assets/hero-illustration.jpg"

const Landing = () => {
  const navigate = useNavigate()

  // Redirect authenticated users to dashboard
  useEffect(() => {
    const token = getToken()
    if (token) {
      navigate('/dashboard')
    }
  }, [navigate])

  const features = [
    {
      icon: Brain,
      title: "AI-Powered Generation",
      description: "Create personalized quizzes instantly with advanced AI that adapts to your learning style and knowledge level",
      highlight: "Instant Creation"
    },
    {
      icon: Target,
      title: "Smart Analytics",
      description: "Get detailed insights into your performance with comprehensive analytics and personalized improvement recommendations",
      highlight: "Data-Driven"
    },
    {
      icon: Trophy,
      title: "Gamified Learning",
      description: "Earn achievements, unlock badges, and compete on leaderboards while building your knowledge systematically",
      highlight: "Engaging"
    },
    {
      icon: BookOpen,
      title: "Progress Tracking",
      description: "Monitor your learning journey with detailed progress reports and adaptive difficulty adjustments",
      highlight: "Personalized"
    }
  ]

  const testimonials = [
    {
      name: "Sarah Chen",
      role: "Software Engineer",
      company: "TechCorp",
      content: "AI Quizzer helped me prepare for my technical interviews. The AI-generated questions were spot-on!",
      rating: 5
    },
    {
      name: "Marcus Rodriguez",
      role: "Student",
      company: "University of Technology",
      content: "The progress tracking and personalized feedback have improved my study efficiency by 40%.",
      rating: 5
    },
    {
      name: "Dr. Emily Watson",
      role: "Professor",
      company: "Learning Institute",
      content: "I use AI Quizzer to create assessments for my students. It saves me hours of preparation time.",
      rating: 5
    }
  ]

  return (
    <div className="min-h-screen bg-background scrollbar-professional">
      <Header showNavigation={false} />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-hero">
        <div className="absolute inset-0 bg-black/10" />
        <div className="relative container mx-auto container-padding section-padding">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="text-center lg:text-left space-y-8">
              <div className="inline-flex items-center gap-3 bg-white/20 backdrop-blur-sm rounded-full px-6 py-3 border border-white/30">
                <Sparkles className="h-5 w-5 text-white" />
                <span className="text-white font-medium text-sm">AI-Powered Learning Platform</span>
              </div>
              
              <div className="space-y-6">
                <h1 className="text-4xl lg:text-6xl font-bold text-white leading-tight">
                  Master Any Subject with
                  <span className="block text-gradient-hero">
                    AI-Powered Quizzes
                  </span>
                </h1>
                
                <p className="text-xl text-white/90 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                  Transform your learning experience with intelligent quizzes that adapt to your knowledge level, 
                  provide instant feedback, and track your progress with precision.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Button 
                  variant="corporate" 
                  size="xl"
                  onClick={() => navigate("/signup")}
                  className="group"
                >
                  Start Learning Free
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button 
                  variant="outline" 
                  size="xl"
                  className="bg-white/10 border-white/30 text-white hover:bg-white/20 hover:border-white/50"
                  onClick={() => navigate("/login")}
                >
                  Sign In
                </Button>
              </div>

              <div className="flex items-center justify-center lg:justify-start gap-8 text-white/80 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <span>Free forever plan</span>
                </div>
              </div>
            </div>
            
            <div className="relative animate-fade-in">
              <div className="relative">
                <img 
                  src={heroImage}
                  alt="AI Assistant helping student with quizzes"
                  className="w-full max-w-lg mx-auto rounded-2xl shadow-2xl"
                />
                <div className="absolute -top-4 -right-4 bg-success text-success-foreground rounded-full p-4 shadow-lg">
                  <Zap className="h-6 w-6" />
                </div>
                <div className="absolute -bottom-4 -left-4 bg-white rounded-lg p-3 shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      <div className="w-8 h-8 rounded-full bg-primary/20 border-2 border-white"></div>
                      <div className="w-8 h-8 rounded-full bg-accent/20 border-2 border-white"></div>
                      <div className="w-8 h-8 rounded-full bg-success/20 border-2 border-white"></div>
                    </div>
                    <div className="text-xs">
                      <div className="font-semibold text-foreground">5,000+</div>
                      <div className="text-muted-foreground">Active learners</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-padding bg-background">
        <div className="container mx-auto container-padding">
          <div className="text-center mb-20">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-6">
              Why Choose AI Quizzer?
            </h2>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Experience the future of learning with our intelligent platform designed to accelerate your knowledge acquisition
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="card-professional-elevated hover-lift group">
                <CardContent className="p-8 text-center space-y-4">
                  <div className="bg-gradient-primary rounded-2xl p-4 w-fit mx-auto group-hover:scale-110 transition-transform duration-300">
                    <feature.icon className="h-8 w-8 text-white" />
                  </div>
                  <div className="space-y-3">
                    <h3 className="font-semibold text-xl text-foreground">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                    <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium">
                      {feature.highlight}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="section-padding bg-slate-50">
        <div className="container mx-auto container-padding">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-6">
              Trusted by Learners Worldwide
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              See what our community has to say about their learning experience
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="card-professional-elevated hover-lift">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-1">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-warning text-warning" />
                    ))}
                  </div>
                  <p className="text-muted-foreground leading-relaxed italic">
                    "{testimonial.content}"
                  </p>
                  <div className="pt-4 border-t border-border/50">
                    <div className="font-semibold text-foreground">{testimonial.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {testimonial.role} at {testimonial.company}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="section-padding bg-background">
        <div className="container mx-auto container-padding">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center space-y-2">
              <div className="text-3xl md:text-4xl font-bold text-primary">50K+</div>
              <div className="text-muted-foreground text-sm">Active Learners</div>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl md:text-4xl font-bold text-success">1M+</div>
              <div className="text-muted-foreground text-sm">Quizzes Taken</div>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl md:text-4xl font-bold text-accent">95%</div>
              <div className="text-muted-foreground text-sm">Satisfaction Rate</div>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl md:text-4xl font-bold text-warning">40%</div>
              <div className="text-muted-foreground text-sm">Average Improvement</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding bg-gradient-hero">
        <div className="container mx-auto container-padding text-center">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="space-y-6">
              <h2 className="text-3xl lg:text-4xl font-bold text-white">
                Ready to Transform Your Learning?
              </h2>
              <p className="text-xl text-white/90 leading-relaxed">
                Join thousands of learners who've already improved their knowledge and skills with AI Quizzer
              </p>
            </div>
            
            <div className="flex items-center justify-center gap-8 text-white/80">
              <div className="flex -space-x-3">
                <div className="w-12 h-12 rounded-full bg-white/20 border-2 border-white shadow-lg"></div>
                <div className="w-12 h-12 rounded-full bg-white/20 border-2 border-white shadow-lg"></div>
                <div className="w-12 h-12 rounded-full bg-white/20 border-2 border-white shadow-lg"></div>
              </div>
              <div className="text-left">
                <div className="font-semibold text-white">Join 5,000+ Happy Learners</div>
                <div className="text-sm text-white/80">Start your journey today</div>
              </div>
            </div>
            
            <Button 
              variant="corporate" 
              size="xl"
              onClick={() => navigate("/login")}
              className="bg-white text-primary hover:bg-white/90 shadow-2xl"
            >
              Get Started Now - It's Free
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default Landing