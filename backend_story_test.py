import requests
import json
from datetime import datetime, timedelta

# Backend URL - using public URL from environment
BASE_URL = "https://mobile-auth-bridge-1.preview.emergentagent.com/api"

# Test user credentials (existing user from review request)
TEST_EMAIL = "test@example.com"
TEST_PASSWORD = "test123"

# Global token storage
auth_token = None
created_story_ids = []

def print_test_header(test_name):
    print(f"\n{'='*60}")
    print(f"TEST: {test_name}")
    print(f"{'='*60}")

def print_result(success, message):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {message}")

def test_login():
    """Test login to get authentication token"""
    print_test_header("Login to get JWT token")
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": TEST_EMAIL, "password": TEST_PASSWORD}
        )
        
        if response.status_code == 200:
            data = response.json()
            global auth_token
            auth_token = data.get("access_token")
            print_result(True, f"Login successful. Token obtained.")
            return True
        else:
            print_result(False, f"Login failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Login error: {str(e)}")
        return False

def test_create_story_photo():
    """Test creating a photo story with multiple images"""
    print_test_header("Create Photo Story (24hr, public, multi-image)")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    try:
        story_data = {
            "media_uri": [
                "https://images.unsplash.com/photo-1506905925346-21bda4d32df4",
                "https://images.unsplash.com/photo-1469474968028-56623f02e42e",
                "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c"
            ],
            "media_type": "photo",
            "privacy": "public",
            "duration": "24hr",
            "budget": 100.0,
            "comment": "Beautiful mountain landscape for charity campaign"
        }
        
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.post(
            f"{BASE_URL}/stories",
            json=story_data,
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            story_id = data.get("_id")
            created_story_ids.append(story_id)
            
            # Verify response structure
            assert isinstance(data.get("media_uri"), list), "Media URI should be a list"
            assert len(data.get("media_uri")) == 3, "Should have 3 images"
            assert data.get("media_type") == "photo", "Media type mismatch"
            assert data.get("privacy") == "public", "Privacy mismatch"
            assert data.get("duration") == "24hr", "Duration mismatch"
            assert "expires_at" in data, "Missing expires_at field"
            assert "created_at" in data, "Missing created_at field"
            assert data.get("likes") == [], "Likes should be empty"
            assert data.get("comments") == [], "Comments should be empty"
            
            print_result(True, f"Multi-image photo story created successfully. ID: {story_id}")
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_create_story_video():
    """Test creating a video story"""
    print_test_header("Create Video Story (1week, private)")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    try:
        story_data = {
            "media_uri": ["https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4"],
            "media_type": "video",
            "privacy": "private",
            "duration": "1week",
            "budget": 500.0,
            "comment": "Fundraising video for community project"
        }
        
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.post(
            f"{BASE_URL}/stories",
            json=story_data,
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            story_id = data.get("_id")
            created_story_ids.append(story_id)
            
            assert data.get("media_type") == "video", "Media type mismatch"
            assert data.get("privacy") == "private", "Privacy mismatch"
            assert data.get("duration") == "1week", "Duration mismatch"
            
            print_result(True, f"Video story created successfully. ID: {story_id}")
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_create_story_private():
    """Test creating a private story"""
    print_test_header("Create Private Story (1month)")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    try:
        story_data = {
            "media_uri": ["https://images.unsplash.com/photo-1469474968028-56623f02e42e"],
            "media_type": "photo",
            "privacy": "private",
            "duration": "1month"
        }
        
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.post(
            f"{BASE_URL}/stories",
            json=story_data,
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            story_id = data.get("_id")
            created_story_ids.append(story_id)
            
            assert data.get("privacy") == "private", "Privacy mismatch"
            assert data.get("duration") == "1month", "Duration mismatch"
            
            print_result(True, f"Private story created successfully. ID: {story_id}")
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_create_story_1year():
    """Test creating a story with 1year duration"""
    print_test_header("Create Story (1year duration)")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    try:
        story_data = {
            "media_uri": ["https://images.unsplash.com/photo-1488521787991-ed7bbaae773c"],
            "media_type": "photo",
            "privacy": "public",
            "duration": "1year",
            "budget": 10000.0,
            "comment": "Long-term charity campaign"
        }
        
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.post(
            f"{BASE_URL}/stories",
            json=story_data,
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            story_id = data.get("_id")
            created_story_ids.append(story_id)
            
            assert data.get("duration") == "1year", "Duration mismatch"
            
            print_result(True, f"1year story created successfully. ID: {story_id}")
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_get_stories():
    """Test getting stories"""
    print_test_header("Get Stories (with privacy filtering)")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    try:
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(
            f"{BASE_URL}/stories",
            headers=headers
        )
        
        if response.status_code == 200:
            stories = response.json()
            
            # Verify it's a list
            assert isinstance(stories, list), "Response should be a list"
            
            # Verify we have stories
            if len(stories) > 0:
                print(f"   Retrieved {len(stories)} stories")
                
                # Check that our created stories are in the list
                story_ids_in_response = [s.get("_id") for s in stories]
                for created_id in created_story_ids:
                    if created_id in story_ids_in_response:
                        print(f"   ✓ Found created story: {created_id}")
                
                # Verify story structure
                first_story = stories[0]
                required_fields = ["_id", "user_id", "username", "media_uri", "media_type", 
                                 "privacy", "duration", "created_at", "expires_at", "likes", "comments"]
                for field in required_fields:
                    assert field in first_story, f"Missing field: {field}"
                
                print_result(True, f"Retrieved {len(stories)} stories with correct structure")
                return True
            else:
                print_result(False, "No stories returned (expected at least the created ones)")
                return False
        else:
            print_result(False, f"Failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_like_story():
    """Test liking a story"""
    print_test_header("Like Story")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    if not created_story_ids:
        print_result(False, "No stories available to like")
        return False
    
    try:
        story_id = created_story_ids[0]
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Like the story
        response = requests.post(
            f"{BASE_URL}/stories/{story_id}/like",
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            assert "message" in data, "Missing message field"
            assert data["message"] == "Liked", f"Expected 'Liked', got '{data['message']}'"
            
            print_result(True, f"Story liked successfully. Story ID: {story_id}")
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_unlike_story():
    """Test unliking a story (toggle functionality)"""
    print_test_header("Unlike Story (Toggle)")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    if not created_story_ids:
        print_result(False, "No stories available to unlike")
        return False
    
    try:
        story_id = created_story_ids[0]
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Unlike the story (should toggle from liked to unliked)
        response = requests.post(
            f"{BASE_URL}/stories/{story_id}/like",
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            assert "message" in data, "Missing message field"
            assert data["message"] == "Unliked", f"Expected 'Unliked', got '{data['message']}'"
            
            print_result(True, f"Story unliked successfully. Story ID: {story_id}")
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_like_invalid_story():
    """Test liking a non-existent story"""
    print_test_header("Like Invalid Story ID")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    try:
        invalid_story_id = "507f1f77bcf86cd799439011"  # Valid ObjectId format but doesn't exist
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        response = requests.post(
            f"{BASE_URL}/stories/{invalid_story_id}/like",
            headers=headers
        )
        
        if response.status_code == 404:
            print_result(True, "Correctly returned 404 for invalid story ID")
            return True
        else:
            print_result(False, f"Expected 404, got {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_comment_on_story():
    """Test adding a comment to a story"""
    print_test_header("Add Comment to Story")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    if not created_story_ids:
        print_result(False, "No stories available to comment on")
        return False
    
    try:
        story_id = created_story_ids[0]
        headers = {"Authorization": f"Bearer {auth_token}"}
        comment_data = {"text": "This is an amazing campaign! I fully support this cause."}
        
        response = requests.post(
            f"{BASE_URL}/stories/{story_id}/comment",
            json=comment_data,
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            assert "message" in data, "Missing message field"
            assert data["message"] == "Comment added", f"Expected 'Comment added', got '{data['message']}'"
            
            print_result(True, f"Comment added successfully. Story ID: {story_id}")
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_multiple_comments():
    """Test adding multiple comments to a story"""
    print_test_header("Add Multiple Comments")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    if not created_story_ids:
        print_result(False, "No stories available to comment on")
        return False
    
    try:
        story_id = created_story_ids[0]
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        comments = [
            {"text": "Great initiative! Count me in."},
            {"text": "How can I contribute more?"},
            {"text": "Sharing this with my friends!"}
        ]
        
        for i, comment_data in enumerate(comments, 1):
            response = requests.post(
                f"{BASE_URL}/stories/{story_id}/comment",
                json=comment_data,
                headers=headers
            )
            
            if response.status_code != 200:
                print_result(False, f"Failed to add comment {i}: {response.text}")
                return False
        
        print_result(True, f"Added {len(comments)} comments successfully")
        return True
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def run_all_tests():
    """Run all story API tests"""
    print("\n" + "="*60)
    print("BACKEND STORY API TESTING")
    print("="*60)
    print(f"Backend URL: {BASE_URL}")
    print(f"Test User: {TEST_EMAIL}")
    print(f"Test started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    results = []
    
    # Test 1: Login
    results.append(("Login", test_login()))
    
    if not auth_token:
        print("\n❌ CRITICAL: Cannot proceed without authentication token")
        return
    
    # Test 2-5: Create stories with different settings
    results.append(("Create Photo Story (24hr, public)", test_create_story_photo()))
    results.append(("Create Video Story (1week, friends)", test_create_story_video()))
    results.append(("Create Private Story (1month)", test_create_story_private()))
    results.append(("Create Story (1year)", test_create_story_1year()))
    
    # Test 6: Get stories
    results.append(("Get Stories", test_get_stories()))
    
    # Test 7-9: Like functionality
    results.append(("Like Story", test_like_story()))
    results.append(("Unlike Story (Toggle)", test_unlike_story()))
    results.append(("Like Invalid Story", test_like_invalid_story()))
    
    # Test 10-11: Comment functionality
    results.append(("Add Comment", test_comment_on_story()))
    results.append(("Add Multiple Comments", test_multiple_comments()))
    
    # Summary
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    print(f"Test completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
    
    return passed == total

if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)
