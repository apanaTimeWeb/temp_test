// RESPONSIBILITY: Behavioral unit tests for SuperadminValidationPipe (whitelist, forbidNonWhitelisted, transform).

import assert from 'node:assert/strict';
import test from 'node:test';

import { BadRequestException } from '@nestjs/common';
import { IsInt, IsString } from 'class-validator';

import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

class SampleDto {
  @IsString()
  name!: string;

  @IsInt()
  limit!: number;
}

test('SuperadminValidationPipe transforms valid payloads and rejects unknown or invalid fields', async () => {
  const pipe = new SuperadminValidationPipe();
  const ok = (await pipe.transform({ name: 'test', limit: '25' }, { type: 'body', metatype: SampleDto })) as SampleDto;
  assert.equal(ok.name, 'test');
  assert.equal(ok.limit, 25);

  await assert.rejects(
    () => pipe.transform({ name: 'test', limit: 10, extraField: true }, { type: 'body', metatype: SampleDto }),
    (err: unknown) => err instanceof BadRequestException,
  );
  await assert.rejects(
    () => pipe.transform({ name: 123, limit: 'bad' }, { type: 'body', metatype: SampleDto }),
    (err: unknown) => err instanceof BadRequestException,
  );
});
