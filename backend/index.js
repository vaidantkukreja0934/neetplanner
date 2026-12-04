const express = require("express");
const path = require("path");
const Database = require("better-sqlite3");
const multer = require("multer");
const fs = require("fs");
const crypto = require("crypto");

const app = express();

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(ROOT, "uploads");
const DB_FILE = path.join(DATA_DIR, "neet-planner.db");
const COOKIE_NAME = "neet_planner_session";
const LEGACY_COOKIE_NAME = "jarvis_neet_session";

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; " +
    "form-action 'self'; img-src 'self' data: blob:; media-src 'self' blob:; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com data:; script-src 'self'; connect-src 'self'"
  );
  next();
});
app.use((req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (origin) {
    let host = "";
    try { host = new URL(origin).host; } catch { host = ""; }
    if (host !== req.get("host")) return res.status(403).json({ error: "Cross-origin request blocked" });
  }
  next();
});
app.use(express.json({ limit: "10mb" }));

const db = new Database(DB_FILE);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

const schema = `
CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS chapters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id INTEGER NOT NULL,
  unit TEXT,
  name TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  syllabus_version TEXT,
  FOREIGN KEY(subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS study_weeks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  title TEXT DEFAULT 'Study Week',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Other',
  source TEXT DEFAULT '',
  url TEXT DEFAULT '',
  path TEXT DEFAULT '',
  duration INTEGER DEFAULT 0,
  teacher TEXT DEFAULT '',
  lecture_no INTEGER,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS weekly_targets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week_start TEXT NOT NULL,
  week_end TEXT,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  chapter_id INTEGER,
  resource_id INTEGER,
  target_amount INTEGER DEFAULT 1,
  unit TEXT DEFAULT 'task',
  fixed INTEGER DEFAULT 0,
  max_per_day INTEGER DEFAULT 0,
  min_per_day INTEGER DEFAULT 0,
  notes TEXT DEFAULT '',
  FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE SET NULL,
  FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  chapter_id INTEGER,
  resource_id INTEGER,
  target_id INTEGER,
  task_type TEXT DEFAULT 'Study',
  quantity INTEGER DEFAULT 1,
  completed INTEGER DEFAULT 0,
  completed_quantity INTEGER DEFAULT 0,
  fixed INTEGER DEFAULT 0,
  locked INTEGER DEFAULT 0,
  estimated_minutes INTEGER DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE SET NULL,
  FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE SET NULL,
  FOREIGN KEY(target_id) REFERENCES weekly_targets(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS revisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resource_id INTEGER,
  chapter_id INTEGER,
  due_date TEXT NOT NULL,
  interval_days INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  notes TEXT DEFAULT '',
  FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE SET NULL,
  FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  date TEXT NOT NULL,
  total_questions INTEGER DEFAULT 0,
  attempted INTEGER DEFAULT 0,
  correct INTEGER DEFAULT 0,
  score REAL DEFAULT 0,
  physics REAL DEFAULT 0,
  chemistry REAL DEFAULT 0,
  biology REAL DEFAULT 0,
  pdf_path TEXT DEFAULT '',
  analysis TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT DEFAULT '',
  chapter_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS auth_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS auth_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  FOREIGN KEY(user_id) REFERENCES auth_users(id) ON DELETE CASCADE
);
`;
db.exec(schema);
addColumnIfMissing("auth_users", "avatar_path", "TEXT");

function addColumnIfMissing(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map(x => x.name);
  if (!cols.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
addColumnIfMissing("chapters", "unit", "TEXT");
addColumnIfMissing("chapters", "sort_order", "INTEGER DEFAULT 0");
addColumnIfMissing("chapters", "syllabus_version", "TEXT");
addColumnIfMissing("resources", "teacher", "TEXT DEFAULT ''");
addColumnIfMissing("resources", "lecture_no", "INTEGER");
addColumnIfMissing("tasks", "estimated_minutes", "INTEGER DEFAULT 0");
addColumnIfMissing("weekly_targets", "week_end", "TEXT");
addColumnIfMissing("weekly_targets", "resource_id", "INTEGER");
addColumnIfMissing("revisions", "resource_id", "INTEGER");
addColumnIfMissing("revisions", "interval_days", "INTEGER DEFAULT 0");
addColumnIfMissing("revisions", "status", "TEXT DEFAULT 'pending'");
addColumnIfMissing("notes", "chapter_id", "INTEGER");
addColumnIfMissing("tests", "physics", "REAL");
addColumnIfMissing("tests", "chemistry", "REAL");
addColumnIfMissing("tests", "biology", "REAL");
addColumnIfMissing("tests", "pdf_path", "TEXT DEFAULT ''");
addColumnIfMissing("tests", "analysis", "TEXT DEFAULT ''");
addColumnIfMissing("tests", "created_at", "TEXT");
const testColumns = db.prepare("PRAGMA table_info(tests)").all().map(x=>x.name);
if (testColumns.includes("physics_score")) {
  db.prepare("UPDATE tests SET physics=COALESCE(physics,physics_score,0),chemistry=COALESCE(chemistry,chemistry_score,0),biology=COALESCE(biology,biology_score,0),created_at=COALESCE(created_at,CURRENT_TIMESTAMP)").run();
}
if (testColumns.includes("notes")) {
  db.prepare("UPDATE tests SET analysis=CASE WHEN COALESCE(analysis,'')='' THEN COALESCE(notes,'') ELSE analysis END").run();
}
if (db.prepare("PRAGMA table_info(revisions)").all().some(x=>x.name==="completed")) {
  db.prepare("UPDATE revisions SET status=CASE WHEN completed=1 THEN 'done' ELSE COALESCE(status,'pending') END WHERE status IS NULL OR status='pending'").run();
}

const seed = {
  Physics: [
    ["Physics","Basic Maths & Calculus (Mathematical Tools)"],["Physics","Vectors"],["Physics","Units and Measurements"],["Physics","Motion in a straight line"],["Physics","Motion in a plane"],["Physics","Laws of motion"],["Physics","Work, energy and power"],["Physics","Centre of mass and System of Particles"],["Physics","Rotational Motion"],["Physics","Gravitation"],["Physics","Mechanical Properties of Solids"],["Physics","Mechanical Properties of Fluids"],["Physics","Thermal Properties of matter"],["Physics","Kinetic Theory"],["Physics","Thermodynamics"],["Physics","Oscillations"],["Physics","Waves"],["Physics","Electric Charges and Fields"],["Physics","Electrostatic Potential and Capacitance"],["Physics","Current Electricity"],["Physics","Moving Charges and Magnetism"],["Physics","Magnetism and Matter"],["Physics","Electromagnetic Induction"],["Physics","Alternating Current"],["Physics","Electromagnetic Waves"],["Physics","Ray Optics and Optical Instruments"],["Physics","Wave Optics"],["Physics","Dual Nature of Radiation and Matter"],["Physics","Atoms"],["Physics","Nuclei"],["Physics","Semiconductor Electronics: Materials, Devices and Simple Circuits"]
  ],
  Chemistry: [
    ["Physical Chemistry","Some Basic Concepts of Chemistry"],["Physical Chemistry","Redox Reactions"],["Physical Chemistry","Solutions"],["Physical Chemistry","Thermodynamics & Thermochemistry"],["Physical Chemistry","Chemical Equilibrium"],["Physical Chemistry","Ionic Equilibrium"],["Physical Chemistry","Electrochemistry"],["Physical Chemistry","Chemical Kinetics"],["Physical Chemistry","Structure of Atom"],["Physical Chemistry","Practical Physical Chemistry"],
    ["Inorganic Chemistry","Classification of Elements and Periodicity in Properties"],["Inorganic Chemistry","Chemical Bonding and Molecular Structure"],["Inorganic Chemistry","Coordination Compounds"],["Inorganic Chemistry","The d and f-Block Elements"],["Inorganic Chemistry","The p-Block Elements"],["Inorganic Chemistry","Salt Analysis"],
    ["Organic Chemistry","Organic Chemistry: Some Basic principles and Techniques (IUPAC Naming)"],["Organic Chemistry","Organic Chemistry: Some Basic principles and Techniques (Isomerism)"],["Organic Chemistry","Organic Chemistry: Some Basic principles and Techniques (GOC)"],["Organic Chemistry","Hydrocarbons"],["Organic Chemistry","Haloalkanes and Haloarenes"],["Organic Chemistry","Alcohols, Ethers and Phenols"],["Organic Chemistry","Aldehydes, Ketones and Carboxylic Acids"],["Organic Chemistry","Amines"],["Organic Chemistry","Biomolecules"],["Organic Chemistry","Purification and Qualitative and quantitative analysis"]
  ],
  Biology: [
    ["Botany","Cell: The Unit of Life"],["Botany","Cell Cycle and Cell Division"],["Botany","The Living World"],["Botany","Biological Classification"],["Botany","Plant Kingdom"],["Botany","Morphology of Flowering Plants"],["Botany","Anatomy of Flowering Plants"],["Botany","Respiration in Plants"],["Botany","Photosynthesis in Higher Plants"],["Botany","Plant Growth and Development"],["Botany","Sexual Reproduction in Flowering Plants"],["Botany","Molecular Basis of Inheritance"],["Botany","Principles of Inheritance and Variation"],["Botany","Microbes in Human Welfare"],["Botany","Organisms and Populations"],["Botany","Ecosystem"],["Botany","Biodiversity and Conservation"],
    ["Zoology","Structural Organization in Animals"],["Zoology","Breathing and Exchange of Gases"],["Zoology","Body Fluids and Circulation"],["Zoology","Excretory Products and their Elimination"],["Zoology","Locomotion and Movement"],["Zoology","Neural Control and Coordination"],["Zoology","Chemical Coordination and Integration"],["Zoology","Animal Kingdom"],["Zoology","Biomolecules"],["Zoology","Human Reproduction"],["Zoology","Reproductive Health"],["Zoology","Human Health and Disease"],["Zoology","Biotechnology: Principles and Processes"],["Zoology","Biotechnology and its Applications"],["Zoology","Evolution"]
  ]
};

// Keep the database usable while replacing the old syllabus list.
// Existing tasks/resources are preserved; only old unused chapter rows are hidden.
addColumnIfMissing("chapters", "active", "INTEGER DEFAULT 1");

// Ensure the three NEET subjects exist and build their database IDs.
const ensureSubject = db.prepare("INSERT OR IGNORE INTO subjects(name) VALUES(?)");
for (const subject of Object.keys(seed)) {
  ensureSubject.run(subject);
}

const subjectId = Object.fromEntries(
  db.prepare("SELECT id, name FROM subjects").all().map(row => [row.name, row.id])
);

// Old databases used these names. Renaming in place keeps the chapter id, so
// tasks, resources, revisions and notes stay attached.
const CHAPTER_RENAMES = [
  ["Chemistry", "Physical Chemistry", "Some Basic Concept of Chemistry", "Some Basic Concepts of Chemistry"],
  ["Chemistry", "Physical Chemistry", "Redox Reaction", "Redox Reactions"],
  ["Chemistry", "Inorganic Chemistry", "Coordination Compound", "Coordination Compounds"],
  ["Chemistry", "Organic Chemistry", "Organic Chemistry: Some Basic principles and Techniques", "Organic Chemistry: Some Basic principles and Techniques (IUPAC Naming)"],
  ["Chemistry", "Organic Chemistry", "Hydrocarbon", "Hydrocarbons"],
  ["Biology", "Botany", "Cell - The Unit of Life", "Cell: The Unit of Life"],
  ["Biology", "Botany", "Sexual Reproduction in Flowering Plant", "Sexual Reproduction in Flowering Plants"],
  ["Biology", "Botany", "Principle of Inheritance and Variation", "Principles of Inheritance and Variation"],
  ["Biology", "Botany", "Organisms and Population", "Organisms and Populations"],
  ["Biology", "Zoology", "Excretory Products & their Elimination", "Excretory Products and their Elimination"],
  ["Biology", "Zoology", "Locomotion & Movement", "Locomotion and Movement"],
  ["Biology", "Zoology", "Neural Control & Coordination", "Neural Control and Coordination"],
  ["Biology", "Zoology", "Chemical Coordination & Integration", "Chemical Coordination and Integration"],
  ["Biology", "Zoology", "Human Health and Diseases", "Human Health and Disease"],
  ["Biology", "Zoology", "Biotechnology: Principles & Processes", "Biotechnology: Principles and Processes"]
];

const findChapterRow = db.prepare("SELECT id,active FROM chapters WHERE subject_id=? AND unit=? AND name=? ORDER BY active DESC,id LIMIT 1");
const renameChapter = db.prepare("UPDATE chapters SET name=? WHERE id=?");
function mergeChapter(sourceId, targetId) {
  for (const table of ["tasks", "resources", "revisions", "notes", "weekly_targets"]) {
    db.prepare(`UPDATE ${table} SET chapter_id=? WHERE chapter_id=?`).run(targetId, sourceId);
  }
  db.prepare("UPDATE chapters SET active=0 WHERE id=?").run(sourceId);
}
for (const [subject, unit, from, to] of CHAPTER_RENAMES) {
  const sid = subjectId[subject];
  if (!sid) continue;
  const source = findChapterRow.get(sid, unit, from);
  if (!source) continue;
  const target = findChapterRow.get(sid, unit, to);
  if (target && target.id !== source.id) mergeChapter(source.id, target.id);
  else renameChapter.run(to, source.id);
}

const findChapter = db.prepare("SELECT id FROM chapters WHERE subject_id=? AND unit=? AND name=? ORDER BY active DESC,id LIMIT 1");
const insertChapter = db.prepare("INSERT INTO chapters(subject_id,unit,name,sort_order,syllabus_version,active) VALUES(?,?,?,?,?,1)");
const updateChapter = db.prepare("UPDATE chapters SET unit=?,name=?,sort_order=?,syllabus_version=?,active=1 WHERE id=?");
const deactivateChapter = db.prepare("UPDATE chapters SET active=0 WHERE subject_id=? AND id=?");

const migrateChapters = db.transaction(() => {
  for (const subject of Object.keys(seed)) {
    const sid = subjectId[subject];
    const desiredIds = new Set();
    seed[subject].forEach(([unit,name], index) => {
      let row = findChapter.get(sid, unit, name);
      if (!row) {
        const result = insertChapter.run(sid, unit, name, index + 1, "NEET-2026");
        row = {id: result.lastInsertRowid};
      } else {
        updateChapter.run(unit, name, index + 1, "NEET-2026", row.id);
      }
      desiredIds.add(Number(row.id));
    });

    const existing = db.prepare("SELECT id FROM chapters WHERE subject_id=?").all(sid);
    for (const row of existing) {
      if (!desiredIds.has(Number(row.id))) deactivateChapter.run(sid, row.id);
    }
  }
});

migrateChapters();
function istParts(){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
  return Object.fromEntries(parts.filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));
}
function today(){ const p=istParts(); return `${p.year}-${p.month}-${p.day}`; }
function istNow(){ const p=istParts(); return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}:${p.second}`,timezone:"Asia/Kolkata"}; }
function dateAddISO(base,days){ const d=new Date(base+"T00:00:00Z"); d.setUTCDate(d.getUTCDate()+days); return d.toISOString().slice(0,10); }
function sendError(res, err) { console.error(err); res.status(500).json({error:"Something went wrong"}); }
function q(sql, params=[]) { return db.prepare(sql).all(...params); }
function one(sql, params=[]) { return db.prepare(sql).get(...params); }
function cleanUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch { return null; }
}
function validDate(value) {
  const raw = String(value || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const date = new Date(raw + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === raw;
}

function hashPassword(password, saltHex){
  const salt=saltHex?Buffer.from(saltHex,"hex"):crypto.randomBytes(16);
  const hash=crypto.scryptSync(password,salt,64);
  return {salt:salt.toString("hex"),hash:hash.toString("hex")};
}
function verifyPassword(password,user){
  const hash=crypto.scryptSync(password,Buffer.from(user.password_salt,"hex"),64);
  const expected=Buffer.from(user.password_hash,"hex");
  return expected.length===hash.length&&crypto.timingSafeEqual(expected,hash);
}
function sessionHash(token){ return crypto.createHash("sha256").update(token).digest("hex"); }
function cookieSecure(req){
  if(process.env.COOKIE_SECURE==="true")return true;
  if(process.env.COOKIE_SECURE==="false")return false;
  return req.secure || req.get("x-forwarded-proto")==="https";
}
function cookieFlags(req){ return ["Path=/","HttpOnly","SameSite=Lax",cookieSecure(req)?"Secure":""].filter(Boolean).join("; "); }
function setSessionCookie(req,res,token){ res.setHeader("Set-Cookie",`${COOKIE_NAME}=${token}; ${cookieFlags(req)}; Max-Age=${60*60*24*30}`); }
function clearSessionCookie(req,res){
  res.setHeader("Set-Cookie",[
    `${COOKIE_NAME}=; ${cookieFlags(req)}; Max-Age=0`,
    `${LEGACY_COOKIE_NAME}=; ${cookieFlags(req)}; Max-Age=0`
  ]);
}
function sessionToken(req){
  const cookies=(req.headers.cookie||"").split(";").map(x=>x.trim());
  for(const name of [COOKIE_NAME,LEGACY_COOKIE_NAME]){
    const raw=cookies.find(x=>x.startsWith(name+"="));
    if(raw)return raw.slice(name.length+1);
  }
  return "";
}
function currentUser(req){
  const token=sessionToken(req);
  if(!token)return null;
  const row=one(`SELECT u.id,u.username,u.display_name,u.avatar_path,s.id session_id,s.expires_at FROM auth_sessions s JOIN auth_users u ON u.id=s.user_id WHERE s.token_hash=?`,[sessionHash(token)]);
  if(!row)return null;
  if(new Date(row.expires_at)<=new Date()){db.prepare("DELETE FROM auth_sessions WHERE id=?").run(row.session_id);return null;}
  return row;
}

app.get("/api/auth/status",(_,res)=>res.json({setup:!!one("SELECT id FROM auth_users LIMIT 1")}));

// In-memory login throttling (per IP) to slow down brute-force attempts.
const LOGIN_MAX_ATTEMPTS = 10;
const LOGIN_LOCK_MS = 15 * 60 * 1000;
const loginAttempts = new Map(); // ip -> { count, lockedUntil }
function loginBlocked(ip) {
  const rec = loginAttempts.get(ip);
  if (!rec) return false;
  if (rec.lockedUntil > Date.now()) return true;
  loginAttempts.delete(ip);
  return false;
}
function recordLoginFailure(ip) {
  const rec = loginAttempts.get(ip) || { count: 0, lockedUntil: 0 };
  rec.count += 1;
  if (rec.count >= LOGIN_MAX_ATTEMPTS) {
    rec.lockedUntil = Date.now() + LOGIN_LOCK_MS;
    rec.count = 0;
  }
  loginAttempts.set(ip, rec);
}

const DUMMY_SALT=crypto.randomBytes(16);
app.post("/api/auth/login",(req,res)=>{
  if (loginBlocked(req.ip)) return res.status(429).json({error:"Too many attempts. Try again later."});
  const username=String(req.body?.username||"").trim().slice(0,64);
  const password=String(req.body?.password||"").slice(0,256);
  const user=one("SELECT * FROM auth_users WHERE username=?",[username]);
  if(!user){crypto.scryptSync(password,DUMMY_SALT,64);recordLoginFailure(req.ip);return res.status(401).json({error:"Incorrect username or password"});}
  if(!verifyPassword(password,user)){recordLoginFailure(req.ip);return res.status(401).json({error:"Incorrect username or password"});}
  const token=crypto.randomBytes(32).toString("hex");
  const expires=new Date(Date.now()+30*24*60*60*1000).toISOString();
  db.prepare("INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").run(sessionHash(token),user.id,expires);
  setSessionCookie(req,res,token);
  res.json({user:userWithAvatar(user)});
});
app.get("/api/auth/me",(req,res)=>{const u=currentUser(req);if(!u)return res.status(401).json({error:"Login required"});const sessions=one("SELECT COUNT(*) AS count FROM auth_sessions WHERE user_id=?",[u.id]);res.json({...userWithAvatar(u),session_count:sessions.count});});

const PROFILE_DIR = path.join(UPLOAD_DIR, "profile");
fs.mkdirSync(PROFILE_DIR, {recursive:true});

function userWithAvatar(u){
  return {
    username:u.username,
    display_name:u.display_name,
    avatar_path:u.avatar_path || null
  };
}

app.get("/api/auth/avatar",(req,res)=>{
  const u=currentUser(req);
  if(!u || !u.avatar_path)return res.status(404).end();
  const file=path.join(PROFILE_DIR, path.basename(u.avatar_path));
  if(!fs.existsSync(file))return res.status(404).end();
  res.sendFile(file);
});

app.post("/api/auth/avatar",express.json({limit:"6mb"}),(req,res)=>{
  const u=currentUser(req);
  if(!u)return res.status(401).json({error:"Login required"});

  const data=String(req.body?.data||"");
  const match=data.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if(!match)return res.status(400).json({error:"Please upload a JPG, PNG or WebP image."});

  const mime=match[1];
  const buffer=Buffer.from(match[2],"base64");
  if(buffer.length>5*1024*1024)return res.status(400).json({error:"Profile photo must be 5 MB or smaller."});

  const ext={ "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp" }[mime];
  const filename=`user-${u.id}.${ext}`;
  const file=path.join(PROFILE_DIR,filename);

  for(const old of ["jpg","png","webp"]){
    const oldFile=path.join(PROFILE_DIR,`user-${u.id}.${old}`);
    if(oldFile!==file && fs.existsSync(oldFile))fs.unlinkSync(oldFile);
  }

  fs.writeFileSync(file,buffer);
  db.prepare("UPDATE auth_users SET avatar_path=? WHERE id=?").run(filename,u.id);
  res.json({ok:true,user:userWithAvatar({...u,avatar_path:filename})});
});

app.delete("/api/auth/avatar",(req,res)=>{
  const u=currentUser(req);
  if(!u)return res.status(401).json({error:"Login required"});

  for(const ext of ["jpg","png","webp"]){
    const file=path.join(PROFILE_DIR,`user-${u.id}.${ext}`);
    if(fs.existsSync(file))fs.unlinkSync(file);
  }

  db.prepare("UPDATE auth_users SET avatar_path=NULL WHERE id=?").run(u.id);
  res.json({ok:true,user:userWithAvatar({...u,avatar_path:null})});
});

app.post("/api/auth/profile",(req,res)=>{
  const u=currentUser(req);if(!u)return res.status(401).json({error:"Login required"});
  const displayName=String(req.body?.display_name||"").trim().slice(0,80);
  if(!displayName)return res.status(400).json({error:"Profile name cannot be empty"});
  db.prepare("UPDATE auth_users SET display_name=? WHERE id=?").run(displayName,u.id);
  res.json({ok:true,user:userWithAvatar({...u,display_name:displayName})});
});
app.post("/api/auth/change-password",(req,res)=>{
  const u=currentUser(req);if(!u)return res.status(401).json({error:"Login required"});
  const current=String(req.body?.current_password||"").slice(0,256);
  const next=String(req.body?.new_password||"").slice(0,256);
  if(next.length<6)return res.status(400).json({error:"New password must be at least 6 characters"});
  const user=one("SELECT * FROM auth_users WHERE id=?",[u.id]);
  if(!verifyPassword(current,user))return res.status(400).json({error:"Current password is incorrect"});
  const {salt,hash}=hashPassword(next);
  db.prepare("UPDATE auth_users SET password_salt=?,password_hash=? WHERE id=?").run(salt,hash,u.id);
  db.prepare("DELETE FROM auth_sessions WHERE user_id=? AND id<>?").run(u.id,u.session_id);
  res.json({ok:true,message:"Password changed. Other devices have been signed out."});
});
app.post("/api/auth/logout-other",(req,res)=>{
  const u=currentUser(req);if(!u)return res.status(401).json({error:"Login required"});
  db.prepare("DELETE FROM auth_sessions WHERE user_id=? AND id<>?").run(u.id,u.session_id);
  res.json({ok:true});
});
app.get("/api/auth/sessions",(req,res)=>{
  const u=currentUser(req);if(!u)return res.status(401).json({error:"Login required"});
  const rows=q("SELECT id,created_at,expires_at FROM auth_sessions WHERE user_id=? ORDER BY created_at DESC",[u.id]);
  res.json({sessions:rows.map(x=>({id:x.id,created_at:x.created_at,expires_at:x.expires_at,current:x.id===u.session_id}))});
});
app.post("/api/auth/logout",(req,res)=>{
  const token=sessionToken(req);
  if(token)db.prepare("DELETE FROM auth_sessions WHERE token_hash=?").run(sessionHash(token));
  clearSessionCookie(req,res);res.json({ok:true});
});


// NEET Study Organizer resource metadata migration. Idempotent.
try {
  const cols = q("PRAGMA table_info(resources)");
  if (!cols.some(c=>c.name==="provider")) db.exec("ALTER TABLE resources ADD COLUMN provider TEXT DEFAULT 'Other'");
  if (!cols.some(c=>c.name==="resource_kind")) db.exec("ALTER TABLE resources ADD COLUMN resource_kind TEXT DEFAULT 'Other'");
  if (!cols.some(c=>c.name==="sort_order")) db.exec("ALTER TABLE resources ADD COLUMN sort_order INTEGER DEFAULT 0");
  if (!cols.some(c=>c.name==="external_id")) db.exec("ALTER TABLE resources ADD COLUMN external_id TEXT DEFAULT ''");

  db.prepare(`UPDATE resources SET provider=CASE
    WHEN lower(COALESCE(source,'')) IN ('youtube','goodnotes','nextcloud','google drive') THEN upper(COALESCE(source,''))
    WHEN COALESCE(provider,'')='' THEN 'Other' ELSE provider END`).run();
  db.prepare(`UPDATE resources SET resource_kind=CASE
    WHEN lower(COALESCE(type,'')) LIKE '%lecture%' THEN 'Lecture'
    WHEN lower(COALESCE(type,''))='dpp' THEN 'DPP'
    WHEN lower(COALESCE(type,'')) LIKE '%pdf%' THEN 'PDF'
    WHEN lower(COALESCE(type,''))='notes' THEN 'Notes'
    WHEN lower(COALESCE(type,''))='pyq' THEN 'PYQ'
    WHEN COALESCE(resource_kind,'')='' THEN 'Other'
    ELSE resource_kind END`).run();
} catch(e) { console.error('Study Organizer migration warning:',e.message); }

app.use("/api",(req,res,next)=>{
  if(req.path.startsWith("/auth/")||req.path==="/health"||req.path==="/time")return next();
  if(!currentUser(req))return res.status(401).json({error:"Login required"});
  next();
});

// Uploaded files are private study material — never serve them to
// unauthenticated visitors.
app.use("/uploads",(req,res,next)=>{
  if(!currentUser(req))return res.status(401).json({error:"Login required"});
  next();
}, express.static(UPLOAD_DIR));

app.get("/api/health", (_,res)=>res.json({ok:true,app:"NEET Planner",...istNow()}));
app.get("/api/time", (_,res)=>res.json(istNow()));

app.get("/api/subjects", (_,res)=>res.json(q("SELECT * FROM subjects ORDER BY CASE name WHEN 'Physics' THEN 1 WHEN 'Chemistry' THEN 2 ELSE 3 END")));

app.get("/api/chapters", (req,res)=>{
  const params=[];
  let sql=`SELECT c.*, s.name subject FROM chapters c JOIN subjects s ON s.id=c.subject_id WHERE c.active=1`;
  if(req.query.subject){sql+=" AND s.name=?";params.push(req.query.subject)}
  sql+=" ORDER BY s.id,c.sort_order,c.id";
  res.json(q(sql,params));
});

app.get("/api/weeks", (_,res)=>res.json(q("SELECT * FROM study_weeks ORDER BY start_date DESC")));
app.post("/api/weeks",(req,res)=>{
  try {
    const {start_date,end_date,title="Study Week"}=req.body;
    if(!validDate(start_date)||!validDate(end_date)) return res.status(400).json({error:"Choose both dates"});
    if(end_date<start_date) return res.status(400).json({error:"End date must be after start date"});
    const r=db.prepare("INSERT INTO study_weeks(start_date,end_date,title) VALUES(?,?,?)").run(start_date,end_date,title);
    res.json(one("SELECT * FROM study_weeks WHERE id=?",[r.lastInsertRowid]));
  } catch(e){sendError(res,e)}
});
app.patch("/api/weeks/:id",(req,res)=>{
  try {
    const old=one("SELECT * FROM study_weeks WHERE id=?",[req.params.id]);
    if(!old)return res.status(404).json({error:"Week not found"});
    const start=req.body.start_date??old.start_date,end=req.body.end_date??old.end_date,title=req.body.title??old.title;
    if(!validDate(start)||!validDate(end))return res.status(400).json({error:"Choose valid dates"});
    if(end<start) return res.status(400).json({error:"End date must be after start date"});
    db.prepare("UPDATE study_weeks SET start_date=?,end_date=?,title=? WHERE id=?").run(start,end,title,req.params.id);
    res.json(one("SELECT * FROM study_weeks WHERE id=?",[req.params.id]));
  }catch(e){sendError(res,e)}
});
app.delete("/api/weeks/:id",(req,res)=>{
  db.prepare("DELETE FROM study_weeks WHERE id=?").run(req.params.id);
  res.json({ok:true});
});

app.get("/api/dashboard",(req,res)=>{
  try{
    const date=req.query.date||today();
    const tasks=q(`SELECT t.*,c.name chapter,r.title resource_title,r.type resource_type,r.url resource_url,r.path resource_path
      FROM tasks t LEFT JOIN chapters c ON c.id=t.chapter_id LEFT JOIN resources r ON r.id=t.resource_id
      WHERE t.date=? ORDER BY t.completed,t.fixed DESC,t.id`,[date]);
    const revisions=q(`SELECT rv.*,c.name chapter,r.title resource_title,r.type resource_type
      FROM revisions rv LEFT JOIN chapters c ON c.id=rv.chapter_id LEFT JOIN resources r ON r.id=rv.resource_id
      WHERE rv.due_date<=? AND rv.status!='done' ORDER BY rv.due_date`,[date]);
    const total=tasks.reduce((a,t)=>a+(t.quantity||1),0), done=tasks.reduce((a,t)=>a+(t.completed_quantity||0),0);
    const reminderEnd=dateAddISO(date,7);
    const upcomingRevisions=q(`SELECT rv.*,c.name chapter,r.title resource_title FROM revisions rv LEFT JOIN chapters c ON c.id=rv.chapter_id LEFT JOIN resources r ON r.id=rv.resource_id WHERE rv.due_date>? AND rv.due_date<=? AND rv.status!='done' ORDER BY rv.due_date`,[date,reminderEnd]);
    const upcomingTasks=q(`SELECT t.*,c.name chapter FROM tasks t LEFT JOIN chapters c ON c.id=t.chapter_id WHERE t.date>? AND t.date<=? AND t.completed=0 ORDER BY t.date,t.id LIMIT 12`,[date,reminderEnd]);
    const upcomingTests=q(`SELECT id,name,date,score FROM tests WHERE date>? AND date<=? ORDER BY date LIMIT 8`,[date,reminderEnd]);
    res.json({date,tasks,revisions,completed:done,total,percent:total?Math.round(done/total*100):0,reminders:{revisions:upcomingRevisions,tasks:upcomingTasks,tests:upcomingTests}});
  }catch(e){sendError(res,e)}
});

app.get("/api/week",(req,res)=>{
  try{
    const start=req.query.start,end=req.query.end||start;
    const tasks=q(`SELECT t.*,c.name chapter,r.title resource_title,r.type resource_type
      FROM tasks t LEFT JOIN chapters c ON c.id=t.chapter_id LEFT JOIN resources r ON r.id=t.resource_id
      WHERE t.date BETWEEN ? AND ? ORDER BY t.date,t.completed,t.id`,[start,end]);
    const targets=q(`SELECT wt.*,c.name chapter,r.title resource_title,r.type resource_type
      FROM weekly_targets wt LEFT JOIN chapters c ON c.id=wt.chapter_id LEFT JOIN resources r ON r.id=wt.resource_id
      WHERE wt.week_start=?`,[start]);
    res.json({start,end,tasks,targets});
  }catch(e){sendError(res,e)}
});

app.post("/api/tasks",(req,res)=>{
  try{
    const b=req.body;
    if(!validDate(b.date)||!b.subject||!b.title) return res.status(400).json({error:"Date, subject and title are required"});
    const r=db.prepare(`INSERT INTO tasks(date,title,subject,chapter_id,resource_id,target_id,task_type,quantity,completed,completed_quantity,fixed,locked,estimated_minutes,notes)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      b.date,b.title,b.subject,b.chapter_id||null,b.resource_id||null,b.target_id||null,b.task_type||"Study",
      Number(b.quantity)||1, b.completed?1:0, b.completed?Number(b.quantity)||1:0, b.fixed?1:0,b.locked?1:0,
      Number(b.estimated_minutes)||0,b.notes||"");
    res.json(one("SELECT * FROM tasks WHERE id=?",[r.lastInsertRowid]));
  }catch(e){sendError(res,e)}
});

app.patch("/api/tasks/:id",(req,res)=>{
  try{
    const old=one("SELECT * FROM tasks WHERE id=?",[req.params.id]);
    if(!old)return res.status(404).json({error:"Task not found"});
    const completed=req.body.completed===undefined?old.completed:(req.body.completed?1:0);
    const cq=req.body.completed_quantity===undefined?(completed?old.quantity:0):Number(req.body.completed_quantity)||0;
    if(req.body.date!==undefined&&!validDate(req.body.date))return res.status(400).json({error:"Choose a valid date"});
    const vals={
      date:req.body.date??old.date,title:req.body.title??old.title,chapter_id:req.body.chapter_id??old.chapter_id,
      resource_id:req.body.resource_id??old.resource_id,task_type:req.body.task_type??old.task_type,
      quantity:req.body.quantity??old.quantity,completed,completed_quantity:cq,fixed:req.body.fixed===undefined?old.fixed:(req.body.fixed?1:0),
      locked:req.body.locked===undefined?old.locked:(req.body.locked?1:0),estimated_minutes:req.body.estimated_minutes??old.estimated_minutes,notes:req.body.notes??old.notes
    };
    db.prepare(`UPDATE tasks SET date=?,title=?,chapter_id=?,resource_id=?,task_type=?,quantity=?,completed=?,completed_quantity=?,fixed=?,locked=?,estimated_minutes=?,notes=? WHERE id=?`)
      .run(vals.date,vals.title,vals.chapter_id,vals.resource_id,vals.task_type,vals.quantity,vals.completed,vals.completed_quantity,vals.fixed,vals.locked,vals.estimated_minutes,vals.notes,req.params.id);
    res.json(one("SELECT * FROM tasks WHERE id=?",[req.params.id]));
  }catch(e){sendError(res,e)}
});
app.delete("/api/tasks/:id",(req,res)=>{
  const r=db.prepare("DELETE FROM tasks WHERE id=?").run(req.params.id);
  if(!r.changes)return res.status(404).json({error:"Task not found"});
  res.json({ok:true});
});

const storage=multer.diskStorage({
  destination:(_,__,cb)=>cb(null,UPLOAD_DIR),
  filename:(_,file,cb)=>{
    const safe=Date.now()+"-"+file.originalname.replace(/[^a-zA-Z0-9._-]/g,"_");
    cb(null,safe);
  }
});
// Only file types that are safe to serve from the app origin. HTML/SVG and
// other executable content could carry a stored-XSS payload.
const UPLOAD_EXT = /\.(pdf|jpe?g|png|webp|mp4|webm|mp3|m4a|zip|docx?|pptx?|xlsx?|txt)$/i;
const upload=multer({storage,limits:{fileSize:100*1024*1024},fileFilter:(req,file,cb)=>UPLOAD_EXT.test(file.originalname)?cb(null,true):cb(new Error("Unsupported file type"))});

app.get("/api/resources",(req,res)=>{
  const params=[]; let sql=`SELECT r.*,c.name chapter,s.name subject FROM resources r JOIN chapters c ON c.id=r.chapter_id JOIN subjects s ON s.id=c.subject_id`;
  if(req.query.chapter_id){sql+=" WHERE r.chapter_id=?";params.push(req.query.chapter_id)}
  sql+=" ORDER BY COALESCE(r.sort_order,0),COALESCE(r.provider,'Other'),COALESCE(r.lecture_no,999999),r.created_at DESC,r.id DESC";res.json(q(sql,params));
});
app.post("/api/resources",upload.single("file"),(req,res)=>{
  try{
    const b=req.body;
    if(!b.chapter_id||!b.title) return res.status(400).json({error:"Chapter and title are required"});
    const url=cleanUrl(b.url);
    if(url===null)return res.status(400).json({error:"Link must start with http:// or https://"});
    const file=req.file?"/uploads/"+req.file.filename:"";
    const r=db.prepare(`INSERT INTO resources(chapter_id,title,type,source,url,path,duration,teacher,lecture_no,notes,provider,resource_kind,sort_order,external_id)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      b.chapter_id,b.title,b.type||b.resource_kind||"Other",b.source||b.provider||"",url,file,
      Number(b.duration)||0,b.teacher||"",b.lecture_no?Number(b.lecture_no):null,b.notes||"",
      b.provider||"Other",b.resource_kind||b.type||"Other",Number(b.sort_order)||0,b.external_id||"");
    res.json(one("SELECT * FROM resources WHERE id=?",[r.lastInsertRowid]));
  }catch(e){sendError(res,e)}
});
app.patch("/api/resources/:id",(req,res)=>{
  try{
    const old=one("SELECT * FROM resources WHERE id=?",[req.params.id]);
    if(!old)return res.status(404).json({error:"Resource not found"});
    const b={...old,...req.body};
    const url=cleanUrl(b.url);
    if(url===null)return res.status(400).json({error:"Link must start with http:// or https://"});
    db.prepare(`UPDATE resources SET chapter_id=?,title=?,type=?,source=?,url=?,duration=?,teacher=?,lecture_no=?,notes=?,provider=?,resource_kind=?,sort_order=?,external_id=? WHERE id=?`)
      .run(b.chapter_id,b.title,b.type||b.resource_kind||"Other",b.source||b.provider||"",url,Number(b.duration)||0,b.teacher||"",b.lecture_no?Number(b.lecture_no):null,b.notes||"",b.provider||"Other",b.resource_kind||b.type||"Other",Number(b.sort_order)||0,b.external_id||"",req.params.id);
    res.json(one("SELECT * FROM resources WHERE id=?",[req.params.id]));
  }catch(e){sendError(res,e)}
});
app.delete("/api/resources/:id",(req,res)=>{
  try{
    const r=one("SELECT path FROM resources WHERE id=?",[req.params.id]);
    if(r?.path?.startsWith("/uploads/")) fs.unlink(path.join(UPLOAD_DIR,path.basename(r.path)),()=>{});
    db.prepare("DELETE FROM resources WHERE id=?").run(req.params.id);res.json({ok:true});
  }catch(e){sendError(res,e)}
});

app.post("/api/weekly-targets",(req,res)=>{
  try{
    const b=req.body;
    if(!validDate(b.week_start)||!validDate(b.week_end)||!b.subject||!b.chapter_id) return res.status(400).json({error:"Week, subject and chapter are required"});
    if(b.week_end<b.week_start) return res.status(400).json({error:"End date must be after start date"});
    const amount=Math.max(1,Number(b.target_amount)||1);
    const dates=Array.isArray(b.dates)?b.dates.filter(Boolean):[];
    if(!dates.length) return res.status(400).json({error:"Choose at least one day"});
    if(dates.length>366||!dates.every(validDate)) return res.status(400).json({error:"Choose valid days"});
    const r=db.prepare(`INSERT INTO weekly_targets(week_start,week_end,title,subject,chapter_id,resource_id,target_amount,unit,fixed,max_per_day,min_per_day,notes)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      b.week_start,b.week_end,b.title||`${b.task_type||"Study"} — ${b.chapter_name||"Chapter"}`,b.subject,b.chapter_id,b.resource_id||null,
      amount,b.unit||b.task_type||"task",b.fixed?1:0,Number(b.max_per_day)||0,Number(b.min_per_day)||0,b.notes||"");
    const targetId=r.lastInsertRowid;
    const base=Math.floor(amount/dates.length), rem=amount%dates.length;
    const ins=db.prepare(`INSERT INTO tasks(date,title,subject,chapter_id,resource_id,target_id,task_type,quantity,fixed,locked,estimated_minutes,notes)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`);
    const tx=db.transaction(()=>{
      dates.forEach((d,i)=>{
        const qty=base+(i<rem?1:0);
        if(qty>0) ins.run(d,b.title||`${b.task_type||"Study"} — ${b.chapter_name||"Chapter"}`,b.subject,b.chapter_id,b.resource_id||null,targetId,b.task_type||"Study",qty,b.fixed?1:0,0,Number(b.estimated_minutes)||0,b.notes||"");
      });
    }); tx();
    res.json({target:one("SELECT * FROM weekly_targets WHERE id=?",[targetId]),tasks:q("SELECT * FROM tasks WHERE target_id=?",[targetId])});
  }catch(e){sendError(res,e)}
});
app.delete("/api/weekly-targets/:id",(req,res)=>{
  db.prepare("DELETE FROM tasks WHERE target_id=?").run(req.params.id);
  db.prepare("DELETE FROM weekly_targets WHERE id=?").run(req.params.id);
  res.json({ok:true});
});

app.post("/api/rebalance",(req,res)=>{
  try{
    const {start,end}=req.body;
    if(!validDate(start)||!validDate(end)||end<start) return res.status(400).json({error:"Week dates required"});
    const dates=[];for(let d=start;d<=end;d=dateAddISO(d,1)) dates.push(d);
    const pending=q(`SELECT * FROM tasks WHERE date BETWEEN ? AND ? AND completed=0 AND locked=0 AND fixed=0 ORDER BY id`,[start,end]);
    const todayDate=today();
    const usable=dates.filter(d=>d>=todayDate);
    if(!usable.length) return res.json({moved:0,tasks:[]});
    const byDay=Object.fromEntries(usable.map(d=>[d,0]));
    let moved=0;
    pending.forEach(t=>{
      if(byDay[t.date]!==undefined){byDay[t.date]++;return}
      const dest=usable.reduce((a,b)=>byDay[a]<=byDay[b]?a:b);
      db.prepare("UPDATE tasks SET date=? WHERE id=?").run(dest,t.id);byDay[dest]++;moved++;
    });
    res.json({moved,tasks:q("SELECT * FROM tasks WHERE date BETWEEN ? AND ? ORDER BY date,id",[start,end])});
  }catch(e){sendError(res,e)}
});

app.get("/api/revisions",(req,res)=>res.json(q(`SELECT rv.*,c.name chapter,r.title resource_title FROM revisions rv LEFT JOIN chapters c ON c.id=rv.chapter_id LEFT JOIN resources r ON r.id=rv.resource_id ORDER BY rv.due_date`)));
app.post("/api/revisions",(req,res)=>{
  const b=req.body;
  if(!validDate(b.due_date))return res.status(400).json({error:"Choose a valid due date"});
  const r=db.prepare("INSERT INTO revisions(resource_id,chapter_id,due_date,interval_days,status,notes) VALUES(?,?,?,?,?,?)").run(b.resource_id||null,b.chapter_id||null,b.due_date,Number(b.interval_days)||0,"pending",b.notes||"");res.json(one("SELECT * FROM revisions WHERE id=?",[r.lastInsertRowid]));
});
app.patch("/api/revisions/:id",(req,res)=>{
  const old=one("SELECT * FROM revisions WHERE id=?",[req.params.id]);
  if(!old)return res.status(404).json({error:"Revision not found"});
  const due=req.body.due_date??old.due_date;
  if(!validDate(due))return res.status(400).json({error:"Choose a valid due date"});
  const status=req.body.status??old.status;
  if(!["pending","done","skipped"].includes(status))return res.status(400).json({error:"Invalid status"});
  db.prepare("UPDATE revisions SET due_date=?,status=?,notes=? WHERE id=?").run(due,status,req.body.notes??old.notes,req.params.id);
  res.json(one("SELECT * FROM revisions WHERE id=?",[req.params.id]));
});

app.get("/api/tests",(req,res)=>res.json(q("SELECT * FROM tests ORDER BY date DESC,id DESC")));
app.post("/api/tests",upload.single("file"),(req,res)=>{
  const b=req.body;
  if(!b.name||!validDate(b.date))return res.status(400).json({error:"Test name and date are required"});
  const p=req.file?"/uploads/"+req.file.filename:"";
  const r=db.prepare(`INSERT INTO tests(name,date,total_questions,attempted,correct,score,physics,chemistry,biology,pdf_path,analysis)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(b.name,b.date,Number(b.total_questions)||0,Number(b.attempted)||0,Number(b.correct)||0,Number(b.score)||0,Number(b.physics)||0,Number(b.chemistry)||0,Number(b.biology)||0,p,b.analysis||"");
  res.json(one("SELECT * FROM tests WHERE id=?",[r.lastInsertRowid]));
});

app.get("/api/progress",(req,res)=>{
  const subject=q(`SELECT subject,COUNT(*) tasks,SUM(completed) completed,SUM(quantity) quantity,SUM(completed_quantity) done FROM tasks GROUP BY subject`);
  const chapter=q(`SELECT c.id,c.name,s.name subject,
    (SELECT COUNT(*) FROM tasks t WHERE t.chapter_id=c.id) tasks,
    (SELECT COALESCE(SUM(t.quantity),0) FROM tasks t WHERE t.chapter_id=c.id) quantity,
    (SELECT COALESCE(SUM(t.completed_quantity),0) FROM tasks t WHERE t.chapter_id=c.id) done,
    (SELECT COUNT(*) FROM resources r WHERE r.chapter_id=c.id) resources
    FROM chapters c JOIN subjects s ON s.id=c.subject_id WHERE c.active=1 ORDER BY s.id,c.sort_order`);
  const tests=q("SELECT COUNT(*) count,COALESCE(AVG(score),0) avg FROM tests")[0];
  const activeRows=q(`SELECT date,SUM(completed_quantity) done FROM tasks WHERE completed_quantity>0 GROUP BY date ORDER BY date`);
  const active=new Set(activeRows.map(x=>x.date));
  const todayDate=today(); let current=0,cursor=todayDate;
  if(!active.has(cursor)) cursor=dateAddISO(cursor,-1);
  while(active.has(cursor)){current++;cursor=dateAddISO(cursor,-1);}
  let best=0,run=0,prev=null;
  for(const row of activeRows){if(prev&&dateAddISO(prev,1)===row.date)run++;else run=1;best=Math.max(best,run);prev=row.date;}
  const days=[]; for(let i=29;i>=0;i--){const d=dateAddISO(todayDate,-i);const r=activeRows.find(x=>x.date===d);days.push({date:d,done:r?.done||0,active:!!r});}
  res.json({subject,chapter,tests,streak:{current,best,last7:days.slice(-7).reduce((a,x)=>a+x.done,0),last30:days.reduce((a,x)=>a+x.done,0),days}});
});

app.get("/api/notes",(req,res)=>res.json(q("SELECT n.*,c.name chapter FROM notes n LEFT JOIN chapters c ON c.id=n.chapter_id ORDER BY n.created_at DESC")));
app.post("/api/notes",(req,res)=>{
  const b=req.body;
  if(!b.title)return res.status(400).json({error:"Note title is required"});
  const r=db.prepare("INSERT INTO notes(title,body,chapter_id) VALUES(?,?,?)").run(b.title,b.body||"",b.chapter_id||null);
  res.json(one("SELECT * FROM notes WHERE id=?",[r.lastInsertRowid]));
});
app.delete("/api/notes/:id",(req,res)=>{
  const r=db.prepare("DELETE FROM notes WHERE id=?").run(req.params.id);
  if(!r.changes)return res.status(404).json({error:"Note not found"});
  res.json({ok:true});
});

// Insert parent rows before children; delete in the reverse order.
const BACKUP_TABLES=["subjects","chapters","resources","study_weeks","weekly_targets","tasks","revisions","tests","notes","settings"];
function cleanBackupRows(table,rows){
  return rows.map(row=>{
    if(table==="resources"){
      const url=cleanUrl(row.url);
      const p=String(row.path||"");
      return {...row,url:url===null?"":url,path:p.startsWith("/uploads/")?"/uploads/"+path.basename(p):""};
    }
    if(table==="tests"){
      const p=String(row.pdf_path||"");
      return {...row,pdf_path:p.startsWith("/uploads/")?"/uploads/"+path.basename(p):""};
    }
    return row;
  });
}
app.get("/api/backup/export",(req,res)=>{
  const data={version:1,exported_at:new Date().toISOString(),tables:{}};
  for(const table of BACKUP_TABLES)data.tables[table]=q(`SELECT * FROM ${table}`);
  res.setHeader("Content-Disposition",`attachment; filename="neet-planner-backup-${today()}.json"`);
  res.json(data);
});
app.post("/api/backup/import",(req,res)=>{
  try{const data=req.body;if(!data||!data.tables)return res.status(400).json({error:"Invalid planner backup"});
    const tx=db.transaction(()=>{
      for(const table of [...BACKUP_TABLES].reverse())db.prepare(`DELETE FROM ${table}`).run();
      for(const table of BACKUP_TABLES){
        const rows=cleanBackupRows(table,Array.isArray(data.tables[table])?data.tables[table]:[]);
        const cols=db.prepare(`PRAGMA table_info(${table})`).all().map(x=>x.name);
        for(const row of rows){
          const keys=cols.filter(k=>Object.prototype.hasOwnProperty.call(row,k));
          if(!keys.length)continue;
          db.prepare(`INSERT INTO ${table} (${keys.join(",")}) VALUES (${keys.map(()=>"?").join(",")})`).run(...keys.map(k=>row[k]));
        }
      }
    });
    tx();res.json({ok:true});
  }catch(e){sendError(res,e)}
});

app.get("/api/settings",(_,res)=>{const rows=q("SELECT * FROM settings");res.json(Object.fromEntries(rows.map(x=>[x.key,x.value])))});
app.put("/api/settings",(req,res)=>{const st=db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value");for(const [k,v] of Object.entries(req.body))st.run(k,String(v));res.json({ok:true})});









app.use("/api",(req,res)=>res.status(404).json({error:"Not found"}));

const dist=path.join(ROOT,"frontend","dist");
if(fs.existsSync(path.join(dist,"index.html"))){
  app.use(express.static(dist));
  app.get("/{*splat}",(req,res)=>res.sendFile(path.join(dist,"index.html")));
}else{
  app.get("/{*splat}",(req,res)=>res.status(503).send("Frontend build not found. Run npm run build in frontend."));
}
app.use((err,req,res,next)=>{
  if(res.headersSent)return next(err);
  if(err?.type==="entity.parse.failed")return res.status(400).json({error:"Invalid JSON body"});
  if(err?.code==="LIMIT_FILE_SIZE")return res.status(413).json({error:"File is too large"});
  if(err?.message==="Unsupported file type")return res.status(400).json({error:err.message});
  console.error(err);
  res.status(500).json({error:"Something went wrong"});
});

app.listen(PORT,HOST,()=>console.log(`NEET Planner running on http://${HOST}:${PORT}`));
