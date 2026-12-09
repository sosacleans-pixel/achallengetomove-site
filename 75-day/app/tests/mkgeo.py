# Make a JPEG that carries GPS location, a camera make/model, a timestamp and orientation in its EXIF.
import os
from PIL import Image, ImageDraw
OUT = os.environ.get("ACTM_OUT", "/tmp/75day-test-out")
os.makedirs(OUT, exist_ok=True)
from fractions import Fraction
im = Image.new("RGB", (1600, 1200), (200, 120, 60))
d = ImageDraw.Draw(im)
d.rectangle((300, 200, 1300, 1000), fill=(30, 90, 160))
exif = Image.Exif()
exif[0x010F] = "TestCam"          # Make
exif[0x0110] = "GeoTest 9000"     # Model
exif[0x0112] = 1                  # Orientation
exif[0x9003] = "2026:11:30 10:00:00"
gps = exif.get_ifd(0x8825)
gps[1] = "N"; gps[2] = (40.0, 45.0, 22.8)
gps[3] = "W"; gps[4] = (111.0, 53.0, 24.0)
gps[5] = 0; gps[6] = 1288.0
exif[0x8825] = gps
im.save(OUT + "/geotagged.jpg", "JPEG", exif=exif, quality=90)
e = Image.open(OUT + "/geotagged.jpg").getexif()
print("source has EXIF tags:", sorted(e.keys()), "GPS IFD:", dict(e.get_ifd(0x8825)))
