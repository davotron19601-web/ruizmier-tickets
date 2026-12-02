import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { PrismaService } from '../prisma/prisma.service';

describe('TicketsService', () => {
  let service: TicketsService;

  const prismaMock = {
    ticket: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    service = module.get(TicketsService);
  });

  it('findOne lanza 404 si el ticket no existe', async () => {
    prismaMock.ticket.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('findOne devuelve el ticket si existe', async () => {
    prismaMock.ticket.findUnique.mockResolvedValue({ id: 1, status: 'OPEN' });

    const ticket = await service.findOne(1);

    expect(ticket.id).toBe(1);
  });

  it('cambiarEstado pasa de OPEN a IN_PROGRESS', async () => {
    prismaMock.ticket.findUnique.mockResolvedValue({ id: 1, status: 'OPEN' });
    prismaMock.ticket.update.mockResolvedValue({
      id: 1,
      status: 'IN_PROGRESS',
    });

    await service.cambiarEstado(1, 'IN_PROGRESS');

    expect(prismaMock.ticket.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { status: 'IN_PROGRESS' },
    });
  });

  it('cambiarEstado rechaza saltar de OPEN a RESOLVED', async () => {
    prismaMock.ticket.findUnique.mockResolvedValue({ id: 1, status: 'OPEN' });

    await expect(service.cambiarEstado(1, 'RESOLVED')).rejects.toThrow(
      BadRequestException,
    );
    expect(prismaMock.ticket.update).not.toHaveBeenCalled();
  });

  it('cambiarEstado rechaza cambiar un ticket ya RESOLVED', async () => {
    prismaMock.ticket.findUnique.mockResolvedValue({
      id: 1,
      status: 'RESOLVED',
    });

    await expect(service.cambiarEstado(1, 'OPEN')).rejects.toThrow(
      BadRequestException,
    );
    expect(prismaMock.ticket.update).not.toHaveBeenCalled();
  });
});