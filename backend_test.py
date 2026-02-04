#!/usr/bin/env python3
"""
GIVO Backend - Multi-Media Story Test
Tests multi-image story creation, retrieval, and deletion
"""

import requests
import json
from datetime import datetime

# Backend URL from frontend/.env
BACKEND_URL = "https://givo-mobile-dev.preview.emergentagent.com/api"

# Test user credentials
TEST_EMAIL = "multitest@test.com"
TEST_PASSWORD = "testpass123"

# Color codes for output
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
RESET = '\033[0m'

def print_test(message):
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}TEST: {message}{RESET}")
    print(f"{BLUE}{'='*80}{RESET}")

def print_success(message):
    print(f"{GREEN}✓ {message}{RESET}")

def print_error(message):
    print(f"{RED}✗ {message}{RESET}")

def print_info(message):
    print(f"{YELLOW}ℹ {message}{RESET}")

def register_test_user():
    """Register test user if not exists"""
    print_test("Registering/Logging in test user")
    
    # Try to register
    try:
        response = requests.post(
            f"{BACKEND_URL}/auth/register",
            json={
                "email": TEST_EMAIL,
                "username": "testuser",
                "password": TEST_PASSWORD
            }
        )
        if response.status_code == 200:
            print_success(f"Test user registered successfully")
            return response.json()["access_token"]
    except Exception as e:
        print_info(f"Registration failed (user may already exist): {e}")
    
    # Try to login
    response = requests.post(
        f"{BACKEND_URL}/auth/login",
        json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        }
    )
    
    if response.status_code == 200:
        print_success(f"Test user logged in successfully")
        return response.json()["access_token"]
    else:
        print_error(f"Failed to login: {response.status_code} - {response.text}")
        return None

def test_multi_image_story_creation(token):
    """Test 1: Create story with 3 images"""
    print_test("Test 1: Create Multi-Image Story (3 images)")
    
    story_data = {
        "media_uri": [
            "https://images.unsplash.com/photo-1506905925346-21bda4d32df4",
            "https://images.unsplash.com/photo-1469474968028-56623f02e42e",
            "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d"
        ],
        "media_type": "photo",
        "privacy": "public",
        "duration": "24hr",
        "comment": "3 resimli test hikayesi!"
    }
    
    print_info(f"Creating story with {len(story_data['media_uri'])} images")
    print_info(f"Images: {json.dumps(story_data['media_uri'], indent=2)}")
    
    response = requests.post(
        f"{BACKEND_URL}/stories",
        json=story_data,
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if response.status_code == 200:
        story = response.json()
        print_success(f"Story created successfully!")
        print_info(f"Story ID: {story.get('_id')}")
        print_info(f"Media URIs count: {len(story.get('media_uri', []))}")
        print_info(f"Media type: {story.get('media_type')}")
        print_info(f"Privacy: {story.get('privacy')}")
        print_info(f"Duration: {story.get('duration')}")
        print_info(f"Comment: {story.get('comment')}")
        
        # Verify media_uri is a list
        if isinstance(story.get('media_uri'), list):
            print_success("✓ media_uri is returned as array")
        else:
            print_error(f"✗ media_uri is not an array, got: {type(story.get('media_uri'))}")
            return None
        
        # Verify all 3 URLs are present
        if len(story.get('media_uri', [])) == 3:
            print_success("✓ All 3 image URLs are present")
        else:
            print_error(f"✗ Expected 3 URLs, got {len(story.get('media_uri', []))}")
            return None
        
        # Verify URLs match
        for i, url in enumerate(story_data['media_uri']):
            if url in story.get('media_uri', []):
                print_success(f"✓ Image {i+1} URL matches: {url[:50]}...")
            else:
                print_error(f"✗ Image {i+1} URL missing: {url}")
        
        return story.get('_id')
    else:
        print_error(f"Failed to create story: {response.status_code}")
        print_error(f"Response: {response.text}")
        return None

def test_get_stories(token):
    """Test 2: Get stories and verify media_uri is array"""
    print_test("Test 2: Get Stories - Verify media_uri as array")
    
    response = requests.get(
        f"{BACKEND_URL}/stories",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    if response.status_code == 200:
        stories = response.json()
        print_success(f"Retrieved {len(stories)} stories")
        
        # Find our test story (with 3 images)
        multi_image_stories = [s for s in stories if len(s.get('media_uri', [])) == 3]
        
        if multi_image_stories:
            print_success(f"Found {len(multi_image_stories)} story(ies) with 3 images")
            
            # Check the first multi-image story
            story = multi_image_stories[0]
            print_info(f"Story ID: {story.get('_id')}")
            print_info(f"Username: {story.get('username')}")
            print_info(f"Comment: {story.get('comment')}")
            
            # Verify media_uri is array
            if isinstance(story.get('media_uri'), list):
                print_success("✓ media_uri is returned as array")
                print_info(f"Media URIs count: {len(story.get('media_uri'))}")
                
                # Print all URLs
                for i, url in enumerate(story.get('media_uri', [])):
                    print_info(f"  Image {i+1}: {url[:60]}...")
                
                return story.get('_id')
            else:
                print_error(f"✗ media_uri is not an array, got: {type(story.get('media_uri'))}")
                return None
        else:
            print_error("✗ No multi-image stories found")
            return None
    else:
        print_error(f"Failed to get stories: {response.status_code}")
        print_error(f"Response: {response.text}")
        return None

def test_delete_story_endpoint(token, story_id):
    """Test 3: Check if DELETE /api/stories/{story_id} endpoint exists"""
    print_test("Test 3: Story Delete API - Check if endpoint exists")
    
    if not story_id:
        print_error("No story ID provided, skipping delete test")
        return False
    
    print_info(f"Testing DELETE /api/stories/{story_id}")
    
    response = requests.delete(
        f"{BACKEND_URL}/stories/{story_id}",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    print_info(f"Response status: {response.status_code}")
    print_info(f"Response body: {response.text}")
    
    if response.status_code == 200:
        print_success("✓ DELETE endpoint exists and works!")
        print_success(f"Story deleted successfully")
        
        # Verify story is actually deleted
        verify_response = requests.get(
            f"{BACKEND_URL}/stories",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        if verify_response.status_code == 200:
            stories = verify_response.json()
            deleted_story = [s for s in stories if s.get('_id') == story_id]
            
            if not deleted_story:
                print_success("✓ Story confirmed deleted (not in stories list)")
            else:
                print_error("✗ Story still exists after deletion")
        
        return True
    elif response.status_code == 404:
        print_error("✗ DELETE endpoint does NOT exist (404 Not Found)")
        print_error("The DELETE /api/stories/{story_id} endpoint needs to be implemented")
        return False
    elif response.status_code == 405:
        print_error("✗ DELETE method not allowed (405)")
        print_error("The DELETE /api/stories/{story_id} endpoint needs to be implemented")
        return False
    else:
        print_error(f"✗ Unexpected response: {response.status_code}")
        print_error(f"Response: {response.text}")
        return False

def main():
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}GIVO Backend - Multi-Media Story Test Suite{RESET}")
    print(f"{BLUE}Backend URL: {BACKEND_URL}{RESET}")
    print(f"{BLUE}Test User: {TEST_EMAIL}{RESET}")
    print(f"{BLUE}{'='*80}{RESET}\n")
    
    # Step 1: Login
    token = register_test_user()
    if not token:
        print_error("Failed to authenticate, aborting tests")
        return
    
    # Step 2: Create multi-image story
    story_id = test_multi_image_story_creation(token)
    
    # Step 3: Get stories and verify
    retrieved_story_id = test_get_stories(token)
    
    # Use the story_id from creation or retrieval
    test_story_id = story_id or retrieved_story_id
    
    # Step 4: Test delete endpoint
    delete_exists = test_delete_story_endpoint(token, test_story_id)
    
    # Summary
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}TEST SUMMARY{RESET}")
    print(f"{BLUE}{'='*80}{RESET}")
    
    if story_id:
        print_success("✓ Multi-image story creation: PASSED")
    else:
        print_error("✗ Multi-image story creation: FAILED")
    
    if retrieved_story_id:
        print_success("✓ Get stories with media_uri array: PASSED")
    else:
        print_error("✗ Get stories with media_uri array: FAILED")
    
    if delete_exists:
        print_success("✓ DELETE /api/stories/{story_id} endpoint: EXISTS and WORKS")
    else:
        print_error("✗ DELETE /api/stories/{story_id} endpoint: DOES NOT EXIST")
        print_info("  → Main agent needs to implement this endpoint")
    
    print(f"{BLUE}{'='*80}{RESET}\n")

if __name__ == "__main__":
    main()
