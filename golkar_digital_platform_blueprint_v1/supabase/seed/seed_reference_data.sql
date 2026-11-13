-- Non-official sample reference data. Replace only after organizational validation.
INSERT INTO roles (code, name, description) VALUES
('platform_operator','Platform Operator','Infrastructure operations; no default business-data access'),
('org_admin','Organization Admin','Local organization configuration'),
('chair','Chairperson','Approval only where formally delegated'),
('secretary','Secretary','Administration and correspondence'),
('treasurer','Treasurer','Internal finance'),
('department_officer','Department Officer','Assigned activities'),
('membership_verifier','Membership Verifier','Membership application review'),
('member','Member','Own profile and permitted member content'),
('internal_auditor','Internal Auditor','Read-only authorized audit'),
('public_user','Public User','Public pages and own ticket reference')
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (code, module, description) VALUES
('org.unit.read','organization','Read authorized organizational units'),
('org.unit.manage','organization','Manage authorized organizational units'),
('membership.application.read','membership','Read applications within scope'),
('membership.application.review','membership','Review applications within scope'),
('membership.record.read','membership','Read authorized membership records'),
('membership.record.manage','membership','Manage membership records'),
('membership.export','membership','Export authorized membership records'),
('letter.incoming.read','administration','Read incoming letters'),
('letter.incoming.create','administration','Register incoming letters'),
('letter.outgoing.create','administration','Create outgoing letter drafts'),
('letter.outgoing.submit','administration','Submit outgoing letters'),
('letter.outgoing.approve','administration','Approve outgoing letters when delegated'),
('letter.outgoing.issue','administration','Issue approved outgoing letters'),
('meeting.manage','meeting','Manage meetings'),
('meeting.minutes.approve','meeting','Approve minutes'),
('program.manage','operations','Manage work programs'),
('activity.manage','operations','Manage activities'),
('activity.report.review','operations','Review activity reports'),
('finance.transaction.read','finance','Read internal finance transactions'),
('finance.transaction.create','finance','Create finance transactions'),
('finance.transaction.submit','finance','Submit finance transactions'),
('finance.transaction.approve','finance','Approve finance transactions when delegated'),
('finance.period.close','finance','Close finance period'),
('publication.create','publication','Create content'),
('publication.review','publication','Review content'),
('publication.publish','publication','Publish approved content'),
('submission.read','public_service','Read authorized submissions'),
('submission.assign','public_service','Assign submissions'),
('submission.reply','public_service','Send public-safe reply'),
('submission.close','public_service','Close submissions'),
('audit.read','audit','Read audit events'),
('security.user.manage','security','Manage accounts and assignments'),
('report.export','reporting','Export authorized reports')
ON CONFLICT (code) DO NOTHING;

-- Example organization record only. Replace name/code after formal confirmation.
INSERT INTO organizations (code, name)
VALUES ('GOLKAR-LOCAL-01', 'Organisasi Golkar - Unit Implementasi Awal')
ON CONFLICT (code) DO NOTHING;
