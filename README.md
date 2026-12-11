# Bear Coffee House

เว็บบันทึกรายรับและรายจ่ายของ Bear Coffee House พร้อมระบบสมัครสมาชิก/เข้าสู่ระบบ

## ฟังก์ชัน
- ภาพรวมรายเดือนและสรุปยอดรายวัน
- บันทึกรายรับ แยกเงินสดและเงินโอน
- บันทึกรายจ่าย แยกเงินสดและเงินโอน
- คำนวณยอดคงเหลืออัตโนมัติ
- ดาวน์โหลดรายงาน CSV
- ผู้ใช้แต่ละบัญชีเห็นเฉพาะข้อมูลของตนเองด้วย Supabase Row Level Security

ไม่มีระบบ Grab GP และไม่มีระบบต้นทุนซื้อ

## 1. สร้างฐานข้อมูล Supabase ใหม่
1. เข้า https://supabase.com/dashboard
2. กด **New project** และตั้งชื่อ `bear-coffee-house`
3. ตั้งรหัสผ่านฐานข้อมูลและเลือก Region ที่ต้องการ จากนั้นสร้างโปรเจกต์
4. เมื่อโปรเจกต์พร้อม ให้เปิด **SQL Editor** > **New query**
5. เปิดไฟล์ `supabase.sql` ในชุดนี้ คัดลอกทั้งหมดไปวาง แล้วกด **Run**
6. ไปที่ **Project Settings** > **API** แล้วคัดลอก Project URL และ anon/public key เก็บไว้

> ใช้ Supabase โปรเจกต์ใหม่นี้เท่านั้น อย่าใช้ URL หรือ key ของ NeighbourCoffee และห้ามนำ service_role/secret key ไปใส่ในเว็บ

## 2. อัปโหลดขึ้น GitHub
1. สร้าง Repository ใหม่ชื่อ `BearCoffeeHouse` (แนะนำ Private)
2. แตกไฟล์ ZIP นี้ แล้วเข้าโฟลเดอร์ `coffee-ledger`
3. อัปโหลดไฟล์และโฟลเดอร์ทั้งหมดในนั้นไปยัง Repository
4. อย่าอัปโหลดไฟล์ `.env` หรือรหัสลับใด ๆ

## 3. สร้างเว็บไซต์บน Vercel
1. เข้า https://vercel.com แล้วกด **Add New** > **Project**
2. Import Repository `BearCoffeeHouse`
3. Framework เลือก **Vite** (หากไม่ขึ้น ให้เลือก Other หรือปล่อยให้ระบบตรวจจับ)
4. ก่อน Deploy ให้เพิ่ม Environment Variables 2 รายการ:
   - `VITE_SUPABASE_URL` = Project URL จาก Supabase โปรเจกต์ Bear Coffee House
   - `VITE_SUPABASE_ANON_KEY` = anon/public key จาก Supabase โปรเจกต์ Bear Coffee House
5. กด **Deploy** และรอจนสถานะ Ready

## 4. เริ่มใช้งาน
1. เปิด URL ที่ Vercel สร้างให้
2. กดสมัครบัญชีด้วยอีเมลและรหัสผ่าน
3. หาก Supabase เปิดยืนยันอีเมล ให้กดยืนยันจากอีเมลก่อนล็อกอิน
4. เข้าใช้งานและเริ่มบันทึกรายรับ/รายจ่ายได้เลย

## หมายเหตุ
- โปรเจกต์ Supabase นี้แยกจาก NeighbourCoffee ข้อมูลจึงไม่ปะปนกัน
- หากมีการแก้โค้ดและ Commit ขึ้น GitHub, Vercel จะ Deploy เวอร์ชันใหม่ให้อัตโนมัติเมื่อเชื่อมต่อสำเร็จ
