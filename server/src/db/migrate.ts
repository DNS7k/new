import fs from 'fs'
import path from 'path'
import bcrypt from 'bcrypt'
import db from './index'
import { config } from '../config'

export function migrate() {
  const schemaPath = path.join(__dirname, 'schema.sql')
  const schema = fs.readFileSync(schemaPath, 'utf-8')

  // Execute schema statements
  db.exec(schema)

  // Seed admin user if no users exist
  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count
  if (userCount === 0) {
    const hash = bcrypt.hashSync(config.adminPassword, 10)
    db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(config.adminUsername, hash)
    console.log(`Admin user created: ${config.adminUsername}`)
  }

  console.log('Database migration complete.')
}
