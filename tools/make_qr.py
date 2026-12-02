"""공개 주소를 받아 QR코드 PNG를 만듭니다.
사용법: python3 tools/make_qr.py https://사용자이름.github.io/저장소이름/
"""
import sys
import qrcode

url = sys.argv[1] if len(sys.argv) > 1 else "https://YOUR-USERNAME.github.io/gov-support-app/"
img = qrcode.make(url, error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=12, border=4)
img.save("qr-code.png")
print("saved qr-code.png for", url)
