import { AuthService } from "./auth.service";

describe("AuthService.signUp", () => {
  const userService = { findOne: jest.fn(), create: jest.fn() };
  const database = { authToken: { create: jest.fn() } };
  const mail = {
    sendVerificationEmail: jest.fn(),
    sendAccountExistsEmail: jest.fn(),
  };
  const config = { get: jest.fn() };
  let service: AuthService;
  const dto = { email: "a@b.pl", password: "x" } as never;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new AuthService(
      userService as never,
      {} as never,
      database as never,
      mail as never,
      config as never,
    );
  });

  it("returns the same message for existing and new emails", async () => {
    userService.findOne.mockResolvedValueOnce({ id: "u1", email: "a@b.pl" });
    const existing = await service.signUp(dto);
    expect(userService.create).not.toHaveBeenCalled();
    expect(mail.sendAccountExistsEmail).toHaveBeenCalled();

    userService.findOne.mockResolvedValueOnce(null);
    userService.create.mockResolvedValue({ id: "u2", email: "a@b.pl" });
    const created = await service.signUp(dto);
    expect(created).toEqual(existing);
  });
});
