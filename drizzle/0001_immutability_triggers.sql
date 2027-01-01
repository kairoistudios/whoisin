-- SignatureRecord is insert-only. AuditLog is append-only.
CREATE TRIGGER signature_records_no_update
BEFORE UPDATE ON signature_records
BEGIN
  SELECT RAISE(ABORT, 'signature_records is immutable');
END;
--> statement-breakpoint
CREATE TRIGGER signature_records_no_delete
BEFORE DELETE ON signature_records
BEGIN
  SELECT RAISE(ABORT, 'signature_records is immutable');
END;
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_update
BEFORE UPDATE ON audit_logs
BEGIN
  SELECT RAISE(ABORT, 'audit_logs is append-only');
END;
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_delete
BEFORE DELETE ON audit_logs
BEGIN
  SELECT RAISE(ABORT, 'audit_logs is append-only');
END;
