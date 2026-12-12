import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SpaAppointmentCardDto } from '@pawfect/shared';

@WebSocketGateway({
  namespace: '/spa-tracker',
  cors: {
    origin: '*',
  },
})
export class SpaTrackerGateway {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(SpaTrackerGateway.name);

  @SubscribeMessage('join-appointment')
  handleJoinAppointment(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { appointmentId: string },
  ): void {
    if (payload?.appointmentId) {
      void client.join(`appointment:${payload.appointmentId}`);
      this.logger.debug(`Client ${client.id} joined room appointment:${payload.appointmentId}`);
    }
  }

  @SubscribeMessage('join-branch')
  handleJoinBranch(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { branchId: string },
  ): void {
    if (payload?.branchId) {
      void client.join(`branch:${payload.branchId}`);
      this.logger.debug(`Client ${client.id} joined room branch:${payload.branchId}`);
    }
  }

  broadcastAppointmentEvent(
    event:
      | 'spa:precheck-submitted'
      | 'spa:precheck-confirmed'
      | 'spa:stage-updated'
      | 'spa:report-card-issued',
    appointment: SpaAppointmentCardDto,
  ): void {
    if (!this.server) return;
    this.server.to(`appointment:${appointment.id}`).emit(event, appointment);
    this.server.to(`branch:${appointment.branchId}`).emit(event, appointment);
  }
}
