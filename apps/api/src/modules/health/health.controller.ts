import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheckResponse, isMascotSleepingHour, PAWFECT_THEME } from '@pawfect/shared';

@ApiTags('System Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({
    summary: 'Kiểm tra trạng thái hoạt động của Pawfect Care API & tâm trạng linh vật',
  })
  check(): HealthCheckResponse {
    const now = new Date();
    const sleeping = isMascotSleepingHour(now.getHours());

    return {
      status: 'ok',
      service: 'Pawfect Care API — Trung Tâm Chăm Sóc Thú Cưng Toàn Diện',
      version: '0.1.0',
      timestamp: now.toISOString(),
      mascotMood: sleeping ? 'SLEEPING_COZY' : 'AWAKE_PLAYFUL',
      themeName: `Pawfect Pastel (${PAWFECT_THEME.colors.primaryPeachPaw})`,
    };
  }
}
