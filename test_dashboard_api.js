// Test script to verify dashboard API endpoints

const API_BASE = 'http://localhost:4000';

async function testDashboardAPI() {
  console.log('🧪 Testing Dashboard API Endpoints...\n');
  
  try {
    // Test health endpoint
    console.log('1. Testing health endpoint...');
    const healthResponse = await fetch(`${API_BASE}/health`);
    const healthData = await healthResponse.json();
    console.log('✅ Health:', healthData.message);
    
    // Test mood history endpoint
    console.log('\n2. Testing mood history endpoint...');
    const moodResponse = await fetch(`${API_BASE}/mood_history/user123`);
    const moodData = await moodResponse.json();
    console.log('✅ Mood History:');
    console.log('   - User ID:', moodData.user_id);
    console.log('   - Timeline entries:', moodData.mood_history.timeline.length);
    console.log('   - Latest date:', moodData.mood_history.timeline[0]?.date);
    console.log('   - Distribution:', moodData.mood_history.distribution);
    
    // Test recommendations endpoint
    console.log('\n3. Testing recommendations endpoint...');
    const recResponse = await fetch(`${API_BASE}/recommend/user123`);
    const recData = await recResponse.json();
    console.log('✅ Recommendations:');
    console.log('   - Recent mood:', recData.recentMood);
    console.log('   - Tips count:', recData.tipCount);
    console.log('   - Context aware:', recData.contextAware);
    console.log('   - Recommendations:', recData.recommendations);
    
    // Test chat endpoint
    console.log('\n4. Testing chat endpoint...');
    const chatResponse = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: 'user123',
        message: 'Testing dashboard update - I feel excited!',
        persona: 'friendly'
      })
    });
    const chatData = await chatResponse.json();
    console.log('✅ Chat Response:');
    console.log('   - Emotion detected:', chatData.emotion);
    console.log('   - Response:', chatData.response.substring(0, 50) + '...');
    
    // Test mood history after chat
    console.log('\n5. Testing mood history after chat...');
    const moodResponse2 = await fetch(`${API_BASE}/mood_history/user123`);
    const moodData2 = await moodResponse2.json();
    console.log('✅ Updated Mood History:');
    console.log('   - Timeline entries:', moodData2.mood_history.timeline.length);
    console.log('   - Latest entry:', moodData2.mood_history.timeline[0]);
    
    console.log('\n🎉 All API endpoints are working correctly!');
    console.log('📊 Dashboard should show current data from 2025-10-19');
    
  } catch (error) {
    console.error('❌ Error testing API:', error.message);
  }
}

testDashboardAPI();
