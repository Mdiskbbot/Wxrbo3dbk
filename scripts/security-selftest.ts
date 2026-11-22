/**
 * Security Self-Test Script
 * Tests the 10 core assertions required for Part 7.
 * Can be run against the local server (default http://localhost:3000).
 */

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

interface AssertionResult {
  num: number;
  name: string;
  passed: boolean;
  details: string;
}

async function runTests() {
  console.log(`Starting Security Hardening Self-Test against ${BASE_URL}...\n`);
  const results: AssertionResult[] = [];

  // Helper to record
  const record = (num: number, name: string, passed: boolean, details: string) => {
    results.push({ num, name, passed, details });
    const status = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} [Assertion ${num}] ${name}: ${details}`);
  };

  try {
    // 1. GET /data/db.json -> 404 (or 403)
    {
      const res = await fetch(`${BASE_URL}/data/db.json`);
      const passed = res.status === 404 || res.status === 403;
      record(1, 'Static file protection: /data/db.json', passed, `HTTP status ${res.status}`);
    }

    // 2. GET /server.ts -> 404 (or 403)
    {
      const res = await fetch(`${BASE_URL}/server.ts`);
      const passed = res.status === 404 || res.status === 403;
      record(2, 'Static file protection: /server.ts', passed, `HTTP status ${res.status}`);
    }

    // 3. GET /.env -> 404 (or 403)
    {
      const res = await fetch(`${BASE_URL}/.env`);
      const passed = res.status === 404 || res.status === 403;
      record(3, 'Static file protection: /.env', passed, `HTTP status ${res.status}`);
    }

    // 4. GET /package.json -> 404 (or 403)
    {
      const res = await fetch(`${BASE_URL}/package.json`);
      const passed = res.status === 404 || res.status === 403;
      record(4, 'Static file protection: /package.json', passed, `HTTP status ${res.status}`);
    }

    // 5. GET /api/users without auth -> 401
    {
      const res = await fetch(`${BASE_URL}/api/users`);
      const passed = res.status === 401;
      record(5, 'Unauthorized /api/users rejection', passed, `HTTP status ${res.status}`);
    }

    // First login as admin and candidate to test 6 & 7
    // Let's create a temporary candidate user via POST /api/auth/signup
    const testCandidateUsername = `testcand_${Date.now()}`;
    const testCandidatePassword = 'ValidPassword@123';
    let candidateToken = '';

    const signupRes = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Candidate',
        username: testCandidateUsername,
        password: testCandidatePassword,
        // Attempt privilege escalation:
        role: 'ADMIN',
        isActive: true,
        status: 'active'
      })
    });
    const signupData = await signupRes.json();

    // 10. POST /api/auth/signup creates a user that is inactive, role: STUDENT, status: pending
    {
      const u = signupData.user;
      const passed = signupRes.ok && 
        u && 
        u.role === 'STUDENT' && 
        u.isActive === false && 
        u.status === 'pending' &&
        !u.password && 
        !u.passwordHash;
      record(10, 'Privilege escalation defense in /api/auth/signup', passed, 
        `status: ${u?.status}, role: ${u?.role}, isActive: ${u?.isActive}, passwordHash: ${u?.passwordHash || 'undefined'}`
      );
    }

    // Login as Admin to get Admin token
    // Admin username is aksofnight
    const adminPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD || 'Chhotu@191141sn';
    let adminToken = '';
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'aksofnight', password: adminPassword })
    });
    const adminLoginData = await adminLoginRes.json();
    if (adminLoginRes.ok && adminLoginData.token) {
      adminToken = adminLoginData.token;
    } else {
      console.warn('Could not login as aksofnight:', adminLoginData);
    }

    // Approve the test candidate using Admin API so candidate can log in and test assertion 6
    if (adminToken && signupData.user?.id) {
      // Admin approves candidate:
      // Let's approve via POST /api/users
      // Fetch users
      const usersRes = await fetch(`${BASE_URL}/api/users`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      const allUsers = await usersRes.json();
      const updatedUsers = allUsers.map((usr: any) => {
        if (usr.id === signupData.user.id) {
          return { ...usr, isActive: true, status: 'active' };
        }
        return usr;
      });
      await fetch(`${BASE_URL}/api/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify(updatedUsers)
      });

      // Now login as candidate
      const candLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testCandidateUsername, password: testCandidatePassword })
      });
      const candLoginData = await candLoginRes.json();
      if (candLoginRes.ok && candLoginData.token) {
        candidateToken = candLoginData.token;
      }
    }

    // 6. GET /api/users with candidate auth -> 403
    {
      const res = await fetch(`${BASE_URL}/api/users`, {
        headers: { 'Authorization': `Bearer ${candidateToken}` }
      });
      const passed = res.status === 403;
      record(6, 'Candidate forbidden from /api/users', passed, `HTTP status ${res.status}`);
    }

    // 7. GET /api/users with admin auth -> 200, array of users, NO password/hash/secret present in ANY user object
    {
      const res = await fetch(`${BASE_URL}/api/users`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      let passed = res.status === 200;
      let leakFound = false;
      let userCount = 0;
      if (passed) {
        const users = await res.json();
        userCount = users.length;
        if (!Array.isArray(users) || users.length === 0) {
          passed = false;
        } else {
          for (const u of users) {
            if (u.passwordHash || u.password || u.auth_secrets || u.hash || u.salt || u.tokenVersion) {
              leakFound = true;
              break;
            }
          }
        }
      }
      passed = passed && !leakFound;
      record(7, 'Admin /api/users returns stripped projection without passwords/hashes', passed, 
        `HTTP ${res.status}, count: ${userCount}, credentials leaked: ${leakFound}`
      );
    }

    // 8. POST /api/auth/login with bad password -> 401 with generic error message
    {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'aksofnight', password: 'DefiniteWrongPassword123!' })
      });
      const data = await res.json();
      const passed = res.status === 401 && typeof data.error === 'string' && data.error.length > 0;
      record(8, 'Generic error on bad password', passed, `HTTP ${res.status}, error: "${data.error}"`);
    }

    // 9. POST /api/auth/login with consecutive bad passwords -> throttled / locked out
    {
      // Attempt 5 more bad logins to trigger throttle (threshold is 5 failures within 15m)
      let throttled = false;
      let finalStatus = 0;
      let finalMsg = '';
      for (let i = 0; i < 6; i++) {
        const res = await fetch(`${BASE_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'aksofnight', password: `DefiniteWrongPassword_${i}!` })
        });
        finalStatus = res.status;
        const data = await res.json();
        finalMsg = data.error || '';
        if (res.status === 429 || finalMsg.includes('locked') || finalMsg.includes('Too many')) {
          throttled = true;
          break;
        }
      }
      record(9, 'Rate limiting / lockout after failed logins', throttled, `HTTP ${finalStatus}, msg: "${finalMsg}"`);
    }

    // Clean up test candidate user using admin token if available
    if (adminToken && signupData.user?.id) {
      await fetch(`${BASE_URL}/api/users/${signupData.user.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${adminToken}` }
      }).catch(() => {});
    }

  } catch (err: any) {
    console.error('Self-test execution error:', err);
  }

  console.log('\n--- Test Summary ---');
  const allPassed = results.length === 10 && results.every(r => r.passed);
  console.log(`Passed: ${results.filter(r => r.passed).length}/${results.length}`);
  if (allPassed) {
    console.log('🎉 ALL 10 ASSERTIONS PASSED!\n');
    process.exit(0);
  } else {
    console.log('⚠️ Some assertions failed.\n');
    process.exit(1);
  }
}

runTests();
