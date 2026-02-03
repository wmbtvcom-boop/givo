import requests
import json
import time
from datetime import datetime

# Backend URL - using localhost as per review request
BASE_URL = "http://localhost:8001/api"

# Test results storage
test_results = {
    "passed": [],
    "failed": [],
    "warnings": []
}

def log_test(test_name, passed, message=""):
    """Log test result"""
    if passed:
        test_results["passed"].append(f"✅ {test_name}")
        print(f"✅ PASS: {test_name}")
    else:
        test_results["failed"].append(f"❌ {test_name}: {message}")
        print(f"❌ FAIL: {test_name}")
        if message:
            print(f"   Error: {message}")

def log_warning(message):
    """Log warning"""
    test_results["warnings"].append(f"⚠️  {message}")
    print(f"⚠️  WARNING: {message}")

# Global variables to store test data
registered_user_token = None
reset_code = None
# Use timestamp to ensure unique email for each test run
import time
timestamp = int(time.time())
test_user_email = f"testauth{timestamp}@example.com"
test_user_password = "SecurePass123!"
test_user_username = f"testuser_auth_{timestamp}"

print("="*80)
print("BACKEND AUTHENTICATION API TESTING")
print("="*80)
print(f"Backend URL: {BASE_URL}")
print(f"Test started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print("="*80)

# ============================================
# TEST 1: USER REGISTRATION API
# ============================================
print("\n" + "="*80)
print("TEST 1: USER REGISTRATION API (POST /api/auth/register)")
print("="*80)

# Test 1.1: Register with valid data
print("\n[1.1] Testing registration with valid data...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/register",
        json={
            "email": test_user_email,
            "username": test_user_username,
            "password": test_user_password,
            "full_name": "Test User Auth"
        }
    )
    
    if response.status_code == 200:
        data = response.json()
        if "access_token" in data and "token_type" in data:
            registered_user_token = data["access_token"]
            log_test("Registration with valid data", True)
            print(f"   Token received: {data['access_token'][:20]}...")
        else:
            log_test("Registration with valid data", False, "Missing access_token or token_type in response")
    else:
        log_test("Registration with valid data", False, f"Status code: {response.status_code}, Response: {response.text}")
except Exception as e:
    log_test("Registration with valid data", False, str(e))

# Test 1.2: Register with duplicate email
print("\n[1.2] Testing registration with duplicate email...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/register",
        json={
            "email": test_user_email,
            "username": "different_username",
            "password": test_user_password,
            "full_name": "Another User"
        }
    )
    
    if response.status_code == 400:
        data = response.json()
        if "Email already registered" in data.get("detail", ""):
            log_test("Duplicate email rejection", True)
        else:
            log_test("Duplicate email rejection", False, f"Wrong error message: {data.get('detail')}")
    else:
        log_test("Duplicate email rejection", False, f"Expected 400, got {response.status_code}")
except Exception as e:
    log_test("Duplicate email rejection", False, str(e))

# Test 1.3: Register with duplicate username
print("\n[1.3] Testing registration with duplicate username...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/register",
        json={
            "email": "different@example.com",
            "username": test_user_username,
            "password": test_user_password,
            "full_name": "Another User"
        }
    )
    
    if response.status_code == 400:
        data = response.json()
        if "Username already taken" in data.get("detail", ""):
            log_test("Duplicate username rejection", True)
        else:
            log_test("Duplicate username rejection", False, f"Wrong error message: {data.get('detail')}")
    else:
        log_test("Duplicate username rejection", False, f"Expected 400, got {response.status_code}")
except Exception as e:
    log_test("Duplicate username rejection", False, str(e))

# ============================================
# TEST 2: USER LOGIN API
# ============================================
print("\n" + "="*80)
print("TEST 2: USER LOGIN API (POST /api/auth/login)")
print("="*80)

# Test 2.1: Login with correct credentials
print("\n[2.1] Testing login with correct credentials...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/login",
        json={
            "email": test_user_email,
            "password": test_user_password
        }
    )
    
    if response.status_code == 200:
        data = response.json()
        if "access_token" in data and "token_type" in data:
            registered_user_token = data["access_token"]  # Update token
            log_test("Login with correct credentials", True)
            print(f"   Token received: {data['access_token'][:20]}...")
        else:
            log_test("Login with correct credentials", False, "Missing access_token or token_type in response")
    else:
        log_test("Login with correct credentials", False, f"Status code: {response.status_code}, Response: {response.text}")
except Exception as e:
    log_test("Login with correct credentials", False, str(e))

# Test 2.2: Login with wrong password
print("\n[2.2] Testing login with wrong password...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/login",
        json={
            "email": test_user_email,
            "password": "WrongPassword123!"
        }
    )
    
    if response.status_code == 401:
        data = response.json()
        if "Incorrect email or password" in data.get("detail", ""):
            log_test("Wrong password rejection", True)
        else:
            log_test("Wrong password rejection", False, f"Wrong error message: {data.get('detail')}")
    else:
        log_test("Wrong password rejection", False, f"Expected 401, got {response.status_code}")
except Exception as e:
    log_test("Wrong password rejection", False, str(e))

# Test 2.3: Login with non-existent email
print("\n[2.3] Testing login with non-existent email...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/login",
        json={
            "email": "nonexistent@example.com",
            "password": test_user_password
        }
    )
    
    if response.status_code == 401:
        data = response.json()
        if "Incorrect email or password" in data.get("detail", ""):
            log_test("Non-existent email rejection", True)
        else:
            log_test("Non-existent email rejection", False, f"Wrong error message: {data.get('detail')}")
    else:
        log_test("Non-existent email rejection", False, f"Expected 401, got {response.status_code}")
except Exception as e:
    log_test("Non-existent email rejection", False, str(e))

# ============================================
# TEST 3: GET CURRENT USER API
# ============================================
print("\n" + "="*80)
print("TEST 3: GET CURRENT USER API (GET /api/auth/me)")
print("="*80)

# Test 3.1: Get user with valid token
print("\n[3.1] Testing get current user with valid token...")
if registered_user_token:
    try:
        response = requests.get(
            f"{BASE_URL}/auth/me",
            headers={"Authorization": f"Bearer {registered_user_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("email") == test_user_email and data.get("username") == test_user_username:
                log_test("Get current user with valid token", True)
                print(f"   User data: email={data.get('email')}, username={data.get('username')}")
            else:
                log_test("Get current user with valid token", False, f"User data mismatch: {data}")
        else:
            log_test("Get current user with valid token", False, f"Status code: {response.status_code}, Response: {response.text}")
    except Exception as e:
        log_test("Get current user with valid token", False, str(e))
else:
    log_test("Get current user with valid token", False, "No valid token available from previous tests")

# Test 3.2: Get user with invalid token
print("\n[3.2] Testing get current user with invalid token...")
try:
    response = requests.get(
        f"{BASE_URL}/auth/me",
        headers={"Authorization": "Bearer invalid_token_12345"}
    )
    
    if response.status_code == 401:
        log_test("Invalid token rejection", True)
    else:
        log_test("Invalid token rejection", False, f"Expected 401, got {response.status_code}")
except Exception as e:
    log_test("Invalid token rejection", False, str(e))

# Test 3.3: Get user without token
print("\n[3.3] Testing get current user without token...")
try:
    response = requests.get(f"{BASE_URL}/auth/me")
    
    if response.status_code == 401 or response.status_code == 403:
        log_test("No token rejection", True)
    else:
        log_test("No token rejection", False, f"Expected 401/403, got {response.status_code}")
except Exception as e:
    log_test("No token rejection", False, str(e))

# ============================================
# TEST 4: FORGOT PASSWORD API
# ============================================
print("\n" + "="*80)
print("TEST 4: FORGOT PASSWORD API (POST /api/auth/forgot-password)")
print("="*80)

# Test 4.1: Forgot password with existing email
print("\n[4.1] Testing forgot password with existing email...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/forgot-password",
        json={"email": test_user_email}
    )
    
    if response.status_code == 200:
        data = response.json()
        if "message" in data:
            log_test("Forgot password with existing email", True)
            # Check if code is returned (for testing purposes)
            if "code" in data:
                reset_code = data["code"]
                print(f"   Reset code received: {reset_code}")
            else:
                log_warning("Reset code not returned in response (check backend logs)")
        else:
            log_test("Forgot password with existing email", False, "Missing message in response")
    else:
        log_test("Forgot password with existing email", False, f"Status code: {response.status_code}, Response: {response.text}")
except Exception as e:
    log_test("Forgot password with existing email", False, str(e))

# Test 4.2: Forgot password with non-existent email
print("\n[4.2] Testing forgot password with non-existent email...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/forgot-password",
        json={"email": "nonexistent@example.com"}
    )
    
    if response.status_code == 200:
        data = response.json()
        if "message" in data:
            log_test("Forgot password with non-existent email", True)
            print("   Note: API doesn't reveal if email exists (security best practice)")
        else:
            log_test("Forgot password with non-existent email", False, "Missing message in response")
    else:
        log_test("Forgot password with non-existent email", False, f"Status code: {response.status_code}")
except Exception as e:
    log_test("Forgot password with non-existent email", False, str(e))

# ============================================
# TEST 5: RESET PASSWORD API
# ============================================
print("\n" + "="*80)
print("TEST 5: RESET PASSWORD API (POST /api/auth/reset-password)")
print("="*80)

# Test 5.1: Reset password with valid code
print("\n[5.1] Testing reset password with valid code...")
if reset_code:
    new_password = "NewSecurePass456!"
    try:
        response = requests.post(
            f"{BASE_URL}/auth/reset-password",
            json={
                "email": test_user_email,
                "reset_code": reset_code,
                "new_password": new_password
            }
        )
        
        if response.status_code == 200:
            data = response.json()
            if "message" in data and "successful" in data["message"].lower():
                log_test("Reset password with valid code", True)
                
                # Test 5.4: Login with new password
                print("\n[5.4] Testing login with new password...")
                login_response = requests.post(
                    f"{BASE_URL}/auth/login",
                    json={
                        "email": test_user_email,
                        "password": new_password
                    }
                )
                
                if login_response.status_code == 200:
                    login_data = login_response.json()
                    if "access_token" in login_data:
                        log_test("Login with new password", True)
                        print(f"   Successfully logged in with new password")
                    else:
                        log_test("Login with new password", False, "Missing access_token")
                else:
                    log_test("Login with new password", False, f"Status code: {login_response.status_code}")
            else:
                log_test("Reset password with valid code", False, f"Unexpected message: {data.get('message')}")
        else:
            log_test("Reset password with valid code", False, f"Status code: {response.status_code}, Response: {response.text}")
    except Exception as e:
        log_test("Reset password with valid code", False, str(e))
else:
    log_test("Reset password with valid code", False, "No reset code available from forgot-password test")
    log_warning("Skipping login with new password test")

# Test 5.2: Reset password with invalid code
print("\n[5.2] Testing reset password with invalid code...")
try:
    response = requests.post(
        f"{BASE_URL}/auth/reset-password",
        json={
            "email": test_user_email,
            "reset_code": "999999",
            "new_password": "AnotherPassword789!"
        }
    )
    
    if response.status_code == 400:
        data = response.json()
        if "Invalid reset code" in data.get("detail", ""):
            log_test("Invalid reset code rejection", True)
        else:
            log_test("Invalid reset code rejection", False, f"Wrong error message: {data.get('detail')}")
    else:
        log_test("Invalid reset code rejection", False, f"Expected 400, got {response.status_code}")
except Exception as e:
    log_test("Invalid reset code rejection", False, str(e))

# Test 5.3: Reset password with expired code (informational only)
print("\n[5.3] Testing reset password with expired code...")
print("   Note: This test requires waiting 16 minutes for code expiration")
print("   Skipping automated test - manual verification recommended")
log_warning("Expired code test skipped (requires 16 minute wait)")

# ============================================
# SUMMARY
# ============================================
print("\n" + "="*80)
print("TEST SUMMARY")
print("="*80)
print(f"\nTotal Passed: {len(test_results['passed'])}")
print(f"Total Failed: {len(test_results['failed'])}")
print(f"Total Warnings: {len(test_results['warnings'])}")

if test_results['passed']:
    print("\n✅ PASSED TESTS:")
    for test in test_results['passed']:
        print(f"  {test}")

if test_results['failed']:
    print("\n❌ FAILED TESTS:")
    for test in test_results['failed']:
        print(f"  {test}")

if test_results['warnings']:
    print("\n⚠️  WARNINGS:")
    for warning in test_results['warnings']:
        print(f"  {warning}")

print("\n" + "="*80)
print(f"Test completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print("="*80)

# Exit with appropriate code
exit(0 if len(test_results['failed']) == 0 else 1)
