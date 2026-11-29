import { PrismaClient } from "@prisma/client";
import { hash } from "bcrypt";
import request from "supertest";
import type { App } from "supertest/types";

import type { INestApplication } from "@nestjs/common";
import { ValidationPipe } from "@nestjs/common";
import type { TestingModule } from "@nestjs/testing";
import { Test } from "@nestjs/testing";

import { AppModule } from "./../src/app.module";

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL_TEST,
});

async function createUser(
  email: string,
  roomId: string | null,
  extra: { isAdmin?: boolean } = {},
) {
  return prisma.user.create({
    data: {
      email,
      passwordHash: await hash("Password1!", 10),
      firstName: "Test",
      lastName: "User",
      isVerified: true,
      isAdmin: extra.isAdmin ?? false,
      roomId,
    },
  });
}

describe("Authorization (e2e)", () => {
  let app: INestApplication<App>;
  let moduleB: { id: string };
  let userB: { id: string };
  let expenseB: { id: string };
  beforeAll(async () => {
    process.env.DATABASE_URL = process.env.DATABASE_URL_TEST ?? "";

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix("api");
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidUnknownValues: true,
      }),
    );
    await app.init();

    await prisma.expense.deleteMany();
    await prisma.user.deleteMany();
    await prisma.room.deleteMany();
    await prisma.module.deleteMany();
    await prisma.floor.deleteMany();
    await prisma.dorm.deleteMany();
    await prisma.campus.deleteMany();

    const campus = await prisma.campus.create({
      data: { name: "Test Campus" },
    });

    async function buildModule(name: string) {
      const dorm = await prisma.dorm.create({
        data: { name: `D-${name}`, campusId: campus.id },
      });
      const floor = await prisma.floor.create({
        data: { number: 0, dormId: dorm.id },
      });
      const module_ = await prisma.module.create({
        data: { name, floorId: floor.id },
      });
      const room = await prisma.room.create({
        data: {
          number: `${name}R1`,
          moduleId: module_.id,
          inviteCode: `T${name}`.slice(0, 8).toUpperCase().padEnd(8, "X"),
        },
      });
      return { mod: module_, room };
    }

    const a = await buildModule("A");
    const b = await buildModule("B");
    moduleB = b.mod;

    await createUser("usera@example.com", a.room.id);
    userB = await createUser("userb@example.com", b.room.id);

    expenseB = await prisma.expense.create({
      data: {
        title: "Secret expense",
        amount: 100,
        category: "GROCERIES",
        type: "SHARED",
        paidById: userB.id,
        moduleId: moduleB.id,
      },
    });
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  async function login(email: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email, password: "Password1!" });
    return (res.body as { token: string }).token;
  }

  it("blocks a user from reading another module's expense", async () => {
    const token = await login("usera@example.com");

    await request(app.getHttpServer())
      .get(`/api/finance/expenses/${expenseB.id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(403);
  });

  it("allows a user to read their own module's expense", async () => {
    const token = await login("userb@example.com");

    await request(app.getHttpServer())
      .get(`/api/finance/expenses/${expenseB.id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
  });

  it("blocks listing another module's expenses via moduleId", async () => {
    const token = await login("usera@example.com");

    await request(app.getHttpServer())
      .get(`/api/finance/expenses?moduleId=${moduleB.id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(403);
  });

  it("rejects login for an unverified account", async () => {
    await prisma.user.create({
      data: {
        email: "unverified@example.com",
        passwordHash: await hash("Password1!", 10),
        firstName: "Un",
        lastName: "Verified",
        isVerified: false,
      },
    });

    await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "unverified@example.com", password: "Password1!" })
      .expect(401);
  });
});
