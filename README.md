# AI Quiz Application

A modern, interactive quiz application built with React, TypeScript, and Node.js. Features include dynamic quiz taking, real-time leaderboards, detailed history tracking, and comprehensive analytics.

## 🚀 Quick Start

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database
- npm or yarn package manager

### Database Setup

1. **Create a PostgreSQL database**
   ```bash
   createdb ai_quizzer
   ```

2. **Set up environment variables**
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL=postgresql://username:password@localhost:5432/ai_quizzer
   JWT_SECRET=your-secret-key-here
   API_PORT=3001
   CORS_ORIGIN=http://localhost:5173
   ```

3. **Run database migrations**
   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. **Seed the database with sample data**
   ```bash
   npm run seed:sample
   ```

### Application Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the development server**
   ```bash
   # Start both frontend and backend
   npm run dev:full
   
   # Or start them separately:
   npm run dev          # Frontend only
   npm run dev:server   # Backend only
   ```

3. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001
   - Health check: http://localhost:3001/health

## ✨ Features

### 1. Quiz System
- **Real API Integration**: Quizzes fetch data from the backend instead of using hardcoded data
- **Dynamic Questions**: Questions and answers are loaded from the database
- **Score Calculation**: Automatic scoring with percentage calculation
- **Timer Support**: Configurable time limits per quiz
- **Multiple Choice Questions**: Support for various question types

### 2. Leaderboard System
- **Global Rankings**: View all users ranked by points and scores
- **Weekly Rankings**: See who's been most active this week
- **User Statistics**: Individual user stats with ranking percentage
- **Real-time Updates**: Leaderboard updates when users complete quizzes
- **Category-specific Rankings**: Filter leaderboards by quiz categories

### 3. History System
- **Quiz History**: Track all completed quiz attempts
- **Advanced Filtering**: Filter by subject, difficulty, and date
- **Search Functionality**: Search through quiz history
- **Pagination**: Load more results as needed
- **Detailed Analytics**: View scores, time spent, and performance metrics

### 4. User Management
- **User Registration & Login**: Secure authentication system
- **Profile Management**: User profiles with avatars and preferences
- **Achievement System**: Track user accomplishments and streaks
- **Role-based Access**: Support for different user roles

## 🗄️ Database Schema

The application uses the following main tables:
- `users` - User accounts and profiles
- `quizzes` - Quiz definitions and metadata
- `questions` - Individual quiz questions
- `question_answers` - Multiple choice answers for questions
- `quiz_attempts` - User quiz attempts and scores
- `leaderboard` - User rankings and statistics
- `categories` - Quiz categories and organization
- `achievements` - User achievements and badges

## 🔌 API Endpoints

### Quiz Attempts
- `POST /api/attempts/submit` - Submit quiz attempt
- `GET /api/attempts/user/:userId` - Get user's quiz attempts
- `GET /api/attempts/:id` - Get specific quiz attempt

### Leaderboard
- `GET /api/leaderboard` - Get global leaderboard
- `GET /api/leaderboard/weekly` - Get weekly rankings
- `GET /api/leaderboard/category/:categoryId` - Get category-specific rankings
- `GET /api/leaderboard/stats` - Get leaderboard statistics
- `GET /api/leaderboard/user/:userId` - Get user's rank

### Quizzes
- `GET /api/quizzes` - Get all quizzes with filters
- `GET /api/quizzes/:id` - Get specific quiz
- `GET /api/quizzes/:id/questions` - Get quiz questions
- `GET /api/quizzes/categories` - Get all categories

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

## 📊 Sample Data

The seed script creates:
- **5 Categories**: JavaScript, React, CSS, Node.js, TypeScript
- **3 Users**: John Doe, Jane Smith, Mike Johnson
- **3 Quizzes**: React Fundamentals, JavaScript ES6+, CSS Grid & Flexbox
- **5 Questions**: Complete React quiz with multiple choice answers
- **2 Quiz Attempts**: Sample completed attempts with scores
- **2 Leaderboard Entries**: User rankings and statistics

## 🧪 Testing the Application

### 1. Navigate to the Dashboard
- Visit http://localhost:5173
- You should see the dashboard with quiz statistics

### 2. Take a Quiz
- Click "Take Quiz" or navigate to `/quiz/[quiz-id]`
- Answer questions and submit
- View results with detailed analytics

### 3. Check Leaderboard
- Navigate to `/leaderboard`
- View global rankings and weekly stats
- See user performance metrics

### 4. View History
- Navigate to `/history`
- Filter and search through quiz attempts
- View detailed performance analytics

## 🛠️ Development Commands

```bash
# Database operations
npm run db:generate    # Generate new migrations
npm run db:migrate     # Run migrations
npm run db:studio      # Open Drizzle Studio
npm run db:push        # Push schema changes
npm run db:clear       # Clear all data
npm run seed:sample    # Seed sample data

# Development
npm run dev            # Start frontend only
npm run dev:server     # Start backend only
npm run dev:full       # Start both frontend and backend

# Building
npm run build          # Build for production
npm run build:server   # Build server only
npm run start          # Start production server
```

## 🔧 Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Verify PostgreSQL is running
   - Check DATABASE_URL in .env file
   - Ensure database exists

2. **API Endpoints Not Working**
   - Check if backend server is running on port 3001
   - Verify CORS settings in .env
   - Check server logs for errors

3. **Frontend Not Loading**
   - Ensure frontend is running on port 5173
   - Check browser console for errors
   - Verify API_BASE_URL in frontend

4. **Seed Script Issues**
   - Clear database first: `npm run db:clear`
   - Check database connection
   - Verify schema matches seed data

### Debug Commands

```bash
# Check database connection
npm run db:studio

# View server logs
npm run dev:server

# Reset database
npm run db:clear && npm run seed:sample

# Regenerate migrations
npm run db:generate
```

## 🚀 Deployment

### Production Build

1. **Build the application**
   ```bash
   npm run build
   npm run build:server
   ```

2. **Set production environment variables**
   ```env
   NODE_ENV=production
   DATABASE_URL=your-production-database-url
   JWT_SECRET=your-production-secret
   ```

3. **Start the production server**
   ```bash
   npm run start
   ```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

If you encounter any issues or have questions:
1. Check the troubleshooting section
2. Review the API documentation
3. Open an issue on GitHub

---

**Happy Quizzing! 🎉**
