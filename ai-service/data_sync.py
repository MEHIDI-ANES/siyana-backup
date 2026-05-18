"""
Siyana CMMS → Open WebUI RAG Data Sync Service
Runs every 5 minutes. Reads all CMMS data from PostgreSQL
and keeps a knowledge collection in Open WebUI up-to-date.
"""
import os
import time
import logging
import tempfile
import json
import psycopg2
import psycopg2.extras
import requests
import schedule

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
log = logging.getLogger("siyana-sync")

DB_HOST     = os.getenv("DB_HOST", "postgres")
DB_PORT     = int(os.getenv("DB_PORT", "5432"))
DB_NAME     = os.getenv("DB_NAME", "siyana")
DB_USER     = os.getenv("POSTGRES_USER", "rootUser")
DB_PWD      = os.getenv("POSTGRES_PWD", "")
WEBUI_URL   = os.getenv("OPENWEBUI_URL", "http://siyana-ai:8080")
COLLECTION  = "SARL TAMMY CMMS Data"

STATUS_WO = {0: "Open", 1: "In Progress", 2: "On Hold", 3: "Completed"}
STATUS_ASSET = {0: "Operational", 1: "Down", 2: "Under Maintenance"}
PRIORITY = {0: "None", 1: "Low", 2: "Medium", 3: "High"}


# ── database helpers ────────────────────────────────────────

def get_conn():
    return psycopg2.connect(
        host=DB_HOST, port=DB_PORT, dbname=DB_NAME,
        user=DB_USER, password=DB_PWD,
        cursor_factory=psycopg2.extras.RealDictCursor,
    )


def fetch(conn, sql, params=()):
    with conn.cursor() as cur:
        cur.execute(sql, params)
        return cur.fetchall()


# ── document builders ────────────────────────────────────────

def build_document(conn) -> str:
    lines = ["=== SARL TAMMY CMMS - Company Data ===\n"]

    # Locations
    lines.append("--- LOCATIONS ---")
    for r in fetch(conn, "SELECT id, name, custom_id FROM location WHERE is_demo IS NOT TRUE ORDER BY name"):
        cid = r["custom_id"] or ""
        lines.append(f"Location ID={r['id']} code={cid}: {r['name']}")
    lines.append("")

    # Assets
    lines.append("--- ASSETS (Machines & Equipment) ---")
    for r in fetch(conn, """
        SELECT a.id, a.name, a.model, a.status, a.serial_number,
               a.manufacturer, a.custom_id, l.name AS location_name
        FROM asset a
        LEFT JOIN location l ON a.location_id = l.id
        WHERE a.archived IS NOT TRUE
        ORDER BY a.name
    """):
        cid = r["custom_id"] or ""
        loc = r["location_name"] or "No location"
        mdl = r["model"] or ""
        mfr = r["manufacturer"] or ""
        sn  = r["serial_number"] or ""
        st  = STATUS_ASSET.get(r["status"], str(r["status"]))
        lines.append(
            f"Asset ID={r['id']} code={cid}: {r['name']}"
            f" | Location: {loc}"
            f" | Status: {st}"
            + (f" | Model: {mdl}" if mdl else "")
            + (f" | Manufacturer: {mfr}" if mfr else "")
            + (f" | Serial: {sn}" if sn else "")
        )
    lines.append("")

    # Workers / Users
    lines.append("--- TECHNICIANS & WORKERS ---")
    for r in fetch(conn, """
        SELECT id, first_name, last_name, job_title, email
        FROM own_user WHERE enabled IS NOT FALSE
        ORDER BY last_name, first_name
    """):
        name = f"{r['first_name'] or ''} {r['last_name'] or ''}".strip()
        role = r["job_title"] or ""
        lines.append(f"User ID={r['id']}: {name}" + (f" | Role: {role}" if role else ""))
    lines.append("")

    # Work Orders
    lines.append("--- WORK ORDERS ---")
    for r in fetch(conn, """
        SELECT wo.id, wo.title, wo.status, wo.priority, wo.due_date,
               wo.description, wo.completed_on,
               a.name AS asset_name, l.name AS location_name,
               u.first_name || ' ' || u.last_name AS assigned_to
        FROM work_order wo
        LEFT JOIN asset a ON wo.asset_id = a.id
        LEFT JOIN location l ON wo.location_id = l.id
        LEFT JOIN own_user u ON wo.primary_user_id = u.id
        WHERE wo.archived IS NOT TRUE
        ORDER BY wo.id DESC
        LIMIT 500
    """):
        st   = STATUS_WO.get(r["status"], str(r["status"]))
        pri  = PRIORITY.get(r["priority"], str(r["priority"]))
        due  = str(r["due_date"])[:10] if r["due_date"] else ""
        done = str(r["completed_on"])[:10] if r["completed_on"] else ""
        asset = r["asset_name"] or ""
        loc   = r["location_name"] or ""
        tech  = (r["assigned_to"] or "").strip()
        lines.append(
            f"Work Order ID={r['id']}: {r['title']}"
            f" | Status: {st} | Priority: {pri}"
            + (f" | Asset: {asset}" if asset else "")
            + (f" | Location: {loc}" if loc else "")
            + (f" | Assigned: {tech}" if tech else "")
            + (f" | Due: {due}" if due else "")
            + (f" | Completed: {done}" if done else "")
        )
    lines.append("")

    # Intervention Reports
    lines.append("--- INTERVENTION REPORTS ---")
    for r in fetch(conn, """
        SELECT ir.id, ir.custom_id, ir.description_panne, ir.cause_identifiee,
               ir.action_effectuee, ir.status, ir.duree_intervention,
               ir.created_at,
               wo.title AS wo_title,
               a.name AS asset_name,
               u.first_name || ' ' || u.last_name AS technician
        FROM intervention_report ir
        LEFT JOIN work_order wo ON ir.work_order_id = wo.id
        LEFT JOIN asset a ON ir.asset_id = a.id
        LEFT JOIN own_user u ON ir.technician_id = u.id
        ORDER BY ir.id DESC
        LIMIT 300
    """):
        cid  = r["custom_id"] or f"IR{str(r['id']).zfill(6)}"
        date = str(r["created_at"])[:10] if r["created_at"] else ""
        tech = (r["technician"] or "").strip()
        lines.append(
            f"Intervention Report {cid} (ID={r['id']})"
            + (f" | WO: {r['wo_title']}" if r["wo_title"] else "")
            + (f" | Asset: {r['asset_name']}" if r["asset_name"] else "")
            + (f" | Technician: {tech}" if tech else "")
            + (f" | Panne: {r['description_panne']}" if r["description_panne"] else "")
            + (f" | Cause: {r['cause_identifiee']}" if r["cause_identifiee"] else "")
            + (f" | Action: {r['action_effectuee']}" if r["action_effectuee"] else "")
            + (f" | Duration: {r['duree_intervention']}h" if r["duree_intervention"] else "")
            + (f" | Date: {date}" if date else "")
        )
    lines.append("")

    # Requests
    lines.append("--- MAINTENANCE REQUESTS ---")
    for r in fetch(conn, """
        SELECT rq.id, rq.custom_id, rq.title, rq.priority, rq.due_date,
               rq.cancelled, rq.description,
               a.name AS asset_name, l.name AS location_name
        FROM request rq
        LEFT JOIN asset a ON rq.asset_id = a.id
        LEFT JOIN location l ON rq.location_id = l.id
        WHERE rq.cancelled IS NOT TRUE
        ORDER BY rq.id DESC
        LIMIT 200
    """):
        cid = r["custom_id"] or f"REQ{str(r['id']).zfill(6)}"
        pri = PRIORITY.get(r["priority"], str(r["priority"]))
        due = str(r["due_date"])[:10] if r["due_date"] else ""
        lines.append(
            f"Request {cid} (ID={r['id']}): {r['title'] or ''}"
            f" | Priority: {pri}"
            + (f" | Asset: {r['asset_name']}" if r["asset_name"] else "")
            + (f" | Location: {r['location_name']}" if r["location_name"] else "")
            + (f" | Due: {due}" if due else "")
        )
    lines.append("")

    # Parts / Inventory
    lines.append("--- PARTS & INVENTORY ---")
    for r in fetch(conn, """
        SELECT p.id, p.name, p.quantity, p.min_quantity, p.unit, p.cost,
               l.name AS location_name
        FROM part p
        LEFT JOIN location l ON p.location_id = l.id
        WHERE p.is_demo IS NOT TRUE
        ORDER BY p.name
    """):
        qty = r["quantity"] or 0
        mn  = r["min_quantity"] or 0
        unit = r["unit"] or ""
        loc  = r["location_name"] or ""
        cost = r["cost"] or 0
        alert = " [LOW STOCK]" if qty <= mn and mn > 0 else ""
        lines.append(
            f"Part ID={r['id']}: {r['name']}"
            f" | Qty: {qty}{(' ' + unit).rstrip()}"
            + (f" | Min: {mn}" if mn else "")
            + (f" | Location: {loc}" if loc else "")
            + (f" | Cost: {cost}" if cost else "")
            + alert
        )
    lines.append("")

    # Preventive Maintenance
    lines.append("--- PREVENTIVE MAINTENANCE SCHEDULES ---")
    for r in fetch(conn, """
        SELECT pm.id, pm.name, pm.title, pm.due_date,
               a.name AS asset_name, l.name AS location_name
        FROM preventive_maintenance pm
        LEFT JOIN asset a ON pm.asset_id = a.id
        LEFT JOIN location l ON pm.location_id = l.id
        ORDER BY pm.due_date ASC NULLS LAST
        LIMIT 200
    """):
        due   = str(r["due_date"])[:10] if r["due_date"] else "No date"
        asset = r["asset_name"] or ""
        loc   = r["location_name"] or ""
        label = r["title"] or r["name"] or f"PM ID={r['id']}"
        lines.append(
            f"PM ID={r['id']}: {label}"
            f" | Due: {due}"
            + (f" | Asset: {asset}" if asset else "")
            + (f" | Location: {loc}" if loc else "")
        )
    lines.append("")

    return "\n".join(lines)


# ── Open WebUI API helpers ────────────────────────────────────

def api(method, path, **kwargs):
    url = f"{WEBUI_URL}{path}"
    resp = requests.request(method, url, timeout=30, **kwargs)
    return resp


def get_or_create_collection() -> str:
    """Return the ID of the CMMS knowledge collection, creating it if needed."""
    r = api("GET", "/api/v1/knowledge/")
    if r.status_code != 200:
        log.warning("Cannot list knowledge collections (status %s). Will try to create.", r.status_code)
    else:
        for col in r.json():
            if col.get("name") == COLLECTION:
                return col["id"]

    r = api("POST", "/api/v1/knowledge/create", json={
        "name": COLLECTION,
        "description": "Live CMMS data: assets, work orders, locations, reports, parts",
        "data": {},
    })
    if r.status_code not in (200, 201):
        raise RuntimeError(f"Failed to create knowledge collection: {r.status_code} {r.text[:200]}")
    col_id = r.json()["id"]
    log.info("Created knowledge collection '%s' id=%s", COLLECTION, col_id)
    return col_id


def upload_text_file(text: str, filename: str) -> str:
    """Upload a plain-text file to Open WebUI files API and return its file_id."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False, encoding="utf-8") as f:
        f.write(text)
        tmp_path = f.name

    with open(tmp_path, "rb") as fh:
        r = api("POST", "/api/v1/files/", files={"file": (filename, fh, "text/plain")})
    os.unlink(tmp_path)

    if r.status_code not in (200, 201):
        raise RuntimeError(f"File upload failed: {r.status_code} {r.text[:200]}")
    return r.json()["id"]


def reset_collection_files(col_id: str):
    """Remove all files currently in the collection."""
    r = api("GET", f"/api/v1/knowledge/{col_id}")
    if r.status_code != 200:
        log.warning("Cannot fetch collection details: %s", r.status_code)
        return
    data = r.json()
    for f in data.get("files", []):
        fid = f.get("id") or (f.get("file") or {}).get("id")
        if fid:
            api("DELETE", f"/api/v1/knowledge/{col_id}/files/remove", json={"file_id": fid})


def add_file_to_collection(col_id: str, file_id: str):
    r = api("POST", f"/api/v1/knowledge/{col_id}/files/add", json={"file_id": file_id})
    if r.status_code not in (200, 201):
        log.warning("Failed to link file to collection: %s %s", r.status_code, r.text[:100])


def configure_system_prompt():
    """Set the default model system prompt via Open WebUI admin API."""
    system_prompt = (
        "You are the AI maintenance assistant for SARL TAMMY industrial "
        "maintenance system (Siyana CMMS).\n\n"
        "You have access to all company data in the knowledge base: assets, "
        "work orders, locations, intervention reports, preventive maintenance "
        "schedules, requests, parts/inventory, and personnel.\n\n"
        "RULES:\n"
        "- Only answer based on real data from the knowledge base.\n"
        "- Never invent or assume data not present in the knowledge base.\n"
        "- Answer in the same language as the user (French or English).\n"
        "- Keep answers short and practical.\n"
        "- For maintenance questions give specific recommendations based on data.\n"
        "- Never create or modify data unless the user explicitly asks."
    )
    r = api("POST", "/api/v1/configs/system_default_prompt/update",
            json={"content": system_prompt})
    if r.status_code in (200, 201):
        log.info("System prompt configured successfully.")
    else:
        log.debug("System prompt endpoint returned %s (may not exist in this version)", r.status_code)


# ── main sync loop ────────────────────────────────────────────

def sync():
    log.info("Starting data sync...")
    try:
        conn = get_conn()
    except Exception as e:
        log.error("DB connection failed: %s", e)
        return

    try:
        doc = build_document(conn)
    except Exception as e:
        log.error("Failed to build document: %s", e)
        conn.close()
        return
    finally:
        conn.close()

    try:
        col_id = get_or_create_collection()
        reset_collection_files(col_id)
        file_id = upload_text_file(doc, "cmms_data.txt")
        add_file_to_collection(col_id, file_id)
        log.info("Sync complete. Collection '%s' updated (file_id=%s, %d chars).",
                 COLLECTION, file_id, len(doc))
    except Exception as e:
        log.error("Sync failed: %s", e)


def run():
    log.info("Siyana RAG sync service starting. WEBUI_URL=%s  DB=%s@%s/%s",
             WEBUI_URL, DB_USER, DB_HOST, DB_NAME)

    # Initial delay to let Open WebUI fully start
    log.info("Waiting 60s for services to initialise...")
    time.sleep(60)

    configure_system_prompt()
    sync()

    schedule.every(5).minutes.do(sync)
    while True:
        schedule.run_pending()
        time.sleep(15)


if __name__ == "__main__":
    run()
