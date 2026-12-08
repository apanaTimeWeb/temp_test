import { Body, Controller, Header, Inject, Param, Post, Put, Req, Res, UseFilters, UseGuards } from '@nestjs/common';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { CorePlatformRequestService, newRequestId } from '@/core/http/services/core-platform-request.service.js';
import { CorePlatformJwtGuard } from '@/core/identity/guards/core-platform-jwt.guard.js';
import { parseDirectoryCommand, type DirectoryCommand } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-update-request.dto.js';
import type { LibraryRuntime } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-runtime.factory.js';

export const DIRECTORY_RUNTIME = Symbol('library-directory-runtime');
type Request = { headers: Record<string, string|undefined>; socket: { remoteAddress?: string } };
type Response = { setHeader(key: string,value: string): void };

@Controller('api/v1/superadmin/libraries/directory')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class LibraryDirectoryCommandController {
  constructor(@Inject(CorePlatformRequestService) private readonly requests: CorePlatformRequestService,
    @Inject(DIRECTORY_RUNTIME) private readonly runtime: LibraryRuntime) {}

  private async execute(kind: DirectoryCommand['kind'], id: string|undefined, req: Request, body: unknown, res: Response) {
    const caller = await this.requests.authenticate(req.headers.authorization, req.socket.remoteAddress, newRequestId(), 'write');
    const primary = req.headers['idempotency-key'], alias = req.headers['x-idempotency-key'];
    if (primary && alias && primary !== alias) throw Error('VALIDATION.DTO.FAILED');
    const key = primary ?? alias;
    if (!key) throw Error('VALIDATION.DTO.FAILED');
    const command = parseDirectoryCommand(kind,id,req.headers['if-match'],body);
    const operations = await this.runtime.forRequest({token:caller.accessToken,ipAddress:caller.ipAddress,requestId:caller.requestId});
    try {
      const result = await operations.executeCommand(key,command);
      const envelope = result.value.body as {requestId:string;data:{revision:number}};
      res.setHeader('X-Request-Id',envelope.requestId);
      res.setHeader('ETag','"'+envelope.data.revision+'"');
      if(result.cacheHeader) res.setHeader('X-Cache',result.cacheHeader);
      return envelope;
    } catch(error) {
      const db = error as {code?:string;constraint?:string};
      if(db?.code==='23505' && db.constraint==='UQ_libraries_code') throw Error('LIBRARY.CODE.CONFLICT');
      throw error;
    }
  }

  @Post()
  @Header('Cache-Control','no-store')
  create(@Req() req: Request,@Body() body: unknown,@Res({passthrough:true}) res: Response) {
    return this.execute('create',undefined,req,body,res);
  }

  @Put(':id')
  @Header('Cache-Control','no-store')
  replace(@Param('id') id: string,@Req() req: Request,@Body() body: unknown,@Res({passthrough:true}) res: Response) {
    return this.execute('replace',id,req,body,res);
  }

  @Put(':id/status')
  @Header('Cache-Control','no-store')
  setStatus(@Param('id') id: string,@Req() req: Request,@Body() body: unknown,@Res({passthrough:true}) res: Response) {
    return this.execute('status',id,req,body,res);
  }

  @Put(':id/settings')
  @Header('Cache-Control','no-store')
  setSettings(@Param('id') id: string,@Req() req: Request,@Body() body: unknown,@Res({passthrough:true}) res: Response) {
    return this.execute('settings',id,req,body,res);
  }
}
