PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, username TEXT UNIQUE NOT NULL,
 password_hash TEXT NOT NULL, role TEXT CHECK(role IN ('teacher','student')) NOT NULL,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS clinical_cases(
 id INTEGER PRIMARY KEY AUTOINCREMENT, teacher_id INTEGER NOT NULL REFERENCES users,
 title TEXT NOT NULL, category TEXT NOT NULL, patient_age INTEGER NOT NULL,
 patient_gender TEXT NOT NULL, description TEXT NOT NULL, complaints TEXT NOT NULL,
 symptoms TEXT NOT NULL, examination_results TEXT, explanation TEXT NOT NULL,
 is_published INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS case_options(
 id INTEGER PRIMARY KEY AUTOINCREMENT, case_id INTEGER NOT NULL REFERENCES clinical_cases ON DELETE CASCADE,
 option_text TEXT NOT NULL, is_correct INTEGER NOT NULL, UNIQUE(case_id,id));
CREATE TABLE IF NOT EXISTS attempts(
 id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES users,
 case_id INTEGER NOT NULL REFERENCES clinical_cases, selected_option_id INTEGER NOT NULL,
 is_correct INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(case_id,selected_option_id) REFERENCES case_options(case_id,id));
CREATE TABLE IF NOT EXISTS diseases(
 id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, category TEXT NOT NULL,
 description TEXT NOT NULL, explanation TEXT NOT NULL, source TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS symptoms(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS disease_symptoms(
 disease_id INTEGER REFERENCES diseases NOT NULL, symptom_id INTEGER REFERENCES symptoms NOT NULL,
 PRIMARY KEY(disease_id,symptom_id));
