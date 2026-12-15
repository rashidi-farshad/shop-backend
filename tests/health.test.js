import { describe, it, expect } from "vitest";
import request from "supertest";

import app from "../src/app.js";

describe("Health Check", () => {
  it("should return 200 when API is running", async () => {
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      message: "API is running",
    });
  });
});
