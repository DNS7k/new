import Database from 'better-sqlite3'
import path from 'path'
import { config } from '../config'

const dbDir = path.dirname(config.dbPath)
import fs from 'fs'
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
}

const db = new Database(config.dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

export default db
