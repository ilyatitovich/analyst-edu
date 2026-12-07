import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FeedbackService } from './feedback.service.js';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post('written')
  @UseGuards(JwtAuthGuard)
  reviewWritten(@Body() body: unknown) {
    return this.feedback.reviewWritten(body);
  }
}
