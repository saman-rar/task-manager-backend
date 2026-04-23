import { Injectable } from '@nestjs/common';
import { CreateDto } from './common/create.dto';
import { UpdateDto } from './common/update.dto';
import { Repository } from 'typeorm';
import { Task } from './task.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateLabelDto } from './common/create-label.dto';
import { TaskLabel } from './task-label.entity';
import { findTaskParams } from './common/find-task.params';
import { PaginationParams } from './common/pagination.params';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,

    @InjectRepository(TaskLabel)
    private readonly labelsRepository: Repository<TaskLabel>,
  ) {}

  public async findAll(
    filters: findTaskParams,
    pagination: PaginationParams,
    userId: string,
  ): Promise<[Task[], number]> {
    const query = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.labels', 'labels')
      .where('task.userId = :userId', { userId });

    if (filters.status) {
      query.andWhere('task.status = :status', {
        status: filters.status,
      });
    }

    if (filters.search?.trim()) {
      const subQuery = query
        .subQuery()
        .select('labels.taskId')
        .from('task_label', 'labels')
        .where('labels.name IN (:...names)', { names: filters.labels })
        .getQuery();

      query.andWhere(`task.id IN ${subQuery}`);
    }

    if (filters.labels?.length) {
      query.andWhere('labels.name IN (:...names)', { names: filters.labels });
    }

    query.orderBy(`task.${filters.sortBy}`, filters.sortOrder);

    query.skip(pagination.offset).limit(pagination.limit);

    return query.getManyAndCount();
  }

  public async findOne(id: string): Promise<Task | null> {
    return await this.tasksRepository.findOne({
      where: { id },
      relations: ['labels'],
    });
  }

  public async create(createDto: CreateDto, userId: string): Promise<Task> {
    if (createDto.labels) {
      createDto.labels = this.getUniqueLabels(createDto.labels);
    }
    return await this.tasksRepository.save({
      ...createDto,
      userId,
    });
  }

  public async update(task: Task, updateDto: UpdateDto): Promise<Task> {
    if (updateDto.labels) {
      updateDto.labels = this.getUniqueLabels(updateDto.labels);
    }

    Object.assign(task, updateDto);
    return await this.tasksRepository.save(task);
  }

  public async deleteOne(task: Task): Promise<void> {
    await this.tasksRepository.delete(task.id);
  }

  public async findOneLabel(id: string): Promise<TaskLabel | null> {
    return await this.labelsRepository.findOneBy({ id });
  }

  public async deleteOneLabel(label: TaskLabel): Promise<void> {
    await this.labelsRepository.delete(label.id);
  }

  public async addLabels(
    task: Task,
    labelDtos: CreateLabelDto[],
  ): Promise<Task> {
    const existingNames = new Set(task.labels.map((label) => label.name));

    const labels = this.getUniqueLabels(labelDtos)
      .filter((dto) => !existingNames.has(dto.name))
      .map((label) => this.labelsRepository.create(label));

    if (labels.length) {
      task.labels = [...task.labels, ...labels];
      return await this.tasksRepository.save(task);
    }

    return task;
  }

  public async deleteLabels(
    task: Task,
    labelsToRemove: string[],
  ): Promise<Task> {
    task.labels = task.labels.filter(
      (label) => !labelsToRemove.includes(label.name),
    );

    return await this.tasksRepository.save(task);
  }

  private getUniqueLabels(labelDtos: CreateLabelDto[]): CreateLabelDto[] {
    const uniqueNames = [...new Set(labelDtos.map((label) => label.name))];

    return uniqueNames.map((name) => ({ name }));
  }
}
