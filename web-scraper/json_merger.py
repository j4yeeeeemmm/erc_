import json
from datetime import datetime
import hashlib

def generate_id(title, date):
    """Generate a unique ID based on title and date"""
    hash_input = f"{title}{date}".encode('utf-8')
    hash_value = hashlib.md5(hash_input).hexdigest()
    return int(hash_value[:13], 16)

def parse_date(date_str):
    """Parse various date formats and return ISO format"""
    if not date_str:
        return ""
    
    formats = [
        "%B %d, %Y",  # February 2, 2026
        "%Y-%m-%d",   # 2026-02-02
        "%m/%d/%Y",   # 02/02/2026
    ]
    
    for fmt in formats:
        try:
            dt = datetime.strptime(date_str, fmt)
            return dt.strftime("%Y-%m-%d")
        except ValueError:
            continue
    
    return date_str

def extract_year(date_str):
    """Extract year from date string"""
    if not date_str:
        return ""
    
    parsed_date = parse_date(date_str)
    if parsed_date and len(parsed_date) >= 4:
        return parsed_date[:4]
    
    return ""

def transform_order(order):
    """Transform order format to match documents.json structure"""
    date_docketed = parse_date(order.get("date_docketed", ""))
    date_published = parse_date(order.get("date_published", ""))
    
    return {
        "id": generate_id(order.get("title", ""), date_docketed),
        "title": order.get("title", ""),
        "dateDocketed": date_docketed,
        "datePublished": date_published,
        "pdfUrl": order.get("download_link", ""),
        "categories": [],
        "year": extract_year(date_docketed),
        "addedDate": datetime.now().isoformat() + "Z"
    }

def transform_decision(decision):
    """Transform decision format to match documents.json structure"""
    date_docketed = parse_date(decision.get("date_docketed", ""))
    date_published = parse_date(decision.get("date_published", ""))
    
    return {
        "id": generate_id(decision.get("title", ""), date_docketed),
        "title": decision.get("title", ""),
        "dateDocketed": date_docketed,
        "datePublished": date_published,
        "pdfUrl": decision.get("download_link", ""),
        "categories": [],
        "year": extract_year(date_docketed),
        "addedDate": datetime.now().isoformat() + "Z"
    }

def transform_resolution(resolution):
    """Transform resolution format to match documents.json structure"""
    date_docketed = parse_date(resolution.get("date_docketed", ""))
    date_published = parse_date(resolution.get("date_published", ""))
    
    return {
        "id": generate_id(resolution.get("title", ""), date_docketed),
        "title": resolution.get("title", ""),
        "dateDocketed": date_docketed,
        "datePublished": date_published,
        "pdfUrl": resolution.get("download_link", ""),
        "categories": [],
        "year": extract_year(date_docketed),
        "addedDate": datetime.now().isoformat() + "Z"
    }

def merge_json_files(documents_file, orders_file=None, decisions_file=None, resolutions_file=None, output_file="../documents.json"):
    """
    Merge orders, decisions, and resolutions from separate JSON files into ERC/documents.json
    
    Args:
        documents_file: Path to the main ERC/documents.json file
        orders_file: Path to the erc_orders.json file (optional)
        decisions_file: Path to the erc_decisions.json file (optional)
        resolutions_file: Path to the erc_resolutions.json file (optional)
        output_file: Path to save the merged output (defaults to ERC/documents.json)
    """
    
    # Load main documents file
    try:
        with open(documents_file, 'r', encoding='utf-8') as f:
            documents = json.load(f)
    except FileNotFoundError:
        print(f"Error: {documents_file} not found. Creating new structure.")
        documents = {"resolutions": [], "orders": [], "decisions": []}
    
    # Merge orders
    if orders_file:
        try:
            with open(orders_file, 'r', encoding='utf-8') as f:
                orders_data = json.load(f)
            if "orders" in orders_data:
                print(f"Found {len(orders_data['orders'])} orders to merge")
                for order in orders_data["orders"]:
                    transformed_order = transform_order(order)
                    existing = any(o["title"] == transformed_order["title"] for o in documents.get("orders", []))
                    if not existing:
                        documents.setdefault("orders", []).append(transformed_order)
                        print(f"Added order: {transformed_order['title'][:60]}...")
                    else:
                        print(f"Skipped duplicate order: {transformed_order['title'][:60]}...")
        except Exception as e:
            print(f"Error processing orders: {e}")
    
    # Merge decisions
    if decisions_file:
        try:
            with open(decisions_file, 'r', encoding='utf-8') as f:
                decisions_data = json.load(f)
            if "decisions" in decisions_data:
                print(f"Found {len(decisions_data['decisions'])} decisions to merge")
                for decision in decisions_data["decisions"]:
                    transformed_decision = transform_decision(decision)
                    existing = any(d["title"] == transformed_decision["title"] for d in documents.get("decisions", []))
                    if not existing:
                        documents.setdefault("decisions", []).append(transformed_decision)
                        print(f"Added decision: {transformed_decision['title'][:60]}...")
                    else:
                        print(f"Skipped duplicate decision: {transformed_decision['title'][:60]}...")
        except Exception as e:
            print(f"Error processing decisions: {e}")
    
    # Merge resolutions
    if resolutions_file:
        try:
            with open(resolutions_file, 'r', encoding='utf-8') as f:
                resolutions_data = json.load(f)
            if "resolutions" in resolutions_data:
                print(f"Found {len(resolutions_data['resolutions'])} resolutions to merge")
                for resolution in resolutions_data["resolutions"]:
                    transformed_resolution = transform_resolution(resolution)
                    existing = any(r["title"] == transformed_resolution["title"] for r in documents.get("resolutions", []))
                    if not existing:
                        documents.setdefault("resolutions", []).append(transformed_resolution)
                        print(f"Added resolution: {transformed_resolution['title'][:60]}...")
                    else:
                        print(f"Skipped duplicate resolution: {transformed_resolution['title'][:60]}...")
        except Exception as e:
            print(f"Error processing resolutions: {e}")
    
    # Save merged data to ERC/documents.json
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(documents, f, indent=4, ensure_ascii=False)
    
    print(f"\nMerge complete! Saved to {output_file}")
    print(f"Total resolutions: {len(documents.get('resolutions', []))}")
    print(f"Total orders: {len(documents.get('orders', []))}")
    print(f"Total decisions: {len(documents.get('decisions', []))}")

# Example usage
if __name__ == "__main__":
    merge_json_files(
        documents_file="../documents.json",          # always use ERC/documents.json
        orders_file="erc_orders.json",              # inside web-scraper
        decisions_file="erc_decisions.json",
        resolutions_file="erc_resolutions.json",
        output_file="../documents.json"             # save back to ERC/documents.json
    )