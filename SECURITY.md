# Security Policy

## Supported Branches

| Branch | Security Support |
| --- | --- |
| `main` | Active |

## Reporting a Vulnerability

Please **do not** open public GitHub issues for security vulnerabilities, student-data exposure risks, or authentication bypasses.

Report vulnerabilities privately via GitHub Security Advisories (`Security` -> `Advisories` -> `Report a vulnerability`) on `Akshith1560/aura-scholar`.

## Security & Student Privacy Invariants

- **Credential Security**: Passwords use Argon2 (`argon2-cffi`); JWT tokens use `PyJWT` (`>=2.10`).
- **Validation Error Redaction**: `RequestValidationError` responses omit raw passwords, codes, and uploaded document bytes.
- **Response Hardening**: API and `/health` responses set `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`.
