PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  username   TEXT    NOT NULL UNIQUE,
  password   TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rooms (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  description TEXT,
  floor       INTEGER NOT NULL DEFAULT 1,
  color       TEXT    NOT NULL DEFAULT '#E5E7EB',
  map_x       REAL    NOT NULL DEFAULT 0,
  map_y       REAL    NOT NULL DEFAULT 0,
  map_width   REAL    NOT NULL DEFAULT 120,
  map_height  REAL    NOT NULL DEFAULT 80,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS network_ports (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id     INTEGER NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  label       TEXT    NOT NULL,
  description TEXT,
  map_x       REAL    NOT NULL DEFAULT 0,
  map_y       REAL    NOT NULL DEFAULT 0,
  status      TEXT    NOT NULL DEFAULT 'free'
                CHECK(status IN ('connected','free','reserved','disabled')),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_network_ports_room   ON network_ports(room_id);
CREATE INDEX IF NOT EXISTS idx_network_ports_status ON network_ports(status);

CREATE TABLE IF NOT EXISTS racks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  location    TEXT,
  description TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS switches (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  rack_id     INTEGER REFERENCES racks(id) ON DELETE SET NULL,
  name        TEXT    NOT NULL,
  ip_address  TEXT,
  total_ports INTEGER NOT NULL DEFAULT 24,
  description TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS switch_ports (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  switch_id   INTEGER NOT NULL REFERENCES switches(id) ON DELETE CASCADE,
  port_number INTEGER NOT NULL,
  label       TEXT,
  status      TEXT    NOT NULL DEFAULT 'available'
                CHECK(status IN ('in_use','available','disabled')),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE(switch_id, port_number)
);

CREATE INDEX IF NOT EXISTS idx_switch_ports_switch ON switch_ports(switch_id);
CREATE INDEX IF NOT EXISTS idx_switch_ports_status ON switch_ports(status);

CREATE TABLE IF NOT EXISTS connections (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  network_port_id INTEGER NOT NULL UNIQUE REFERENCES network_ports(id) ON DELETE CASCADE,
  switch_port_id  INTEGER NOT NULL UNIQUE REFERENCES switch_ports(id)  ON DELETE CASCADE,
  cable_label     TEXT,
  notes           TEXT,
  connected_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TRIGGER IF NOT EXISTS trg_connection_insert
AFTER INSERT ON connections
BEGIN
  UPDATE network_ports SET status = 'connected', updated_at = datetime('now')
    WHERE id = NEW.network_port_id;
  UPDATE switch_ports   SET status = 'in_use',   updated_at = datetime('now')
    WHERE id = NEW.switch_port_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_connection_delete
AFTER DELETE ON connections
BEGIN
  UPDATE network_ports SET status = 'free',      updated_at = datetime('now')
    WHERE id = OLD.network_port_id AND status = 'connected';
  UPDATE switch_ports   SET status = 'available', updated_at = datetime('now')
    WHERE id = OLD.switch_port_id;
END;

CREATE VIEW IF NOT EXISTS v_ports_full AS
SELECT
  np.id,
  np.label,
  np.description,
  np.status,
  np.map_x,
  np.map_y,
  np.created_at,
  np.updated_at,
  r.id        AS room_id,
  r.name      AS room_name,
  r.floor,
  c.id            AS connection_id,
  c.cable_label,
  c.notes         AS connection_notes,
  sp.id           AS switch_port_id,
  sp.port_number  AS switch_port_number,
  sp.label        AS switch_port_label,
  sw.id           AS switch_id,
  sw.name         AS switch_name,
  sw.ip_address   AS switch_ip
FROM network_ports np
JOIN  rooms         r  ON r.id  = np.room_id
LEFT JOIN connections  c  ON c.network_port_id = np.id
LEFT JOIN switch_ports sp ON sp.id = c.switch_port_id
LEFT JOIN switches     sw ON sw.id = sp.switch_id;
