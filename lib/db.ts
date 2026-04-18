import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const DB_DIR = process.env.DB_DIR || path.join(process.cwd(), '.data');
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const DB_PATH = path.join(DB_DIR, 'deploy-doctor.sqlite');

type GlobalWithDB = typeof globalThis & { __dd_db?: Database.Database; __dd_seeded?: boolean };
const g = globalThis as GlobalWithDB;

function createDb() {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS repos (
      id TEXT PRIMARY KEY,
      owner TEXT NOT NULL,
      name TEXT NOT NULL,
      defaultBranch TEXT NOT NULL,
      healthScore INTEGER NOT NULL DEFAULT 80,
      createdAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY,
      repoId TEXT NOT NULL,
      branch TEXT NOT NULL,
      commitSha TEXT NOT NULL,
      commitMessage TEXT NOT NULL,
      author TEXT NOT NULL,
      authorAvatarUrl TEXT NOT NULL,
      status TEXT NOT NULL,
      scenarioKey TEXT,
      startedAt INTEGER NOT NULL,
      finishedAt INTEGER,
      durationMs INTEGER,
      logs TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (repoId) REFERENCES repos(id)
    );

    CREATE INDEX IF NOT EXISTS idx_runs_repo ON runs(repoId);
    CREATE INDEX IF NOT EXISTS idx_runs_started ON runs(startedAt DESC);

    CREATE TABLE IF NOT EXISTS diagnoses (
      id TEXT PRIMARY KEY,
      runId TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      summary TEXT NOT NULL,
      confidence REAL NOT NULL,
      reasoningTrace TEXT NOT NULL,
      logHighlights TEXT NOT NULL,
      signature TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      FOREIGN KEY (runId) REFERENCES runs(id)
    );

    CREATE INDEX IF NOT EXISTS idx_diag_sig ON diagnoses(signature);

    CREATE TABLE IF NOT EXISTS fixes (
      id TEXT PRIMARY KEY,
      diagnosisId TEXT NOT NULL UNIQUE,
      patch TEXT NOT NULL,
      prTitle TEXT NOT NULL,
      prBody TEXT NOT NULL,
      prUrl TEXT,
      prNumber INTEGER,
      status TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      FOREIGN KEY (diagnosisId) REFERENCES diagnoses(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      runId TEXT,
      type TEXT NOT NULL,
      text TEXT NOT NULL,
      ctas TEXT NOT NULL DEFAULT '[]',
      createdAt INTEGER NOT NULL,
      readAt INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_notif_created ON notifications(createdAt DESC);

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY,
      autoMergeJson TEXT NOT NULL,
      confidenceThreshold REAL NOT NULL,
      slackChannel TEXT NOT NULL,
      webhookSecret TEXT NOT NULL,
      lastWebhookAt INTEGER
    );
  `);

  return db;
}

export function getDb() {
  if (!g.__dd_db) {
    g.__dd_db = createDb();
  }
  if (!g.__dd_seeded) {
    const row = g.__dd_db.prepare('SELECT COUNT(*) as c FROM repos').get() as { c: number };
    if (row.c === 0) {
      const { seedDemoData } = require('./seed');
      seedDemoData(g.__dd_db);
    }
    g.__dd_seeded = true;
  }
  return g.__dd_db;
}

export type Repo = {
  id: string;
  owner: string;
  name: string;
  defaultBranch: string;
  healthScore: number;
  createdAt: number;
};

export type Run = {
  id: string;
  repoId: string;
  branch: string;
  commitSha: string;
  commitMessage: string;
  author: string;
  authorAvatarUrl: string;
  status: 'queued' | 'running' | 'success' | 'failed' | 'fix_proposed' | 'fixed';
  scenarioKey: string | null;
  startedAt: number;
  finishedAt: number | null;
  durationMs: number | null;
  logs: string;
};

export type Diagnosis = {
  id: string;
  runId: string;
  category: 'flaky_test' | 'dependency' | 'config_yaml' | 'infra_timeout' | 'lint_type' | 'build_error';
  summary: string;
  confidence: number;
  reasoningTrace: string;
  logHighlights: string;
  signature: string;
  createdAt: number;
};

export type Fix = {
  id: string;
  diagnosisId: string;
  patch: string;
  prTitle: string;
  prBody: string;
  prUrl: string | null;
  prNumber: number | null;
  status: 'proposed' | 'opened' | 'merged' | 'auto_merged';
  createdAt: number;
};

export type Notification = {
  id: string;
  runId: string | null;
  type: 'failure' | 'diagnosis' | 'fix' | 'rerun_success';
  text: string;
  ctas: string;
  createdAt: number;
  readAt: number | null;
};
