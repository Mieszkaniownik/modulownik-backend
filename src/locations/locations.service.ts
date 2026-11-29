import { Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";

import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import {
  CreateCampusDto,
  CreateDormDto,
  CreateFloorDto,
  CreateModuleDto,
  CreateRoomDto,
} from "./dto";

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 symbols
const INVITE_LENGTH = 8;
const INVALID_INVITE = "Invalid invite code";

export function generateInviteCode(): string {
  const bytes = randomBytes(INVITE_LENGTH);
  let code = "";
  for (const b of bytes) {
    code += INVITE_ALPHABET[b % 32]; // 256 % 32 === 0, no modulo bias
  }
  return code;
}

export function normalizeInviteCode(raw: string): string {
  return raw.replaceAll(/[\s-]/g, "").toUpperCase();
}

@Injectable()
export class LocationsService {
  constructor(private readonly database: DatabaseService) {}

  private async createOrConflict<T>(
    op: () => Promise<T>,
    message: string,
  ): Promise<T> {
    try {
      return await op();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException(message);
      }
      throw error;
    }
  }

  async createCampus(dto: CreateCampusDto) {
    return this.createOrConflict(
      () => this.database.campus.create({ data: dto }),
      "Campus with this name already exists",
    );
  }

  async getAllCampuses() {
    return this.database.campus.findMany({
      include: {
        dorms: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: { dorms: true, posts: true, events: true },
        },
      },
      orderBy: { name: "asc" },
    });
  }

  async getCampusById(id: string) {
    const campus = await this.database.campus.findUnique({
      where: { id },
      include: {
        dorms: {
          include: {
            _count: { select: { floors: true } },
          },
          orderBy: { name: "asc" },
        },
      },
    });

    if (!campus) {
      throw new NotFoundException("Campus not found");
    }

    return campus;
  }

  async createDorm(dto: CreateDormDto) {
    const campus = await this.database.campus.findUnique({
      where: { id: dto.campusId },
    });

    if (!campus) {
      throw new NotFoundException("Campus not found");
    }

    return this.createOrConflict(
      () => this.database.dorm.create({ data: dto }),
      "Dorm with this name already exists on this campus",
    );
  }

  async getAllDorms(campusId?: string) {
    return this.database.dorm.findMany({
      where: campusId ? { campusId } : undefined,
      include: {
        campus: { select: { id: true, name: true } },
        _count: { select: { floors: true, posts: true, events: true } },
      },
      orderBy: { name: "asc" },
    });
  }

  async getDormById(id: string) {
    const dorm = await this.database.dorm.findUnique({
      where: { id },
      include: {
        campus: true,
        floors: {
          include: {
            _count: { select: { modules: true } },
          },
          orderBy: { number: "asc" },
        },
      },
    });

    if (!dorm) {
      throw new NotFoundException("Dorm not found");
    }

    return dorm;
  }

  async createFloor(dto: CreateFloorDto) {
    const dorm = await this.database.dorm.findUnique({
      where: { id: dto.dormId },
    });

    if (!dorm) {
      throw new NotFoundException("Dorm not found");
    }

    const existingFloor = await this.database.floor.findUnique({
      where: {
        dormId_number: { dormId: dto.dormId, number: dto.number },
      },
    });

    if (existingFloor) {
      throw new ConflictException(
        "Floor with this number already exists in this dorm",
      );
    }

    return this.createOrConflict(
      () => this.database.floor.create({ data: dto }),
      "Floor with this number already exists in this dorm",
    );
  }

  async getFloorsByDorm(dormId: string) {
    return this.database.floor.findMany({
      where: { dormId },
      include: {
        modules: {
          include: {
            _count: { select: { rooms: true } },
          },
        },
        _count: { select: { posts: true, events: true } },
      },
      orderBy: { number: "asc" },
    });
  }

  async getFloorById(id: string) {
    const floor = await this.database.floor.findUnique({
      where: { id },
      include: {
        dorm: {
          include: { campus: true },
        },
        modules: {
          include: {
            rooms: true,
            _count: { select: { rooms: true } },
          },
        },
      },
    });

    if (!floor) {
      throw new NotFoundException("Floor not found");
    }

    return floor;
  }

  async createModule(dto: CreateModuleDto) {
    const floor = await this.database.floor.findUnique({
      where: { id: dto.floorId },
    });

    if (!floor) {
      throw new NotFoundException("Floor not found");
    }

    return this.createOrConflict(
      () => this.database.module.create({ data: dto }),
      "Module with this name already exists on this floor",
    );
  }

  async getModuleById(id: string) {
    const module = await this.database.module.findUnique({
      where: { id },
      include: {
        floor: {
          include: {
            dorm: {
              include: { campus: true },
            },
          },
        },
        rooms: {
          include: {
            residents: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    if (!module) {
      throw new NotFoundException("Module not found");
    }

    return module;
  }

  async getModulesByFloor(floorId: string) {
    return this.database.module.findMany({
      where: { floorId },
      include: {
        rooms: {
          include: {
            _count: { select: { residents: true } },
          },
          orderBy: { number: "asc" },
        },
        _count: { select: { rooms: true } },
      },
      orderBy: { name: "asc" },
    });
  }

  async getRoomsByModule(moduleId: string) {
    return this.database.room.findMany({
      where: { moduleId },
      include: {
        _count: { select: { residents: true } },
        residents: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { number: "asc" },
    });
  }

  async createRoom(dto: CreateRoomDto) {
    const module = await this.database.module.findUnique({
      where: { id: dto.moduleId },
    });

    if (!module) {
      throw new NotFoundException("Module not found");
    }

    return this.createOrConflict(
      () =>
        this.database.room.create({
          data: {
            number: dto.number,
            moduleId: dto.moduleId,
            capacity: dto.capacity || 2,
            inviteCode: generateInviteCode(),
          },
        }),
      "Room with this number already exists in this module",
    );
  }

  async getRoomInviteCode(roomId: string) {
    const room = await this.database.room.findUnique({
      where: { id: roomId },
      select: { id: true, number: true, inviteCode: true },
    });
    if (!room) {
      throw new NotFoundException("Room not found");
    }
    return room;
  }

  async regenerateRoomInviteCode(roomId: string) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.database.room.update({
          where: { id: roomId },
          data: { inviteCode: generateInviteCode() },
          select: { id: true, number: true, inviteCode: true },
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === "P2025") {
            throw new NotFoundException("Room not found");
          }
          if (error.code === "P2002") {
            continue;
          } // code collision, retry
        }
        throw error;
      }
    }
    throw new ConflictException("Could not generate a unique invite code");
  }

  async getRoomById(id: string) {
    const room = await this.database.room.findUnique({
      where: { id },
      include: {
        module: {
          include: {
            floor: {
              include: {
                dorm: {
                  include: { campus: true },
                },
              },
            },
          },
        },
        residents: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
            points: true,
          },
        },
      },
    });

    if (!room) {
      throw new NotFoundException("Room not found");
    }

    return room;
  }

  async joinRoomByInviteCode(userId: string, rawCode: string) {
    const code = normalizeInviteCode(rawCode);
    if (code.length !== INVITE_LENGTH) {
      throw new NotFoundException(INVALID_INVITE);
    }

    return this.database.$transaction(
      async (tx) => {
        const room = await tx.room.findUnique({
          where: { inviteCode: code },
          select: { id: true, capacity: true },
        });
        if (!room) {
          throw new NotFoundException(INVALID_INVITE);
        }

        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { roomId: true },
        });
        if (!user) {
          throw new NotFoundException("User not found");
        }
        if (user.roomId) {
          throw new ConflictException(
            "You already belong to a room; leave it first",
          );
        }

        const residents = await tx.user.count({ where: { roomId: room.id } });
        if (residents >= room.capacity) {
          throw new ConflictException("Room is at full capacity");
        }

        return tx.user.update({
          where: { id: userId },
          data: { roomId: room.id },
          select: this.userRoomSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private readonly userRoomSelect = {
    id: true,
    firstName: true,
    lastName: true,
    nickname: true,
    roomId: true,
    room: {
      include: {
        module: {
          include: {
            floor: { include: { dorm: { include: { campus: true } } } },
          },
        },
      },
    },
  } satisfies Prisma.UserSelect;

  async assignUserToRoom(userId: string, roomId: string) {
    const target = await this.database.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!target) {
      throw new NotFoundException("User not found");
    }

    const room = await this.database.room.findUnique({
      where: { id: roomId },
      include: { _count: { select: { residents: true } } },
    });

    if (!room) {
      throw new NotFoundException("Room not found");
    }

    if (room._count.residents >= room.capacity) {
      throw new ConflictException("Room is at full capacity");
    }

    return this.database.user.update({
      where: { id: userId },
      data: { roomId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        nickname: true,
        roomId: true,
        room: {
          include: {
            module: {
              include: {
                floor: {
                  include: {
                    dorm: {
                      include: { campus: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async removeUserFromRoom(userId: string) {
    return this.database.user.update({
      where: { id: userId },
      data: { roomId: null },
      select: { id: true, roomId: true },
    });
  }

  async getFullHierarchy() {
    return this.database.campus.findMany({
      include: {
        dorms: {
          include: {
            floors: {
              include: {
                modules: {
                  include: {
                    rooms: {
                      include: {
                        _count: { select: { residents: true } },
                      },
                    },
                  },
                },
              },
              orderBy: { number: "asc" },
            },
          },
          orderBy: { name: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });
  }
}
