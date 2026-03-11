import asyncio
import os
import uuid
import httpx
import aiofiles
from playwright.async_api import async_playwright
from sqlalchemy.orm import Session
from . import crud, schemas, database, processing_service
from datetime import datetime
from urllib.parse import urljoin

DOWNLOAD_DIR = "downloads"

async def download_file(url: str, folder: str, filename: str):
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        async with httpx.AsyncClient(follow_redirects=True, headers=headers) as client:
            response = await client.get(url)
            if response.status_code == 200:
                filepath = os.path.join(folder, filename)
                async with aiofiles.open(filepath, 'wb') as f:
                    await f.write(response.content)
                return filepath, len(response.content), response.headers.get("content-type")
    except Exception as e:
        print(f"Failed to download {url}: {e}")
    return None, 0, None

async def process_page(page, task_id: str, url: str, resource_types: list, db: Session):
    next_url = None
    try:
        # Add User-Agent and other headers
        await page.set_extra_http_headers({
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8"
        })
        
        print(f"Navigating to {url}")
        await page.goto(url, wait_until="domcontentloaded")
        
        # Scroll to bottom to trigger lazy loading
        await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        await asyncio.sleep(2) # Wait for content to load
        
        # Create download directory for task
        task_dir = os.path.join(DOWNLOAD_DIR, task_id)
        os.makedirs(task_dir, exist_ok=True)

        # Detect Next Page URL BEFORE DOM cleaning
        # Try common selectors for pagination
        next_selectors = [
            "a[rel='next']",
            "a[aria-label='Next']",
            "a.next",
            "li.next a",
            "a:has-text('Next')",
            "a:has-text('下一页')",
            "a:has-text('>')",
            ".pagination a:last-child"
        ]
        
        for selector in next_selectors:
            try:
                element = await page.query_selector(selector)
                if element:
                    href = await element.get_attribute("href")
                    if href:
                        next_url = urljoin(url, href)
                        print(f"Found next page: {next_url}")
                        break
            except Exception:
                continue

        discovered_resources = []

        # Scrape Images (Moved BEFORE Text to allow removal later)
        if "image" in resource_types:
            # Enhanced selector for lazy loaded images
            images = await page.eval_on_selector_all("img", """
                elements => elements.map(e => {
                    return e.src || e.getAttribute('data-src') || e.getAttribute('data-original');
                }).filter(src => src && src.startsWith('http'))
            """)
            
            # De-duplicate
            images = list(set(images))
            
            for img_url in images:
                if img_url:
                    filename = f"img_{uuid.uuid4()}.jpg" # Simplification, should detect ext
                    filepath, size, content_type = await download_file(img_url, task_dir, filename)
                    if filepath:
                        resource = schemas.ScrapedResourceCreate(
                            task_id=task_id,
                            resource_id=str(uuid.uuid4()),
                            resource_type="image",
                            original_url=img_url,
                            original_name=os.path.basename(img_url),
                            local_path=filepath,
                            file_size=size,
                            content_type=content_type
                        )
                        crud.create_scraped_resource(db, resource)

        # Scrape Videos (Moved BEFORE Text)
        if "video" in resource_types:
            videos = await page.eval_on_selector_all("video", "elements => elements.map(e => e.src)")
            # Also check source tags
            source_videos = await page.eval_on_selector_all("video source", "elements => elements.map(e => e.src)")
            
            all_videos = list(set(videos + source_videos))
            
            for video_url in all_videos:
                 if video_url and video_url.startswith("http"):
                    filename = f"vid_{uuid.uuid4()}.mp4"
                    filepath, size, content_type = await download_file(video_url, task_dir, filename)
                    if filepath:
                        resource = schemas.ScrapedResourceCreate(
                            task_id=task_id,
                            resource_id=str(uuid.uuid4()),
                            resource_type="video",
                            original_url=video_url,
                            original_name=os.path.basename(video_url),
                            local_path=filepath,
                            file_size=size,
                            content_type=content_type
                        )
                        crud.create_scraped_resource(db, resource)

        # Scrape Text (Processed LAST to clean up DOM)
        if "text" in resource_types:
            # Aggressively clean up DOM to reduce size for AI
            # Remove images, videos, svgs, scripts, styles, iframes, etc.
            await page.evaluate("""
                document.querySelectorAll('script, style, svg, img, video, iframe, noscript, meta, link').forEach(el => el.remove());
                // Also remove comments
                const clean = (node) => {
                  for(let n = 0; n < node.childNodes.length; n ++) {
                    var child = node.childNodes[n];
                    if(child.nodeType === 8 || (child.nodeType === 3 && !/\\S/.test(child.nodeValue))) {
                      node.removeChild(child);
                      n --;
                    } else if(child.nodeType === 1) {
                      clean(child);
                    }
                  }
                }
                clean(document.body);
            """)
            
            # Use innerText instead of innerHTML to get only visible text and drastically reduce size
            # This is key for extracting text content without the markup overhead
            content = await page.evaluate("document.body.innerText")
            
            text_filename = f"page_content_{uuid.uuid4()}.txt" # Changed extension to .txt
            filepath = os.path.join(task_dir, text_filename)
            async with aiofiles.open(filepath, 'w') as f:
                await f.write(content)
            
            resource = schemas.ScrapedResourceCreate(
                task_id=task_id,
                resource_id=str(uuid.uuid4()),
                resource_type="text",
                original_url=url,
                original_name="Page Content",
                local_path=filepath,
                file_size=len(content),
                content_type="text/plain" # Changed content type
            )
            crud.create_scraped_resource(db, resource)

    except Exception as e:
        print(f"Error processing page {url}: {e}")
    
    return next_url

async def run_scraper(task_id: str):
    db = database.SessionLocal()
    try:
        task = crud.get_scrape_task(db, task_id)
        if not task:
            return

        crud.update_task_status(db, task_id, "running")

        async with async_playwright() as p:
            # Launch with more options to mimic real browser
            browser = await p.chromium.launch(
                headless=True,
                args=['--no-sandbox', '--disable-setuid-sandbox']
            )
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                viewport={"width": 1920, "height": 1080}
            )
            page = await context.new_page()
            
            current_url_list = task.url.split('\n')
            visited_urls = set()
            max_pages = 5  # Safety limit for recursive mode
            
            for start_url in current_url_list:
                start_url = start_url.strip()
                if not start_url:
                    continue
                
                print(f"Starting scrape for URL: {start_url}")
                current_url = start_url
                page_count = 0
                
                while current_url and current_url not in visited_urls:
                    if task.mode == 'single' and page_count >= 1:
                        break
                    if page_count >= max_pages:
                        break
                        
                    visited_urls.add(current_url)
                    page_count += 1
                    print(f"Scraping page {page_count}: {current_url}")
                    
                    next_url = await process_page(page, task_id, current_url, task.resource_types, db)
                    
                    if next_url and task.mode == 'recursive':
                        current_url = next_url
                    else:
                        break
            
            await browser.close()
            
        # Auto-process with AI
        print("Scraping completed. Starting AI processing...")
        crud.update_task_status(db, task_id, "processing")
        try:
            await processing_service.process_task_content(db, task_id)
            crud.update_task_status(db, task_id, "completed")
        except Exception as e:
            print(f"AI processing failed: {e}")
            crud.update_task_status(db, task_id, "completed_with_errors")
            
    except Exception as e:
        print(f"Scraping failed: {e}")
        crud.update_task_status(db, task_id, "failed")
    finally:
        db.close()
