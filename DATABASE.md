# AI Quizzer Database Documentation

## Overview
This document describes the PostgreSQL database structure for the AI Quizzer application, built with Drizzle ORM.

## Database Schema

### Core Tables

#### 1. Users (`users`)
Stores user account information and authentication details.
- **Primary Key**: `id` (UUID)
- **Unique Fields**: `email`, `username`
- **Key Fields**: `passwordHash`, `role`, `isActive`, `isVerified`
- **Relationships**: One-to-many with quizzes, quiz attempts, and achievements

#### 2. Categories (`categories`)
Organizes quizzes into logical groupings.
- **Primary Key**: `id` (UUID)
- **Unique Fields**: `name`, `slug`
- **Key Fields**: `description`, `icon`, `color`, `parentId` (for nested categories)
- **Relationships**: One-to-many with quizzes, self-referencing for hierarchy

#### 3. Quizzes (`quizzes`)
Main quiz content and metadata.
- **Primary Key**: `id` (UUID)
- **Key Fields**: `title`, `description`, `difficulty`, `timeLimit`, `passingScore`
- **Foreign Keys**: `categoryId`, `createdBy`
- **Relationships**: Many-to-one with categories and users, one-to-many with questions and attempts

#### 4. Questions (`questions`)
Individual quiz questions with metadata.
- **Primary Key**: `id` (UUID)
- **Key Fields**: `questionText`, `questionType`, `points`, `explanation`
- **Foreign Keys**: `quizId`
- **Relationships**: Many-to-one with quizzes, one-to-many with answers

#### 5. Question Answers (`question_answers`)
Possible answers for multiple-choice questions.
- **Primary Key**: `id` (UUID)
- **Key Fields**: `answerText`, `isCorrect`, `order`
- **Foreign Keys**: `questionId`
- **Relationships**: Many-to-one with questions

#### 6. Quiz Attempts (`quiz_attempts`)
Records user quiz completion attempts.
- **Primary Key**: `id` (UUID)
- **Key Fields**: `score`, `maxScore`, `percentage`, `timeSpent`, `isCompleted`
- **Foreign Keys**: `userId`, `quizId`
- **Relationships**: Many-to-one with users and quizzes, one-to-many with attempt answers

#### 7. Attempt Answers (`attempt_answers`)
Individual user answers for specific questions.
- **Primary Key**: `id` (UUID)
- **Key Fields**: `userAnswer`, `isCorrect`, `pointsEarned`, `timeSpent`
- **Foreign Keys**: `attemptId`, `questionId`
- **Relationships**: Many-to-one with quiz attempts and questions

#### 8. Achievements (`achievements`)
User accomplishments and badges.
- **Primary Key**: `id` (UUID)
- **Key Fields**: `name`, `description`, `type`, `points`, `unlockedAt`
- **Foreign Keys**: `userId`
- **Relationships**: Many-to-one with users

#### 9. Leaderboard (`leaderboard`)
User ranking and statistics.
- **Primary Key**: `id` (UUID)
- **Key Fields**: `totalScore`, `totalQuizzes`, `averageScore`, `streak`, `rank`
- **Foreign Keys**: `userId`
- **Relationships**: Many-to-one with users

## Database Relationships

```
Users (1) ←→ (N) Quizzes
Users (1) ←→ (N) Quiz Attempts
Users (1) ←→ (N) Achievements
Users (1) ←→ (1) Leaderboard

Categories (1) ←→ (N) Quizzes
Categories (1) ←→ (N) Categories (self-referencing)

Quizzes (1) ←→ (N) Questions
Quizzes (1) ←→ (N) Quiz Attempts

Questions (1) ←→ (N) Question Answers
Questions (1) ←→ (N) Attempt Answers

Quiz Attempts (1) ←→ (N) Attempt Answers
```

## Setup Instructions

### Prerequisites
1. PostgreSQL installed and running
2. Node.js and npm installed
3. Access to create databases and users

### Installation Steps

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Configuration**
   - Copy `env.example` to `.env`
   - Update database credentials in `.env`

3. **Database Creation**
   ```sql
   CREATE DATABASE ai_quizzer;
   CREATE USER aiquizzer_user WITH PASSWORD 'your_password';
   GRANT ALL PRIVILEGES ON DATABASE ai_quizzer TO aiquizzer_user;
   ```

4. **Generate Migrations**
   ```bash
   npm run db:generate
   ```

5. **Apply Migrations**
   ```bash
   npm run db:push
   ```

6. **Seed Database (Optional)**
   ```bash
   node src/db/seed.ts
   ```

### Database Management Commands

- **Generate Migrations**: `npm run db:generate`
- **Apply Migrations**: `npm run db:push`
- **View Database**: `npm run db:studio`
- **Reset Database**: `npm run db:drop && npm run db:push`

## Data Types and Constraints

### UUID Fields
- All primary keys use UUID for scalability
- Generated automatically using `defaultRandom()`

### Timestamps
- `createdAt` and `updatedAt` fields on all tables
- Automatically managed by Drizzle ORM

### JSON Fields
- `tags`: Array of strings for quiz categorization
- `metadata`: Flexible JSON for additional data
- `preferences`: User preference settings
- `answers`: User answer data in quiz attempts

### Enums
- `difficulty`: "beginner" | "intermediate" | "advanced"
- `questionType`: "multiple_choice" | "true_false" | "fill_blank" | "essay"
- `role`: "user" | "admin" | "moderator"
- `achievementType`: "streak" | "score" | "completion" | "special"

## Performance Considerations

### Indexes
- Primary keys are automatically indexed
- Foreign keys should have indexes for join performance
- Consider indexes on frequently queried fields:
  - `users.email`, `users.username`
  - `quizzes.categoryId`, `quizzes.createdBy`
  - `questions.quizId`
  - `quizAttempts.userId`, `quizAttempts.quizId`

### Query Optimization
- Use Drizzle's built-in query optimization
- Implement pagination for large result sets
- Consider materialized views for complex aggregations

## Security Features

### Authentication
- Passwords hashed using bcrypt (12 rounds)
- JWT tokens for session management
- Role-based access control

### Data Validation
- Input validation at the application level
- SQL injection prevention through parameterized queries
- XSS protection through proper output encoding

## Backup and Recovery

### Backup Strategy
- Regular automated backups using PostgreSQL tools
- Point-in-time recovery capabilities
- Test restore procedures regularly

### Migration Strategy
- Version-controlled schema changes
- Backward compatibility considerations
- Rollback procedures for failed migrations

## Monitoring and Maintenance

### Health Checks
- Database connection monitoring
- Query performance monitoring
- Disk space and memory usage

### Maintenance Tasks
- Regular VACUUM operations
- Statistics updates
- Index maintenance

## Troubleshooting

### Common Issues
1. **Connection Failures**: Check PostgreSQL service and credentials
2. **Migration Errors**: Verify schema compatibility and dependencies
3. **Performance Issues**: Review query plans and indexes
4. **Memory Issues**: Monitor connection pool and query memory usage

### Debug Commands
```bash
# Test database connection
npm run db:studio

# Check migration status
npm run db:generate -- --dry-run

# View database logs
tail -f /var/log/postgresql/postgresql-*.log
```

## Support and Resources

- **Drizzle ORM Documentation**: https://orm.drizzle.team/
- **PostgreSQL Documentation**: https://www.postgresql.org/docs/
- **Project Issues**: Check the project repository for known issues
- **Community**: Join the project Discord or GitHub discussions
