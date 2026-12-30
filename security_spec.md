# HYNNEDU 培训与管理双端平台 · Security Spec

## 1. Data Invariants
1. A non-admin user can only create their own `users/{uid}` profile with `role: 'learner'`. Self-escalation to `role: 'admin'` is denied.
2. Only verified admins (`1341646817@qq.com` with `email_verified == true` or existence in `/admins/{uid}`) may create/update/delete `departments`, `learners`, `courses`, `questions`, `exams`, `trainingTasks`, `knowledgeItems`, `meta`, and `certVerifications`.
3. Published catalog collections (`departments`, `courses`, `exams`, `trainingTasks`, `knowledgeItems`) enforce `resource.data.visibility == 'published'` on non-admin `list` queries.
4. `enrollments` and `submissions` and `certificates` enforce strict ownership (`resource.data.userId == request.auth.uid || isAdmin()`) on both `get` and `list`.
5. `submissions` forbid learners from updating scores, status, or feedback once submitted (`pending_grade`, `passed`, `failed`). Only admins may grade and transition status.
6. `certVerifications/{code}` contains NO PII (no email, phone, full employee ID), supports public single-document `get` by code, and forbids `list` queries to prevent scraping.
7. All document IDs are hardened with `isValidId(id)` regex (`^[a-zA-Z0-9_\-]+$`, `<= 128`).
8. All timestamps are validated against `request.time`.
9. Every update block begins with its `isValid[Entity](incoming())` helper and validates `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation**: Learner creates `/users/u1` with `{ role: "admin" }`.
2. **Role Tampering**: Learner updates `/users/u1` changing `role` from `"learner"` to `"admin"`.
3. **Shadow Field Injection**: Learner updates `/enrollments/e1` with extra field `isPassed: true`.
4. **Spoofed Email Admin**: Attacker with `email: "1341646817@qq.com"` and `email_verified: false` attempts to write `/courses/c1`.
5. **Exam Grade Forgery**: Learner updates `/submissions/s1` modifying `totalScore: 100, status: "passed"`.
6. **Orphan Enrollment Spoof**: Learner creates `/enrollments/e2` with `userId: "someone_else"`.
7. **Unauthorized Catalog Draft Read**: Learner lists `/courses` without filtering `visibility == 'published'`.
8. **Cert Verification Scraping**: Anonymous user executes `list` on `/certVerifications`.
9. **ID Poisoning**: Creating `/courses/` with a 1500-char ID or illegal characters (`../admin`).
10. **PII / Profile Cross-Read**: Learner `u1` attempts `get` on `/users/u2`.
11. **Certificate Forgery**: Learner creates `/certificates/cert99` directly.
12. **Client Timestamp Manipulation**: Creating `/enrollments/e3` with `createdAt` set to a forged past date instead of `request.time`.
