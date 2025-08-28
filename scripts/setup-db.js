#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🚀 Setting up AI Quizzer Database...\n');

// Check if PostgreSQL is installed
try {
  execSync('psql --version', { stdio: 'ignore' });
  console.log('✅ PostgreSQL is installed');
} catch (error) {
  console.log('❌ PostgreSQL is not installed or not in PATH');
  console.log('Please install PostgreSQL first: https://www.postgresql.org/download/');
  process.exit(1);
}

// Create .env file if it doesn't exist
const envPath = join(__dirname, '..', '.env');
const envExamplePath = join(__dirname, '..', 'env.example');

if (!readFileSync(envPath, 'utf8').includes('DB_HOST')) {
  console.log('📝 Creating .env file...');
  const envContent = readFileSync(envExamplePath, 'utf8');
  writeFileSync(envPath, envContent);
  console.log('✅ .env file created');
} else {
  console.log('✅ .env file already exists');
}

// Install dependencies
console.log('\n📦 Installing dependencies...');
try {
  execSync('npm install', { stdio: 'inherit' });
  console.log('✅ Dependencies installed');
} catch (error) {
  console.log('❌ Failed to install dependencies');
  process.exit(1);
}

// Generate database migrations
console.log('\n🗄️ Generating database migrations...');
try {
  execSync('npm run db:generate', { stdio: 'inherit' });
  console.log('✅ Database migrations generated');
} catch (error) {
  console.log('❌ Failed to generate migrations');
  process.exit(1);
}

console.log('\n🎉 Database setup completed!');
console.log('\nNext steps:');
console.log('1. Update your .env file with your PostgreSQL credentials');
console.log('2. Create a database named "ai_quizzer" in PostgreSQL');
console.log('3. Run: npm run db:push');
console.log('4. Run: npm run db:studio (optional - to view your database)');
console.log('\nFor help, check the README.md file');
