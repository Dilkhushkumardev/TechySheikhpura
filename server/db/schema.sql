-- TechySheikhpura '26 Relational SQLite Schema (SQLite 3.54+ / Node 24 node:sqlite)

PRAGMA foreign_keys = ON;
PRAGMA trusted_schema = OFF;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  description TEXT NOT NULL,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS fest_info (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  college_name TEXT NOT NULL,
  short_college TEXT NOT NULL,
  dates TEXT NOT NULL,
  venue TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  student_convenor TEXT NOT NULL,
  telegram TEXT NOT NULL,
  linkedin TEXT,
  stats_json TEXT NOT NULL CHECK (json_valid(stats_json)),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  tagline TEXT NOT NULL,
  category TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  venue TEXT NOT NULL,
  image TEXT NOT NULL,
  description TEXT NOT NULL,
  team_size TEXT NOT NULL,
  entry_fee TEXT NOT NULL,
  prizes TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS event_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  rule_text TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS event_coordinators (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS passes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  original_price INTEGER NOT NULL CHECK (original_price >= 0),
  badge TEXT,
  is_popular INTEGER NOT NULL DEFAULT 0 CHECK (is_popular IN (0, 1)),
  access_scope TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pass_features (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pass_id TEXT NOT NULL,
  feature_text TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (pass_id) REFERENCES passes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS schedule_items (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL CHECK (day IN ('Day 1', 'Day 2')),
  time TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  venue TEXT NOT NULL,
  description TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS faqs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS registrations (
  reg_id TEXT PRIMARY KEY,
  pass_id TEXT NOT NULL,
  pass_name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  event_id TEXT,
  event_title TEXT,
  full_name TEXT NOT NULL,
  roll_no TEXT NOT NULL,
  branch TEXT NOT NULL,
  year TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  team_name TEXT,
  checked_in INTEGER NOT NULL DEFAULT 0 CHECK (checked_in IN (0, 1)),
  checked_in_at TEXT,
  booked_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (pass_id) REFERENCES passes(id) ON DELETE RESTRICT,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS team_registrations (
  team_id TEXT PRIMARY KEY,
  team_name TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_title TEXT NOT NULL,
  leader_name TEXT NOT NULL,
  leader_roll TEXT NOT NULL,
  leader_email TEXT NOT NULL,
  leader_phone TEXT NOT NULL,
  branch TEXT NOT NULL,
  year TEXT NOT NULL,
  members_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(members_json)),
  project_title TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'verified', 'cancelled')),
  checked_in INTEGER NOT NULL DEFAULT 0 CHECK (checked_in IN (0, 1)),
  checked_in_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS team_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  roll_no TEXT NOT NULL,
  branch TEXT NOT NULL,
  phone TEXT,
  is_leader INTEGER NOT NULL DEFAULT 0 CHECK (is_leader IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (team_id) REFERENCES team_registrations(team_id) ON DELETE CASCADE,
  UNIQUE (team_id, roll_no)
);

CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  roll_no TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  admin_note TEXT,
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activity_feed (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_name TEXT NOT NULL,
  branch TEXT NOT NULL,
  action_text TEXT NOT NULL,
  time_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS campus_clubs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  icon TEXT NOT NULL CHECK (icon IN ('code', 'bot', 'plane', 'sparkles', 'gamepad', 'cpu')),
  color_class TEXT NOT NULL,
  lead_name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS organizers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  department TEXT NOT NULL,
  phone TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('faculty', 'student', 'team')),
  featured_footer INTEGER NOT NULL DEFAULT 0 CHECK (featured_footer IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  linkedin TEXT
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'info' CHECK (priority IN ('info', 'important', 'urgent')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS event_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  position TEXT NOT NULL,
  winner_name TEXT NOT NULL,
  team_name TEXT,
  branch TEXT NOT NULL,
  roll_no TEXT,
  prize TEXT NOT NULL,
  announced_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  team_or_player TEXT NOT NULL,
  squad_members TEXT,
  placement_points INTEGER NOT NULL DEFAULT 0,
  kill_points INTEGER NOT NULL DEFAULT 0,
  score_points INTEGER NOT NULL DEFAULT 0,
  status_badge TEXT NOT NULL DEFAULT 'Finalist',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS gallery_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  caption TEXT NOT NULL,
  image_url TEXT NOT NULL,
  event_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS event_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  roll_no TEXT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS coordinator_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL,
  event_id TEXT NOT NULL,
  pin_hash TEXT NOT NULL UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

-- Full-text search index for fast event discovery (kept in sync by triggers)
CREATE VIRTUAL TABLE IF NOT EXISTS events_fts USING fts5(
  event_id UNINDEXED,
  title,
  tagline,
  category,
  description,
  venue,
  tokenize = 'unicode61 remove_diacritics 2'
);

-- Standard & covering indexes
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
CREATE INDEX IF NOT EXISTS idx_events_sort ON events(sort_order ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_event_rules_event ON event_rules(event_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_event_coords_event ON event_coordinators(event_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_pass_features_pass ON pass_features(pass_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_registrations_roll_pass ON registrations(roll_no, pass_id);
CREATE INDEX IF NOT EXISTS idx_registrations_email_pass ON registrations(email, pass_id);
CREATE INDEX IF NOT EXISTS idx_registrations_event ON registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_created ON registrations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_registrations_checked_in ON registrations(checked_in);
CREATE INDEX IF NOT EXISTS idx_team_reg_event ON team_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_team_reg_leader_roll ON team_registrations(leader_roll);
CREATE INDEX IF NOT EXISTS idx_team_reg_created ON team_registrations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_team_reg_event_status ON team_registrations(event_id, status);
CREATE INDEX IF NOT EXISTS idx_team_reg_checked_in ON team_registrations(checked_in);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_team_members_roll_upper ON team_members(UPPER(roll_no));
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_email ON inquiries(email);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_feed(id DESC);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(id DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON announcements(is_active, id DESC);
CREATE INDEX IF NOT EXISTS idx_results_event ON event_results(event_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_event ON leaderboard_entries(event_id, score_points DESC, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_gallery_category ON gallery_photos(category, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_feedback_event ON event_feedback(event_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_coordinator_event ON coordinator_keys(event_id, is_active);

-- Expression indexes matching case-insensitive lookups (avoids full table scans)
CREATE INDEX IF NOT EXISTS idx_registrations_reg_id_upper ON registrations(UPPER(reg_id));
CREATE INDEX IF NOT EXISTS idx_registrations_roll_upper ON registrations(UPPER(roll_no));
CREATE INDEX IF NOT EXISTS idx_registrations_email_lower ON registrations(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_team_reg_id_upper ON team_registrations(UPPER(team_id));

-- DB-level duplicate protection (race-condition safe)
CREATE UNIQUE INDEX IF NOT EXISTS uq_registrations_pass_roll ON registrations(pass_id, UPPER(roll_no));
CREATE UNIQUE INDEX IF NOT EXISTS uq_registrations_pass_email ON registrations(pass_id, LOWER(email));
CREATE UNIQUE INDEX IF NOT EXISTS uq_team_reg_event_leader ON team_registrations(event_id, UPPER(leader_roll)) WHERE status != 'cancelled';
CREATE UNIQUE INDEX IF NOT EXISTS uq_team_reg_event_name ON team_registrations(event_id, LOWER(team_name)) WHERE status != 'cancelled';

-- Analytics Views
CREATE VIEW IF NOT EXISTS v_pass_tier_summary AS
SELECT
  p.id AS pass_id,
  p.name AS pass_name,
  p.price AS price,
  COUNT(r.reg_id) AS bookings,
  COALESCE(SUM(CASE WHEN r.checked_in = 1 THEN 1 ELSE 0 END), 0) AS checked_in_count,
  COALESCE(SUM(r.price), 0) AS revenue
FROM passes p
LEFT JOIN registrations r ON r.pass_id = p.id
GROUP BY p.id, p.name, p.price, p.sort_order
ORDER BY p.sort_order ASC;

CREATE VIEW IF NOT EXISTS v_event_registration_summary AS
SELECT
  e.id AS event_id,
  e.title AS event_title,
  e.category AS category,
  COUNT(r.reg_id) AS total_registrations,
  COALESCE(SUM(CASE WHEN r.checked_in = 1 THEN 1 ELSE 0 END), 0) AS checked_in_count
FROM events e
LEFT JOIN registrations r ON r.event_id = e.id
GROUP BY e.id, e.title, e.category, e.sort_order
ORDER BY e.sort_order ASC;

CREATE VIEW IF NOT EXISTS v_team_roster_summary AS
SELECT
  e.id AS event_id,
  e.title AS event_title,
  COUNT(DISTINCT CASE WHEN t.status != 'cancelled' THEN t.team_id END) AS total_squads,
  COALESCE(COUNT(DISTINCT CASE WHEN t.status = 'confirmed' THEN t.team_id END), 0) AS confirmed_squads,
  COALESCE(COUNT(DISTINCT CASE WHEN t.checked_in = 1 AND t.status != 'cancelled' THEN t.team_id END), 0) AS checked_in_squads,
  COALESCE(COUNT(CASE WHEN t.status != 'cancelled' THEN tm.id END), 0) AS total_participants
FROM events e
LEFT JOIN team_registrations t ON t.event_id = e.id
LEFT JOIN team_members tm ON tm.team_id = t.team_id
GROUP BY e.id, e.title, e.sort_order
ORDER BY e.sort_order ASC;

CREATE VIEW IF NOT EXISTS v_branch_distribution AS
SELECT
  branch,
  COUNT(*) AS bookings,
  COALESCE(SUM(CASE WHEN checked_in = 1 THEN 1 ELSE 0 END), 0) AS checked_in_count,
  COALESCE(SUM(price), 0) AS revenue
FROM registrations
GROUP BY branch
ORDER BY bookings DESC;

CREATE VIEW IF NOT EXISTS v_event_overview AS
SELECT
  e.id AS event_id,
  e.title AS event_title,
  e.category AS category,
  e.featured AS featured,
  COALESCE(er.total_registrations, 0) AS solo_bookings,
  COALESCE(tr.total_squads, 0) AS active_squads,
  COALESCE(tr.total_participants, 0) AS squad_participants,
  COALESCE(tr.checked_in_squads, 0) AS checked_in_squads,
  (SELECT COUNT(*) FROM event_results res WHERE res.event_id = e.id) AS results_count
FROM events e
LEFT JOIN v_event_registration_summary er ON er.event_id = e.id
LEFT JOIN v_team_roster_summary tr ON tr.event_id = e.id
ORDER BY e.sort_order ASC;

CREATE VIEW IF NOT EXISTS v_daily_registration_trend AS
SELECT
  day,
  SUM(pass_count) AS pass_bookings,
  SUM(team_count) AS team_signups
FROM (
  SELECT date(created_at) AS day, COUNT(*) AS pass_count, 0 AS team_count
  FROM registrations
  GROUP BY date(created_at)
  UNION ALL
  SELECT date(created_at) AS day, 0 AS pass_count, COUNT(*) AS team_count
  FROM team_registrations
  WHERE status != 'cancelled'
  GROUP BY date(created_at)
)
GROUP BY day
ORDER BY day DESC;

CREATE VIEW IF NOT EXISTS v_event_rating_summary AS
SELECT
  e.id AS event_id,
  e.title AS event_title,
  COUNT(f.id) AS total_reviews,
  ROUND(COALESCE(AVG(f.rating), 0), 2) AS avg_rating
FROM events e
LEFT JOIN event_feedback f ON f.event_id = e.id
GROUP BY e.id, e.title, e.sort_order
ORDER BY e.sort_order ASC;

-- Timestamp maintenance triggers
CREATE TRIGGER IF NOT EXISTS trg_fest_info_touch
AFTER UPDATE ON fest_info
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
  UPDATE fest_info SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Keep denormalized display names in sync automatically
CREATE TRIGGER IF NOT EXISTS trg_events_sync_titles
AFTER UPDATE OF title ON events
FOR EACH ROW
WHEN NEW.title != OLD.title
BEGIN
  UPDATE registrations SET event_title = NEW.title WHERE event_id = NEW.id;
  UPDATE team_registrations SET event_title = NEW.title WHERE event_id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_passes_sync_names
AFTER UPDATE OF name ON passes
FOR EACH ROW
WHEN NEW.name != OLD.name
BEGIN
  UPDATE registrations SET pass_name = NEW.name WHERE pass_id = NEW.id;
END;

-- Keep FTS5 event search index synchronized
CREATE TRIGGER IF NOT EXISTS trg_events_fts_insert
AFTER INSERT ON events
BEGIN
  INSERT INTO events_fts (event_id, title, tagline, category, description, venue)
  VALUES (NEW.id, NEW.title, NEW.tagline, NEW.category, NEW.description, NEW.venue);
END;

CREATE TRIGGER IF NOT EXISTS trg_events_fts_update
AFTER UPDATE OF title, tagline, category, description, venue ON events
BEGIN
  DELETE FROM events_fts WHERE event_id = OLD.id;
  INSERT INTO events_fts (event_id, title, tagline, category, description, venue)
  VALUES (NEW.id, NEW.title, NEW.tagline, NEW.category, NEW.description, NEW.venue);
END;

CREATE TRIGGER IF NOT EXISTS trg_events_fts_delete
AFTER DELETE ON events
BEGIN
  DELETE FROM events_fts WHERE event_id = OLD.id;
END;
