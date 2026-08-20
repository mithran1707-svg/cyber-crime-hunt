-- ============================================================
-- OPTIONAL DEMO SEED DATA
-- Run this AFTER schema.sql if you want sample evidence/questions
-- pre-filled so you can test the flow immediately. Everything
-- here can be edited or deleted from the Admin > Event Builder.
-- ============================================================

do $$
declare
  v_crime_scene_id uuid;
  v_round1_id uuid;
  v_lock1_id uuid;
begin
  select id into v_crime_scene_id from stages where key = 'crime_scene';
  select id into v_round1_id from stages where key = 'investigation_1';
  select id into v_lock1_id from stages where key = 'lock_1';

  update stages set content = jsonb_build_object(
    'story', E'At 11:47 PM, the fintech club''s escrow wallet — holding \u20b98.7 Lakh raised for the fest — was drained across 6 transactions in under 4 minutes. No forced entry. No malware alert. The last person to badge into the server room was club treasurer Aravind Rao. Three other members had remote access to the admin panel that night.'
  ) where id = v_crime_scene_id;

  insert into evidence (stage_id, order_index, title, description, evidence_type, content_text, clue, points, is_visible) values
    (v_crime_scene_id, 1, 'Evidence 01 — Fake Email', 'A password reset email sent to the admin panel at 11:32 PM.', 'text', 'FROM: security-noreply@fintechclub-portal.com\nTO: admin@fintechclub.college.edu\nSUBJECT: Password Reset Requested\n\nA password reset was requested for your account at 23:32. If this was not you, ignore this email.', 'Check the sender domain carefully.', 10, true),
    (v_crime_scene_id, 2, 'Evidence 02 — Login History', 'Server login records for the night of the incident.', 'text', '23:34 — login success — user: aravind.r — IP: 192.168.4.12 (campus wifi)\n23:36 — login success — user: aravind.r — IP: 41.203.88.10 (unrecognized, flagged)\n23:41 — 6x wallet transfer — user: aravind.r', 'Two logins under the same account, 2 minutes apart, from different networks — is that possible?', 15, true),
    (v_crime_scene_id, 3, 'Evidence 03 — Chat Screenshot', 'A recovered club WhatsApp group message from earlier that day.', 'text', 'Priya: did anyone else get an email asking to "verify" the escrow account today?\nAravind: yeah I clicked it, looked official\nKarthik: same, didn''t think much of it', 'Multiple members may have been phished, not just one.', 10, true),
    (v_crime_scene_id, 4, 'Evidence 04 — Transaction Record', 'Escrow wallet ledger export.', 'text', 'TX#1 23:41:02 -1,50,000 -> wallet ending 4471\nTX#2 23:41:19 -1,50,000 -> wallet ending 4471\nTX#3 23:41:37 -2,00,000 -> wallet ending 8890\nTX#4 to #6 similar, total 8,70,000', 'All large transfers route to only two destination wallets.', 15, true),
    (v_crime_scene_id, 5, 'Evidence 05 — Device Information', 'Device fingerprint captured by the portal during the second login.', 'text', 'Device: Windows 11, Chrome 124\nScreen: 1366x768\nTimezone: GMT+5:30\nNote: Aravind''s registered device is a MacBook (Safari), per IT asset records.', 'Compare this device fingerprint to the treasurer''s known device.', 15, true),
    (v_crime_scene_id, 6, 'Evidence 06 — Suspect Interview (Excerpt)', 'Transcript excerpt from an informal chat with Karthik.', 'text', 'Interviewer: Where were you at 11:40 PM?\nKarthik: In the hostel common room, on my laptop, actually still logged into the admin panel from earlier testing — forgot to log out.', 'An account left logged in is still a live access point for anyone at that device.', 10, true);

  insert into questions (stage_id, order_index, q_type, prompt, options, correct_answer, points) values
    (v_lock1_id, 1, 'single_choice', 'Based on the login history, what is most suspicious?',
      '[{"id":"a","label":"Aravind logging in from campus wifi"},{"id":"b","label":"Two logins to the same account from two different networks within 2 minutes"},{"id":"c","label":"The transactions happening at night"},{"id":"d","label":"The wallet having a low balance"}]',
      '["b"]', 20),
    (v_lock1_id, 2, 'single_choice', 'What does Evidence 05 (Device Information) suggest?',
      '[{"id":"a","label":"Aravind used his own MacBook as usual"},{"id":"b","label":"The second login came from a device that does not match Aravind''s known device"},{"id":"c","label":"The device information is irrelevant"},{"id":"d","label":"The device was reported stolen"}]',
      '["b"]', 20),
    (v_lock1_id, 3, 'true_false', 'True or False: All club members who clicked the phishing email definitely made the transactions.',
      '[{"id":"true","label":"True"},{"id":"false","label":"False"}]',
      '["false"]', 15),
    (v_lock1_id, 4, 'text', 'In one word or short phrase, what social-engineering technique was used to gain initial access (see Evidence 01 and 03)?',
      '[]', '["phishing"]', 20);
end $$;
