# การ Deploy ด้วย Docker Registry + GitLab CI/CD

ใช้กับเกณฑ์ข้อ 7.8 (ใช้งาน GitLab Server) และข้อ 7.9 (แสดงผลบนเครื่องแม่ข่าย)

## 1. รูปแบบการเชื่อมต่อ (ตัวอย่างห้องซ้อม)

| บริการ | ที่อยู่ |
|---|---|
| GitLab | `172.16.3.10:80` |
| Portainer | `172.16.3.10:9443` |
| Docker Registry | `172.16.3.10:5000` |
| Production | `172.16.3.10` |

ถ้า IP ไม่ตรง ให้แก้ `REGISTRY` ใน `.env` และใน `.gitlab-ci.yml` (ตัวแปร `REGISTRY` และ `--insecure-registry`)

## 2. อนุญาต Registry แบบ http (insecure-registries)

**Docker Desktop (Windows/macOS):** เปิด Settings → Docker Engine แล้วเพิ่ม

```json
{
  "insecure-registries": ["172.16.3.10:5000"]
}
```

**Linux:** `sudo nano /etc/docker/daemon.json` ใส่ข้อความเดียวกัน แล้วรัน `sudo systemctl restart docker`

## 3. Build และ Push ด้วยมือ (ไม่ใช้ CI)

```bash
cp .env.example .env          # แล้วใส่ JWT_SECRET
docker compose build          # สร้าง image ชื่อ 172.16.3.10:5000/eval-{database,backend,frontend}
docker compose push           # ส่งขึ้น Registry
```

บนเครื่อง Production มีแค่ `docker-compose.yml` และ `.env` ก็พอ:

```bash
docker compose pull
docker compose up -d --no-build
```

แล้วเปิด `http://<IP>:8080`

## 4. ข้อมูลที่เก็บใน Docker volume

| volume | เก็บอะไร |
|---|---|
| `mysql_data` | ฐานข้อมูล (`eval_db` ใช้งานจริง, `eval_test` สำหรับ npm test) |
| `uploads_data` | ไฟล์หลักฐานและลายเซ็น |
| `backups_data` | ไฟล์สำรองข้อมูลที่เก็บไว้บนเซิร์ฟเวอร์ (หน้า "สำรอง/กู้คืนข้อมูล") |

ก่อน deploy เวอร์ชันใหม่ แนะนำให้กด "ดาวน์โหลดไฟล์สำรอง" เก็บไว้ทุกครั้ง

## 5. หยุด / ลบ

```bash
docker compose down           # หยุดและลบ container (ข้อมูลใน volume ยังอยู่)
docker compose down -v        # ลบข้อมูลฐานข้อมูล ไฟล์อัปโหลด และไฟล์สำรองบนเซิร์ฟเวอร์ด้วย (ระวัง!)
```

---

## 6. ตั้งค่า SSH Key สำหรับ GitLab CI/CD

เปิด Git Bash บน Windows (ถ้ายังไม่มี ให้ติดตั้ง Git for Windows ก่อน)

### 6.1 สร้าง SSH Key Pair บนเครื่องตัวเอง

```bash
ssh-keygen -t ed25519 -C "gitlab-ci-deploy" -f ~/.ssh/gitlab_ci
```

กด Enter ไปจนจบ (ไม่ต้องใส่ passphrase) จะได้ 2 ไฟล์:
- `gitlab_ci` คือ Private Key ใช้ใส่ใน GitLab CI/CD Variables
- `gitlab_ci.pub` คือ Public Key ใช้ใส่ใน `~/.ssh/authorized_keys` ของเซิร์ฟเวอร์

### 6.2 ใส่ Public Key ในเซิร์ฟเวอร์ปลายทาง

```bash
mkdir -p ~/.ssh && nano ~/.ssh/authorized_keys   # วางเนื้อหา gitlab_ci.pub
chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys
```

ผู้ใช้ที่ใช้ deploy ต้องสั่ง docker ได้ (`sudo usermod -aG docker <user>`) แนะนำให้ใช้ user อื่นที่ไม่ใช่ root

### 6.3 ตั้ง CI/CD Variables ใน GitLab

ไปที่ Project → Settings → CI/CD → Variables

| Key | ค่า | ตัวเลือก |
|---|---|---|
| `SSH_PRIVATE_KEY` | เนื้อหาไฟล์ `gitlab_ci` | Type: File, Protected |
| `DEPLOY_HOST` | `172.16.3.10` | |
| `DEPLOY_USER` | ชื่อ user บนเซิร์ฟเวอร์ | |
| `JWT_SECRET` | ข้อความสุ่มยาว ๆ | Masked |
| `DB_PASSWORD` / `DB_ROOT_PASSWORD` | รหัสผ่านฐานข้อมูล | Masked |

### 6.4 เปิด SSH key-based authentication (Ubuntu Server)

```bash
sudo nano /etc/ssh/sshd_config
#   PubkeyAuthentication yes
#   AuthorizedKeysFile .ssh/authorized_keys
#   PasswordAuthentication no    # ปิดหลังทดสอบ key ผ่านแล้ว เพื่อกัน brute-force
sudo systemctl restart ssh
```

ทดสอบด้วย `ssh -i ~/.ssh/gitlab_ci user@172.16.3.10` ถ้าเข้าได้โดยไม่ถามรหัสผ่าน แสดงว่าใช้งานได้

## 7. Pipeline ทำอะไรบ้าง

| Stage | Job | ทำงานเมื่อ |
|---|---|---|
| test | `test_backend` lint, สร้าง DB (MariaDB service), รัน unit/API test และส่งรายงาน JUnit | ทุก push |
| test | `test_frontend` lint และ build | ทุก push |
| build | `build_database` / `build_backend` / `build_frontend` แล้ว push ขึ้น Registry | branch `main`, `develop` |
| deploy | `deploy_staging` | branch `develop` (อัตโนมัติ) |
| deploy | `deploy_production` | branch `main` (กดปุ่ม manual) |

Runner ต้องเป็น Docker executor ที่มี tag `docker` และเปิด `privileged = true` (จำเป็นสำหรับ docker-in-docker)
