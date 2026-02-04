#!/usr/bin/env python3
"""
GIVO Mobile App Backend Testing
Tests all backend APIs including Auth, Friends, Notifications, Stories, Chat, and Wallet
"""

import requests
import json
from datetime import datetime

# Backend URL from frontend/.env
BACKEND_URL = "https://givo-mobile-dev.preview.emergentagent.com/api"

# Test users
USER1_EMAIL = "alice@givo.com"
USER1_USERNAME = "alice_givo"
USER1_PASSWORD = "SecurePass123"

USER2_EMAIL = "bob@givo.com"
USER2_USERNAME = "bob_givo"
USER2_PASSWORD = "SecurePass456"

# Global tokens
user1_token = None
user2_token = None
user1_id = None
user2_id = None

def print_test(test_name):
    print(f"\n{'='*60}")
    print(f"TEST: {test_name}")
    print(f"{'='*60}")

def print_result(success, message, response=None):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {message}")
    if response:
        print(f"Response: {json.dumps(response, indent=2, default=str)}")
    return success

# ============================================
# 1. AUTH SYSTEM TESTS
# ============================================

def test_register_user1():
    print_test("Register User 1 (Alice)")
    try:
        response = requests.post(f"{BACKEND_URL}/auth/register", json={
            "email": USER1_EMAIL,
            "username": USER1_USERNAME,
            "password": USER1_PASSWORD
        })
        
        if response.status_code == 200:
            data = response.json()
            global user1_token
            user1_token = data.get("access_token")
            return print_result(True, f"User 1 registered successfully", data)
        elif response.status_code == 400 and "already" in response.text.lower():
            # User already exists, try to login
            return test_login_user1()
        else:
            return print_result(False, f"Registration failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_register_user2():
    print_test("Register User 2 (Bob)")
    try:
        response = requests.post(f"{BACKEND_URL}/auth/register", json={
            "email": USER2_EMAIL,
            "username": USER2_USERNAME,
            "password": USER2_PASSWORD
        })
        
        if response.status_code == 200:
            data = response.json()
            global user2_token
            user2_token = data.get("access_token")
            return print_result(True, f"User 2 registered successfully", data)
        elif response.status_code == 400 and "already" in response.text.lower():
            # User already exists, try to login
            return test_login_user2()
        else:
            return print_result(False, f"Registration failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_login_user1():
    print_test("Login User 1 (Alice)")
    try:
        response = requests.post(f"{BACKEND_URL}/auth/login", json={
            "email": USER1_EMAIL,
            "password": USER1_PASSWORD
        })
        
        if response.status_code == 200:
            data = response.json()
            global user1_token
            user1_token = data.get("access_token")
            return print_result(True, f"User 1 logged in successfully", data)
        else:
            return print_result(False, f"Login failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_login_user2():
    print_test("Login User 2 (Bob)")
    try:
        response = requests.post(f"{BACKEND_URL}/auth/login", json={
            "email": USER2_EMAIL,
            "password": USER2_PASSWORD
        })
        
        if response.status_code == 200:
            data = response.json()
            global user2_token
            user2_token = data.get("access_token")
            return print_result(True, f"User 2 logged in successfully", data)
        else:
            return print_result(False, f"Login failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_get_user1_info():
    print_test("Get User 1 Info")
    try:
        response = requests.get(f"{BACKEND_URL}/auth/me", headers={
            "Authorization": f"Bearer {user1_token}"
        })
        
        if response.status_code == 200:
            data = response.json()
            global user1_id
            user1_id = data.get("_id")  # MongoDB uses _id
            return print_result(True, f"User 1 info retrieved: {data.get('username')}, ID: {user1_id}", data)
        else:
            return print_result(False, f"Get user info failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_get_user2_info():
    print_test("Get User 2 Info")
    try:
        response = requests.get(f"{BACKEND_URL}/auth/me", headers={
            "Authorization": f"Bearer {user2_token}"
        })
        
        if response.status_code == 200:
            data = response.json()
            global user2_id
            user2_id = data.get("_id")  # MongoDB uses _id
            return print_result(True, f"User 2 info retrieved: {data.get('username')}, ID: {user2_id}", data)
        else:
            return print_result(False, f"Get user info failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

# ============================================
# 2. FRIEND SYSTEM TESTS (NEW)
# ============================================

friend_request_id = None

def test_send_friend_request():
    print_test("User 1 sends friend request to User 2")
    try:
        response = requests.post(f"{BACKEND_URL}/friends/request", 
            headers={"Authorization": f"Bearer {user1_token}"},
            json={"to_user": USER2_EMAIL}  # Use email, not user_id
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Friend request sent successfully", data)
        elif response.status_code == 400 and "already" in response.text.lower():
            return print_result(True, f"Friend request already exists or already friends", {"message": response.text})
        else:
            return print_result(False, f"Send friend request failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_check_friend_status():
    print_test("Check friendship status between User 1 and User 2")
    try:
        response = requests.get(f"{BACKEND_URL}/friends/status/{user2_id}", 
            headers={"Authorization": f"Bearer {user1_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Friendship status: {data.get('status')}", data)
        else:
            return print_result(False, f"Check status failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_get_friend_requests():
    print_test("User 2 gets pending friend requests")
    try:
        response = requests.get(f"{BACKEND_URL}/friends/requests", 
            headers={"Authorization": f"Bearer {user2_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            global friend_request_id
            if len(data) > 0:
                friend_request_id = data[0].get("_id")
            return print_result(True, f"Found {len(data)} friend request(s)", data)
        else:
            return print_result(False, f"Get friend requests failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_accept_friend_request():
    print_test("User 2 accepts friend request from User 1")
    if not friend_request_id:
        return print_result(False, "No friend request ID available")
    
    try:
        response = requests.post(f"{BACKEND_URL}/friends/accept/{friend_request_id}", 
            headers={"Authorization": f"Bearer {user2_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Friend request accepted", data)
        elif response.status_code == 404:
            return print_result(False, f"Friend request not found (may already be accepted)")
        else:
            return print_result(False, f"Accept friend request failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_get_friends_list():
    print_test("User 1 gets friends list")
    try:
        response = requests.get(f"{BACKEND_URL}/friends/list", 
            headers={"Authorization": f"Bearer {user1_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Found {len(data)} friend(s)", data)
        else:
            return print_result(False, f"Get friends list failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

# ============================================
# 3. NOTIFICATION SYSTEM TESTS (NEW)
# ============================================

def test_register_push_token():
    print_test("User 1 registers push notification token")
    try:
        response = requests.post(f"{BACKEND_URL}/notifications/register-token", 
            headers={"Authorization": f"Bearer {user1_token}"},
            json={
                "push_token": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
                "device_type": "ios"
            }
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Push token registered", data)
        else:
            return print_result(False, f"Register push token failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_get_notifications():
    print_test("User 2 gets notifications list")
    try:
        response = requests.get(f"{BACKEND_URL}/notifications/list", 
            headers={"Authorization": f"Bearer {user2_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Found {len(data)} notification(s)", data)
        else:
            return print_result(False, f"Get notifications failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

notification_id = None

def test_mark_notification_read():
    print_test("User 2 marks notification as read")
    try:
        # First get notifications to get an ID
        response = requests.get(f"{BACKEND_URL}/notifications/list", 
            headers={"Authorization": f"Bearer {user2_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            if len(data) > 0:
                global notification_id
                notification_id = data[0].get("_id")
                
                # Mark as read
                response2 = requests.post(f"{BACKEND_URL}/notifications/mark-read/{notification_id}", 
                    headers={"Authorization": f"Bearer {user2_token}"}
                )
                
                if response2.status_code == 200:
                    return print_result(True, f"Notification marked as read", response2.json())
                else:
                    return print_result(False, f"Mark as read failed: {response2.status_code} - {response2.text}")
            else:
                return print_result(True, f"No notifications to mark as read (this is OK)", {"message": "No notifications"})
        else:
            return print_result(False, f"Get notifications failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

# ============================================
# 4. STORIES SYSTEM TESTS
# ============================================

story_id = None

def test_create_story():
    print_test("User 1 creates a story")
    try:
        response = requests.post(f"{BACKEND_URL}/stories", 
            headers={"Authorization": f"Bearer {user1_token}"},
            json={
                "media_uri": "https://example.com/photo1.jpg",  # Single string, not list
                "media_type": "photo",
                "privacy": "public",
                "duration": "24hr",
                "budget": 0,
                "comment": "Check out my awesome story!"
            }
        )
        
        if response.status_code == 200:
            data = response.json()
            global story_id
            story_id = data.get("_id")  # MongoDB uses _id
            return print_result(True, f"Story created successfully, ID: {story_id}", data)
        else:
            return print_result(False, f"Create story failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_get_stories():
    print_test("User 2 gets stories feed")
    try:
        response = requests.get(f"{BACKEND_URL}/stories", 
            headers={"Authorization": f"Bearer {user2_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Retrieved {len(data)} stories", {"count": len(data), "sample": data[0] if len(data) > 0 else None})
        else:
            return print_result(False, f"Get stories failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_like_story():
    print_test("User 2 likes User 1's story")
    if not story_id:
        return print_result(False, "No story ID available")
    
    try:
        response = requests.post(f"{BACKEND_URL}/stories/{story_id}/like", 
            headers={"Authorization": f"Bearer {user2_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Story liked", data)
        else:
            return print_result(False, f"Like story failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_comment_story():
    print_test("User 2 comments on User 1's story")
    if not story_id:
        return print_result(False, "No story ID available")
    
    try:
        response = requests.post(f"{BACKEND_URL}/stories/{story_id}/comment", 
            headers={"Authorization": f"Bearer {user2_token}"},
            json={"text": "Amazing story! Love it! 💜"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Comment added", data)
        else:
            return print_result(False, f"Comment story failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

# ============================================
# 5. CHAT SYSTEM TESTS
# ============================================

def test_send_message():
    print_test("User 1 sends message to User 2")
    try:
        response = requests.post(f"{BACKEND_URL}/chat/send", 
            headers={"Authorization": f"Bearer {user1_token}"},
            json={
                "to_user": user2_id,
                "message": "Hey Bob! How are you doing?"
            }
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Message sent", data)
        else:
            return print_result(False, f"Send message failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_get_conversations():
    print_test("User 2 gets chat conversations")
    try:
        response = requests.get(f"{BACKEND_URL}/chat/conversations", 
            headers={"Authorization": f"Bearer {user2_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Found {len(data)} conversation(s)", data)
        else:
            return print_result(False, f"Get conversations failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_get_messages():
    print_test("User 2 gets messages with User 1")
    try:
        response = requests.get(f"{BACKEND_URL}/chat/messages/{user1_id}", 
            headers={"Authorization": f"Bearer {user2_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Found {len(data)} message(s)", data)
        else:
            return print_result(False, f"Get messages failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

# ============================================
# 6. WALLET SYSTEM TESTS
# ============================================

def test_get_balance():
    print_test("User 1 gets wallet balance")
    try:
        response = requests.get(f"{BACKEND_URL}/wallet/balance", 
            headers={"Authorization": f"Bearer {user1_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Balance: ${data.get('balance', 0)}", data)
        else:
            return print_result(False, f"Get balance failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_complete_ad_session():
    print_test("User 1 completes ad session")
    try:
        response = requests.post(f"{BACKEND_URL}/wallet/ad-session", 
            headers={"Authorization": f"Bearer {user1_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            return print_result(True, f"Ad session completed, earned: ${data.get('earned', 0)}", data)
        else:
            return print_result(False, f"Complete ad session failed: {response.status_code} - {response.text}")
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

# ============================================
# MAIN TEST RUNNER
# ============================================

def run_all_tests():
    print("\n" + "="*60)
    print("GIVO MOBILE APP BACKEND TESTING")
    print("="*60)
    
    results = []
    
    # 1. Auth System
    print("\n\n### 1. AUTH SYSTEM ###")
    results.append(("Register User 1", test_register_user1()))
    results.append(("Register User 2", test_register_user2()))
    results.append(("Get User 1 Info", test_get_user1_info()))
    results.append(("Get User 2 Info", test_get_user2_info()))
    
    # 2. Friend System (NEW)
    print("\n\n### 2. FRIEND SYSTEM (NEW) ###")
    results.append(("Send Friend Request", test_send_friend_request()))
    results.append(("Check Friend Status", test_check_friend_status()))
    results.append(("Get Friend Requests", test_get_friend_requests()))
    results.append(("Accept Friend Request", test_accept_friend_request()))
    results.append(("Get Friends List", test_get_friends_list()))
    
    # 3. Notification System (NEW)
    print("\n\n### 3. NOTIFICATION SYSTEM (NEW) ###")
    results.append(("Register Push Token", test_register_push_token()))
    results.append(("Get Notifications", test_get_notifications()))
    results.append(("Mark Notification Read", test_mark_notification_read()))
    
    # 4. Stories System
    print("\n\n### 4. STORIES SYSTEM ###")
    results.append(("Create Story", test_create_story()))
    results.append(("Get Stories", test_get_stories()))
    results.append(("Like Story", test_like_story()))
    results.append(("Comment Story", test_comment_story()))
    
    # 5. Chat System
    print("\n\n### 5. CHAT SYSTEM ###")
    results.append(("Send Message", test_send_message()))
    results.append(("Get Conversations", test_get_conversations()))
    results.append(("Get Messages", test_get_messages()))
    
    # 6. Wallet System
    print("\n\n### 6. WALLET SYSTEM ###")
    results.append(("Get Balance", test_get_balance()))
    results.append(("Complete Ad Session", test_complete_ad_session()))
    
    # Summary
    print("\n\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    print(f"\nTotal Tests: {total}")
    print(f"Passed: {passed}")
    print(f"Failed: {total - passed}")
    print(f"Success Rate: {(passed/total)*100:.1f}%")
    
    print("\n### Detailed Results ###")
    for test_name, result in results:
        status = "✅" if result else "❌"
        print(f"{status} {test_name}")
    
    return passed == total

if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)
