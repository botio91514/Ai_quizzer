import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, BookOpen, Clock, Target, Filter, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getQuizzes, getCategories } from "@/lib/api";
import { Header } from "@/components/ui/header";

interface Quiz {
  quiz: {
    id: string;
    title: string;
    description: string;
    difficulty: string;
    timeLimit: number;
    passingScore: number;
    categoryId: string;
  };
  category: {
    name: string;
    slug: string;
  };
  questionCount: number;
}

interface Category {
  category: {
    id: string;
    name: string;
    slug: string;
  };
  quizCount: number;
}

export default function Quizzes() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filteredQuizzes, setFilteredQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
     const [selectedCategory, setSelectedCategory] = useState("all");
   const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const navigate = useNavigate();
  const { toast } = useToast();

  // Fetch quizzes and categories
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // Fetch quizzes
        const quizzesRes = await getQuizzes();
        if (quizzesRes.success) {
          setQuizzes(quizzesRes.quizzes || []);
          setFilteredQuizzes(quizzesRes.quizzes || []);
        }

                 // Fetch categories - temporarily disabled due to API issue
         // const categoriesRes = await getCategories();
         // if (categoriesRes.success) {
         //   setCategories(categoriesRes.categories || []);
         // }
      } catch (error) {
        console.error("Error fetching quizzes:", error);
        toast({
          title: "Error",
          description: "Failed to load quizzes. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [toast]);

  // Filter quizzes based on search and filters
  useEffect(() => {
    let filtered = quizzes;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter((quiz) =>
        quiz.quiz.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        quiz.quiz.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (quiz.category?.name?.toLowerCase() || "").includes(searchTerm.toLowerCase())
      );
    }

         // Filter by category
     if (selectedCategory && selectedCategory !== "all") {
       filtered = filtered.filter((quiz) => quiz.quiz.categoryId === selectedCategory);
     }

     // Filter by difficulty
     if (selectedDifficulty && selectedDifficulty !== "all") {
       filtered = filtered.filter((quiz) => quiz.quiz.difficulty === selectedDifficulty);
     }

    setFilteredQuizzes(filtered);
  }, [quizzes, searchTerm, selectedCategory, selectedDifficulty]);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "beginner":
        return "bg-green-100 text-green-800";
      case "intermediate":
        return "bg-yellow-100 text-yellow-800";
      case "advanced":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

     const clearFilters = () => {
     setSearchTerm("");
     setSelectedCategory("all");
     setSelectedDifficulty("all");
   };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-12">
          <div className="text-center space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <h2 className="text-xl font-semibold">Loading quizzes...</h2>
            <p className="text-muted-foreground">Finding the best quizzes for you</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Available Quizzes</h1>
          <p className="text-muted-foreground">
            Explore our collection of quizzes and test your knowledge
          </p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
                         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search quizzes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

                             {/* Category Filter - temporarily disabled */}
               {/* <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                 <SelectTrigger>
                   <SelectValue placeholder="All Categories" />
                 </SelectTrigger>
                                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.category.id} value={category.category.id}>
                        {category.category.name} ({category.quizCount})
                      </SelectItem>
                    ))}
                  </SelectContent>
               </Select> */}

              {/* Difficulty Filter */}
              <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                <SelectTrigger>
                  <SelectValue placeholder="All Difficulties" />
                </SelectTrigger>
                                 <SelectContent>
                   <SelectItem value="all">All Difficulties</SelectItem>
                   <SelectItem value="beginner">Beginner</SelectItem>
                   <SelectItem value="intermediate">Intermediate</SelectItem>
                   <SelectItem value="advanced">Advanced</SelectItem>
                 </SelectContent>
              </Select>

              {/* Clear Filters */}
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Count */}
        <div className="mb-4">
          <p className="text-muted-foreground">
            Showing {filteredQuizzes.length} of {quizzes.length} quizzes
          </p>
        </div>

        {/* Quizzes Grid */}
        {filteredQuizzes.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No quizzes found</h3>
              <p className="text-muted-foreground mb-4">
                Try adjusting your search or filters to find more quizzes.
              </p>
              <Button onClick={clearFilters}>Clear All Filters</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredQuizzes.map((quiz) => (
              <Card key={quiz.quiz.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2">{quiz.quiz.title}</CardTitle>
                      <CardDescription className="line-clamp-2">
                        {quiz.quiz.description}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Category and Difficulty */}
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{quiz.category?.name || "Uncategorized"}</Badge>
                    <Badge className={getDifficultyColor(quiz.quiz.difficulty)}>
                      {quiz.quiz.difficulty}
                    </Badge>
                  </div>

                  {/* Quiz Stats */}
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                      <span>{quiz.questionCount} questions</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{quiz.quiz.timeLimit} min</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Target className="h-4 w-4 text-muted-foreground" />
                      <span>{quiz.quiz.passingScore}% pass</span>
                    </div>
                  </div>

                  {/* Take Quiz Button */}
                  <Button 
                    className="w-full" 
                    onClick={() => navigate(`/quiz/${quiz.quiz.id}`)}
                  >
                    Take Quiz
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
