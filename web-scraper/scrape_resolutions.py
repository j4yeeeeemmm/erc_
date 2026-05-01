import time
import sys
import json
import os

# ── auto-install helpers ──────────────────────────────────────────────
try:
    from selenium import webdriver
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import WebDriverWait
    from selenium.webdriver.support import expected_conditions as EC
    from selenium.webdriver.chrome.options import Options
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "selenium"])
    from selenium import webdriver
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import WebDriverWait
    from selenium.webdriver.support import expected_conditions as EC
    from selenium.webdriver.chrome.options import Options

try:
    import chromedriver_autoinstaller
    chromedriver_autoinstaller.install()
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "chromedriver-autoinstaller"])
    import chromedriver_autoinstaller
    chromedriver_autoinstaller.install()


# ── CONFIG ────────────────────────────────────────────────────────────
DEBUGGING_PORT = 9222
TARGET_URL = "https://www.erc.gov.ph/Orders/2026#focus"
OUTPUT_FILE = "erc_orders.json"
PAGE_LOAD_WAIT = 15


# ── DRIVER ────────────────────────────────────────────────────────────
def get_driver():
    options = Options()
    options.add_experimental_option(
        "debuggerAddress", f"localhost:{DEBUGGING_PORT}"
    )
    driver = webdriver.Chrome(options=options)
    print("[✓] Connected to existing Chrome browser.")
    return driver


# ── LOAD EXISTING DATA ────────────────────────────────────────────────
def load_existing_data(output_file):
    if not os.path.exists(output_file):
        return {"span_left_data": []}

    try:
        with open(output_file, "r", encoding="utf-8") as f:
            data = json.load(f)
            return {"span_left_data": data.get("span_left_data", [])}
    except Exception:
        return {"span_left_data": []}


# ── SCRAPE span-left BLOCKS ───────────────────────────────────────────
def scrape_span_left_blocks(driver):
    print("[…] Scraping span-left records…")
    results = []

    WebDriverWait(driver, PAGE_LOAD_WAIT).until(
        EC.presence_of_element_located((By.CSS_SELECTOR, "p.span-left"))
    )

    blocks = driver.find_elements(By.CSS_SELECTOR, "p.span-left")

    for block in blocks:
        entry = {
            "title": "",
            "link": "",
            "date_docketed": "",
            "date_published": ""
        }

        try:
            a = block.find_element(By.TAG_NAME, "a")
            entry["title"] = a.text.strip()
            entry["link"] = a.get_attribute("href")
        except:
            continue

        try:
            span = block.find_element(
                By.XPATH, "following-sibling::span[1]"
            )

            for line in span.text.splitlines():
                if "Date Docketed:" in line:
                    entry["date_docketed"] = line.replace(
                        "Date Docketed:", ""
                    ).strip()

                elif "Date Published:" in line:
                    entry["date_published"] = line.replace(
                        "Date Published:", ""
                    ).strip()
        except:
            pass

        results.append(entry)

    print(f"[✓] Extracted {len(results)} record(s).")
    return results


# ── SAVE (APPEND ONLY) ────────────────────────────────────────────────
def save_results(span_left_data):
    existing = load_existing_data(OUTPUT_FILE)

    existing_links = {
        item.get("link") for item in existing["span_left_data"]
    }

    new_records = [
        item for item in span_left_data
        if item.get("link") and item["link"] not in existing_links
    ]

    existing["span_left_data"].extend(new_records)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(existing, f, indent=4, ensure_ascii=False)

    print(f"[✓] Added {len(new_records)} new resolution(s)")
    print(f"[✓] Total records: {len(existing['span_left_data'])}")


# ── MAIN ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    driver = get_driver()

    if TARGET_URL not in driver.current_url:
        print(f"[!] Please open this URL in the connected browser:\n{TARGET_URL}")
        sys.exit(1)

    span_left_data = scrape_span_left_blocks(driver)
    save_results(span_left_data)

    print("\n[Done] Browser left open.")
