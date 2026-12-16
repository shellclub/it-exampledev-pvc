# database/Dockerfile
FROM postgres:15-alpine

# Copy init.sql เพื่อสร้าง schema
COPY init.sql /docker-entrypoint-initdb.d/
