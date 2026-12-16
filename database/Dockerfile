# database/Dockerfile — MariaDB 11.4 LTS (เข้ากันได้กับ MySQL, ใช้ไลบรารี mysql2 ได้เลย)
FROM mariadb:11.4

# สคริปต์ใน /docker-entrypoint-initdb.d จะถูกรันครั้งแรกที่ volume ยังว่าง
COPY init.sql /docker-entrypoint-initdb.d/001-init.sql
# ฐานข้อมูลแยกสำหรับ npm test (ไม่กระทบข้อมูลที่ใช้งานอยู่)
COPY test-db.sh /docker-entrypoint-initdb.d/002-test-db.sh

CMD ["mariadbd", "--character-set-server=utf8mb4", "--collation-server=utf8mb4_unicode_ci"]
