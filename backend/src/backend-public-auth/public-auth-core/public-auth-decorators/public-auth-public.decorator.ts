// RESPONSIBILITY: Public-auth module artifact for public-auth-public.decorator.ts.
// FLOW: public-auth boundary -> public-auth-public.decorator.ts

import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
