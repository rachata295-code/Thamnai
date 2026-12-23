# Thamnai

เกมกล่องจุ่มคำทำนาย White Christmas เปิดเล่นได้จากเบราว์เซอร์

## ขึ้น Vercel

1. นำเข้า repo ที่มีโค้ดเวอร์ชันนี้ผ่าน **Add New → Project** ใน Vercel
2. เลือกโฟลเดอร์ที่มี `index.html` เป็น Root Directory แล้วกด **Deploy**
3. เปิดลิงก์ `.vercel.app` ที่ได้บนมือถือ

`vercel.json` ตั้งค่าให้เสิร์ฟเว็บจากโฟลเดอร์โปรเจกต์โดยตรง จึงข้ามขั้นตอนติดตั้งแพ็กเกจและบิลด์ได้

ลิงก์ GitHub Pages จะเปิดเว็บ Vercel เพื่อให้ส่งแบบฟอร์มลงทะเบียนได้

## เชื่อม Google Sheets

1. ใช้ชีตแบบจำกัดการเข้าถึง ตั้งชื่อแท็บ `ผู้ลงทะเบียน` และใส่หัวคอลัมน์ `อีเมล` กับ `ประเภทผู้เข้าร่วม` ใน `A1:B1`
2. เปิด **Extensions → Apps Script** แล้วใส่โค้ดจาก `apps-script/Code.gs`
3. ใน **Project Settings → Script Properties** ตั้ง `REGISTRATION_SHEET_ID` เป็น ID ของชีต และ `REGISTRATION_SECRET` เป็นค่าลับแบบสุ่ม
4. เผยแพร่ Apps Script เป็น **Web app** ให้รันในบัญชีเจ้าของและเลือก **Anyone** เพื่อให้ Vercel เรียกปลายทางได้ สคริปต์จะรับเฉพาะคำขอที่มีค่าลับตรงกัน ส่วนสิทธิ์แชร์ของชีตยังตั้งเป็น **Restricted**
5. ตั้ง `REGISTRATION_SCRIPT_URL` เป็น URL ที่ลงท้ายด้วย `/exec` และ `REGISTRATION_SECRET` เป็นค่าเดียวกับฝั่ง Apps Script ใน **Environment Variables** ของ Vercel จากนั้น Deploy ใหม่

ในเครื่องใช้ `npx vercel dev` กับตัวแปรเดียวกัน หากต้องการทดสอบโดยไม่เขียนข้อมูลลงชีตจริง ให้ใช้ชีตและ Apps Script สำหรับทดสอบแยกต่างหาก
