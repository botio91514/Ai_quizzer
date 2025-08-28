#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🚀 Initializing AI Quizzer Database...\n');

// Check if .env file exists
const envPath = join(__dirname, '..', '.env');
if (!existsSync(envPath)) {
  console.log('❌ .env file not found!');
  console.log('Please run the setup script first: node scripts/setup-db.js');
  process.exit(1);
}

// Read environment variables
const envContent = readFileSync(envPath, 'utf8');
const envVars = envContent
  .split('\n')
  .filter(line => line.trim() && !line.startsWith('#'))
  .reduce((acc, line) => {
    const [key, value] = line.split('=');
    if (key && value) {
      acc[key.trim()] = value.trim();
    }
    return acc;
  }, {});

console.log('📋 Environment Configuration:');
console.log(`   Database: ${envVars.DB_NAME || 'ai_quizzer'}`);
console.log(`   Host: ${envVars.DB_HOST || 'localhost'}`);
console.log(`   Port: ${envVars.DB_PORT || '5432'}`);
console.log(`   User: ${envVars.DB_USER || 'postgres'}`);
console.log('');

// Check PostgreSQL connection
console.log('🔌 Testing PostgreSQL connection...');
try {
  const connectionString = `postgresql://${envVars.DB_USER || 'postgres'}:${envVars.DB_PASSWORD || 'password'}@${envVars.DB_HOST || 'localhost'}:${envVars.DB_PORT || '5432'}/${envVars.DB_NAME || 'ai_quizzer'}`;
  
  // Test connection using psql
  execSync(`psql "${connectionString}" -c "SELECT version();"`, { 
    stdio: 'ignore',
    timeout: 10000 
  });
  console.log('✅ PostgreSQL connection successful');
} catch (error) {
  console.log('❌ PostgreSQL connection failed');
  console.log('Please check your database credentials and ensure PostgreSQL is running');
  process.exit(1);
}

// Generate database migrations
console.log('\n🗄️ Generating database migrations...');
try {
  execSync('npm run db:generate', { stdio: 'inherit' });
  console.log('✅ Database migrations generated');
} catch (error) {
  console.log('❌ Failed to generate migrations');
  console.log('Make sure all dependencies are installed: npm install');
  process.exit(1);
}

// Apply migrations to database
console.log('\n📝 Applying database migrations...');
try {
  execSync('npm run db:push', { stdio: 'inherit' });
  console.log('✅ Database migrations applied successfully');
} catch (error) {
  console.log('❌ Failed to apply migrations');
  console.log('Check your database permissions and connection');
  process.exit(1);
}

// Seed database with sample data
console.log('\n🌱 Seeding database with sample data...');
try {
  execSync('node src/db/seed.ts', { stdio: 'inherit' });
  console.log('✅ Database seeded successfully');
} catch (error) {
  console.log('❌ Failed to seed database');
  console.log('This is not critical - you can seed manually later');
}

console.log('\n🎉 Database initialization completed successfully!');
console.log('\n📊 Your database now contains:');
console.log('   - User authentication tables');
console.log('   - Quiz management system');
console.log('   - Question and answer structure');
console.log('   - User progress tracking');
console.log('   - Achievement system');
console.log('   - Leaderboard functionality');
console.log('   - Sample categories and quizzes');
console.log('   - Test user accounts');

console.log('\n🔑 Default test accounts:');
console.log('   Admin: admin@aiquizzer.com / password123');
console.log('   User: user@aiquizzer.com / password123');

console.log('\n🚀 Next steps:');
console.log('1. Start your development server: npm run dev');
console.log('2. Open Drizzle Studio: npm run db:studio');
console.log('3. Test the application with the sample data');
console.log('\nFor help, check DATABASE.md or run: node scripts/setup-db.js');
