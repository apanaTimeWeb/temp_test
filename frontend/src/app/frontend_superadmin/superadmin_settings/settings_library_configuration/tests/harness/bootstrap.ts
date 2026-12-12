// RESPONSIBILITY: Define source-level test coverage for settings library configuration using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_settings/settings_library_configuration/tests/harness/bootstrap.ts -> module-local test harness/fixtures -> assertions and regression evidence.
/** Canonical autonomous harness entrypoint; delegates to the existing workflow bootstrap. */
export * from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/tests/harness/SuperadminSettingsGeneralSettingsLibraryConfigurationWorkflowBootstrap';
