import { Controller, Get, Param, Query } from '@nestjs/common';
import { CurriculumService } from './curriculum.service.js';

@Controller('curriculum')
export class CurriculumController {
  constructor(private readonly curriculum: CurriculumService) {}

  @Get('tracks')
  listTracks() {
    return this.curriculum.listTracks();
  }

  @Get('tracks/:slug')
  getTrack(@Param('slug') slug: string) {
    return this.curriculum.getTrack(slug);
  }

  @Get('skills/:slug')
  getSkill(@Param('slug') slug: string) {
    return this.curriculum.getSkill(slug);
  }

  @Get('tasks')
  listTasks(@Query('track') track?: string) {
    return this.curriculum.listTasks(track);
  }

  @Get('tasks/:id')
  getTask(@Param('id') id: string) {
    return this.curriculum.getTask(id);
  }
}
