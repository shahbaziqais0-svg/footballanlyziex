import os
import zipfile

def zip_dir(dir_path, zip_path):
    exclude = {'node_modules', 'dist', '.git', 'venv', '__pycache__'}
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(dir_path):
            dirs[:] = [d for d in dirs if d not in exclude]
            for file in files:
                if file.endswith('.zip'):
                    continue
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, dir_path)
                zipf.write(full_path, rel_path)
    print("Zipped successfully to", zip_path)

if __name__ == "__main__":
    os.makedirs("public", exist_ok=True)
    zip_dir(".", "public/football_analytics_pro.zip")
