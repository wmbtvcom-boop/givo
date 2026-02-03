#!/usr/bin/env python3
"""
Fix nested list issue in media_uri
"""
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
ROOT_DIR = Path(__file__).parent / "backend"
load_dotenv(ROOT_DIR / '.env')

async def fix_nested_lists():
    client = AsyncIOMotorClient(os.environ['MONGO_URL'])
    db = client[os.environ['DB_NAME']]
    
    # Find all stories
    stories = await db.stories.find({}).to_list(1000)
    
    print(f"Found {len(stories)} stories total")
    
    fixed_count = 0
    # Fix nested lists
    for story in stories:
        media_uri = story.get("media_uri", [])
        
        # Check if it's a nested list (list containing a list)
        if isinstance(media_uri, list) and len(media_uri) > 0 and isinstance(media_uri[0], list):
            # Flatten it
            flattened = media_uri[0]
            await db.stories.update_one(
                {"_id": story["_id"]},
                {"$set": {"media_uri": flattened}}
            )
            print(f"Fixed nested list for story {story['_id']}: {media_uri} -> {flattened}")
            fixed_count += 1
    
    print(f"Fixed {fixed_count} stories with nested lists")
    client.close()

if __name__ == "__main__":
    asyncio.run(fix_nested_lists())
