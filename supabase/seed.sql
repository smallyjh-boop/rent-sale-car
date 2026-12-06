-- ============================================================
-- seed.sql  开发环境种子数据
-- 注意：仅用于本地开发，勿在生产执行
-- ============================================================

-- 管理员
insert into users (id, email, phone, full_name, role, locale, referral_code) values
  ('00000000-0000-4000-a000-000000000001', 'admin@rental.local',    '+66000000001', 'Platform Admin', 'super_admin', 'en', 'ADMIN001'),
  ('00000000-0000-4000-a000-000000000002', 'user1@rental.local',    '+66000000002', 'Somchai Jaidee', 'user',        'th', 'USER0001'),
  ('00000000-0000-4000-a000-000000000003', 'user2@rental.local',    '+66000000003', 'Emily Chen',     'user',        'en', 'USER0002'),
  ('00000000-0000-4000-a000-000000000004', 'nomad@rental.local',    '+66000000004', 'Lukas Weber',    'user',        'en', 'USER0003'),
  ('00000000-0000-4000-a000-000000000011', 'merchant1@rental.local','+66000000011', 'Nok Owner',      'merchant',    'th', 'MERCH001'),
  ('00000000-0000-4000-a000-000000000012', 'merchant2@rental.local','+66000000012', 'Pai Owner',      'merchant',    'th', 'MERCH002'),
  ('00000000-0000-4000-a000-000000000013', 'merchant3@rental.local','+66000000013', 'CR Owner',       'merchant',    'th', 'MERCH003');

-- 租车行（清迈2家 + 拜县1家）
insert into merchants (id, user_id, business_name, business_name_en, city, address, address_lat, address_lng, phone, line_id, status, commission_rate, is_featured, rating_avg, review_count) values
  ('10000000-0000-4000-a000-000000000001','00000000-0000-4000-a000-000000000011','นิรันดร์ มอเตอร์ไซค์','Niran Motorcycle',  'chiang_mai','Nimman Rd, Suthep',18.7961430,98.9678500,'+66530000111','niranmoto','approved',0.15,true, 4.80,42),
  ('10000000-0000-4000-a000-000000000002','00000000-0000-4000-a000-000000000012','ปายเรนท์อคาร์','Pai Rent A Car',   'pai',       'Walking Street, Pai',19.3588000,98.4401000,'+66530000222','pairent',  'approved',0.15,false,4.60,18),
  ('10000000-0000-4000-a000-000000000003','00000000-0000-4000-a000-000000000013','เชียงรายคาร์เรนทัล','Chiang Rai Car Rental','chiang_rai','Phaholyothin Rd',19.9105000,99.8406000,'+66530000333','crrental', 'approved',0.15,false,4.40, 9);

-- 车辆（摩托车 + 汽车）
insert into vehicles (id, merchant_id, category, sub_category, make, model, year, license_plate, color, engine_cc, transmission, seats, daily_rate, weekly_rate, monthly_rate, deposit_amount, images, features, mileage) values
  ('20000000-0000-4000-a000-000000000001','10000000-0000-4000-a000-000000000001','motorcycle','scooter','Honda','Click 125i',2023,'1กข1234','white',125,'auto',2,280,1680,5200,3000,'{}','{usb_charger,phone_mount,top_box}',12500),
  ('20000000-0000-4000-a000-000000000002','10000000-0000-4000-a000-000000000001','motorcycle','scooter','Honda','PCX 160',2023,'1กข1235','black',160,'auto',2,350,2100,6500,3000,'{}','{usb_charger,phone_mount,abs}',9800),
  ('20000000-0000-4000-a000-000000000003','10000000-0000-4000-a000-000000000001','motorcycle','adv','Yamaha','XMAX 300',2022,'1กข1236','silver',300,'auto',2,850,5100,16000,6000,'{}','{usb_charger,abs,traction_control}',21000),
  ('20000000-0000-4000-a000-000000000004','10000000-0000-4000-a000-000000000001','motorcycle','scooter','Yamaha','NMAX 155',2023,'1กข1237','blue',155,'auto',2,330,1980,6000,3000,'{}','{usb_charger,phone_mount}',7600),
  ('20000000-0000-4000-a000-000000000005','10000000-0000-4000-a000-000000000001','motorcycle','adv','Honda','Forza 350',2022,'1กข1238','grey',350,'auto',2,900,5400,17000,8000,'{}','{usb_charger,abs,bluetooth}',15300),
  ('20000000-0000-4000-a000-000000000011','10000000-0000-4000-a000-000000000001','car','sedan','Toyota','Yaris Ativ',2023,'1ขค9876','white',1200,'auto',5,1200,7200,22000,8000,'{}','{bluetooth,rear_camera,apple_carplay}',32000),
  ('20000000-0000-4000-a000-000000000012','10000000-0000-4000-a000-000000000001','car','suv','Honda','CR-V',2022,'1ขค9877','black',1500,'auto',5,2200,13200,40000,12000,'{}','{bluetooth,cruise_control,rear_camera}',45000),
  ('20000000-0000-4000-a000-000000000021','10000000-0000-4000-a000-000000000002','motorcycle','scooter','Honda','Click 125i',2022,'2กข5551','red',125,'auto',2,250,1500,4500,3000,'{}','{phone_mount}',28000),
  ('20000000-0000-4000-a000-000000000022','10000000-0000-4000-a000-000000000002','car','pickup','Toyota','Hilux Revo',2021,'2ขค5552','silver',2400,'manual',5,1800,10800,33000,10000,'{}','{bluetooth,4wd}',68000),
  ('20000000-0000-4000-a000-000000000031','10000000-0000-4000-a000-000000000003','car','sedan','Toyota','Corolla',2022,'3ขค7771','white',1800,'auto',5,1300,7800,24000,8000,'{}','{bluetooth,rear_camera}',39000);

-- 未来90天库存
insert into vehicle_availability (vehicle_id, date, is_available)
select v.id, d::date, true
from vehicles v
cross join generate_series(current_date, current_date + 90, '1 day') d;

-- 示例订单（已完成的1单，供评价使用）
insert into orders (
  id, order_number, user_id, vehicle_id, merchant_id,
  pickup_date, return_date, days_count, daily_rate, subtotal, total_amount,
  deposit_amount, commission_rate, commission_amount, merchant_payout,
  status, payment_status, voucher_code
) values (
  '30000000-0000-4000-a000-000000000001','THA-20261120-ABC123',
  '00000000-0000-4000-a000-000000000002','20000000-0000-4000-a000-000000000001','10000000-0000-4000-a000-000000000001',
  current_date - 10, current_date - 5, 5, 280, 1400, 1400,
  3000, 0.15, 210, 1190,
  'completed','deposit_returned','VCH123456'
);

insert into reviews (order_id, user_id, merchant_id, vehicle_id, rating_vehicle, rating_service, rating_overall, comment) values
  ('30000000-0000-4000-a000-000000000001','00000000-0000-4000-a000-000000000002','10000000-0000-4000-a000-000000000001','20000000-0000-4000-a000-000000000001',5,5,5,'รถดี ใหม่ สะอาด พนักงานบริการดีมาก แนะนำเลยครับ');
