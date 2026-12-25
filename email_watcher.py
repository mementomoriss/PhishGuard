
import json
import shutil
import time
from pathlib import Path
from datetime import datetime

from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

from engines.email_analyzer import analyze_email_file


# Klasor ayarlari
INBOX_DIR = Path(r"C:\PhishGuard-TestSMTP\received")
PROJECT_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = PROJECT_DIR / "processed"

# VirusTotal kontrolu simdilik kapali
CHECK_VIRUSTOTAL = True


def process_email(file_path):
    file_path = Path(file_path)

    # Dosyanin tamamen yazilmasini bekle
    previous_size = -1

    for _ in range(10):
        if not file_path.exists():
            return

        current_size = file_path.stat().st_size

        if current_size > 0 and current_size == previous_size:
            break

        previous_size = current_size
        time.sleep(1)
    else:
        print(f"Dosya hazir degil: {file_path.name}")
        return

    try:
        print(f"\nAnaliz basladi: {file_path.name}")

        result = analyze_email_file(
            file_path,
            check_virustotal=CHECK_VIRUSTOTAL
        )

        decision = result["decision"]["decision"]

        destination_map = {
            "DELIVER": OUTPUT_DIR / "deliver",
            "TAG": OUTPUT_DIR / "tag",
            "QUARANTINE": OUTPUT_DIR / "quarantine"
        }

        destination = destination_map.get(decision)

        if destination is None:
            raise ValueError(f"Bilinmeyen karar: {decision}")

        destination.mkdir(parents=True, exist_ok=True)

        # Orijinal dosyayi silmeden kopyala
        shutil.copy2(
            file_path,
            destination / file_path.name
        )

        # Analiz raporunu JSON olarak kaydet
        report = {
            "file": file_path.name,
            "processed_at": datetime.now().isoformat(),
            "analysis": result
        }

        report_path = destination / f"{file_path.stem}_report.json"

        with open(report_path, "w", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=4)

        print(f"Karar: {decision}")
        print(f"Sonuc klasoru: {destination}")
        print(f"Rapor: {report_path}")

    except Exception as error:
        error_dir = OUTPUT_DIR / "errors"
        error_dir.mkdir(parents=True, exist_ok=True)

        print(f"Analiz hatasi: {error}")

        shutil.copy2(
            file_path,
            error_dir / file_path.name
        )


class EmailHandler(FileSystemEventHandler):

    def on_created(self, event):
        if event.is_directory:
            return

        file_path = Path(event.src_path)

        if file_path.suffix.lower() == ".eml":
            process_email(file_path)


if __name__ == "__main__":

    INBOX_DIR.mkdir(parents=True, exist_ok=True)

    observer = Observer()

    observer.schedule(
        EmailHandler(),
        str(INBOX_DIR),
        recursive=False
    )

    observer.start()

    print("PhishGuard otomatik e-posta izleyicisi baslatildi.")
    print(f"Izlenen klasor: {INBOX_DIR}")
    print("Durdurmak icin CTRL+C")

    try:
        while True:
            time.sleep(1)

    except KeyboardInterrupt:
        observer.stop()

    observer.join()
