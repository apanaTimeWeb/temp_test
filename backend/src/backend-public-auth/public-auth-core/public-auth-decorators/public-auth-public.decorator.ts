// RESPONSIBILITY: Public route metadata decorator for unauthenticated auth endpoints (Rule 0G).
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
