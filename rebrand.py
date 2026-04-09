import os
import shutil
import re

SOURCE_DIR = "/home/anesme/Downloads/CMMS-20260403T212333Z-3-001/CMMS"
TARGET_DIR = "/home/anesme/siyana"

TEXT_REPLACEMENTS = {
    "Siyana CMMS": "Siyana CMMS",
    "siyana-cmms.com": "siyana-cmms.com",
    "contact@siyana-cmms.com": "contact@siyana-cmms.com",
    "SuperAdministratorSiyana@p;l": "SuperAdministratorSiyana@p;l",
    "com.siyana": "com.siyana",
    "com/siyana": "com/siyana",
    "siyana/siyana-cmms-": "siyana/siyana-cmms-",
    "Siyana": "Siyana",
    "SIYANA": "SIYANA",
    "siyana": "siyana",
    "Siyana": "Siyana",
    "SIYANA": "SIYANA",
    "siyana": "siyana",
    "siyanajs": "siyana",
    "siyana": "siyana",
}

def text_replace(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except: return
    
    orig = content
    for k, v in TEXT_REPLACEMENTS.items():
        content = content.replace(k, v)
        
    content = content.replace("#00B4D8", "#00B4D8").replace("#00b4d8", "#00b4d8")
    content = re.sub(r'https://discord\.gg/[\w-]+', '', content)
    content = re.sub(r'https://github\.com/Siyanajs/[\w-]+', '', content, flags=re.I)
    
    if content != orig:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)

def main():
    if os.path.exists(TARGET_DIR):
        shutil.rmtree(TARGET_DIR)
    shutil.copytree(SOURCE_DIR, TARGET_DIR, ignore=shutil.ignore_patterns('.git', 'node_modules', '.idea'))
    
    paths = []
    for root, dirs, files in os.walk(TARGET_DIR):
        for name in dirs + files:
            paths.append(os.path.join(root, name))
            
    paths.sort(key=lambda x: x.count(os.sep), reverse=True)
    for path in paths:
        if not os.path.exists(path): continue
        head, tail = os.path.split(path)
        new_tail = tail
        for old_w, new_w in [("siyana", "siyana"), ("Siyana", "Siyana"), ("SIYANA", "SIYANA"), 
                             ("siyana", "siyana"), ("Siyana", "Siyana"), ("SIYANA", "SIYANA")]:
            new_tail = new_tail.replace(old_w, new_w)
        if new_tail != tail:
            os.rename(path, os.path.join(head, new_tail))
            
    for root, dirs, files in os.walk(TARGET_DIR):
        for file in files:
            text_replace(os.path.join(root, file))
            
if __name__ == "__main__":
    main()
