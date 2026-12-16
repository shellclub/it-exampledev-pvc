#!/bin/bash
# สร้างฐานข้อมูลสำหรับ automated test (แยกจากข้อมูลใช้งานจริง) และให้สิทธิ์ผู้ใช้ของแอป
# รันอัตโนมัติครั้งแรกที่ volume ยังว่าง (ต่อจาก 001-init.sql)
TEST_DB="${TEST_DB_NAME:-eval_test}"
APP_USER="${MARIADB_USER:-$MYSQL_USER}"
docker_process_sql --database=mysql <<-EOSQL
  CREATE DATABASE IF NOT EXISTS \`${TEST_DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  GRANT ALL PRIVILEGES ON \`${TEST_DB}\`.* TO '${APP_USER}'@'%';
  FLUSH PRIVILEGES;
EOSQL
