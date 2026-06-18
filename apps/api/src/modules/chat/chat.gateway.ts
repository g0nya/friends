import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { AppConfig } from '../../config/configuration';
import { AccessPayload } from '../auth/token.service';

// JWT is verified during the handshake; unauthenticated sockets are disconnected.
@WebSocketGateway({
  namespace: '/chat',
  cors: { origin: process.env.CORS_ORIGINS?.split(',') ?? true, credentials: true },
})
export class ChatGateway implements OnGatewayConnection {
  private readonly logger = new Logger(ChatGateway.name);
  @WebSocketServer() server!: Server;

  constructor(
    private readonly chat: ChatService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  handleConnection(client: Socket): void {
    try {
      const token =
        (client.handshake.auth?.token as string) ||
        client.handshake.headers.authorization?.replace('Bearer ', '');
      if (!token) throw new Error('No token');
      const secret = this.config.get<AppConfig['jwt']>('jwt')!.accessSecret;
      const payload = this.jwt.verify<AccessPayload>(token, { secret });
      client.data.userId = payload.sub;
    } catch {
      client.emit('error', 'Unauthorized');
      client.disconnect(true);
    }
  }

  @SubscribeMessage('join')
  async onJoin(@ConnectedSocket() client: Socket, @MessageBody() eventId: string): Promise<void> {
    try {
      await this.chat.assertChatAccess(eventId, client.data.userId);
      await client.join(`event:${eventId}`);
      client.emit('joined', eventId);
    } catch {
      client.emit('error', 'Forbidden');
    }
  }

  @SubscribeMessage('message')
  async onMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { eventId: string; body: string },
  ): Promise<void> {
    const msg = await this.chat.post(payload.eventId, client.data.userId, payload.body);
    this.server.to(`event:${payload.eventId}`).emit('message', msg);
  }
}
