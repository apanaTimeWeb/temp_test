# Superadmin Data Domain Dependencies

- Consumes host `SuperadminCoreModule` (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminValidationPipe`).
- Infrastructure: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm`, `zod`.
- Sibling domain isolation: zero direct imports from sibling domains.
