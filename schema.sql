-- reports: kind = idea (💡 suggestion) | report (👾 technical problem) | message (📝) | weekly
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL CHECK(kind IN('idea','report','message','weekly')), msg TEXT NOT NULL, lang TEXT, day TEXT NOT NULL, UNIQUE(kind, msg, day));
CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY AUTOINCREMENT, card TEXT NOT NULL, result TEXT NOT NULL CHECK(result IN('lighter','notyet')), lang TEXT, day TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_reports_day ON reports(day);
CREATE INDEX IF NOT EXISTS idx_feedback_day ON feedback(day);
CREATE TABLE IF NOT EXISTS usage(id INTEGER PRIMARY KEY AUTOINCREMENT, btn TEXT, sec TEXT, lang TEXT, day TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_usage_day ON usage(day);