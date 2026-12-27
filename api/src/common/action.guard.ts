import {
  applyDecorators,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
  UseGuards,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

const actionKey = "formaAction";

/** Prevents ordinary cross-site form posts from reading or changing records. */
@Injectable()
class ActionGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const expected = this.reflector.get<string>(actionKey, context.getHandler());
    const { headers } = context.switchToHttp().getRequest<{ headers: Record<string, unknown> }>();
    if (headers["x-forma-action"] !== expected) throw new ForbiddenException();
    return true;
  }
}

/** The route only answers requests that name this action in the X-Forma-Action header. */
export const Action = (name: string) =>
  applyDecorators(SetMetadata(actionKey, name), UseGuards(ActionGuard));
