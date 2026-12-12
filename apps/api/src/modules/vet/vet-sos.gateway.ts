import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SosAlertCardDto } from '@pawfect/shared';

@WebSocketGateway({
  namespace: '/vet-clinic',
  cors: {
    origin: '*',
  },
})
export class VetSosGateway {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(VetSosGateway.name);

  @SubscribeMessage('join-clinic-branch')
  handleJoinBranch(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { branchId: string },
  ): void {
    if (payload?.branchId) {
      void client.join(`branch:${payload.branchId}`);
      this.logger.debug(`Vet/Reception client ${client.id} joined branch:${payload.branchId}`);
    }
  }

  @SubscribeMessage('join-pet-family')
  handleJoinPetFamily(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { petId: string },
  ): void {
    if (payload?.petId) {
      void client.join(`pet:${payload.petId}`);
    }
  }

  emitIncomingSos(alert: SosAlertCardDto): void {
    if (!this.server) return;
    this.server.to(`branch:${alert.branchId}`).emit('vet:sos-incoming', alert);
    this.server.emit('vet:sos-incoming-global', alert);
  }

  emitSosUpdated(alert: SosAlertCardDto): void {
    if (!this.server) return;
    this.server.to(`branch:${alert.branchId}`).emit('vet:sos-updated', alert);
    this.server.to(`pet:${alert.petId}`).emit('vet:sos-updated', alert);
  }

  emitFamilyMedicationSynced(
    petId: string,
    payload: {
      prescriptionItemId: string;
      medicineName: string;
      scheduledDate: string;
      scheduledTime: string;
      completedByName: string;
      completedAt: string;
    },
  ): void {
    if (!this.server) return;
    this.server.to(`pet:${petId}`).emit('vet:dose-completed', payload);
  }

  emitBoardingUpdate(
    petId: string,
    branchId: string,
    event: 'hotel:diary-posted' | 'hotel:treat-ordered',
    payload: unknown,
  ): void {
    if (!this.server) return;
    this.server.to(`pet:${petId}`).emit(event, payload);
    this.server.to(`branch:${branchId}`).emit(event, payload);
  }
}
