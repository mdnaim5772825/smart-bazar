require("dotenv").config();
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();
const db = new SQLiteStore("smart-bazar.sqlite");
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD ||
    process.env.SESSION_SECRET.includes("CHANGE_THIS") ||
    process.env.ADMIN_PASSWORD.includes("CHANGE_THIS")) {
  console.error("Set SESSION_SECRET and ADMIN_PASSWORD in .env before starting.");
  process.exit(1);
}

db.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  items_json TEXT NOT NULL,
  total INTEGER NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery',
  status TEXT NOT NULL DEFAULT 'নতুন',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

(async () => {
  const username = process.env.ADMIN_USERNAME || "admin";
  const existing = db.prepare("SELECT id FROM admins WHERE username=?").get(username);
  if (!existing) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    db.prepare("INSERT INTO admins(username,password_hash) VALUES(?,?)").run(username, hash);
    console.log("Admin account created.");
  }
})();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "30kb" }));
app.use(express.urlencoded({ extended: false, limit: "30kb" }));
app.use(session({
  name: "smartbazar.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
  }
}));
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false });

const products = [
  {id:1,name:"ওয়্যারলেস হেডফোন",category:"ইলেকট্রনিকস",price:1250,emoji:"🎧"},
  {id:2,name:"স্মার্টফোন",category:"ইলেকট্রনিকস",price:14500,emoji:"📱"},
  {id:3,name:"ল্যাপটপ ব্যাগ",category:"কম্পিউটার",price:890,emoji:"💼"},
  {id:4,name:"গেমিং মাউস",category:"কম্পিউটার",price:650,emoji:"🖱️"},
  {id:5,name:"ক্যাজুয়াল টি-শার্ট",category:"ফ্যাশন",price:450,emoji:"👕"},
  {id:6,name:"স্পোর্টস জুতা",category:"ফ্যাশন",price:1850,emoji:"👟"},
  {id:7,name:"স্মার্ট ঘড়ি",category:"লাইফস্টাইল",price:2100,emoji:"⌚"},
  {id:8,name:"ব্যাকপ্যাক",category:"লাইফস্টাইল",price:990,emoji:"🎒"}
];
const requireAdmin = (req,res,next) => req.session.admin ? next() : res.status(401).json({error:"প্রথমে অ্যাডমিন লগইন করুন।"});

app.get("/api/products", (req,res) => res.json(products));
app.post("/api/orders", (req,res) => {
  const {name,phone,address,items,paymentMethod} = req.body || {};
  if (!name || name.trim().length < 2 || !/^[0-9+\-\s]{8,20}$/.test(phone || "") ||
      !address || address.trim().length < 8 || !Array.isArray(items) || !items.length || items.length > 30) {
    return res.status(400).json({error:"নাম, সঠিক ফোন নম্বর, পূর্ণ ঠিকানা ও পণ্য দিন।"});
  }
  let total = 0;
  const clean = [];
  for (const row of items) {
    const p = products.find(x => x.id === Number(row.id));
    const qty = Number(row.qty);
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 20) return res.status(400).json({error:"পণ্যের তথ্য সঠিক নয়।"});
    total += p.price * qty;
    clean.push({id:p.id,name:p.name,price:p.price,qty});
  }
  const method = paymentMethod === "Cash on Delivery" ? "Cash on Delivery" : "Cash on Delivery";
  const result = db.prepare(`INSERT INTO orders(customer_name,phone,address,items_json,total,payment_method)
    VALUES(?,?,?,?,?,?)`).run(name.trim(),phone.trim(),address.trim(),JSON.stringify(clean),total,method);
  res.status(201).json({message:"অর্ডার গ্রহণ করা হয়েছে।",orderId:result.lastInsertRowid});
});

app.post("/api/admin/login", loginLimiter, async (req,res) => {
  const {username,password} = req.body || {};
  const admin = db.prepare("SELECT * FROM admins WHERE username=?").get(username || "");
  if (!admin || !(await bcrypt.compare(password || "", admin.password_hash))) {
    return res.status(401).json({error:"ইউজারনেম অথবা পাসওয়ার্ড ভুল।"});
  }
  req.session.regenerate(err => {
    if (err) return res.status(500).json({error:"লগইন করা যায়নি।"});
    req.session.admin = {id:admin.id,username:admin.username};
    res.json({message:"লগইন সফল।"});
  });
});
app.post("/api/admin/logout", requireAdmin, (req,res) => req.session.destroy(() => res.json({message:"লগআউট হয়েছে।"})));
app.get("/api/admin/me", (req,res) => res.json({loggedIn:!!req.session.admin,username:req.session.admin?.username}));
app.get("/api/admin/orders", requireAdmin, (req,res) => {
  const rows = db.prepare("SELECT * FROM orders ORDER BY id DESC LIMIT 500").all();
  res.json(rows.map(r => ({...r,items:JSON.parse(r.items_json)})));
});
app.patch("/api/admin/orders/:id", requireAdmin, (req,res) => {
  const allowed = ["নতুন","নিশ্চিত","প্রসেসিং","পাঠানো হয়েছে","সম্পন্ন","বাতিল"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({error:"স্ট্যাটাস সঠিক নয়।"});
  const result = db.prepare("UPDATE orders SET status=? WHERE id=?").run(req.body.status, Number(req.params.id));
  if (!result.changes) return res.status(404).json({error:"অর্ডার পাওয়া যায়নি।"});
  res.json({message:"স্ট্যাটাস আপডেট হয়েছে।"});
});
app.use(express.static(path.join(__dirname,"public")));
app.listen(PORT, () => console.log(`Smart Bazar running on port ${PORT}`));
