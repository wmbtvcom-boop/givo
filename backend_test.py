import requests
import json
from datetime import datetime

# Use the public backend URL from frontend/.env
BASE_URL = "https://mobile-auth-bridge-1.preview.emergentagent.com/api"

# Test data
test_email = f"testuser_{datetime.now().timestamp()}@example.com"
test_username = f"testuser_{datetime.now().timestamp()}"
test_password = "SecurePass123!"

# Global variables to store tokens and IDs
access_token = None
story_id = None
other_user_id = None

def print_test(test_name, passed, details=""):
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {test_name}")
    if details:
        print(f"   Details: {details}")

def test_auth_register():
    """Test 1: POST /api/auth/register - New user"""
    global access_token
    print("\n" + "="*60)
    print("TEST 1: User Registration")
    print("="*60)
    
    payload = {
        "email": test_email,
        "username": test_username,
        "password": test_password
    }
    
    try:
        response = requests.post(f"{BASE_URL}/auth/register", json=payload)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            access_token = data.get("access_token")
            print_test("User Registration", True, f"Token received: {access_token[:20]}...")
            return True
        else:
            print_test("User Registration", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("User Registration", False, f"Exception: {str(e)}")
        return False

def test_auth_login():
    """Test 2: POST /api/auth/login - Get token"""
    global access_token
    print("\n" + "="*60)
    print("TEST 2: User Login")
    print("="*60)
    
    payload = {
        "email": test_email,
        "password": test_password
    }
    
    try:
        response = requests.post(f"{BASE_URL}/auth/login", json=payload)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            access_token = data.get("access_token")
            print_test("User Login", True, f"Token received: {access_token[:20]}...")
            return True
        else:
            print_test("User Login", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("User Login", False, f"Exception: {str(e)}")
        return False

def test_auth_me():
    """Test 3: GET /api/auth/me - Get user info"""
    print("\n" + "="*60)
    print("TEST 3: Get Current User")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    
    try:
        response = requests.get(f"{BASE_URL}/auth/me", headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Get Current User", True, f"User: {data.get('username')} ({data.get('email')})")
            return True
        else:
            print_test("Get Current User", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Get Current User", False, f"Exception: {str(e)}")
        return False

def test_auth_forgot_password():
    """Test 4: POST /api/auth/forgot-password - Send reset code"""
    print("\n" + "="*60)
    print("TEST 4: Forgot Password")
    print("="*60)
    
    payload = {"email": test_email}
    
    try:
        response = requests.post(f"{BASE_URL}/auth/forgot-password", json=payload)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            reset_code = data.get("code")
            print_test("Forgot Password", True, f"Reset code: {reset_code}")
            return True, reset_code
        else:
            print_test("Forgot Password", False, f"Status {response.status_code}: {response.text}")
            return False, None
    except Exception as e:
        print_test("Forgot Password", False, f"Exception: {str(e)}")
        return False, None

def test_auth_reset_password(reset_code):
    """Test 5: POST /api/auth/reset-password - Reset password"""
    print("\n" + "="*60)
    print("TEST 5: Reset Password")
    print("="*60)
    
    new_password = "NewSecurePass456!"
    payload = {
        "email": test_email,
        "reset_code": reset_code,
        "new_password": new_password
    }
    
    try:
        response = requests.post(f"{BASE_URL}/auth/reset-password", json=payload)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            print_test("Reset Password", True, "Password reset successful")
            # Login with new password to verify
            login_payload = {"email": test_email, "password": new_password}
            login_response = requests.post(f"{BASE_URL}/auth/login", json=login_payload)
            if login_response.status_code == 200:
                print("   ✓ Login with new password successful")
                return True
            else:
                print("   ✗ Login with new password failed")
                return False
        else:
            print_test("Reset Password", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Reset Password", False, f"Exception: {str(e)}")
        return False

def test_story_create():
    """Test 6: POST /api/stories - Create story"""
    global story_id
    print("\n" + "="*60)
    print("TEST 6: Create Story")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    payload = {
        "media_uri": ["https://example.com/photo1.jpg", "https://example.com/photo2.jpg"],
        "media_type": "photo",
        "privacy": "public",
        "duration": "24hr",
        "budget": 100.0,
        "comment": "My first story!"
    }
    
    try:
        response = requests.post(f"{BASE_URL}/stories", json=payload, headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            story_id = data.get("_id")
            print_test("Create Story", True, f"Story ID: {story_id}")
            return True
        else:
            print_test("Create Story", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Create Story", False, f"Exception: {str(e)}")
        return False

def test_story_get():
    """Test 7: GET /api/stories - Get all stories"""
    print("\n" + "="*60)
    print("TEST 7: Get Stories")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    
    try:
        response = requests.get(f"{BASE_URL}/stories", headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text[:500]}...")  # Truncate long response
        
        if response.status_code == 200:
            data = response.json()
            print_test("Get Stories", True, f"Retrieved {len(data)} stories")
            return True
        else:
            print_test("Get Stories", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Get Stories", False, f"Exception: {str(e)}")
        return False

def test_story_like():
    """Test 8: POST /api/stories/{id}/like - Like story"""
    print("\n" + "="*60)
    print("TEST 8: Like Story")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    
    try:
        response = requests.post(f"{BASE_URL}/stories/{story_id}/like", headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Like Story", True, f"Message: {data.get('message')}")
            return True
        else:
            print_test("Like Story", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Like Story", False, f"Exception: {str(e)}")
        return False

def test_story_comment():
    """Test 9: POST /api/stories/{id}/comment - Add comment"""
    print("\n" + "="*60)
    print("TEST 9: Comment on Story")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    payload = {"text": "Great story! Love it!"}
    
    try:
        response = requests.post(f"{BASE_URL}/stories/{story_id}/comment", json=payload, headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Comment on Story", True, f"Message: {data.get('message')}")
            return True
        else:
            print_test("Comment on Story", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Comment on Story", False, f"Exception: {str(e)}")
        return False

def test_story_donate():
    """Test 10: POST /api/stories/{id}/donate - Donate to story"""
    print("\n" + "="*60)
    print("TEST 10: Donate to Story")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    payload = {"amount": 10.0}
    
    try:
        response = requests.post(f"{BASE_URL}/stories/{story_id}/donate", json=payload, headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Donate to Story", True, f"Message: {data.get('message')}")
            return True
        else:
            print_test("Donate to Story", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Donate to Story", False, f"Exception: {str(e)}")
        return False

def test_wallet_balance():
    """Test 11: GET /api/wallet/balance - Get balance"""
    print("\n" + "="*60)
    print("TEST 11: Get Wallet Balance")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    
    try:
        response = requests.get(f"{BASE_URL}/wallet/balance", headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Get Wallet Balance", True, f"Balance: ${data.get('balance')}, Ad Revenue: ${data.get('ad_revenue')}, Donations: ${data.get('donations')}")
            return True
        else:
            print_test("Get Wallet Balance", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Get Wallet Balance", False, f"Exception: {str(e)}")
        return False

def test_wallet_ad_session():
    """Test 12: POST /api/wallet/ad-session - Complete ad session"""
    print("\n" + "="*60)
    print("TEST 12: Complete Ad Session")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    
    try:
        response = requests.post(f"{BASE_URL}/wallet/ad-session", headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Complete Ad Session", True, f"Earned: ${data.get('earned')}")
            return True
        else:
            print_test("Complete Ad Session", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Complete Ad Session", False, f"Exception: {str(e)}")
        return False

def test_chat_send():
    """Test 13: POST /api/chat/send - Send message"""
    global other_user_id
    print("\n" + "="*60)
    print("TEST 13: Send Chat Message")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    # Create a dummy user ID for testing
    other_user_id = "dummy_user_123"
    payload = {
        "to_user": other_user_id,
        "message": "Hello! This is a test message."
    }
    
    try:
        response = requests.post(f"{BASE_URL}/chat/send", json=payload, headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Send Chat Message", True, f"Message: {data.get('message')}")
            return True
        else:
            print_test("Send Chat Message", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Send Chat Message", False, f"Exception: {str(e)}")
        return False

def test_chat_conversations():
    """Test 14: GET /api/chat/conversations - Get conversations"""
    print("\n" + "="*60)
    print("TEST 14: Get Chat Conversations")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    
    try:
        response = requests.get(f"{BASE_URL}/chat/conversations", headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Get Chat Conversations", True, f"Found {len(data)} conversations")
            return True
        else:
            print_test("Get Chat Conversations", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Get Chat Conversations", False, f"Exception: {str(e)}")
        return False

def test_chat_messages():
    """Test 15: GET /api/chat/messages/{user_id} - Get messages"""
    print("\n" + "="*60)
    print("TEST 15: Get Chat Messages")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {access_token}"}
    
    try:
        response = requests.get(f"{BASE_URL}/chat/messages/{other_user_id}", headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            data = response.json()
            print_test("Get Chat Messages", True, f"Found {len(data)} messages")
            return True
        else:
            print_test("Get Chat Messages", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_test("Get Chat Messages", False, f"Exception: {str(e)}")
        return False

def main():
    print("\n" + "="*60)
    print("COMPREHENSIVE BACKEND API TESTING")
    print("="*60)
    print(f"Backend URL: {BASE_URL}")
    print(f"Test User: {test_email}")
    print("="*60)
    
    results = {}
    
    # Auth Tests
    results["register"] = test_auth_register()
    results["login"] = test_auth_login()
    results["me"] = test_auth_me()
    forgot_result, reset_code = test_auth_forgot_password()
    results["forgot_password"] = forgot_result
    if reset_code:
        results["reset_password"] = test_auth_reset_password(reset_code)
    else:
        results["reset_password"] = False
    
    # Story Tests
    results["story_create"] = test_story_create()
    results["story_get"] = test_story_get()
    if story_id:
        results["story_like"] = test_story_like()
        results["story_comment"] = test_story_comment()
        results["story_donate"] = test_story_donate()
    else:
        results["story_like"] = False
        results["story_comment"] = False
        results["story_donate"] = False
    
    # Wallet Tests
    results["wallet_balance"] = test_wallet_balance()
    results["wallet_ad_session"] = test_wallet_ad_session()
    
    # Chat Tests
    results["chat_send"] = test_chat_send()
    results["chat_conversations"] = test_chat_conversations()
    results["chat_messages"] = test_chat_messages()
    
    # Summary
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    print(f"\nTotal Tests: {total}")
    print(f"Passed: {passed}")
    print(f"Failed: {total - passed}")
    print(f"Success Rate: {(passed/total)*100:.1f}%")
    
    print("\n--- Auth APIs (5) ---")
    print(f"  Register: {'✅' if results['register'] else '❌'}")
    print(f"  Login: {'✅' if results['login'] else '❌'}")
    print(f"  Get Me: {'✅' if results['me'] else '❌'}")
    print(f"  Forgot Password: {'✅' if results['forgot_password'] else '❌'}")
    print(f"  Reset Password: {'✅' if results['reset_password'] else '❌'}")
    
    print("\n--- Story APIs (5) ---")
    print(f"  Create Story: {'✅' if results['story_create'] else '❌'}")
    print(f"  Get Stories: {'✅' if results['story_get'] else '❌'}")
    print(f"  Like Story: {'✅' if results['story_like'] else '❌'}")
    print(f"  Comment Story: {'✅' if results['story_comment'] else '❌'}")
    print(f"  Donate Story: {'✅' if results['story_donate'] else '❌'}")
    
    print("\n--- Wallet APIs (2) ---")
    print(f"  Get Balance: {'✅' if results['wallet_balance'] else '❌'}")
    print(f"  Ad Session: {'✅' if results['wallet_ad_session'] else '❌'}")
    
    print("\n--- Chat APIs (3) ---")
    print(f"  Send Message: {'✅' if results['chat_send'] else '❌'}")
    print(f"  Get Conversations: {'✅' if results['chat_conversations'] else '❌'}")
    print(f"  Get Messages: {'✅' if results['chat_messages'] else '❌'}")
    
    print("\n" + "="*60)

if __name__ == "__main__":
    main()
