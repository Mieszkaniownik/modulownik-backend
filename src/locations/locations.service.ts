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

@Injectable()
export class LocationsService {
  constructor(private readonly database: DatabaseService) {}

  async createCampus(dto: CreateCampusDto) {
    return this.database.campus.create({ data: dto });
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

    return this.database.dorm.create({ data: dto });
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

    return this.database.floor.create({ data: dto });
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

    return this.database.module.create({ data: dto });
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

    return this.database.room.create({
      data: {
        number: dto.number,
        moduleId: dto.moduleId,
        capacity: dto.capacity || 2,
      },
    });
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

  async assignUserToRoom(userId: string, roomId: string) {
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
      include: {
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
