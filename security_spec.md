# Security Specification — SEGA Empreendimentos Imobiliários

## Data Invariants
1. **Role Isolation**: Normal users can only register as `client` or `investor` in `/users/{userId}`. Admin privileges are derived strictly from verified email `hismiler35@gmail.com` or an existing `/admins/{uid}` record.
2. **PII Isolation**: Emails, phone numbers, and CPF/CNPJ documents are stored strictly inside `/users/{userId}/private/info`, `/inquiries/{inquiryId}`, and `/contracts/{contractId}`—never on public `/projects/{projectId}`.
3. **Contract Referential Integrity**: Every contract must reference an existing `/projects/{projectId}` document (`exists(...)`) and strictly bind `clientUid` and immutable `createdAt`.
4. **Terminal State Locking**: Once a contract reaches `encerrado`, non-admin users cannot modify it.

## Dirty Dozen Payloads (Must Fail with PERMISSION_DENIED)
1. Unauthenticated read on `/users/{userId}/private/info` -> DENIED
2. Client attempting `accountType: "admin"` on `/users/{uid}` create -> DENIED
3. Client reading another client's `/contracts/{contractId}` -> DENIED
4. Shadow update injecting `isAdmin: true` into `/users/{uid}` -> DENIED
5. Oversized `projectId` (`> 128` chars or invalid chars) on `/contracts/{id}` -> DENIED
6. Client setting `status: "obra_fechada"` on contract create or update -> DENIED
7. Client modifying `totalValue` during `assinado_cliente` acceptance -> DENIED
8. Unverified email trying to create an `/inquiries/{id}` -> DENIED
9. Spoofed `submittedByUid != request.auth.uid` on `/inquiries/{id}` -> DENIED
10. Modifying `createdAt` during `/contracts/{id}` update -> DENIED
11. Passing `clauses` list larger than 15 items or non-string element -> DENIED
12. Creating `/contracts/{id}` referencing a non-existent `projectId` -> DENIED
