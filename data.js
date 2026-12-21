(function (global) {
  "use strict";

  var TRAIT_KEYS = ["cozy", "playful", "aesthetic", "practical", "unique"];

  var ALLOWED_ICONS = [
    "snowflake",
    "star",
    "candle",
    "mug",
    "ribbon",
    "pine",
    "moon",
    "bell",
    "sparkle",
    "heart",
    "cookie",
    "gift",
    "window",
    "music",
    "key",
    "feather"
  ];

  var products = [
    {
      id: 1,
      code: "NO. 01",
      sketchSrc: "assets/sketches/product-01.webp",
      title: "ขนมปังอบอุ่นจากเตาเบเกอรี่หิมะ",
      hintTag: "เบเกอรี่จิ๋วติดผม/เข็มกลัด",
      rarity: "Cozy Pick",
      isSecret: false,
      fortune: "คืนคริสต์มาสนี้ความสุขของคุณซ่อนอยู่ในเรื่องเล็กๆ ที่หวานละมุน เหมือนกลิ่นขนมอบอุ่นๆ ลอยมาจากหน้าต่างร้านเบเกอรี่กลางหิมะ",
      whyGood: "ชิ้นเบเกอรี่จิ๋วสุดน่ารักที่เติมความสดใสให้ทุกลุคได้ทันที แถมยังพกความละมุนติดตัวไปได้ทุกวัน เหมาะกับคนอารมณ์ดีอย่างคุณสุดๆ",
      blessing: "ขอให้ทุกวันของคุณอบอุ่นและหอมหวานเหมือนขนมปังเพิ่งออกจากเตาในเช้าวันหิมะตก",
      traits: { cozy: 1, playful: 3, aesthetic: 3, practical: 0, unique: 0 }
    },
    {
      id: 2,
      code: "NO. 02",
      sketchSrc: "assets/sketches/product-02.webp",
      title: "แสงอุ่นจากโคมหิมะเรืองแสง",
      hintTag: "โคมไฟจิ๋ว 3 มิติเรืองแสง",
      rarity: "Storybook Piece",
      isSecret: false,
      fortune: "แม้ฤดูหนาวจะเงียบสงบแค่ไหน แสงไฟดวงเล็กในใจคุณก็ยังส่องสว่างเสมอ ปีหน้าจะมีช่วงเวลาอบอุ่นรอโอบกอดคุณในทุกค่ำคืน",
      whyGood: "โคมไฟ 3 มิติรูปทรงคริสต์มาสที่เปล่งแสงนวลตาละมุนทั้งห้อง แค่วางข้างเตียงก็เปลี่ยนคืนธรรมดาให้กลายเป็นฉากในนิทานได้ทันที",
      blessing: "ขอให้มีแสงไฟอุ่นๆ คอยนำทางและปลอบโยนหัวใจคุณในทุกคืนที่เหนื่อยล้า",
      traits: { cozy: 3, playful: 1, aesthetic: 3, practical: 0, unique: 1 }
    },
    {
      id: 3,
      code: "NO. 03",
      sketchSrc: "assets/sketches/product-03.webp",
      title: "กลิ่นดอกไม้ลับใต้หิมะแรก",
      hintTag: "ก้านไม้หอมผูกโบว์กำมะหยี่",
      rarity: "Storybook Piece",
      isSecret: false,
      fortune: "เสน่ห์ของคุณคือความสงบงามที่ไม่ต้องเอ่ยคำพูด เหมือนดอกไม้ที่แอบผลิบานใต้เกล็ดหิมะ และส่งกลิ่นหอมให้คนรอบข้างหลงรักอย่างไม่รู้ตัว",
      whyGood: "ขวดก้านไม้หอมดีไซน์หรูผูกโบว์สุดคลาสสิก ช่วยสร้างบรรยากาศห้องให้ผ่อนคลายและมีระดับ เหมาะกับสายละเมียดละไมที่ใส่ใจทุกความรู้สึก",
      blessing: "ขอให้พื้นที่พักใจของคุณอบอวลไปด้วยความสงบและความหอมละมุนตลอดปีใหม่",
      traits: { cozy: 3, playful: 0, aesthetic: 3, practical: 2, unique: 0 }
    },
    {
      id: 4,
      code: "NO. 04",
      sketchSrc: "assets/sketches/product-04.webp",
      title: "เจ้าตูบหมวกซานต้าคู่ใจนักสังสรรค์",
      hintTag: "พวงกุญแจไม้เจ้าหมาเปิดขวด",
      rarity: "Lucky Find",
      isSecret: false,
      fortune: "คุณคือเพื่อนคู่ใจที่ใครอยู่ใกล้ก็ยิ้มได้เสมอ ฤดูกาลแห่งการเฉลิมฉลองนี้จะมีเรื่องสนุกและเสียงหัวเราะรอให้คุณเปิดรับแบบไม่ขาดสาย",
      whyGood: "พวงกุญแจไม้แกะลายน้องหมาใส่หมวกซานต้าสุดกวนที่ซ่อนที่เปิดขวดไว้ด้านหลัง ทั้งน่ารัก ใช้งานได้จริง และพกติดกระเป๋าไปปาร์ตี้ได้ทุกที่",
      blessing: "ขอให้ทุกการพบเจอเต็มไปด้วยเสียงหัวเราะและมิตรภาพที่ซื่อสัตย์เหมือนเจ้าตูบตัวน้อย",
      traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 3, unique: 1 }
    },
    {
      id: 5,
      code: "NO. 05",
      sketchSrc: "assets/sketches/product-05.webp",
      title: "เสื้อเจ้าเหมียวไม่เป๊ะแต่น่ารัก",
      hintTag: "เสื้อลายแมวคริสต์มาสสุดคิวท์",
      rarity: "Cozy Pick",
      isSecret: false,
      fortune: "นิทานบทนี้แอบกระซิบว่าคุณไม่จำเป็นต้องสมบูรณ์แบบเลย แค่เป็นตัวเองในแบบที่น่ารักและสบายใจ โลกใบนี้ก็พร้อมเอ็นดูคุณเสมอ",
      whyGood: "เสื้อลายเจ้าแมวคริสต์มาสพร้อมข้อความชวนยิ้ม ใส่สบายได้ทุกวันและสะท้อนเสน่ห์ขี้เล่นแบบเป็นธรรมชาติ เหมาะกับคนที่น่ารักในแบบของตัวเอง",
      blessing: "ขอให้คุณรักและใจดีกับตัวเองในทุกวัน เพราะแค่เป็นคุณก็น่ารักมากพอแล้ว",
      traits: { cozy: 3, playful: 3, aesthetic: 0, practical: 2, unique: 0 }
    },
    {
      id: 6,
      code: "NO. 06",
      sketchSrc: "assets/sketches/product-06.webp",
      title: "โหลแก้วป่าหิมะและกวางขาวสามตัว",
      hintTag: "โหลแก้วกวางเรนเดียร์กลางหิมะ",
      rarity: "Secret Spark",
      isSecret: true,
      fortune: "คุณได้เปิดเจอหน้าลับของหนังสือนิทาน! ปาฏิหาริย์เงียบๆ กำลังเดินทางมาหาคุณ เหมือนฝูงกวางสีขาวที่ค่อยๆ ก้าวออกจากป่าหิมะในคืนเงียบสงัด",
      whyGood: "โหลแก้วจำลองป่าสนและกวางเรนเดียร์สีขาวกลางหิมะฟูๆ สุดละมุน เหมือนย่อโลกเทพนิยายมาตั้งไว้บนโต๊ะ มองทีไรก็ใจสงบและชวนฝันทุกครั้ง",
      blessing: "ขอให้ปาฏิหาริย์แสนบริสุทธิ์มาเคาะประตูใจของคุณในคืนไวท์คริสต์มาสนี้",
      traits: { cozy: 2, playful: 0, aesthetic: 3, practical: 0, unique: 3 }
    },
    {
      id: 7,
      code: "NO. 07",
      sketchSrc: "assets/sketches/product-07.webp",
      title: "กล่องจดหมายป๊อปอัปคืนหิมะโปรย",
      hintTag: "กล่องการ์ดป๊อปอัป 3 มิติ",
      rarity: "Storybook Piece",
      isSecret: false,
      fortune: "เรื่องราวดีๆ กำลังจะคลี่ตัวออกมาตรงหน้าคุณทีละชั้นเหมือนการ์ดนิทาน ทุกความตั้งใจที่คุณซ่อนไว้จะเบ่งบานเป็นความทรงจำที่งดงาม",
      whyGood: "กล่องการ์ดป๊อปอัปสามมิติที่เปิดออกมากลายเป็นฉากต้นคริสต์มาสและของขวัญสุดประณีต ตั้งโชว์แทนของแต่งห้องก็ได้ หรือเก็บไว้เป็นที่ระลึกก็อบอุ่นใจ",
      blessing: "ขอให้ทุกหน้าของปีใหม่เปิดออกมาเจอแต่เรื่องราวน่าประทับใจและสดใสกว่าที่เคย",
      traits: { cozy: 0, playful: 1, aesthetic: 3, practical: 0, unique: 2 }
    },
    {
      id: 8,
      code: "NO. 08",
      sketchSrc: "assets/sketches/product-08.webp",
      title: "ผ้าพันคอกวางน้อยลายนิทานฤดูหนาว",
      hintTag: "ผ้าเช็ดหน้า/ผ้าผูกคอสีแดง",
      rarity: "Storybook Piece",
      isSecret: false,
      fortune: "จิตวิญญาณนักเดินทางในตัวคุณพร้อมออกผจญภัยอีกครั้งแล้ว ลมหนาวปีนี้จะพัดพาแรงบันดาลใจใหม่ๆ และสไตล์ที่โดดเด่นไม่เหมือนใครมาให้คุณ",
      whyGood: "ผ้าแบนดาน่าสีแดงวินเทจลายกวางเรนเดียร์และเกล็ดหิมะสุดคลาสสิก จะผูกคอ ผูกกระเป๋า หรือปูโต๊ะแต่งมุมโปรดก็ช่วยเติมมู้ดคริสต์มาสได้ทันที",
      blessing: "ขอให้ทุกก้าวของการเดินทางเต็มไปด้วยสีสัน ความอบอุ่น และความมั่นใจในแบบของคุณ",
      traits: { cozy: 1, playful: 0, aesthetic: 3, practical: 3, unique: 1 }
    },
    {
      id: 9,
      code: "NO. 09",
      sketchSrc: "assets/sketches/product-09.webp",
      title: "ตู้กระจกเวทีลับของเหล่าตัวจิ๋ว",
      hintTag: "กล่องอะคริลิคโชว์ฟิกเกอร์",
      rarity: "Lucky Find",
      isSecret: false,
      fortune: "คุณคือคนช่างเก็บสะสมความทรงจำที่มีคุณค่า ทุกสิ่งเล็กๆ ที่คุณรักกำลังจะได้พื้นที่ที่คู่ควร และจัดเรียงชีวิตให้สวยงามลงตัวยิ่งขึ้น",
      whyGood: "กล่องอะคริลิคใสพร้อมแท่นวางเล่นระดับสุดเนี้ยบ ช่วยปกป้องฟิกเกอร์ตัวโปรดจากฝุ่นและเปลี่ยนโต๊ะทำงานให้กลายเป็นแกลเลอรีจิ๋วสุดปัง",
      blessing: "ขอให้ทุกความฝันและของรักของคุณได้รับการดูแลอย่างดีและเปล่งประกายอยู่เสมอ",
      traits: { cozy: 0, playful: 0, aesthetic: 3, practical: 3, unique: 0 }
    },
    {
      id: 10,
      code: "NO. 10",
      sketchSrc: "assets/sketches/product-10.webp",
      title: "กระท่อมซานต้าหลังคาแสงดาว",
      hintTag: "บ้านจิ๋วซานต้ามีไฟเรืองแสง",
      rarity: "Secret Spark",
      isSecret: true,
      fortune: "ยินดีด้วยกับของขวัญลับแห่งราตรี! ไม่ว่าข้างนอกหิมะจะตกหนักแค่ไหน คุณจะมีพื้นที่ปลอดภัยอันแสนอบอุ่นและมีซานต้าตัวน้อยคอยต้อนรับเสมอ",
      whyGood: "บ้านจิ๋วหลังคาหิมะที่มีไฟสีวอร์มส่องสว่างพร้อมซานต้าหน้าประตู แค่เปิดไฟก็เหมือนยกหมู่บ้านคริสต์มาสในฝันมาวางไว้ข้างตัว",
      blessing: "ขอให้บ้านและหัวใจของคุณเต็มไปด้วยแสงไฟอุ่นๆ และความมหัศจรรย์ไม่รู้จบ",
      traits: { cozy: 3, playful: 1, aesthetic: 1, practical: 0, unique: 3 }
    },
    {
      id: 11,
      code: "NO. 11",
      sketchSrc: "assets/sketches/product-11.webp",
      title: "ถุงหอมอ้อมกอดหิมะกับซานต้าไหมพรม",
      hintTag: "ถุงหอมและตุ๊กตาซานต้าถัก",
      rarity: "Cozy Pick",
      isSecret: false,
      fortune: "ความอ่อนโยนที่คุณมอบให้คนรอบข้างกำลังย้อนกลับมาโอบกอดคุณอย่างนุ่มนวล คืนนี้พักวางเรื่องหนักใจแล้วปล่อยให้กลิ่นหอมปลอบประโลมนะ",
      whyGood: "เซตถุงหอมผ้าลินินลูกไม้กลิ่นละมุนคู่กับตุ๊กตาซานต้าถักไหมพรมแฮนด์เมดสุดน่ารัก ห้อยในตู้หรือวางหัวเตียงก็หอมฟุ้งและอบอุ่นใจสุดๆ",
      blessing: "ขอให้ทุกอ้อมกอดในชีวิตคุณอ่อนโยนและหอมละมุนเหมือนหิมะแรกยามเช้า",
      traits: { cozy: 3, playful: 0, aesthetic: 1, practical: 2, unique: 1 }
    },
    {
      id: 12,
      code: "NO. 12",
      sketchSrc: "assets/sketches/product-12.webp",
      title: "กรอบวิปครีมเก็บภาพคนโปรด",
      hintTag: "เฟรมการ์ดแต่งวิปครีมคริสต์มาส",
      rarity: "Lucky Find",
      isSecret: false,
      fortune: "หัวใจของคุณเต็มไปด้วยความหวานและพลังแฟนคลับในสิ่งที่รัก ปีนี้จะมีช่วงเวลาสุดฟินและรอยยิ้มสดใสให้คุณอยากเก็บใส่กรอบไว้ดูซ้ำๆ",
      whyGood: "เคสใส่โฟโต้การ์ดตกแต่งวิปครีม สตรอว์เบอร์รี และสโนว์แมนจิ๋วสุดคิ้วท์ จะใส่การ์ดเมนหรือรูปความทรงจำแล้วห้อยกระเป๋าก็น่ารักสะดุดตา",
      blessing: "ขอให้ชีวิตคุณหวานฉ่ำและได้อยู่ใกล้ชิดกับสิ่งของและผู้คนที่ทำให้ใจเต้นแรงเสมอ",
      traits: { cozy: 0, playful: 2, aesthetic: 3, practical: 1, unique: 2 }
    },
    {
      id: 13,
      code: "NO. 13",
      sketchSrc: "assets/sketches/product-13.webp",
      title: "ถ้วยสโนว์แมนยิ้มหวานพันผ้าพันคอ",
      hintTag: "ถ้วยเซรามิกสโนว์แมนตัวกลม",
      rarity: "Cozy Pick",
      isSecret: false,
      fortune: "รอยยิ้มเรียบง่ายของคุณคือเวทมนตร์ที่ละลายความหนาวได้ดีที่สุด วันธรรมดาที่กำลังจะมาถึงจะเต็มไปด้วยความอุ่นสบายและเรื่องน่ายินดี",
      whyGood: "ถ้วยเซรามิกรูปสโนว์แมนแก้มแดงพันผ้าพันคอสุดน่าเอ็นดู จะใช้ใส่เครื่องดื่ม ใส่ของจุกจิก หรือปลูกต้นไม้จิ๋วบนโต๊ะก็ช่วยฮีลใจได้ทุกวัน",
      blessing: "ขอให้ทุกเช้าของคุณเริ่มต้นด้วยรอยยิ้มกว้างและความอบอุ่นเต็มสองมือ",
      traits: { cozy: 3, playful: 1, aesthetic: 0, practical: 3, unique: 0 }
    },
    {
      id: 14,
      code: "NO. 14",
      sketchSrc: "assets/sketches/product-14.webp",
      title: "คีย์แคปต้อกแต้กปลดล็อกความสนุก",
      hintTag: "พวงกุญแจกดคีย์แคปคริสต์มาส",
      rarity: "Lucky Find",
      isSecret: false,
      fortune: "สมองของคุณเต็มไปด้วยไอเดียซุกซนที่ไม่เคยหยุดนิ่ง แค่ได้จังหวะกดคลิกที่ใช่ ความคิดสร้างสรรค์และโชคดีจะเด้งขึ้นมาพร้อมกันทันที",
      whyGood: "พวงกุญแจคีย์แคปเมคานิคอลลายคริสต์มาสกดสนุกเสียงต้อกแต้กเพลินมือ ช่วยคลายเครียดระหว่างวันและห้อยกระเป๋าเป็นแอคเซสซอรีสุดคูลได้ด้วย",
      blessing: "ขอให้ทุกจังหวะชีวิตของคุณลงตัว กดปุ๊บเจอความสุขและความสำเร็จปั๊บ",
      traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 3, unique: 3 }
    },
    {
      id: 15,
      code: "NO. 15",
      sketchSrc: "assets/sketches/product-15.webp",
      title: "ตุ๊กตาตากระดุมผู้พิทักษ์คืนหิมะ",
      hintTag: "ตุ๊กตาผ้าคลุมดำตากระดุมแฮนด์เมด",
      rarity: "Secret Spark",
      isSecret: true,
      fortune: "คุณคือผู้ถูกเลือกจากหน้าลับสไตล์โกธิกแฟรี่เทล! ความแตกต่างในตัวคุณคือพลังวิเศษที่แท้จริง และจะมีผู้พิทักษ์ตัวน้อยคอยอยู่ข้างๆ เสมอ",
      whyGood: "ตุ๊กตาแฮนด์เมดตากระดุมในผ้าคลุมสีดำสุดยูนีค มีเสน่ห์ลึกลับแต่น่าเอ็นดูไม่ซ้ำใคร วางมุมไหนก็กลายเป็นชิ้นสะสมที่มีคาแรกเตอร์โดดเด่น",
      blessing: "ขอให้คุณภูมิใจในความไม่เหมือนใคร เพราะนั่นคือมนต์เสน่ห์ที่โลกใบนี้หลงรัก",
      traits: { cozy: 0, playful: 0, aesthetic: 1, practical: 0, unique: 3 }
    },
    {
      id: 16,
      code: "NO. 16",
      sketchSrc: "assets/sketches/product-16.webp",
      title: "คุกกี้เนยขิงยิ้มแฉ่งจากเตาอุ่น",
      hintTag: "คุกกี้เนยรูปขนมปังขิงยิ้ม",
      rarity: "Cozy Pick",
      isSecret: false,
      fortune: "คำทำนายของคุณเรียบง่ายแต่น่ารักที่สุด นั่นคือความสุขอยู่ใกล้แค่เอื้อม เหมือนคุกกี้เนยหอมๆ ที่แค่ได้เห็นรอยยิ้มเล็กๆ ก็ใจฟูขึ้นมาทันที",
      whyGood: "คุกกี้เนยรูปเจ้าขนมปังขิงสีทองน่าหม่ำพร้อมหน้าตายิ้มละมุน เติมความหวานและพลังบวกให้คืนคริสต์มาสแบบเรียบง่ายแต่ชวนยิ้มสุดๆ",
      blessing: "ขอให้ชีวิตคุณหอมกรุ่นด้วยความสุขเรียบง่ายและมีรอยยิ้มหวานๆ ในทุกวัน",
      traits: { cozy: 3, playful: 3, aesthetic: 1, practical: 0, unique: 0 }
    },
    {
      id: 17,
      code: "NO. 17",
      sketchSrc: "assets/sketches/product-17.webp",
      title: "ปฏิทินนิทานบ้านลับของซานต้า 2027",
      hintTag: "ปฏิทินตั้งโต๊ะภาพวาดนิทาน",
      rarity: "Storybook Piece",
      isSecret: false,
      fortune: "ทุกเดือนที่กำลังจะมาถึงคือบทใหม่ที่ซ่อนความมหัศจรรย์ไว้รอคุณเปิดอ่าน จงวางแผนด้วยหัวใจที่เบิกบาน แล้วเวลาดีๆ จะเรียงแถวเข้ามาหา",
      whyGood: "ปฏิทินตั้งโต๊ะภาพวาดเรื่องราวโลกความลับของซานต้าสุดละเมียดละไม ใช้งานจดนัดหมายได้ทุกวันพร้อมเสพงานศิลป์อบอุ่นบนโต๊ะทำงานตลอดปี",
      blessing: "ขอให้ทุกวันบนปฏิทินของคุณเต็มไปด้วยนัดหมายแห่งความสุขและเรื่องราวที่น่าจดจำ",
      traits: { cozy: 0, playful: 0, aesthetic: 2, practical: 3, unique: 3 }
    },
    {
      id: 18,
      code: "NO. 18",
      sketchSrc: "assets/sketches/product-18.webp",
      title: "สาวน้อยหมวกซานต้ากอดขนมปังขิง",
      hintTag: "ฟิกเกอร์จิบิสาวน้อยซานต้า",
      rarity: "Lucky Find",
      isSecret: false,
      fortune: "ความสดใสและจินตนาการในวัยเด็กของคุณยังคงมีชีวิตชีวา คืนนี้จะมีแรงบันดาลใจน่ารักๆ เข้ามาทักทายและทำให้หัวใจคุณยิ้มกว้างกว่าเดิม",
      whyGood: "ฟิกเกอร์สาวน้อยใส่แว่นสวมชุดซานต้ากอดเจ้าขนมปังขิงสุดคิวท์ รายละเอียดน่ารักมีชีวิตชีวา วางเป็นเพื่อนร่วมโต๊ะทำงานแล้วมีกำลังใจขึ้นเป็นกอง",
      blessing: "ขอให้ความน่ารักสดใสและความช่างฝันของคุณเบ่งบานอยู่คู่โต๊ะโปรดตลอดไป",
      traits: { cozy: 0, playful: 3, aesthetic: 2, practical: 0, unique: 3 }
    },
    {
      id: 19,
      code: "NO. 19",
      sketchSrc: "assets/sketches/product-19.webp",
      title: "แผ่นรองเมาส์ลายเส้นดู้ดเดิลคืนคริสต์มาส",
      hintTag: "แผ่นรองเมาส์ลายวาดคริสต์มาส",
      rarity: "Lucky Find",
      isSecret: false,
      fortune: "แม้ในวันที่งานยุ่งแค่ไหน คุณก็ยังแอบซ่อนอารมณ์ขันและความสนุกไว้ได้เสมอ ปีหน้าทุกโปรเจกต์บนโต๊ะของคุณจะลื่นไหลและสำเร็จอย่างสวยงาม",
      whyGood: "แผ่นรองเมาส์สีกรมท่าพิมพ์ลายวาดดู้ดเดิลคริสต์มาสสุดคึกคัก ช่วยให้ลากเมาส์ลื่นมือและเปลี่ยนมุมคอมพิวเตอร์ให้ดูมีชีวิตชีวาขึ้นทันที",
      blessing: "ขอให้ทุกงานและทุกไอเดียของคุณไหลลื่น สนุกสนาน และปังตลอดทั้งปี",
      traits: { cozy: 0, playful: 2, aesthetic: 1, practical: 3, unique: 0 }
    },
    {
      id: 20,
      code: "NO. 20",
      sketchSrc: "assets/sketches/product-20.webp",
      title: "พวงกุญแจเหมียวขนมปังขิงห้อยดาว",
      hintTag: "พวงกุญแจแมวขนมปังขิงห้อยชาร์ม",
      rarity: "Cozy Pick",
      isSecret: false,
      fortune: "โชคเล็กๆ ที่น่ารักกำลังเกาะติดตัวคุณไปทุกที่เหมือนเจ้าเหมียวขนมปังขิง ไม่ว่าจะหันไปทางไหนก็มีเรื่องกุ๊กกิ๊กให้ใจเต้นยิ้มตามได้เสมอ",
      whyGood: "พวงกุญแจตะขอดาวคู่กับเจ้าเหมียวขนมปังขิงและชาร์มจิ๋วกรุ๊งกริ๊ง ห้อยกระเป๋าหรือกุญแจแล้วน่ารักโดดเด่นเหมือนพกเครื่องรางความสุขติดตัว",
      blessing: "ขอให้ทุกย่างก้าวของคุณมีเสียงกรุ๊งกริ๊งแห่งความโชคดีและความเอ็นดูตามติดไปเสมอ",
      traits: { cozy: 1, playful: 3, aesthetic: 0, practical: 2, unique: 2 }
    }
  ];

  var questions = [
    {
      id: "q1",
      title: "คืนหิมะโปรย อยากเริ่มค่ำคืนด้วยอะไร?",
      options: [
        {
          label: "ชงโกโก้อุ่นสักแก้ว",
          sub: "ซุกผ้าห่มฟังเสียงหิมะ",
          iconId: "mug",
          traits: { cozy: 3, playful: 0, aesthetic: 1, practical: 0, unique: 0 }
        },
        {
          label: "จุดเทียนหอมริมหน้าต่าง",
          sub: "ชมเกล็ดหิมะใต้แสงสลัว",
          iconId: "candle",
          traits: { cozy: 1, playful: 0, aesthetic: 3, practical: 0, unique: 0 }
        },
        {
          label: "เปิดเพลงแล้วอบคุกกี้",
          sub: "สนุกกับกลิ่นขนมฟุ้งทั้งบ้าน",
          iconId: "cookie",
          traits: { cozy: 1, playful: 3, aesthetic: 0, practical: 0, unique: 0 }
        }
      ]
    },
    {
      id: "q2",
      title: "ถ้าหน้าต่างนิทานเปิดออก อยากเห็นอะไร?",
      options: [
        {
          label: "ป่าหิมะใต้แสงจันทร์",
          sub: "เงียบสงบและซ่อนความลับไว้",
          iconId: "moon",
          traits: { cozy: 0, playful: 0, aesthetic: 1, practical: 0, unique: 3 }
        },
        {
          label: "ขบวนกระดิ่งของซานต้า",
          sub: "คึกคักเต็มไปด้วยเสียงหัวเราะ",
          iconId: "bell",
          traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 0, unique: 1 }
        },
        {
          label: "โต๊ะไม้พร้อมสมุดบันทึก",
          sub: "จัดมุมโปรดไว้เริ่มสิ่งใหม่",
          iconId: "window",
          traits: { cozy: 0, playful: 0, aesthetic: 1, practical: 3, unique: 0 }
        }
      ]
    },
    {
      id: "q3",
      title: "ของตกแต่งบนต้นคริสต์มาสที่หยิบก่อน?",
      options: [
        {
          label: "โบว์ริบบิ้นสีน้ำเงิน",
          sub: "เรียบหรูละมุนทุกมุมมอง",
          iconId: "ribbon",
          traits: { cozy: 0, playful: 0, aesthetic: 3, practical: 1, unique: 0 }
        },
        {
          label: "กุญแจโบราณเรืองแสง",
          sub: "ชวนสงสัยว่าไขประตูไหนได้",
          iconId: "key",
          traits: { cozy: 0, playful: 0, aesthetic: 0, practical: 1, unique: 3 }
        },
        {
          label: "ดาวดวงเล็กสีนวลตา",
          sub: "เปล่งแสงอุ่นเหมือนกอดเบาๆ",
          iconId: "star",
          traits: { cozy: 3, playful: 0, aesthetic: 1, practical: 0, unique: 0 }
        }
      ]
    },
    {
      id: "q4",
      title: "เสียงแบบไหนทำให้คืนคริสต์มาสพิเศษขึ้น?",
      options: [
        {
          label: "เสียงฟืนแตกเบาๆ",
          sub: "อบอุ่นชวนพักใจให้หายเหนื่อย",
          iconId: "heart",
          traits: { cozy: 3, playful: 0, aesthetic: 0, practical: 1, unique: 0 }
        },
        {
          label: "เสียงเพลงแจ๊สจังหวะสนุก",
          sub: "ฮัมตามได้แบบอารมณ์ดี",
          iconId: "music",
          traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 1, unique: 0 }
        },
        {
          label: "เสียงเคาะแป้นพิมพ์เพลินๆ",
          sub: "โฟกัสกับสิ่งที่รักได้ทั้งคืน",
          iconId: "sparkle",
          traits: { cozy: 0, playful: 1, aesthetic: 0, practical: 3, unique: 0 }
        }
      ]
    },
    {
      id: "q5",
      title: "ถ้าได้ห่อของขวัญเอง จะเลือกแบบไหน?",
      options: [
        {
          label: "กล่องแข็งเก็บไว้ใช้ต่อ",
          sub: "สวยด้วยแถมมีประโยชน์จริง",
          iconId: "gift",
          traits: { cozy: 0, playful: 0, aesthetic: 1, practical: 3, unique: 0 }
        },
        {
          label: "กระดาษลายสนผูกเชือกป่าน",
          sub: "ฟีลหนังสือนิทานสุดประณีต",
          iconId: "pine",
          traits: { cozy: 1, playful: 0, aesthetic: 3, practical: 0, unique: 0 }
        },
        {
          label: "ซองลับประทับตราขนนก",
          sub: "ลึกลับน่าตื่นเต้นตั้งแต่ยังไม่แกะ",
          iconId: "feather",
          traits: { cozy: 0, playful: 0, aesthetic: 1, practical: 0, unique: 3 }
        }
      ]
    },
    {
      id: "q6",
      title: "เช้าวันคริสต์มาส อยากตื่นมาทำอะไรก่อน?",
      options: [
        {
          label: "นอนกลิ้งต่อใต้ผ้าห่ม",
          sub: "ขอชาร์จพลังแบบนุ่มนวลก่อน",
          iconId: "snowflake",
          traits: { cozy: 3, playful: 1, aesthetic: 0, practical: 0, unique: 0 }
        },
        {
          label: "เปิดเช็กลิสต์ของวันหยุด",
          sub: "วางแผนไปเที่ยวให้คุ้มทุกนาที",
          iconId: "key",
          traits: { cozy: 0, playful: 0, aesthetic: 0, practical: 3, unique: 1 }
        },
        {
          label: "รีบวิ่งไปเขย่ากล่องของขวัญ",
          sub: "แอบเดาว่าข้างในคืออะไรกันนะ",
          iconId: "gift",
          traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 0, unique: 1 }
        }
      ]
    },
    {
      id: "q7",
      title: "ถ้ามีคาถาเสกมุมโปรดในห้องได้ 1 อย่าง?",
      options: [
        {
          label: "มุมแสงไฟนวลเหมือนแกลเลอรี",
          sub: "มองมุมไหนก็สวยสบายตา",
          iconId: "sparkle",
          traits: { cozy: 0, playful: 0, aesthetic: 3, practical: 1, unique: 0 }
        },
        {
          label: "กลิ่นหอมอบอุ่นฟุ้งทั้งห้อง",
          sub: "ก้าวเข้ามาก็รู้สึกผ่อนคลาย",
          iconId: "candle",
          traits: { cozy: 3, playful: 0, aesthetic: 1, practical: 0, unique: 0 }
        },
        {
          label: "ประตูลับไปหมู่บ้านหิมะ",
          sub: "โลกส่วนตัวที่ไม่มีใครเหมือน",
          iconId: "window",
          traits: { cozy: 0, playful: 0, aesthetic: 0, practical: 0, unique: 3 }
        }
      ]
    },
    {
      id: "q8",
      title: "ในปาร์ตี้คริสต์มาส คุณมักรับบทเป็นใคร?",
      options: [
        {
          label: "ตัวสร้างเสียงหัวเราะ",
          sub: "ชวนเล่นเกมจนทุกคนยิ้มแก้มปริ",
          iconId: "bell",
          traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 1, unique: 0 }
        },
        {
          label: "คนคอยดูแลเตรียมของครบ",
          sub: "ใครขาดอะไรหยิบให้ได้หมด",
          iconId: "mug",
          traits: { cozy: 1, playful: 0, aesthetic: 0, practical: 3, unique: 0 }
        },
        {
          label: "สายสังเกตเงียบๆ มีสไตล์",
          sub: "คุยด้วยแล้วมีมุมมองน่าทึ่ง",
          iconId: "moon",
          traits: { cozy: 0, playful: 0, aesthetic: 1, practical: 0, unique: 3 }
        }
      ]
    },
    {
      id: "q9",
      title: "ขนมหวานในนิทานที่อยากหยิบชิมทันที?",
      options: [
        {
          label: "คุกกี้เนยอุ่นเพิ่งอบเสร็จ",
          sub: "หอมนุ่มละลายในปาก",
          iconId: "cookie",
          traits: { cozy: 3, playful: 1, aesthetic: 0, practical: 0, unique: 0 }
        },
        {
          label: "เค้กหิมะแต่งโบว์จิ๋ว",
          sub: "สวยจนต้องถ่ายรูปก่อนกิน",
          iconId: "ribbon",
          traits: { cozy: 0, playful: 1, aesthetic: 3, practical: 0, unique: 0 }
        },
        {
          label: "ลูกอมรสลับเปลี่ยนรสได้",
          sub: "ลุ้นทุกรอบว่าจะเจอรสอะไร",
          iconId: "star",
          traits: { cozy: 0, playful: 1, aesthetic: 0, practical: 0, unique: 3 }
        }
      ]
    },
    {
      id: "q10",
      title: "เวลาเลือกของขวัญให้ตัวเอง คุณดูอะไรก่อน?",
      options: [
        {
          label: "ต้องหยิบใช้ได้ทุกวัน",
          sub: "อยู่ใกล้มือแล้วคุ้มค่าสุดๆ",
          iconId: "key",
          traits: { cozy: 0, playful: 0, aesthetic: 0, practical: 3, unique: 0 }
        },
        {
          label: "ดีไซน์สวยตั้งโชว์แล้วฟิน",
          sub: "มองเมื่อไหร่ก็ใจละลาย",
          iconId: "snowflake",
          traits: { cozy: 0, playful: 0, aesthetic: 3, practical: 0, unique: 1 }
        },
        {
          label: "เห็นปุ๊บแล้วขำหรือยิ้มเลย",
          sub: "น่ารักกวนๆ เติมพลังบวก",
          iconId: "heart",
          traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 0, unique: 0 }
        }
      ]
    },
    {
      id: "q11",
      title: "ถ้าต้องพกเครื่องรางฤดูหนาว 1 ชิ้นติดตัว?",
      options: [
        {
          label: "ขนนกสีเงินจากนกฮูกหิมะ",
          sub: "ดูลึกลับแต่คอยคุ้มครอง",
          iconId: "feather",
          traits: { cozy: 0, playful: 0, aesthetic: 0, practical: 0, unique: 3 }
        },
        {
          label: "กระดิ่งจิ๋วส่งเสียงอุ่นใจ",
          sub: "พกไว้แล้วเหมือนมีเพื่อนเดินข้างๆ",
          iconId: "bell",
          traits: { cozy: 3, playful: 0, aesthetic: 0, practical: 1, unique: 0 }
        },
        {
          label: "พวงกุญแจสารพัดประโยชน์",
          sub: "ห้อยกระเป๋าเก๋และใช้ได้จริง",
          iconId: "gift",
          traits: { cozy: 0, playful: 1, aesthetic: 0, practical: 3, unique: 0 }
        }
      ]
    },
    {
      id: "q12",
      title: "คำอธิษฐานใต้ดาวตกคืนนี้ของคุณคือ?",
      options: [
        {
          label: "ขอให้ปีหน้าใจสงบอบอุ่น",
          sub: "มีเวลาพักผ่อนและกอดคนที่รัก",
          iconId: "heart",
          traits: { cozy: 3, playful: 0, aesthetic: 0, practical: 0, unique: 0 }
        },
        {
          label: "ขอให้มีเรื่องสนุกไม่ซ้ำวัน",
          sub: "หัวเราะได้เต็มที่ทุกฤดูกาล",
          iconId: "sparkle",
          traits: { cozy: 0, playful: 3, aesthetic: 1, practical: 0, unique: 0 }
        },
        {
          label: "ขอให้โลกเต็มไปด้วยสิ่งสวยงาม",
          sub: "เจอแรงบันดาลใจใหม่ๆ รอบตัว",
          iconId: "star",
          traits: { cozy: 0, playful: 0, aesthetic: 3, practical: 0, unique: 1 }
        }
      ]
    },
    {
      id: "q13",
      title: "บนโต๊ะทำงานในฝันช่วงธันวาคม ขาดอะไรไม่ได้?",
      options: [
        {
          label: "ของจัดโต๊ะที่เป็นระเบียบ",
          sub: "หยิบจับง่ายทำงานลื่นไหล",
          iconId: "window",
          traits: { cozy: 0, playful: 0, aesthetic: 1, practical: 3, unique: 0 }
        },
        {
          label: "ของเล่นจิ๋วคลายเครียด",
          sub: "พักสายตาแล้วหันมายิ้มได้",
          iconId: "cookie",
          traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 1, unique: 0 }
        },
        {
          label: "ชิ้นงานแฮนด์เมดไม่ซ้ำใคร",
          sub: "มีเรื่องเล่าซ่อนอยู่ในดีเทล",
          iconId: "pine",
          traits: { cozy: 0, playful: 0, aesthetic: 1, practical: 0, unique: 3 }
        }
      ]
    },
    {
      id: "q14",
      title: "ถ้าคุณเป็นตัวละครในนิทาน White Christmas?",
      options: [
        {
          label: "นักสะสมความลับหอคอยหิมะ",
          sub: "รู้ทางลับและเรื่องมหัศจรรย์",
          iconId: "moon",
          traits: { cozy: 0, playful: 0, aesthetic: 0, practical: 0, unique: 3 }
        },
        {
          label: "เจ้าของร้านชาร้อนกลางป่าสน",
          sub: "ต้อนรับนักเดินทางด้วยรอยยิ้ม",
          iconId: "mug",
          traits: { cozy: 3, playful: 0, aesthetic: 0, practical: 0, unique: 1 }
        },
        {
          label: "นักวาดภาพประกอบคืนหิมะตก",
          sub: "เก็บทุกความงดงามลงสมุดวาด",
          iconId: "feather",
          traits: { cozy: 0, playful: 0, aesthetic: 3, practical: 0, unique: 0 }
        }
      ]
    },
    {
      id: "q15",
      title: "ก่อนเขย่ากล่องจุ่ม คุณอยากให้เกิดอะไรขึ้น?",
      options: [
        {
          label: "ขอชิ้นที่เห็นแล้วกรี๊ดทันที",
          sub: "น่ารักขี้เล่นจนต้องอวดเพื่อน",
          iconId: "music",
          traits: { cozy: 0, playful: 3, aesthetic: 0, practical: 0, unique: 1 }
        },
        {
          label: "ขอชิ้นที่ใช้จริงได้ยาวๆ",
          sub: "อยู่คู่ชีวิตประจำวันไปทั้งปี",
          iconId: "ribbon",
          traits: { cozy: 0, playful: 0, aesthetic: 0, practical: 3, unique: 1 }
        },
        {
          label: "ขอชิ้นละมุนเหมือนหลุดจากนิทาน",
          sub: "วางตรงไหนก็ดูดีมีมนต์ขลัง",
          iconId: "snowflake",
          traits: { cozy: 1, playful: 0, aesthetic: 3, practical: 0, unique: 0 }
        }
      ]
    }
  ];

  function shuffleCopy(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function getQuestionPrimaryAxes(question) {
    var axes = {};
    for (var i = 0; i < question.options.length; i++) {
      var t = question.options[i].traits;
      for (var k = 0; k < TRAIT_KEYS.length; k++) {
        var key = TRAIT_KEYS[k];
        if ((t[key] || 0) >= 2) {
          axes[key] = true;
        }
      }
    }
    return axes;
  }

  function coversAllAxes(selectedQuestions) {
    var seen = {};
    var covered = 0;
    for (var i = 0; i < selectedQuestions.length; i++) {
      var axes = getQuestionPrimaryAxes(selectedQuestions[i]);
      for (var k = 0; k < TRAIT_KEYS.length; k++) {
        var key = TRAIT_KEYS[k];
        if (axes[key] && !seen[key]) {
          seen[key] = true;
          covered++;
        }
      }
    }
    return covered === TRAIT_KEYS.length;
  }

  function pickQuizQuestions(count, lastQuestionIds) {
    var targetCount = typeof count === "number" && count > 0 ? Math.min(Math.floor(count), questions.length) : 4;
    if (count === 0) return [];

    var avoidMap = {};
    if (Array.isArray(lastQuestionIds)) {
      for (var a = 0; a < lastQuestionIds.length; a++) {
        avoidMap[lastQuestionIds[a]] = true;
      }
    }

    var freshPool = [];
    var fallbackPool = [];
    for (var i = 0; i < questions.length; i++) {
      if (avoidMap[questions[i].id]) {
        fallbackPool.push(questions[i]);
      } else {
        freshPool.push(questions[i]);
      }
    }

    function drawCandidate() {
      var shuffledFresh = shuffleCopy(freshPool);
      var shuffledFallback = shuffleCopy(fallbackPool);
      var combined = shuffledFresh.concat(shuffledFallback);
      return combined.slice(0, targetCount);
    }

    var best = null;
    for (var attempt = 0; attempt < 40; attempt++) {
      var candidate = drawCandidate();
      if (targetCount < 2 || coversAllAxes(candidate)) {
        return candidate;
      }
      best = candidate;
    }

    // Constructive guarantee if random trials missed an axis
    var pool = shuffleCopy(freshPool).concat(shuffleCopy(fallbackPool));
    var chosen = best ? best.slice() : pool.slice(0, targetCount);
    var chosenIds = {};
    for (var c = 0; c < chosen.length; c++) {
      chosenIds[chosen[c].id] = true;
    }

    for (var pass = 0; pass < TRAIT_KEYS.length && !coversAllAxes(chosen); pass++) {
      var missingAxis = null;
      for (var k = 0; k < TRAIT_KEYS.length; k++) {
        var key = TRAIT_KEYS[k];
        var found = false;
        for (var j = 0; j < chosen.length; j++) {
          if (getQuestionPrimaryAxes(chosen[j])[key]) {
            found = true;
            break;
          }
        }
        if (!found) {
          missingAxis = key;
          break;
        }
      }
      if (!missingAxis) break;

      var replacement = null;
      for (var p = 0; p < pool.length; p++) {
        if (!chosenIds[pool[p].id] && getQuestionPrimaryAxes(pool[p])[missingAxis]) {
          replacement = pool[p];
          break;
        }
      }
      if (!replacement) break;

      // Replace a question whose removal keeps the highest axis coverage
      var bestIdx = chosen.length - 1;
      var bestScore = -1;
      for (var r = 0; r < chosen.length; r++) {
        var trial = chosen.slice();
        trial[r] = replacement;
        var seen = {};
        var cov = 0;
        for (var m = 0; m < trial.length; m++) {
          var ax = getQuestionPrimaryAxes(trial[m]);
          for (var t = 0; t < TRAIT_KEYS.length; t++) {
            if (ax[TRAIT_KEYS[t]] && !seen[TRAIT_KEYS[t]]) {
              seen[TRAIT_KEYS[t]] = true;
              cov++;
            }
          }
        }
        if (cov > bestScore) {
          bestScore = cov;
          bestIdx = r;
        }
      }
      delete chosenIds[chosen[bestIdx].id];
      chosen[bestIdx] = replacement;
      chosenIds[replacement.id] = true;
    }

    return chosen;
  }

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : ((h * 16777619) >>> 0);
    }
    return h >>> 0;
  }

  function extractOptionObject(entry) {
    if (!entry) return null;
    if (entry.traits) return entry;
    if (entry.option && entry.option.traits) return entry.option;
    return null;
  }

  function normalizeVector(vec) {
    var sumSq = 0;
    for (var i = 0; i < vec.length; i++) {
      sumSq += vec[i] * vec[i];
    }
    if (sumSq === 0) {
      return [0, 0, 0, 0, 0];
    }
    var inv = 1 / Math.sqrt(sumSq);
    var out = [];
    for (var j = 0; j < vec.length; j++) {
      out.push(vec[j] * inv);
    }
    return out;
  }

  function cosineSimilarity(a, b) {
    var dot = 0;
    for (var i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
    }
    return dot;
  }

  function matchProduct(selectedOptions, recentProductIds) {
    var optionsList = Array.isArray(selectedOptions) ? selectedOptions : [];
    var recentList = Array.isArray(recentProductIds) ? recentProductIds : [];

    var playerRaw = [0, 0, 0, 0, 0];
    var signatureParts = [];

    for (var i = 0; i < optionsList.length; i++) {
      var entry = optionsList[i];
      var opt = extractOptionObject(entry);
      if (!opt) continue;

      var t = opt.traits || {};
      var traitSig = [];
      for (var k = 0; k < TRAIT_KEYS.length; k++) {
        var val = Number(t[TRAIT_KEYS[k]]) || 0;
        playerRaw[k] += val;
        traitSig.push(val);
      }

      var optKey = [
        i,
        opt.iconId || "",
        opt.label || "",
        typeof entry.optionIndex === "number" ? entry.optionIndex : "",
        traitSig.join(",")
      ].join("|");
      signatureParts.push(optKey);
    }

    var playerNorm = normalizeVector(playerRaw);
    var choiceSeed = hashString(signatureParts.join("::"));

    // Build recency penalty map (gentle penalty for last ~5 plays, strongest for most recent)
    var recentPenaltyById = {};
    var windowSize = Math.min(recentList.length, 6);
    for (var r = 0; r < windowSize; r++) {
      // Assume end of array is most recent; also gracefully handle if caller prepends or appends
      var idxFromEnd = recentList.length - 1 - r;
      var pid = recentList[idxFromEnd];
      var penalty = Math.max(0.03, 0.16 - r * 0.026);
      if (!recentPenaltyById[pid] || penalty > recentPenaltyById[pid]) {
        recentPenaltyById[pid] = penalty;
      }
    }

    var bestProduct = products[0];
    var bestScore = -Infinity;

    for (var p = 0; p < products.length; p++) {
      var prod = products[p];
      var prodRaw = [];
      for (var d = 0; d < TRAIT_KEYS.length; d++) {
        prodRaw.push(prod.traits[TRAIT_KEYS[d]] || 0);
      }
      var prodNorm = normalizeVector(prodRaw);

      var cosSim = cosineSimilarity(playerNorm, prodNorm);

      // Deterministic per-(choices, product) micro tie-breaker in [0, 0.055]
      // Keeps matches strictly aligned with player traits while cleanly distributing close neighbors
      var pairHash = hashString(choiceSeed + "#" + prod.id + "#" + prod.code);
      var tieBreaker = ((pairHash % 10000) / 10000) * 0.055;

      var penaltyVal = recentPenaltyById[prod.id] || 0;
      var finalScore = cosSim + tieBreaker - penaltyVal;

      if (finalScore > bestScore) {
        bestScore = finalScore;
        bestProduct = prod;
      }
    }

    return bestProduct;
  }

  global.STORY_DATA = {
    products: products,
    questions: questions,
    traitKeys: TRAIT_KEYS.slice(),
    allowedIcons: ALLOWED_ICONS.slice(),
    pickQuizQuestions: pickQuizQuestions,
    matchProduct: matchProduct
  };
})(typeof window !== "undefined" ? window : globalThis);
