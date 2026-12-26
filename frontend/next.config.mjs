import createNextIntlPlugin from 'next-intl/plugin';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  devIndicators: {
    buildActivity: true,
    buildActivityPosition: 'bottom-left',
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@tanstack/react-query'],
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      '@tanstack/react-query': path.resolve(__dirname, 'node_modules/@tanstack/react-query'),
      '@': path.resolve(__dirname, 'src'),
    };
    return config;
  },
  async rewrites() {
    const backendUrl = (process.env.BACKEND_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');
    return [
      {
        source: '/api/auth/:path*',
        destination: `${backendUrl}/auth/:path*`,
      },
      {
        source: '/api/v1/:path*',
        destination: `${backendUrl}/api/v1/:path*`,
      },
      {
        source: '/auth/login',
        destination: '/frontend_public_auth/auth_sign_in',
      },
      {
        source: '/auth/signup',
        destination: '/frontend_public_auth/auth_account_registration',
      },
      {
        source: '/auth/forgot-password',
        destination: '/frontend_public_auth/auth_password_recovery',
      },
      {
        source: '/auth/reset-password',
        destination: '/frontend_public_auth/auth_password_reset',
      },
      {
        source: '/public_auth',
        destination: '/frontend_public_auth',
      },
      {
        source: '/public_auth/:path*',
        destination: '/frontend_public_auth/:path*',
      },
      {
        source: '/frontend_public/public_auth',
        destination: '/frontend_public_auth',
      },
      {
        source: '/frontend_public/public_auth/auth_sign_in',
        destination: '/frontend_public_auth/auth_sign_in',
      },
      {
        source: '/frontend_public/public_auth/auth_account_registration',
        destination: '/frontend_public_auth/auth_account_registration',
      },
      {
        source: '/frontend_public/public_auth/auth_password_recovery',
        destination: '/frontend_public_auth/auth_password_recovery',
      },
      {
        source: '/frontend_public/public_auth/auth_password_reset',
        destination: '/frontend_public_auth/auth_password_reset',
      },
      {
        source: '/manager',
        destination: '/frontend_manager/manager_dashboard/dashboard_overview',
      },
      {
        source: '/manager/dashboard',
        destination: '/frontend_manager/manager_dashboard/dashboard_overview',
      },
      {
        source: '/manager/manager_dashboard',
        destination: '/frontend_manager/manager_dashboard/dashboard_overview',
      },
      {
        source: '/manager/reports',
        destination: '/frontend_manager/manager_dashboard/dashboard_reports',
      },
      {
        source: '/manager/dashboard_reports',
        destination: '/frontend_manager/manager_dashboard/dashboard_reports',
      },
      {
        source: '/manager/:path*',
        destination: '/frontend_manager/:path*',
      },
      {
        source: '/admin',
        destination: '/frontend_admin/admin_dashboard/dashboard_overview',
      },
      {
        source: '/admin/dashboard',
        destination: '/frontend_admin/admin_dashboard/dashboard_overview',
      },
      {
        source: '/admin/admin_dashboard',
        destination: '/frontend_admin/admin_dashboard/dashboard_overview',
      },
      {
        source: '/admin/reports',
        destination: '/frontend_admin/admin_dashboard/dashboard_reports',
      },
      {
        source: '/admin/dashboard_reports',
        destination: '/frontend_admin/admin_dashboard/dashboard_reports',
      },
      {
        source: '/admin/:path*',
        destination: '/frontend_admin/:path*',
      },
      {
        source: '/superadmin',
        destination: '/frontend_superadmin/superadmin_dashboard/dashboard_overview',
      },
      {
        source: '/superadmin/dashboard',
        destination: '/frontend_superadmin/superadmin_dashboard/dashboard_overview',
      },
      {
        source: '/superadmin/superadmin_dashboard',
        destination: '/frontend_superadmin/superadmin_dashboard/dashboard_overview',
      },
      {
        source: '/superadmin/:path*',
        destination: '/frontend_superadmin/:path*',
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/auth/login',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_libraries/libraries_onboarding_setup',
        destination: '/superadmin/superadmin_libraries/libraries_overview',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_setup-wizard',
        destination: '/superadmin/superadmin_libraries/libraries_overview',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_users/users_roles_permissions',
        destination: '/superadmin/superadmin_users/users_directory',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_subscriptions/subscriptions_active_subscribers',
        destination: '/superadmin/superadmin_subscriptions/subscriptions_overview',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_support/support_complaints',
        destination: '/superadmin/superadmin_support/support_tickets',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_communication/communication_whatsapp_logs',
        destination: '/superadmin/superadmin_communication/communication_notification_center?tab=logs',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_communication/communication_whatsapp_templates',
        destination: '/superadmin/superadmin_communication/communication_notification_center?tab=templates',
        permanent: false,
      },
      // 1. Data Backup Legacy to Module 14 redirects
      {
        source: '/superadmin/superadmin_system/system_backup_overview',
        destination: '/superadmin/superadmin_data/data_overview',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_system/system_backup_configuration',
        destination: '/superadmin/superadmin_data/data_backup_operations',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_system/system_backup_history',
        destination: '/superadmin/superadmin_data/data_restore_operations',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_system/system_backup_schedules',
        destination: '/superadmin/superadmin_data/data_backup_operations',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_system/system_data_export_jobs',
        destination: '/superadmin/superadmin_data/data_export_management',
        permanent: false,
      },
      // 2. Session Management Unification redirect
      {
        source: '/superadmin/superadmin_security/security_user_sessions',
        destination: '/superadmin/superadmin_security/security_active_sessions',
        permanent: false,
      },
      // 3. Billing Invoices Redundancy redirect
      {
        source: '/superadmin/superadmin_billing/billing_overview',
        destination: '/superadmin/superadmin_billing/billing_invoices',
        permanent: false,
      },
      // 4. Analytics Reports Redundancy redirects
      {
        source: '/superadmin/superadmin_analytics/analytics_overview',
        destination: '/superadmin/superadmin_analytics/analytics_platform_reports',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_analytics/analytics_financials',
        destination: '/superadmin/superadmin_analytics/analytics_billing_reports',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_analytics/analytics_usage_reports',
        destination: '/superadmin/superadmin_usage/usage_overview',
        permanent: false,
      },
      {
        source: '/superadmin/superadmin_analytics/analytics_security_reports',
        destination: '/superadmin/superadmin_security/security_overview',
        permanent: false,
      },
      // 5. Usage Quota Requests consolidation redirect
      {
        source: '/superadmin/superadmin_usage/usage_quota_requests',
        destination: '/superadmin/superadmin_usage/usage_overview',
        permanent: false,
      },
    ];
  },
};

export default withNextIntl(nextConfig);

