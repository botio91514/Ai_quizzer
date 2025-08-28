import { db } from '../src/db/connection.js';
import { users, quizzes, questions, questionAnswers, categories, quizAttempts, leaderboard } from '../src/db/schema/index.js';
import bcrypt from 'bcryptjs';

async function seedSampleData() {
  try {
    console.log('🌱 Seeding sample data...');

    // Check if data already exists
    const existingCategories = await db.select().from(categories).limit(1);
    if (existingCategories.length > 0) {
      console.log('⚠️  Data already exists in the database. Skipping seeding.');
      console.log('💡 To reseed, clear the database first or use a fresh database.');
      return;
    }

    // Create categories
    const categoryData = [
      { name: 'JavaScript', description: 'Core JavaScript concepts and ES6+ features', slug: 'javascript', order: 1 },
      { name: 'React', description: 'React fundamentals and advanced patterns', slug: 'react', order: 2 },
      { name: 'CSS', description: 'CSS Grid, Flexbox, and modern styling', slug: 'css', order: 3 },
      { name: 'Node.js', description: 'Server-side JavaScript and backend concepts', slug: 'nodejs', order: 4 },
      { name: 'TypeScript', description: 'TypeScript fundamentals and advanced types', slug: 'typescript', order: 5 },
    ];

    const createdCategories = [];
    for (const category of categoryData) {
      const [newCategory] = await db.insert(categories).values(category).returning();
      createdCategories.push(newCategory);
      console.log(`✅ Created category: ${category.name}`);
    }

    // Create sample users with real password hashes
    const password = 'password123';
    const passwordHash = await bcrypt.hash(password, 10);
    
    const userData = [
      {
        email: 'john.doe@example.com',
        username: 'johndoe',
        passwordHash: passwordHash,
        firstName: 'John',
        lastName: 'Doe',
        isActive: true,
        isVerified: true,
      },
      {
        email: 'jane.smith@example.com',
        username: 'janesmith',
        passwordHash: passwordHash,
        firstName: 'Jane',
        lastName: 'Smith',
        isActive: true,
        isVerified: true,
      },
      {
        email: 'mike.johnson@example.com',
        username: 'mikejohnson',
        passwordHash: passwordHash,
        firstName: 'Mike',
        lastName: 'Johnson',
        isActive: true,
        isVerified: true,
      },
    ];

    const createdUsers = [];
    for (const user of userData) {
      const [newUser] = await db.insert(users).values(user).returning();
      createdUsers.push(newUser);
      console.log(`✅ Created user: ${user.username}`);
    }

    // Create sample quizzes
    const quizData = [
      {
        title: 'React Fundamentals Quiz',
        description: 'Test your knowledge of React basics including components, props, and state',
        categoryId: createdCategories[1].id, // React
        difficulty: 'intermediate',
        timeLimit: 10,
        passingScore: 70,
        isPublic: true,
        createdBy: createdUsers[0].id,
      },
      {
        title: 'JavaScript ES6+ Features',
        description: 'Advanced JavaScript concepts including arrow functions, destructuring, and modules',
        categoryId: createdCategories[0].id, // JavaScript
        difficulty: 'advanced',
        timeLimit: 15,
        passingScore: 75,
        isPublic: true,
        createdBy: createdUsers[1].id,
      },
      {
        title: 'CSS Grid & Flexbox',
        description: 'Modern CSS layout techniques with Grid and Flexbox',
        categoryId: createdCategories[2].id, // CSS
        difficulty: 'beginner',
        timeLimit: 8,
        passingScore: 65,
        isPublic: true,
        createdBy: createdUsers[2].id,
      },
    ];

    const createdQuizzes = [];
    for (const quiz of quizData) {
      const [newQuiz] = await db.insert(quizzes).values(quiz).returning();
      createdQuizzes.push(newQuiz);
      console.log(`✅ Created quiz: ${quiz.title}`);
    }

    // Create questions for React quiz
    const reactQuestions = [
      {
        questionText: 'What is the correct way to create a functional component in React?',
        questionType: 'multiple_choice',
        points: 1,
        explanation: 'Both function declarations and arrow functions are valid ways to create functional components in React.',
        order: 1,
        quizId: createdQuizzes[0].id,
      },
      {
        questionText: 'Which hook is used to manage state in functional components?',
        questionType: 'multiple_choice',
        points: 1,
        explanation: 'useState is the primary hook for managing local state in functional components.',
        order: 2,
        quizId: createdQuizzes[0].id,
      },
      {
        questionText: 'What does JSX stand for?',
        questionType: 'multiple_choice',
        points: 1,
        explanation: 'JSX stands for JavaScript XML, allowing you to write HTML-like syntax in JavaScript.',
        order: 3,
        quizId: createdQuizzes[0].id,
      },
      {
        questionText: 'How do you pass data from parent to child component?',
        questionType: 'multiple_choice',
        points: 1,
        explanation: 'Props are the primary way to pass data from parent to child components in React.',
        order: 4,
        quizId: createdQuizzes[0].id,
      },
      {
        questionText: 'What is the purpose of useEffect hook?',
        questionType: 'multiple_choice',
        points: 1,
        explanation: 'useEffect is used to handle side effects like API calls, subscriptions, and DOM manipulation.',
        order: 5,
        quizId: createdQuizzes[0].id,
      },
    ];

    const reactAnswers = [
      // Question 1 answers
      { answerText: 'function MyComponent() { return <div>Hello</div>; }', isCorrect: false, order: 1 },
      { answerText: 'const MyComponent = () => { return <div>Hello</div>; }', isCorrect: false, order: 2 },
      { answerText: 'class MyComponent extends React.Component { render() { return <div>Hello</div>; } }', isCorrect: false, order: 3 },
      { answerText: 'Both A and B are correct', isCorrect: true, order: 4 },
      
      // Question 2 answers
      { answerText: 'useEffect', isCorrect: false, order: 1 },
      { answerText: 'useState', isCorrect: true, order: 2 },
      { answerText: 'useContext', isCorrect: false, order: 3 },
      { answerText: 'useReducer', isCorrect: false, order: 4 },
      
      // Question 3 answers
      { answerText: 'JavaScript XML', isCorrect: true, order: 1 },
      { answerText: 'Java Syntax Extension', isCorrect: false, order: 2 },
      { answerText: 'JavaScript Extension', isCorrect: false, order: 3 },
      { answerText: 'Java XML', isCorrect: false, order: 4 },
      
      // Question 4 answers
      { answerText: 'Using state', isCorrect: false, order: 1 },
      { answerText: 'Using props', isCorrect: true, order: 2 },
      { answerText: 'Using context', isCorrect: false, order: 3 },
      { answerText: 'Using refs', isCorrect: false, order: 4 },
      
      // Question 5 answers
      { answerText: 'To manage state', isCorrect: false, order: 1 },
      { answerText: 'To handle side effects', isCorrect: true, order: 2 },
      { answerText: 'To create refs', isCorrect: false, order: 3 },
      { answerText: 'To optimize performance', isCorrect: false, order: 4 },
    ];

    // Create questions and answers
    for (let i = 0; i < reactQuestions.length; i++) {
      const [newQuestion] = await db.insert(questions).values(reactQuestions[i]).returning();
      console.log(`✅ Created question: ${reactQuestions[i].questionText.substring(0, 50)}...`);
      
      // Create answers for this question
      for (let j = 0; j < 4; j++) {
        const answerIndex = i * 4 + j;
        await db.insert(questionAnswers).values({
          ...reactAnswers[answerIndex],
          questionId: newQuestion.id,
        });
      }
    }

    // Create sample quiz attempts
    const attemptData = [
      {
        userId: createdUsers[0].id,
        quizId: createdQuizzes[0].id,
        score: 4,
        maxScore: 5,
        percentage: 80,
        timeSpent: 420, // 7 minutes
        isCompleted: true,
        completedAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        answers: [
          { questionId: '1', selectedAnswer: 3, timeSpent: 60 },
          { questionId: '2', selectedAnswer: 1, timeSpent: 45 },
          { questionId: '3', selectedAnswer: 0, timeSpent: 30 },
          { questionId: '4', selectedAnswer: 1, timeSpent: 90 },
          { questionId: '5', selectedAnswer: 1, timeSpent: 75 },
        ],
        metadata: { totalQuestions: 5, correctAnswers: 4, incorrectAnswers: 1 },
      },
      {
        userId: createdUsers[1].id,
        quizId: createdQuizzes[0].id,
        score: 5,
        maxScore: 5,
        percentage: 100,
        timeSpent: 300, // 5 minutes
        isCompleted: true,
        completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        answers: [
          { questionId: '1', selectedAnswer: 3, timeSpent: 45 },
          { questionId: '2', selectedAnswer: 1, timeSpent: 30 },
          { questionId: '3', selectedAnswer: 0, timeSpent: 25 },
          { questionId: '4', selectedAnswer: 1, timeSpent: 60 },
          { questionId: '5', selectedAnswer: 1, timeSpent: 50 },
        ],
        metadata: { totalQuestions: 5, correctAnswers: 5, incorrectAnswers: 0 },
      },
    ];

    for (const attempt of attemptData) {
      await db.insert(quizAttempts).values(attempt);
      console.log(`✅ Created quiz attempt for user ${attempt.userId}`);
    }

    // Create leaderboard entries
    const leaderboardData = [
      {
        userId: createdUsers[0].id,
        totalScore: 4,
        totalQuizzes: 1,
        averageScore: 80,
        streak: 1,
        points: 14, // 4 + (1 * 10)
      },
      {
        userId: createdUsers[1].id,
        totalScore: 5,
        totalQuizzes: 1,
        averageScore: 100,
        streak: 1,
        points: 15, // 5 + (1 * 10)
      },
    ];

    for (const entry of leaderboardData) {
      await db.insert(leaderboard).values(entry);
      console.log(`✅ Created leaderboard entry for user ${entry.userId}`);
    }

    console.log('🎉 Sample data seeding completed successfully!');
    console.log(`📊 Created ${createdCategories.length} categories`);
    console.log(`👥 Created ${createdUsers.length} users`);
    console.log(`📝 Created ${createdQuizzes.length} quizzes`);
    console.log(`❓ Created ${reactQuestions.length} questions with answers`);
    console.log(`📈 Created ${attemptData.length} quiz attempts`);
    console.log(`🏆 Created ${leaderboardData.length} leaderboard entries`);

  } catch (error) {
    console.error('❌ Error seeding sample data:', error);
    throw error;
  }
}

// Run the seed function
seedSampleData()
  .then(() => {
    console.log('✅ Database seeding completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  });
