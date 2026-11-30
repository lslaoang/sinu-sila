"""Generate 160px WebP thumbnails for the site's portraits."""

from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

PHOTOS = Path(__file__).resolve().parents[1] / "assets" / "photos"
WIDTH = 160


def main():
    sources = sorted(PHOTOS.glob("*.webp"))
    thumbs = PHOTOS / "thumb"
    thumbs.mkdir(exist_ok=True)
    generated = before = after = 0

    with TemporaryDirectory(dir=thumbs) as staging:
        for source in sources:
            original = source.stat()
            thumb = thumbs / source.name
            if not thumb.exists() or thumb.stat().st_mtime_ns <= original.st_mtime_ns:
                staged = Path(staging) / source.name
                with Image.open(source) as image:
                    height = max(1, round(image.height * WIDTH / image.width))
                    resized = image.resize((WIDTH, height), Image.Resampling.LANCZOS)
                    resized.save(staged, quality=70, method=6)
                staged.replace(thumb)
                generated += 1
            before += original.st_size
            after += thumb.stat().st_size

    print(f"{len(sources)} portraits ({generated} generated, {len(sources) - generated} skipped): "
          f"{before / 1024:,.1f} KB before, {after / 1024:,.1f} KB after")


if __name__ == "__main__":
    main()
