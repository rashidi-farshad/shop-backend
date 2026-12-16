import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const services = vi.hoisted(() => ({
  getMyProfile: vi.fn(),
  updateMyProfile: vi.fn(),
  listMyAddresses: vi.fn(),
  getMyAddress: vi.fn(),
  createAddress: vi.fn(),
  updateAddress: vi.fn(),
  deleteAddress: vi.fn(),
  makeDefaultAddress: vi.fn(),
}));

vi.mock("../../src/modules/users/users.service.js", () => ({
  getMyProfile: services.getMyProfile,
  updateMyProfile: services.updateMyProfile,
}));
vi.mock("../../src/modules/addresses/addresses.service.js", () => ({
  listMyAddresses: services.listMyAddresses,
  getMyAddress: services.getMyAddress,
  createAddress: services.createAddress,
  updateAddress: services.updateAddress,
  deleteAddress: services.deleteAddress,
  makeDefaultAddress: services.makeDefaultAddress,
}));
vi.mock("../../src/middlewares/authenticate.js", () => ({
  default: (req, res, next) => {
    req.user = { id: 7, role: "customer" };
    next();
  },
}));

const { default: express } = await import("express");
const apiRoutes = (await import("../../src/routes/index.js")).default;
const { notFoundHandler } = await import("../../src/errors/notFoundHandler.js");
const { errorHandler } = await import("../../src/errors/errorHandler.js");

const app = express();
app.use(express.json());
app.use("/api/v1", apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

beforeEach(() => vi.clearAllMocks());

describe("Users API", () => {
  it("returns current user's profile", async () => {
    services.getMyProfile.mockResolvedValue({ id: 7, first_name: "Ali" });
    const res = await request(app).get("/api/v1/users/me");
    expect(res.status).toBe(200);
    expect(services.getMyProfile).toHaveBeenCalledWith(7);
  });

  it("updates profile after validation", async () => {
    services.updateMyProfile.mockResolvedValue({ id: 7, first_name: "Reza" });
    const res = await request(app)
      .patch("/api/v1/users/me")
      .send({ firstName: " Reza ", lastName: " Ahmadi " });
    expect(res.status).toBe(200);
    expect(services.updateMyProfile).toHaveBeenCalledWith(7, {
      firstName: "Reza",
      lastName: "Ahmadi",
    });
  });

  it("allows a partial profile update", async () => {
    services.updateMyProfile.mockResolvedValue({ id: 7, first_name: "Reza" });
    const res = await request(app)
      .patch("/api/v1/users/me")
      .send({ firstName: " Reza " });
    expect(res.status).toBe(200);
    expect(services.updateMyProfile).toHaveBeenCalledWith(7, {
      firstName: "Reza",
    });
  });

  it("rejects an empty profile update", async () => {
    const res = await request(app).patch("/api/v1/users/me").send({});
    expect(res.status).toBe(400);
    expect(services.updateMyProfile).not.toHaveBeenCalled();
  });

  it("rejects invalid profile data", async () => {
    const res = await request(app)
      .patch("/api/v1/users/me")
      .send({ firstName: "A", lastName: "B" });
    expect(res.status).toBe(400);
  });
});

describe("Addresses API", () => {
  const payload = {
    recipientName: "Ali Ahmadi",
    recipientPhone: "09123456789",
    province: "Tehran",
    city: "Tehran",
    postalCode: "1234567890",
    fullAddress: "Tehran, Example street, No 10",
  };

  it("lists addresses for authenticated user", async () => {
    services.listMyAddresses.mockResolvedValue([]);
    const res = await request(app).get("/api/v1/addresses");
    expect(res.status).toBe(200);
    expect(services.listMyAddresses).toHaveBeenCalledWith(7);
  });

  it("creates an address", async () => {
    services.createAddress.mockResolvedValue({ id: 3, ...payload });
    const res = await request(app).post("/api/v1/addresses").send(payload);
    expect(res.status).toBe(201);
    expect(services.createAddress).toHaveBeenCalledWith(7, payload);
  });

  it("rejects invalid postal code", async () => {
    const res = await request(app)
      .post("/api/v1/addresses")
      .send({ ...payload, postalCode: "123" });
    expect(res.status).toBe(400);
  });

  it("gets one address", async () => {
    services.getMyAddress.mockResolvedValue({ id: 3, ...payload });
    const res = await request(app).get("/api/v1/addresses/3");
    expect(res.status).toBe(200);
    expect(services.getMyAddress).toHaveBeenCalledWith(7, 3);
  });

  it("rejects malformed address id", async () => {
    const res = await request(app).get("/api/v1/addresses/abc");
    expect(res.status).toBe(400);
  });

  it("updates an address", async () => {
    services.updateAddress.mockResolvedValue({ id: 3, ...payload });
    const res = await request(app).patch("/api/v1/addresses/3").send(payload);

    expect(res.status).toBe(200);
    expect(services.updateAddress).toHaveBeenCalledWith(7, 3, payload);
  });

  it("rejects an empty address update", async () => {
    const res = await request(app).patch("/api/v1/addresses/3").send({});
    expect(res.status).toBe(400);
    expect(services.updateAddress).not.toHaveBeenCalled();
  });

  it("deletes an address", async () => {
    services.deleteAddress.mockResolvedValue({ id: 3 });
    const res = await request(app).delete("/api/v1/addresses/3");
    expect(res.status).toBe(200);
    expect(services.deleteAddress).toHaveBeenCalledWith(7, 3);
  });

  it("sets default address", async () => {
    services.makeDefaultAddress.mockResolvedValue({ id: 3, is_default: true });
    const res = await request(app).patch("/api/v1/addresses/3/default");
    expect(res.status).toBe(200);
    expect(services.makeDefaultAddress).toHaveBeenCalledWith(7, 3);
  });
});
