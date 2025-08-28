import { apiRequest } from '../src/lib/api.js';

async function testAPI() {
  console.log('🧪 Testing API endpoints...\n');

  try {
    // Test 1: Health check
    console.log('1. Testing health check...');
    const healthRes = await fetch('http://localhost:3001/health');
    console.log(`   Status: ${healthRes.status}`);
    if (healthRes.ok) {
      const healthData = await healthRes.json();
      console.log(`   Response: ${JSON.stringify(healthData, null, 2)}`);
    }
    console.log('');

    // Test 2: Get categories (public endpoint)
    console.log('2. Testing categories endpoint...');
    const categoriesRes = await fetch('http://localhost:3001/api/quizzes/categories');
    console.log(`   Status: ${categoriesRes.status}`);
    if (categoriesRes.ok) {
      const categoriesData = await categoriesRes.json();
      console.log(`   Found ${categoriesData.categories?.length || 0} categories`);
    }
    console.log('');

    // Test 3: Get quizzes (public endpoint)
    console.log('3. Testing quizzes endpoint...');
    const quizzesRes = await fetch('http://localhost:3001/api/quizzes');
    console.log(`   Status: ${quizzesRes.status}`);
    if (quizzesRes.ok) {
      const quizzesData = await quizzesRes.json();
      console.log(`   Found ${quizzesData.quizzes?.length || 0} quizzes`);
    }
    console.log('');

    // Test 4: Get leaderboard (public endpoint)
    console.log('4. Testing leaderboard endpoint...');
    const leaderboardRes = await fetch('http://localhost:3001/api/leaderboard');
    console.log(`   Status: ${leaderboardRes.status}`);
    if (leaderboardRes.ok) {
      const leaderboardData = await leaderboardRes.json();
      console.log(`   Found ${leaderboardData.leaderboard?.length || 0} leaderboard entries`);
    }
    console.log('');

    // Test 5: Test login with sample user
    console.log('5. Testing login endpoint...');
    const loginRes = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'john.doe@example.com',
        password: 'password123'
      })
    });
    console.log(`   Status: ${loginRes.status}`);
    if (loginRes.ok) {
      const loginData = await loginRes.json();
      console.log('   Login successful!');
      console.log(`   Token: ${loginData.token ? 'Present' : 'Missing'}`);
      
      // Test 6: Test authenticated endpoint
      if (loginData.token) {
        console.log('\n6. Testing authenticated endpoint...');
        const profileRes = await fetch('http://localhost:3001/api/users/profile', {
          headers: {
            'Authorization': `Bearer ${loginData.token}`,
            'Content-Type': 'application/json',
          }
        });
        console.log(`   Status: ${profileRes.status}`);
        if (profileRes.ok) {
          const profileData = await profileRes.json();
          console.log(`   User: ${profileData.user?.username}`);
        }
      }
    } else {
      const errorData = await loginRes.json();
      console.log(`   Login failed: ${errorData.message}`);
    }

    console.log('\n✅ API testing completed!');

  } catch (error) {
    console.error('❌ API testing failed:', error);
  }
}

// Run the test
testAPI()
  .then(() => {
    console.log('\n🎉 All tests completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed:', error);
    process.exit(1);
  });
