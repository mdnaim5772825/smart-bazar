SMART BAZAR — সেটআপ নির্দেশিকা

এই ZIP-এ একটি চালানো যায় এমন অনলাইন শপের স্টার্টার প্রজেক্ট আছে।
এতে আছে:
- কাস্টমারের পণ্য দেখা, সার্চ, কার্ট ও অর্ডার ফর্ম
- নাম, ফোন ও ঠিকানাসহ অর্ডার সার্ভারে সংরক্ষণ
- SQLite ডাটাবেজে অর্ডার জমা
- আলাদা অ্যাডমিন লগইন
- অ্যাডমিন প্যানেলে অর্ডার দেখা এবং স্ট্যাটাস বদলানো
- পাসওয়ার্ড হ্যাশ, লগইন rate limit, নিরাপদ session cookie

চালাতে:
1. কম্পিউটারে Node.js 18 বা নতুন সংস্করণ ইনস্টল করুন।
2. এই ফোল্ডারে টার্মিনাল খুলে চালান: npm install
3. .env.example ফাইল কপি করে .env নাম দিন।
4. .env-এ SESSION_SECRET ও ADMIN_PASSWORD নিজের শক্তিশালী গোপন মান দিন।
   ADMIN_USERNAME-ও নিজের মতো বদলাতে পারেন।
5. চালান: npm start
6. ব্রাউজারে খুলুন: http://localhost:3000

গুরুত্বপূর্ণ:
- ফোনে শুধু HTML ফাইল খুললে অর্ডার আপনার কাছে পৌঁছাবে না। সার্ভার চালু ও ইন্টারনেটে হোস্ট করতে হবে।
- নিজের ফোন থেকে অর্ডার দেখতে চাইলে সার্ভারটি অনলাইনে deploy করতে হবে; production HTTPS ব্যবহার করুন।
- ডিফল্ট ডেমো পণ্য server.js ফাইলে আছে; নাম/দাম বদলাতে পারবেন।
- বর্তমানে পেমেন্ট হলো Cash on Delivery। bKash/Nagad/Card পেমেন্ট চালু করতে অনুমোদিত payment gateway merchant account ও server-side integration লাগবে।
- SMS/WhatsApp push notification স্বয়ংক্রিয়ভাবে যুক্ত নেই; SMS provider/API যোগ করতে হবে।
- Production ব্যবহারের আগে persistent disk/database backup, HTTPS, environment secrets, privacy policy, return/refund policy ও delivery ব্যবস্থা নিশ্চিত করুন।
- Express-এর default memory session store শুধু ডেমো/ছোট পরীক্ষার জন্য; production-এ Redis বা persistent session store ব্যবহার করুন।
- Admin panel-এর ঠিকানা: / (হেডারের অ্যাডমিন বোতাম)। অ্যাডমিন পাসওয়ার্ড কাউকে দেবেন না।
