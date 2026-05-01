from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, StaleElementReferenceException
import json
import os
from datetime import datetime

# =============================
# CONFIG
# =============================
DEBUGGING_PORT = 9222
OUTPUT_FILE = "erc_decisions.json"

# =============================
# CONNECT TO EXISTING CHROME
# =============================
options = Options()
options.add_experimental_option(
    "debuggerAddress", f"localhost:{DEBUGGING_PORT}"
)

driver = webdriver.Chrome(options=options)
wait = WebDriverWait(driver, 999999)  # effectively infinite

print("[✓] Connected to existing Chrome browser.")

# =============================
# VALIDATE PAGE
# =============================
if "erc.gov.ph/Decisions" not in driver.current_url:
    raise Exception("Please open an ERC Decisions page first.")

print(f"[✓] Monitoring: {driver.current_url}")

# =============================
# HELPER: SHOW PAGE STATUS
# =============================
def show_page_status(data_type, total_count):
    url = driver.current_url
    year = "Unknown"
    page = "Unknown"

    for part in url.split("/"):
        if part.isdigit():
            if len(part) == 4:
                year = part
            else:
                page = part

    print("\n[📍] Current Page")
    print(f"     Type : ERC {data_type}")
    print(f"     Year : {year}")
    print(f"     Page : {page}")
    print(f"     URL  : {url}")
    print(f"     Total {data_type.lower():<10}: {total_count}\n")

# =============================
# HELPER: SCRAPE CURRENT PAGE
# =============================
def scrape_current_page():
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "table#focus tbody")))
    rows = driver.find_elements(By.CSS_SELECTOR, "table#focus tbody tr")

    records = []
    scrape_date = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    for row in rows:
        try:
            title = row.find_element(By.CSS_SELECTOR, "p.span-left b").text.strip()
            date_block = row.find_element(By.CSS_SELECTOR, "p.span-left + span").text

            date_docketed = ""
            date_published = ""
            for line in date_block.splitlines():
                if line.startswith("Date Docketed"):
                    date_docketed = line.replace("Date Docketed:", "").strip()
                elif line.startswith("Date Published"):
                    date_published = line.replace("Date Published:", "").strip()

            download_link = row.find_element(By.CSS_SELECTOR, "a.btn-design").get_attribute("href")

            records.append({
                "title": title,
                "date_docketed": date_docketed,
                "date_published": date_published,
                "download_link": download_link,
                "scrape_date": scrape_date
            })

        except StaleElementReferenceException:
            continue
        except Exception:
            continue

    return records

# =============================
# HELPER: SAVE RECORDS
# =============================
def save_records(records):
    if os.path.exists(OUTPUT_FILE):
        with open(OUTPUT_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = {}

    data.setdefault("decisions", [])
    existing_links = {r["download_link"] for r in data["decisions"]}

    new_records = [r for r in records if r["download_link"] not in existing_links]

    if new_records:
        data["decisions"].extend(new_records)
        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=4, ensure_ascii=False)

    print(f"[✓] Extracted {len(records)} record(s)")
    print(f"[➕] New records added : {len(new_records)}")

    return len(new_records), len(data["decisions"])

# =============================
# INITIAL SCRAPE
# =============================
records = scrape_current_page()
new_count, total_count = save_records(records)
show_page_status("Decisions", total_count)
print("[⏳] Waiting for next page or content change...")

# =============================
# EVENT-DRIVEN MONITOR LOOP
# =============================
last_url = driver.current_url
last_table = driver.find_element(By.CSS_SELECTOR, "table#focus tbody")

while True:
    try:
        # Wait until URL changes OR table becomes stale (DOM refresh)
        wait.until(
            lambda d: d.current_url != last_url or
                      EC.staleness_of(last_table)(d)
        )

        print("\n[🔄] Page change detected")

        last_url = driver.current_url
        last_table = driver.find_element(By.CSS_SELECTOR, "table#focus tbody")

        # Scrape new page and save
        records = scrape_current_page()
        new_count, total_count = save_records(records)

        # Display full page status
        show_page_status("Decisions", total_count)

        print("[⏳] Waiting for next page or content change...")

    except KeyboardInterrupt:
        print("\n[!] Monitoring stopped by user.")
        break
    except TimeoutException:
        continue
