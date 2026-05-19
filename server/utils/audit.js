function logAudit(db, { entityType, entityId, action, changedBy, oldValue, newValue }) {
  const stmt = db.prepare(`
    INSERT INTO audit_logs (entity_type, entity_id, action, changed_by, old_value, new_value)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    entityType,
    entityId,
    action,
    changedBy,
    oldValue ? JSON.stringify(oldValue) : null,
    newValue ? JSON.stringify(newValue) : null
  );
}

module.exports = { logAudit };
