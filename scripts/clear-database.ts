import { db } from '../src/db/connection.js';
import { users, quizzes, questions, questionAnswers, categories, quizAttempts, leaderboard } from '../src/db/schema/index.js';

async function clearDatabase() {
  try {
    console.log('🗑️  Clearing database...');

    // Clear tables in reverse dependency order
    await db.delete(leaderboard);
    console.log('✅ Cleared leaderboard');

    await db.delete(quizAttempts);
    console.log('✅ Cleared quiz attempts');

    await db.delete(questionAnswers);
    console.log('✅ Cleared question answers');

    await db.delete(questions);
    console.log('✅ Cleared questions');

    await db.delete(quizzes);
    console.log('✅ Cleared quizzes');

    await db.delete(users);
    console.log('✅ Cleared users');

    await db.delete(categories);
    console.log('✅ Cleared categories');

    console.log('🎉 Database cleared successfully!');

  } catch (error) {
    console.error('❌ Error clearing database:', error);
    throw error;
  }
}

// Run the clear function
clearDatabase()
  .then(() => {
    console.log('✅ Database clearing completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Database clearing failed:', error);
    process.exit(1);
  });
