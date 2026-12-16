#!/usr/bin/env bash
# สร้าง repo ใหม่สำหรับแข่งจำลอง จากโฟลเดอร์ starter/ (ไม่มีโค้ดเฉลย)
#
#   tools/new-mock-repo.sh <โฟลเดอร์ปลายทาง> [git remote URL]
#
# ตัวอย่าง:
#   tools/new-mock-repo.sh ../mock-team-a
#   tools/new-mock-repo.sh ../mock-team-a http://172.16.3.10/team-a/eval-system.git
#
# ถ้าใส่ remote URL สคริปต์จะตั้ง origin ให้ แต่ไม่ push (ให้ทีม push เองเมื่อเริ่มแข่ง)
set -euo pipefail

DEST="${1:-}"
REMOTE="${2:-}"
SRC="$(cd "$(dirname "$0")/.." && pwd)/starter"

if [ -z "$DEST" ]; then
  echo "วิธีใช้: $0 <โฟลเดอร์ปลายทาง> [git remote URL]" >&2
  exit 1
fi
if [ -e "$DEST" ] && [ -n "$(ls -A "$DEST" 2>/dev/null)" ]; then
  echo "❌ $DEST มีอยู่แล้วและไม่ว่าง — เลือกโฟลเดอร์ใหม่" >&2
  exit 1
fi

mkdir -p "$DEST"
# คัดลอกทุกอย่างยกเว้น node_modules / dist / .env
(cd "$SRC" && tar --exclude='node_modules' --exclude='dist' --exclude='.env' -cf - .) | (cd "$DEST" && tar -xf -)

cd "$DEST"
git init -q -b main
git add -A
git commit -q -m "${COMMIT_MESSAGE:-chore: โครงตั้งต้นสำหรับแข่งจำลอง}"
if [ -n "$REMOTE" ]; then
  git remote add origin "$REMOTE"
fi

echo "✅ สร้าง repo แข่งจำลองที่ $(pwd)"
[ -n "$REMOTE" ] && echo "   origin → $REMOTE (ยังไม่ได้ push)"
echo "   เริ่มต้น: อ่าน README.md และ MOCK-TASK.md"
