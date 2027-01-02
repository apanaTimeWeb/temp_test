import {
  resolveAssetRegisterErrorKey,
  resolveAssetRegisterErrorMessage,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterErrorHelpers';
import { escapeAssetsRegisterCsvCell } from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterExportHelpers';
import { describe, expect, it } from 'vitest';

describe('ManagerAssetsRegister helpers', () => {
  it('neutralizes CSV formula injection INSIDE quotes', () => {
    expect(escapeAssetsRegisterCsvCell('=CMD()')).toBe('"\'=CMD()"');
    expect(escapeAssetsRegisterCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(escapeAssetsRegisterCsvCell('-2*3')).toBe('"\'-2*3"');
    expect(escapeAssetsRegisterCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(escapeAssetsRegisterCsvCell('AC "Split" Unit')).toBe('"AC ""Split"" Unit"');
  });

  it('maps HTTP statuses and error codes to safe localized keys', () => {
    expect(resolveAssetRegisterErrorKey({ statusCode: 401 })).toBe('UNAUTHORIZED');
    expect(resolveAssetRegisterErrorKey({ statusCode: 403 })).toBe('FORBIDDEN');
    expect(resolveAssetRegisterErrorKey({ statusCode: 404 })).toBe('NOT_FOUND');
    expect(resolveAssetRegisterErrorKey({ statusCode: 409 })).toBe('CONFLICT');
    expect(resolveAssetRegisterErrorKey({ statusCode: 422 })).toBe('VALIDATION');
    expect(resolveAssetRegisterErrorKey({ statusCode: 429 })).toBe('RATE_LIMITED');
    expect(resolveAssetRegisterErrorKey({ errorCode: 'INVALID_RESPONSE_SCHEMA' })).toBe('INVALID_RESPONSE');
    expect(resolveAssetRegisterErrorKey({ statusCode: 504 })).toBe('TIMEOUT');
    expect(resolveAssetRegisterErrorKey({ statusCode: 503 })).toBe('NETWORK');
    expect(resolveAssetRegisterErrorKey({ statusCode: 500 })).toBe('SERVER');
    expect(resolveAssetRegisterErrorKey({ errorCode: 'ASSETS.REGISTER.CONFLICT', statusCode: 409 })).toBe('CONFLICT');
    expect(resolveAssetRegisterErrorKey({ errorCode: 'ASSETS.REGISTER.VALIDATION_FAILED', statusCode: 400 })).toBe('VALIDATION');
    expect(resolveAssetRegisterErrorKey({ errorCode: 'ASSETS.REGISTER.DATABASE_UNAVAILABLE', statusCode: 503 })).toBe('NETWORK');
    expect(resolveAssetRegisterErrorKey({ errorCode: 'IDEMPOTENCY.KEY_CONFLICT', statusCode: 409 })).toBe('CONFLICT');
    expect(resolveAssetRegisterErrorKey(new Error('raw internal stack'))).toBe('GENERIC_BODY');
  });

  it('preserves safe actionable 4xx backend messages while blocking 5xx, SQL, dotted codes, and raw Error leaks', () => {
    const tErrors = (key: string) => `ERR:${key}`;
    expect(
      resolveAssetRegisterErrorMessage(
        {
          statusCode: 409,
          errorCode: 'ASSETS.REGISTER.CONFLICT',
          message: 'Only disposed or retired assets can be deleted. Retire or dispose the asset first.',
        },
        tErrors,
      ),
    ).toBe('Only disposed or retired assets can be deleted. Retire or dispose the asset first.');
    expect(
      resolveAssetRegisterErrorMessage(
        {
          statusCode: 403,
          errorCode: 'ASSETS.REGISTER.FORBIDDEN',
          message: 'Requested branchId is outside JWT branch scope.',
        },
        tErrors,
      ),
    ).toBe('Requested branchId is outside JWT branch scope.');
    expect(
      resolveAssetRegisterErrorMessage(
        { statusCode: 500, errorCode: 'ASSETS.REGISTER.TRANSACTION_FAILED', message: 'SELECT * FROM admin_assets' },
        tErrors,
      ),
    ).toBe('ERR:SERVER');
    expect(
      resolveAssetRegisterErrorMessage(
        { statusCode: 409, errorCode: 'ASSETS.REGISTER.CONFLICT', message: 'ASSETS.REGISTER.CONFLICT' },
        tErrors,
      ),
    ).toBe('ERR:CONFLICT');
    expect(resolveAssetRegisterErrorMessage(new Error('raw internal stack'), tErrors)).toBe('ERR:GENERIC_BODY');
  });
});
