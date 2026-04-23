import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateDto } from './common/create.dto';
import { FindOneParams } from './common/params';
import { UpdateDto } from './common/update.dto';
import { WrongStatusException } from './exceptions/wrong-status.exception';
import { Task } from './task.entity';
import { CreateLabelDto } from './common/create-label.dto';
import { TaskLabel } from './task-label.entity';
import { findTaskParams } from './common/find-task.params';
import { PaginationParams } from './common/pagination.params';
import { PaginationResponse } from './common/pagination.response';
import { CurrentUserId } from '../users/decorators/current-uer-id.decorator';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  public async findAll(
    @Query() filters: findTaskParams,
    @Query() pagination: PaginationParams,
    @CurrentUserId() userId: string,
  ): Promise<PaginationResponse<Task>> {
    const [itmes, total] = await this.tasksService.findAll(
      filters,
      pagination,
      userId,
    );

    return {
      data: itmes,
      meta: {
        total,
        ...pagination,
      },
    };
  }

  @Get('/:id')
  public async findOne(
    @Param('id') params: FindOneParams,
    @CurrentUserId() userId: string,
  ): Promise<Task> {
    const task = await this.findOneOrFail(params.id);
    this.checkTaskOwnership(task, userId);

    return task;
  }

  @Post()
  public async create(
    @Body() createDto: CreateDto,
    @CurrentUserId() userId: string,
  ): Promise<Task> {
    return await this.tasksService.create(createDto, userId);
  }

  @Patch('/:id')
  public async update(
    @Param('id') params: FindOneParams,
    @Body() updateDto: UpdateDto,
    @CurrentUserId() userId: string,
  ): Promise<Task> {
    const task = await this.findOneOrFail(params.id);
    this.checkTaskOwnership(task, userId);
    try {
      return await this.tasksService.update(task, updateDto);
    } catch (error) {
      if (error instanceof WrongStatusException) {
        throw new BadRequestException(error.message);
      }

      throw error;
    }
  }

  @Delete('/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async deleteOne(
    @Param('id') params: FindOneParams,
    @CurrentUserId() userId: string,
  ): Promise<void> {
    const task = await this.findOneOrFail(params.id);
    this.checkTaskOwnership(task, userId);
    await this.tasksService.deleteOne(task);
  }

  @Post('/:id/labels')
  async addLabeles(
    @Param() { id }: FindOneParams,
    @Body() labels: CreateLabelDto[],
    @CurrentUserId() userId: string,
  ): Promise<Task> {
    const task = await this.findOneOrFail(id);
    this.checkTaskOwnership(task, userId);
    return await this.tasksService.addLabels(task, labels);
  }

  @Delete('/:id/labels')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteLabels(
    @Param() { id }: FindOneParams,
    @Body() labelNames: string[],
    @CurrentUserId() userId: string,
  ): Promise<void> {
    const task = await this.findOneOrFail(id);
    this.checkTaskOwnership(task, userId);
    await this.tasksService.deleteLabels(task, labelNames);
  }

  @Delete('/:taskId/labels/:labelId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteLabel(
    @Param() { id }: FindOneParams,
    @CurrentUserId() userId: string,
  ) {
    const label = await this.findOneLabelOrFail(id);
    this.checkTaskOwnership(label.task, userId);
    await this.tasksService.deleteOneLabel(label);
  }

  private async findOneOrFail(id: string): Promise<Task> {
    const task = await this.tasksService.findOne(id);

    if (!task) {
      throw new NotFoundException();
    }

    return task;
  }

  private async findOneLabelOrFail(id: string): Promise<TaskLabel> {
    const label = await this.tasksService.findOneLabel(id);

    if (!label) {
      throw new NotFoundException();
    }

    return label;
  }

  private checkTaskOwnership(task: Task, userId: string): void {
    if (task.userId !== userId) {
      throw new ForbiddenException('You can only access your tasks.');
    }
  }
}
