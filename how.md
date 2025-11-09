# วิธีเชื่อม Go Backend กับ Frontend (Next.js) ในโปรเจคนี้

เอกสารนี้อธิบายขั้นตอนแบบละเอียด ว่าเราต่อ Go backend (บริการ DNS resolver) ให้ทำงานร่วมกับ Next.js frontend ได้อย่างไร พร้อมสัญญา API, โครงสร้างไฟล์, และคำสั่งที่ต้องใช้

## ภาพรวมสถาปัตยกรรม
- ผู้ใช้กรอก hostname บนหน้าเว็บ (หน้า Home)
- Frontend เรียก API ภายใน Next.js ที่ `/api/resolve?host=<domain>`
- Next.js API ทำหน้าที่ proxy ต่อไปยัง Go backend ที่ `/resolve?host=<domain>`
- Go backend ทำ DNS lookup แล้วส่งผลลัพธ์ (IPv4/IPv6 + เวลาที่ใช้) กลับมาเป็น JSON

## โครงสร้างไฟล์ที่เกี่ยวข้อง
- `backend/` — โค้ด Go backend
  - `main.go` — สตาร์ท HTTP server และประกาศ endpoint `/resolve`
  - `resolver/resolver.go` — ฟังก์ชัน `Resolve(ctx, host)` สำหรับทำ DNS lookup
- `src/app/api/resolve/route.ts` — Next.js API route ที่ proxy ไป Go backend
- `src/app/_components/DomainResolver.tsx` — ฟอร์มหน้าเว็บสำหรับกรอกโดเมนและแสดงผลลัพธ์
- `src/app/page.tsx` — นำคอมโพเนนต์ DomainResolver มาแสดงบนหน้าแรก

## สัญญา API (API Contract)
Go Backend: `GET /resolve?host=<domain>`

Response (JSON):
```json
{
  "host": "example.com",
  "ipv4": ["93.184.216.34"],
  "ipv6": ["2606:2800:220:1:248:1893:25c8:1946"],
  "count": 2,
  "duration_ms": 41,
  "error": "optional error message"
}
```
- กรณีพารามิเตอร์ `host` หาย: HTTP 400 + `{ "error": "missing host parameter" }`
- กรณี lookup ล้มเหลว: HTTP 502 + `{ ..., "error": "<รายละเอียด>" }`

Next.js Proxy: `GET /api/resolve?host=<domain>`
- รับค่าจากหน้าเว็บแล้วส่งต่อไปยัง Go backend (อาศัยตัวแปรแวดล้อม `BACKEND_URL` กำหนดปลายทาง)
- คืนค่า JSON ตามที่ backend ส่งมาแบบ 1:1

## ตั้งค่าและรันระบบในเครื่อง (Local Development)
1) รัน Go backend
```bash
cd backend
# รันเทส (ไม่บังคับ)
go test ./...
# รันเซิร์ฟเวอร์ (ค่าเริ่มต้นที่พอร์ต 8080)
go run .
```
เซิร์ฟเวอร์จะฟังที่ `http://localhost:8080`

2) รัน Next.js frontend
```bash
# หน้าหลักจะเรียก /api/resolve ซึ่ง proxy ไปยัง BACKEND_URL
npm run dev
```
ค่าเริ่มต้นของ `BACKEND_URL` ในโค้ดคือ `http://localhost:8080` (ดูที่ `src/app/api/resolve/route.ts`).
ถ้าคุณรัน backend คนละพอร์ต/โดเมน ให้ตั้งค่าก่อนสตาร์ท Next.js:
```bash
BACKEND_URL=http://localhost:8081 npm run dev
```

เปิดเบราว์เซอร์ไปที่ `http://localhost:3000` แล้วกรอกโดเมน เช่น `example.com` ระบบจะแสดงรายการ IP

## รายละเอียดการทำงานของแต่ละส่วน
### 1) Go backend (`backend/main.go`)
- ประกาศ endpoint:
  - `GET /resolve?host=<domain>` — เรียก `resolver.Resolve(ctx, host)` ด้วย timeout 3 วินาที
  - `GET /health` — health check
- เปิด CORS (อนุญาตทุก origin) เพื่อให้ง่ายต่อการพัฒนา/ทดสอบข้ามโดเมน
- Response มี field: `host`, `ipv4`, `ipv6`, `count`, `duration_ms`, `error?`

### 2) Resolver package (`backend/resolver/resolver.go`)
- ใช้ `net.DefaultResolver.LookupIPAddr(ctx, host)` เพื่อดึง IP ทั้ง IPv4 และ IPv6
- วัดเวลาและแยกผลลัพธ์เป็นสองรายการ (ipv4/ipv6)
- รองรับ context timeout

### 3) Next.js API Proxy (`src/app/api/resolve/route.ts`)
- อ่านค่า `host` จาก query string
- ประกอบ URL: `${BACKEND_URL}/resolve?host=...`
- ส่งต่อคำขอ และส่งคืน response body/status ไปยัง client โดยตรง (transparent proxy)

### 4) หน้า UI (`src/app/_components/DomainResolver.tsx` + `src/app/page.tsx`)
- มีฟอร์มรับค่าโดเมนและปุ่ม Resolve
- เรียก `fetch('/api/resolve?host=...')` เพื่อให้ server-side proxy ทำงาน
- แสดงรายการ IPv4/IPv6 และเวลา (ms) ที่ใช้
- จัดการ error case เช่น host ว่าง/ไม่ถูกต้อง หรือ backend ตอบกลับ error

## การทดสอบและตรวจสอบ
- รันเทสฝั่ง Go:
```bash
dcd backend
go test ./...
```
- ตรวจสอบ endpoint โดยตรง:
```bash
curl -sS "http://localhost:8080/resolve?host=example.com" | jq .
```
- ทดสอบจากหน้าเว็บ: เปิดที่ `http://localhost:3000` แล้วลองกรอกโดเมน

## ปรับใช้ (Deploy) — แนวทางเบื้องต้น
- รัน Go backend เป็น service แยก (เช่น Docker/Kubernetes) และเผยแพร่ภายใน VPC หรือหลัง API Gateway
- เซ็ต `BACKEND_URL` ของ Next.js ให้ชี้ไปยัง backend URL นั้นในสภาพแวดล้อมจริง
- เปิด HTTPS ทั้งสองฝั่ง (หรือให้ proxy อยู่หลัง reverse proxy ที่ทำ TLS termination)
- ตั้งเวลา timeout/retry ตามความเหมาะสม และพิจารณาเพิ่ม caching (เช่น memory cache TTL สั้น)

## เคล็ดลับและการดีบัก
- ถ้า `/api/resolve` ล้มเหลว ให้ดู log ฝั่ง Go (`backend`) ก่อน ตรวจว่าเปิดพอร์ต/สิทธิ์ firewall พร้อมหรือไม่
- ใช้ `curl` ทดสอบ backend โดยตรงเพื่อแยกปัญหาหน้าเว็บออกจาก backend
- ตั้ง `BACKEND_URL` ให้ถูกต้องตามสภาพแวดล้อม dev/staging/prod
- ถ้า DNS ช้า/แกว่ง ลองเพิ่ม timeout และแสดงข้อความแนะนำผู้ใช้

---
พร้อมใช้งานแล้ว: หน้าแรกในโปรเจคจะมีฟอร์มให้แปลงโดเมนเป็น IP ผ่าน Go backend ได้ทันที
