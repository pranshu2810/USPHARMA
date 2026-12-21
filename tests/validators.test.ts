import { describe, it, expect } from "vitest";
import { z } from "zod";
import { parseJsonBody } from "@/lib/validators";

const sampleSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  count: z.number().int().min(1),
});

describe("API Request Parsing & Size Guard (parseJsonBody)", () => {
  it("parses valid JSON matching schema", async () => {
    const req = new Request("http://localhost:3000/api/test", {
      method: "POST",
      body: JSON.stringify({ name: "  USA Pharma  ", count: 3 }),
    });
    const result = await parseJsonBody(req, sampleSchema);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({ name: "USA Pharma", count: 3 });
    }
  });

  it("returns HTTP 400 on schema validation error", async () => {
    const req = new Request("http://localhost:3000/api/test", {
      method: "POST",
      body: JSON.stringify({ name: "A", count: 0 }),
    });
    const result = await parseJsonBody(req, sampleSchema);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(400);
      const json = (await result.response.json()) as { error: string };
      expect(json.error).toBe("Name is required");
    }
  });

  it("returns HTTP 400 on malformed JSON", async () => {
    const req = new Request("http://localhost:3000/api/test", {
      method: "POST",
      body: "{bad-json",
    });
    const result = await parseJsonBody(req, sampleSchema);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(400);
    }
  });

  it("returns HTTP 413 when payload exceeds maxBytes", async () => {
    const req = new Request("http://localhost:3000/api/test", {
      method: "POST",
      body: JSON.stringify({ name: "x".repeat(500), count: 1 }),
    });
    const result = await parseJsonBody(req, sampleSchema, { maxBytes: 128 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(413);
    }
  });
});
