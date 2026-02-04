#!/usr/bin/env python3
"""
Migrate old stories with string media_uri to list format
"""
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
ROOT_DIR = Path(__file__).parent / "backend"
load_dotenv(ROOT_DIR / '.env')

async def migrate_stories():
    client = AsyncIOMotorClient(os.environ['MONGO_URL'])
    db = client[os.environ['DB_NAME']]
    
    # Find all stories where media_uri is a string
    stories = await db.stories.find({"media_uri": {"$type": "string"}}).to_list(1000)
    
    print(f"Found {len(stories)} stories with string media_uri")
    
    # Update each story to convert media_uri to list
    for story in stories:
        await db.stories.update_one(
            {"_id": story["_id"]},
            {"$set": {"media_uri": [story["media_uri"]]}}
        )
        print(f"Updated story {story['_id']}")
    
    print(f"Migration complete! Updated {len(stories)} stories")
    client.close()

if __name__ == "__main__":
    asyncio.run(migrate_stories())
