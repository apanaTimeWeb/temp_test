# manager_assets_register — Theme Contract

## Module Stylesheet Inventory

- `components/manager_assets_register_styles/ManagerAssetsRegisterStyles.css`

## Semantic Token References Used

- `--color-info-bg`, `--color-success-bg`, `--color-warning-bg`
- `--color-primary`, `--color-info`, `--color-warning`, `--color-success`, `--color-danger`, `--color-purple-text`, `--color-text-secondary`
- `--color-text-on-primary`, `--color-text-on-info`, `--color-text-on-warning`, `--color-text-on-success`, `--color-text-on-danger`
- `--shadow-card`

## Invariants

- Zero hardcoded hex colors, zero `rgba()` glows, zero inline `style={{...}}`.
- Modal overlays use `z-30 bg-overlay shadow-dialog`; sticky table headers use `z-10`.
- Focus rings use `focus-visible:ring-border-focus`.
- Error text uses `text-danger-text`.
- Reduced motion guarded with `motion-safe:`.
- Browser visual regression across viewports/dark mode: `DEFERRED_TO_HOST_RUNTIME` (waived by user).
