import { NextResponse } from "next/server";
import { z } from "zod";

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be 128 characters or fewer")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter")
  .regex(/[a-z]/, "Password must include at least one lowercase letter")
  .regex(/[0-9]/, "Password must include at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must include at least one special character");

export const loginSchema = z.object({
  identifier: z.string().trim().min(2, "Email or employee code is required").max(150),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits").optional().or(z.literal("")),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(150),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(20).max(200).optional(),
    email: z.string().trim().email().max(150).optional(),
    otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits").optional(),
    newPassword: strongPasswordSchema,
  })
  .refine((d) => Boolean(d.token) || Boolean(d.email && d.otp), {
    message: "Provide a valid reset link token or your email and 6-digit OTP.",
  });

export const activateAccountSchema = z
  .object({
    token: z.string().trim().min(20).max(200).optional(),
    email: z.string().trim().email().max(150).optional(),
    otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits").optional(),
    password: strongPasswordSchema,
  })
  .refine((d) => Boolean(d.token) || Boolean(d.email && d.otp), {
    message: "Provide a valid invitation token or your email and 6-digit OTP.",
  });

export const otpRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(150),
  purpose: z.enum(["LOGIN_OTP", "EMAIL_VERIFY", "PASSWORD_RESET"]).default("LOGIN_OTP"),
});

export const otpVerifySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(150),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
  purpose: z.enum(["LOGIN_OTP", "EMAIL_VERIFY"]).default("LOGIN_OTP"),
});

export const ingredientInputSchema = z.object({
  section: z.string().trim().min(1).max(100).default("Key Ingredients"),
  name: z.string().trim().min(1, "Ingredient name is required").max(200),
  strength: z.string().trim().max(100).optional().nullable(),
  unit: z.string().trim().max(50).optional().nullable(),
  sortOrder: z.number().int().min(0).default(0),
});

export const productCreateUpdateSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  sku: z.string().trim().max(64).optional().nullable(),
  genericName: z.string().trim().max(180).optional().nullable(),
  productType: z.string().trim().max(120).optional().nullable(),
  dosageForm: z.string().trim().min(2, "Dosage form is required").max(80),
  category: z.string().trim().min(2, "Category is required").max(100),
  packSize: z.string().trim().max(80).optional().nullable(),
  mrpLabel: z.string().trim().max(80).optional().nullable(),
  mrpAmount: z.number().nonnegative().optional().nullable(),
  gstRate: z.number().min(0).max(100).optional().nullable(),
  shortSummary: z.string().trim().max(400).optional().nullable(),
  description: z.string().trim().max(5000).optional().nullable(),
  indications: z.string().trim().max(3000).optional().nullable(),
  dosageInstructions: z.string().trim().max(2000).optional().nullable(),
  sideEffects: z.string().trim().max(2000).optional().nullable(),
  warnings: z.string().trim().max(2000).optional().nullable(),
  storageInstructions: z.string().trim().max(1000).optional().nullable(),
  regulatoryInfo: z.string().trim().max(1000).optional().nullable(),
  manufacturerInfo: z.string().trim().max(1000).optional().nullable(),
  isPrescriptionRequired: z.boolean().default(false),
  primaryImageUrl: z.string().trim().max(500).optional().nullable(),
  primaryImageAlt: z.string().trim().max(200).optional().nullable(),
  verificationNote: z.string().trim().max(1000).optional().nullable(),
  ingredients: z.array(ingredientInputSchema).optional(),
  submitForApproval: z.boolean().optional(),
  changeNote: z.string().trim().max(500).optional().nullable(),
});

export const productWorkflowActionSchema = z.object({
  action: z.enum(["SUBMIT_FOR_APPROVAL", "APPROVE", "REJECT", "PUBLISH", "UNPUBLISH", "ARCHIVE"]),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export async function readJsonWithLimit<T = unknown>(
  request: Request,
  maxBytes = 65536
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const lenHeader = request.headers.get("content-length");
  if (lenHeader && Number(lenHeader) > maxBytes) {
    return { ok: false, status: 413, error: "Request payload exceeds maximum allowed size." };
  }
  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    return { ok: false, status: 413, error: "Request payload exceeds maximum allowed size." };
  }
  try {
    return { ok: true, data: JSON.parse(raw) as T };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload." };
  }
}

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  options?: { maxBytes?: number; fallbackError?: string }
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const jsonBody = await readJsonWithLimit(request, options?.maxBytes ?? 65536);
  if (!jsonBody.ok) {
    return {
      ok: false,
      response: NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status }),
    };
  }
  const parsed = schema.safeParse(jsonBody.data);
  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            options?.fallbackError ||
            "Invalid request payload",
        },
        { status: 400 }
      ),
    };
  }
  return { ok: true, data: parsed.data };
}

export const contactEnquirySchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email address is required").max(150),
  phone: z.string().trim().max(30).optional().nullable(),
  organization: z.string().trim().max(160).optional().nullable(),
  enquiryType: z
    .enum(["GENERAL", "BUSINESS_PARTNERSHIP", "PRODUCT_ENQUIRY", "QUALITY_REGULATORY"])
    .default("GENERAL"),
  productId: z.string().trim().optional().nullable(),
  subject: z.string().trim().min(3, "Subject is required").max(200),
  message: z.string().trim().min(10, "Please provide at least 10 characters").max(3000),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: "Please confirm the Privacy Policy & Non-Clinical Data notice before submitting.",
  }),
});

export const visitReportSubmitSchema = z.object({
  assignmentId: z.string().trim().optional().nullable(),
  doctorChemistId: z.string().trim().min(1, "Doctor or chemist selection is required"),
  visitDate: z.string().trim().min(1, "Visit date is required"),
  checkInTime: z.string().trim().max(40).optional().nullable(),
  locationNote: z.string().trim().max(250).optional().nullable(),
  feedback: z.string().trim().min(5, "Visit feedback is required").max(2000),
  remarks: z.string().trim().max(2000).optional().nullable(),
  productsDetailed: z.array(z.string().trim().max(160)).default([]),
  samplesGiven: z.string().trim().max(500).optional().nullable(),
  followUpDate: z.string().trim().optional().nullable(),
});

export const visitReportReviewSchema = z.object({
  approvalStatus: z.enum(["APPROVED", "REJECTED"]),
  reviewComment: z.string().trim().max(1000).optional().nullable(),
});

export const employeeCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(150),
  employeeCode: z.string().trim().min(2).max(40),
  phone: z.string().trim().max(30).optional().nullable(),
  password: strongPasswordSchema.optional().or(z.literal("")),
  sendInvite: z.boolean().default(true),
  roleCode: z.enum(["EMPLOYEE", "ADMIN"]).default("EMPLOYEE"),
  territoryId: z.string().trim().optional().nullable(),
  designation: z.string().trim().min(2).max(100).default("Field Officer"),
  dailyVisitTarget: z.number().int().min(1).max(100).default(8),
  monthlyVisitTarget: z.number().int().min(1).max(3000).default(160),
  managerName: z.string().trim().max(120).optional().nullable(),
});

export const employeeUpdateSchema = z.object({
  employeeId: z.string().trim().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(150).optional(),
  employeeCode: z.string().trim().min(2).max(40).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  password: strongPasswordSchema.optional().or(z.literal("")),
  territoryId: z.string().trim().optional().nullable(),
  designation: z.string().trim().min(2).max(100).optional(),
  dailyVisitTarget: z.number().int().min(1).max(100).optional(),
  monthlyVisitTarget: z.number().int().min(1).max(3000).optional(),
  managerName: z.string().trim().max(120).optional().nullable(),
  status: z.enum(["INVITED", "ACTIVE", "SUSPENDED", "DEACTIVATED"]).optional(),
  isActive: z.boolean().optional(),
});

export const doctorChemistSchema = z.object({
  type: z.enum(["DOCTOR", "CHEMIST", "STOCKIST"]),
  name: z.string().trim().min(2).max(160),
  specialtyOrStoreType: z.string().trim().max(120).optional().nullable(),
  qualification: z.string().trim().max(120).optional().nullable(),
  clinicOrFirmName: z.string().trim().max(180).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal("")).nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  territoryId: z.string().trim().optional().nullable(),
  registrationNumber: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const territorySchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  region: z.string().trim().max(100).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const visitAssignmentSchema = z.object({
  employeeId: z.string().trim().min(1),
  doctorChemistId: z.string().trim().min(1),
  territoryId: z.string().trim().optional().nullable(),
  assignedDate: z.string().trim().min(1),
  priority: z.enum(["HIGH", "NORMAL", "LOW"]).default("NORMAL"),
  objective: z.string().trim().max(500).optional().nullable(),
});
