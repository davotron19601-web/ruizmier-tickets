import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';

const SIGUIENTE: Record<TicketStatus, TicketStatus | null> = {
  OPEN: 'IN_PROGRESS',
  IN_PROGRESS: 'RESOLVED',
  RESOLVED: null,
};

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateTicketDto) {
    return this.prisma.ticket.create({ data: dto });
  }

  findAll() {
    return this.prisma.ticket.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: number) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException(`El ticket ${id} no existe`);
    return ticket;
  }

  async update(id: number, dto: UpdateTicketDto) {
    await this.findOne(id);
    return this.prisma.ticket.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.ticket.delete({ where: { id } });
  }

  async cambiarEstado(id: number, nuevo: TicketStatus) {
    const ticket = await this.findOne(id);
    if (SIGUIENTE[ticket.status] !== nuevo) {
      throw new BadRequestException(
        `No se puede pasar de ${ticket.status} a ${nuevo}`,
      );
    }
    return this.prisma.ticket.update({
      where: { id },
      data: { status: nuevo },
    });
  }
}