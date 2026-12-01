import fetch from 'node-fetch';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api';

async function runTestSuite() {
  console.log('====================================================');
  console.log(`RUNNING FULL BACKEND API SUITE AGAINST: ${BASE_URL}`);
  console.log('====================================================\n');

  const results = {
    working: [],
    broken: [],
    fixed: [],
    pending: []
  };

  const testEmail = `test_engineer_${Date.now()}@samskruthi.org`;
  const testPassword = 'Password@123';
  const testName = 'Senior Engineer';
  let authToken = null;
  let authUserId = null;
  let testPostId = null;
  let testCommunityId = null;

  // 1. Health Check
  try {
    const res = await fetch(`${BASE_URL}/health`);
    const data = await res.json();
    if (res.ok && data.status === 'healthy') {
      console.log('✓ [PASS] /health:', data.database);
      results.working.push({ endpoint: 'GET /health', status: 'Working' });
    } else {
      throw new Error(JSON.stringify(data));
    }
  } catch (err) {
    console.error('✗ [FAIL] /health:', err.message);
    results.broken.push({ endpoint: 'GET /health', error: err.message });
  }

  // 2. Auth: Register
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: testName, email: testEmail, password: testPassword }),
    });
    const data = await res.json();
    if (res.ok && data.token && data.user) {
      authToken = data.token;
      authUserId = data.user.id;
      console.log('✓ [PASS] POST /auth/register: User created & signed in directly, ID:', authUserId);
      results.working.push({ endpoint: 'POST /auth/register', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed registration');
    }
  } catch (err) {
    console.error('✗ [FAIL] POST /auth/register:', err.message);
    results.broken.push({ endpoint: 'POST /auth/register', error: err.message });
  }

  // 3. Auth: Login
  try {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrUser: testEmail, password: testPassword }),
    });
    const data = await res.json();
    if (res.ok && data.token && data.user) {
      authToken = data.token; // Refresh token
      console.log('✓ [PASS] POST /auth/login: Validated credentials & created session');
      results.working.push({ endpoint: 'POST /auth/login', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed login');
    }
  } catch (err) {
    console.error('✗ [FAIL] POST /auth/login:', err.message);
    results.broken.push({ endpoint: 'POST /auth/login', error: err.message });
  }

  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`
  };

  // 4. User Profile
  try {
    const res = await fetch(`${BASE_URL}/user/profile`, { headers: authHeaders });
    const data = await res.json();
    if (res.ok && data.user && data.user.email === testEmail) {
      console.log('✓ [PASS] GET /user/profile: Successfully retrieved profile for', data.user.email);
      results.working.push({ endpoint: 'GET /user/profile', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed to fetch user profile');
    }
  } catch (err) {
    console.error('✗ [FAIL] GET /user/profile:', err.message);
    results.broken.push({ endpoint: 'GET /user/profile', error: err.message });
  }

  // 5. Update Profile
  try {
    const res = await fetch(`${BASE_URL}/user/profile`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Senior Engineer Updated', bio: 'Cultural preservationist & backend auditor' }),
    });
    const data = await res.json();
    if (res.ok && data.success && data.user.name === 'Senior Engineer Updated') {
      console.log('✓ [PASS] PUT /user/profile: Profile updated in Turso');
      results.working.push({ endpoint: 'PUT /user/profile', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed to update profile');
    }
  } catch (err) {
    console.error('✗ [FAIL] PUT /user/profile:', err.message);
    results.broken.push({ endpoint: 'PUT /user/profile', error: err.message });
  }

  // 6. Posts: Create Post
  try {
    const res = await fetch(`${BASE_URL}/posts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        location: 'Hampi, Karnataka',
        caption: 'Stone Chariot at sunrise #Hampi #Heritage',
        mediaUrl: 'https://images.unsplash.com/photo-1600100397608-f010e4277716',
        hashtags: ['#Hampi', '#Heritage']
      }),
    });
    const data = await res.json();
    if (res.ok && data.id) {
      testPostId = data.id;
      console.log('✓ [PASS] POST /posts: Created post in Turso with ID:', testPostId);
      results.working.push({ endpoint: 'POST /posts', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed to create post');
    }
  } catch (err) {
    console.error('✗ [FAIL] POST /posts:', err.message);
    results.broken.push({ endpoint: 'POST /posts', error: err.message });
  }

  // 7. Posts: Get Posts
  try {
    const res = await fetch(`${BASE_URL}/posts`, { headers: authHeaders });
    const data = await res.json();
    if (res.ok && Array.isArray(data) && data.length > 0) {
      console.log(`✓ [PASS] GET /posts: Retrieved ${data.length} real posts from Turso`);
      results.working.push({ endpoint: 'GET /posts', status: 'Working' });
    } else {
      throw new Error(data.error || 'No posts returned');
    }
  } catch (err) {
    console.error('✗ [FAIL] GET /posts:', err.message);
    results.broken.push({ endpoint: 'GET /posts', error: err.message });
  }

  // 8. Posts: Like Post
  if (testPostId) {
    try {
      const res = await fetch(`${BASE_URL}/posts/${testPostId}/like`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.success && data.liked === true) {
        console.log('✓ [PASS] POST /posts/:id/like: Successfully toggled like in Turso');
        results.working.push({ endpoint: 'POST /posts/:id/like', status: 'Working' });
      } else {
        throw new Error(data.error || 'Failed to like post');
      }
    } catch (err) {
      console.error('✗ [FAIL] POST /posts/:id/like:', err.message);
      results.broken.push({ endpoint: 'POST /posts/:id/like', error: err.message });
    }
  }

  // 9. Posts: Add Comment
  if (testPostId) {
    try {
      const res = await fetch(`${BASE_URL}/posts/${testPostId}/comments`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ text: 'Incredible architectural marvel of Vijayanagara!' }),
      });
      const data = await res.json();
      if (res.ok && (data.id || data.comment)) {
        console.log('✓ [PASS] POST /posts/:id/comments: Added comment to Turso database');
        results.working.push({ endpoint: 'POST /posts/:id/comments', status: 'Working' });
      } else {
        throw new Error(data.error || 'Failed to add comment');
      }
    } catch (err) {
      console.error('✗ [FAIL] POST /posts/:id/comments:', err.message);
      results.broken.push({ endpoint: 'POST /posts/:id/comments', error: err.message });
    }
  }

  // 10. Bookmarks: Toggle Bookmark
  if (testPostId) {
    try {
      const res = await fetch(`${BASE_URL}/bookmarks/${testPostId}`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.saved !== undefined) {
        console.log('✓ [PASS] POST /bookmarks/:id: Successfully toggled bookmark in Turso');
        results.working.push({ endpoint: 'POST /bookmarks/:id', status: 'Working' });
      } else {
        throw new Error(data.error || 'Failed bookmark');
      }
    } catch (err) {
      console.error('✗ [FAIL] POST /bookmarks/:id:', err.message);
      results.broken.push({ endpoint: 'POST /bookmarks/:id', error: err.message });
    }
  }

  // 11. Communities: Get Communities
  try {
    const res = await fetch(`${BASE_URL}/communities`, { headers: authHeaders });
    const data = await res.json();
    if (res.ok && Array.isArray(data)) {
      console.log(`✓ [PASS] GET /communities: Loaded ${data.length} communities from Turso`);
      results.working.push({ endpoint: 'GET /communities', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed communities load');
    }
  } catch (err) {
    console.error('✗ [FAIL] GET /communities:', err.message);
    results.broken.push({ endpoint: 'GET /communities', error: err.message });
  }

  // 12. Communities: Create Community
  try {
    const res = await fetch(`${BASE_URL}/communities`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Dravidian Architecture Guild ${Date.now()}`,
        description: 'Scholars and enthusiasts exploring South Indian temple epigraphy.',
        category: 'Architecture',
      }),
    });
    const data = await res.json();
    if (res.ok && data.id) {
      testCommunityId = data.id;
      console.log('✓ [PASS] POST /communities: Created community in Turso with ID:', testCommunityId);
      results.working.push({ endpoint: 'POST /communities', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed community creation');
    }
  } catch (err) {
    console.error('✗ [FAIL] POST /communities:', err.message);
    results.broken.push({ endpoint: 'POST /communities', error: err.message });
  }

  // 13. Heritage Places: Get Places
  try {
    const res = await fetch(`${BASE_URL}/places`);
    const data = await res.json();
    if (res.ok && Array.isArray(data) && data.length > 0) {
      console.log(`✓ [PASS] GET /places: Loaded ${data.length} cultural heritage places from Turso`);
      results.working.push({ endpoint: 'GET /places', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed to load places');
    }
  } catch (err) {
    console.error('✗ [FAIL] GET /places:', err.message);
    results.broken.push({ endpoint: 'GET /places', error: err.message });
  }

  // 14. Cultural Archives / Slides: Get Slides
  try {
    const res = await fetch(`${BASE_URL}/slides`);
    const data = await res.json();
    if (res.ok && Array.isArray(data) && data.length > 0) {
      console.log(`✓ [PASS] GET /slides: Loaded ${data.length} cultural monument slides from Turso`);
      results.working.push({ endpoint: 'GET /slides', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed to load slides');
    }
  } catch (err) {
    console.error('✗ [FAIL] GET /slides:', err.message);
    results.broken.push({ endpoint: 'GET /slides', error: err.message });
  }

  // 15. Explore Discovery
  try {
    const res = await fetch(`${BASE_URL}/explore`);
    const data = await res.json();
    if (res.ok && data.places && data.categories) {
      console.log(`✓ [PASS] GET /explore: Discovery engine returned ${data.places.length} places across ${data.categories.length} categories`);
      results.working.push({ endpoint: 'GET /explore', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed explore discovery');
    }
  } catch (err) {
    console.error('✗ [FAIL] GET /explore:', err.message);
    results.broken.push({ endpoint: 'GET /explore', error: err.message });
  }

  // 16. Notifications
  try {
    const res = await fetch(`${BASE_URL}/notifications`, { headers: authHeaders });
    const data = await res.json();
    if (res.ok && Array.isArray(data)) {
      console.log(`✓ [PASS] GET /notifications: Loaded notifications for user (${data.length} items)`);
      results.working.push({ endpoint: 'GET /notifications', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed notifications load');
    }
  } catch (err) {
    console.error('✗ [FAIL] GET /notifications:', err.message);
    results.broken.push({ endpoint: 'GET /notifications', error: err.message });
  }

  // 17. Auth: Logout
  try {
    const res = await fetch(`${BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: authHeaders,
    });
    const data = await res.json();
    if (res.ok && data.success) {
      console.log('✓ [PASS] POST /auth/logout: Session revoked and cleared in Turso');
      results.working.push({ endpoint: 'POST /auth/logout', status: 'Working' });
    } else {
      throw new Error(data.error || 'Failed logout');
    }
  } catch (err) {
    console.error('✗ [FAIL] POST /auth/logout:', err.message);
    results.broken.push({ endpoint: 'POST /auth/logout', error: err.message });
  }

  console.log('\n====================================================');
  console.log(`SUMMARY: ${results.working.length} WORKING, ${results.broken.length} BROKEN`);
  console.log('====================================================');

  return results;
}

runTestSuite().catch(console.error);
