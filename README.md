# Thamnai

เกมกล่องจุ่มคำทำนาย White Christmas เปิดเล่นได้จากเบราว์เซอร์

## ขึ้น Vercel

1. นำเข้า repo ที่มีโค้ดเวอร์ชันนี้ผ่าน **Add New → Project** ใน Vercel
2. เลือกโฟลเดอร์ที่มี `index.html` เป็น Root Directory แล้วกด **Deploy**
3. เปิดลิงก์ `.vercel.app` ที่ได้บนมือถือ

`vercel.json` ตั้งค่าให้เสิร์ฟเว็บจากโฟลเดอร์โปรเจกต์โดยตรง จึงข้ามขั้นตอนติดตั้งแพ็กเกจและบิลด์ได้

## ทดสอบในเครื่อง

รัน `python3 -m http.server 8000` ในโฟลเดอร์โปรเจกต์ แล้วเปิด [localhost:8000](http://localhost:8000)
