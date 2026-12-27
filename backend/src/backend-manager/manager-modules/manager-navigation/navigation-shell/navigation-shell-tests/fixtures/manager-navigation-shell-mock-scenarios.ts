// RESPONSIBILITY: Standard 8-state offline mock scenario catalog for manager-navigation/navigation-shell (Gate 9, Rule 19 Sec 20).
// FLOW: Harness / unit specs -> MANAGER_NAVIGATION_SHELL_MOCK_SCENARIOS

import { HttpStatus } from '@nestjs/common';

import {
  MANAGER_NAVIGATION_ERROR_CODES,
  MANAGER_NAVIGATION_MESSAGES,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-constants/manager-navigation-shell.constants.js';

export const MANAGER_NAVIGATION_SHELL_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    envelope: {
      success: true,
      message: MANAGER_NAVIGATION_MESSAGES.NOTIFICATIONS_LISTED,
      data: [
        {
          id: '66666666-6666-4666-8666-666666666601',
          title: 'Branch Alert',
          message: 'Morning shift check-in started.',
          description: 'Morning shift check-in started.',
          createdAt: '2026-12-27T08:00:00.000Z',
          category: 'Attendance',
          priority: 'info',
          isRead: false,
          read: false,
          branchName: 'Central Branch',
          branch: 'Central Branch',
        },
      ],
      requestId: 'mock-nav-active',
      statusCode: HttpStatus.OK,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    envelope: {
      success: true,
      message: MANAGER_NAVIGATION_MESSAGES.NOTIFICATIONS_LISTED,
      data: [],
      requestId: 'mock-nav-empty',
      statusCode: HttpStatus.OK,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    envelope: {
      success: false,
      message: MANAGER_NAVIGATION_ERROR_CODES.TENANT_CONTEXT_MISSING,
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: MANAGER_NAVIGATION_ERROR_CODES.TENANT_CONTEXT_MISSING,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: 'mock-nav-401',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    envelope: {
      success: false,
      message: 'AUTH.ACCESS.FORBIDDEN',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.ACCESS.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: 'mock-nav-403',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    envelope: {
      success: false,
      message: MANAGER_NAVIGATION_ERROR_CODES.NOTIFICATION_NOT_FOUND,
      data: null,
      error: 'NOT_FOUND',
      errorCode: MANAGER_NAVIGATION_ERROR_CODES.NOTIFICATION_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
      requestId: 'mock-nav-404',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    envelope: {
      success: false,
      message: 'Validation failed.',
      data: null,
      error: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: 'mock-nav-400',
      validationErrors: [{ field: 'branchId', message: 'branchId must be a UUID' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    envelope: {
      success: false,
      message: MANAGER_NAVIGATION_ERROR_CODES.DATABASE_UNAVAILABLE,
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: MANAGER_NAVIGATION_ERROR_CODES.DATABASE_UNAVAILABLE,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: 'mock-nav-500',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    envelope: {
      success: false,
      message: 'Request timed out.',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'NETWORK.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: 'mock-nav-504',
    },
  },
} as const;
