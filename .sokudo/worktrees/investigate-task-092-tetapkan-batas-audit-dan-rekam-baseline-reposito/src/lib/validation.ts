import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  SHIPPING_COURIERS,
  serviceSchema,
} from "@/lib/validations/shipping";

export const COURIERS = SHIPPING_COURIERS;


export const createOrderSchema = z.object({
  channel: z.enum(["ONLINE", "POS"]).optional().default("ONLINE"),
  paymentMethod: z.enum(["cash", "midtrans", "qris", "bank_transfer"]).optional().default("cash"),
  recipientName: z.string().trim().min(2).max(100),
  recipientPhone: z.string().trim().min(8).max(20).optional(),
  fullAddress: z.string().trim().min(10).max(500).optional(),
  provinceName: z.string().trim().min(2).max(100).optional(),
  cityName: z.string().trim().min(2).max(100).optional(),
  districtName: z.string().trim().min(2).max(100).optional(),
  postalCode: z.string().trim().regex(/^[0-9]{5}$/, "Kode pos harus 5 digit angka").optional(),
  shippingCost: z.coerce.number().int().min(0).optional().default(0),
  rajaOngkirCityId: z.string().optional(),
  destinationId: z.string().regex(/^\d+$/).optional(),
  courier: z.enum(COURIERS).optional(),
  service: serviceSchema.optional(),
}).superRefine((data, ctx) => {
  if (data.channel === "ONLINE") {
    const required = [
      ["recipientPhone", "No. Telepon / HP"],
      ["fullAddress", "Alamat Lengkap"],
      ["provinceName", "Provinsi"],
      ["cityName", "Kota"],
      ["districtName", "Kecamatan"],
      ["postalCode", "Kode Pos"],
    ] as const;
    for (const [path, label] of required) {
      if (!data[path as keyof typeof data]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [path as string],
          message: `${label} wajib diisi untuk checkout ONLINE.`,
        });
      }
    }
  }
  if (data.channel === "POS" && data.paymentMethod !== "cash" && data.paymentMethod !== undefined) {
    if (!data.recipientPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["recipientPhone"],
        message: "No. HP wajib diisi untuk pembayaran non-tunai (follow-up).",
      });
    }
  }
});

export const createReviewSchema = z.object({
  parfumId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().min(10, "Review minimal 10 karakter").max(2000),
});

export const performanceVoteSchema = z.object({
  parfumId: z.string().min(1),
  longevity: z.number().int().min(1).max(5),
  sillage: z.number().int().min(1).max(5),
  projection: z.number().int().min(1).max(5),
});

export const helpfulVoteSchema = z.object({
  helpful: z.boolean(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "Password minimal 8 karakter").max(72),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Password minimal 8 karakter").max(72),
});

export const addToCartSchema = z.object({
  parfumId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0).max(20),
});

export const collectionSchema = z.object({
  parfumId: z.string().min(1),
});


export const parfumCreateSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().min(2).max(200).regex(/^[a-z0-9-]+$/),
  brandId: z.string().min(1),
  gender: z.enum(["UNISEX", "PRIA", "WANITA"]),
  concentration: z.string().min(1).max(100),
  sillage: z.enum(["Sedang", "Kuat", "Sangat Kuat"]),
  projection: z.enum(["Sedang", "Kuat", "Sangat Kuat"]),
  longevityLabel: z.string().min(1).max(100),
  year: z.number().int().min(1900).max(2100).nullable().optional(),
  description: z.string().trim().min(10).max(5000),
  dupeInfo: z.string().max(500).nullable().optional(),
  price: z.number().int().min(0).nullable().optional(),
  volume: z.number().int().min(1).nullable().optional(),
  weightGram: z.coerce.number().int().min(1).max(50000).optional(),
  stock: z.number().int().min(0),
  imageUrl: z.string().url().nullable().optional(),
});

export const parfumUpdateSchema = parfumCreateSchema.omit({ stock: true }).partial();

export const stockAdjustSchema = z.object({
  mode: z.enum(["delta", "target"]),
  delta: z.number().int().optional(),
  targetStock: z.number().int().min(0).optional(),
  reason: z.string().trim().min(10, "Alasan minimal 10 karakter").max(500),
}).superRefine((data, ctx) => {
  if (data.mode === "delta") {
    if (data.delta === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["delta"],
        message: "delta wajib diisi untuk mode delta.",
      });
    } else if (data.delta === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["delta"],
        message: "delta tidak boleh 0.",
      });
    }
    if (data.targetStock !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetStock"],
        message: "targetStock hanya untuk mode target.",
      });
    }
  } else {
    if (data.targetStock === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetStock"],
        message: "targetStock wajib diisi untuk mode target.",
      });
    }
    if (data.delta !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["delta"],
        message: "delta hanya untuk mode delta.",
      });
    }
  }
});

export const brandSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
});

export const noteSchema = z.object({
  label: z.string().trim().min(1).max(100),
  emoji: z.string().trim().min(1).max(16).optional(),
  imageUrl: z.string().url().nullable().optional(),
  category: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(2000),
  color: z.string().trim().min(1).max(100),
  accent: z.string().trim().min(1).max(50),
});

export const accordSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export const artikelSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: z.string().trim().min(2).max(200).regex(/^[a-z0-9-]+$/),
  tag: z.string().trim().min(1).max(100).optional(),
  author: z.string().trim().min(1).max(100).optional(),
  readTime: z.string().trim().min(1).max(50).optional(),
  excerpt: z.string().trim().min(10).max(1000),
  large: z.boolean().optional(),
  imageUrl: z.string().url().nullable().optional(),
  content: z.array(z.object({ type: z.enum(["PARAGRAPH", "HEADING", "CALLOUT"]), text: z.string().min(1) })).optional(),
});

export const artikelUpdateSchema = artikelSchema.partial();

export const webhookSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().length(128),
  transaction_id: z.string().min(1),
  transaction_status: z.string().min(1),
});


type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

export async function parseBody<T extends z.ZodType>(
  request: NextRequest,
  schema: T
): Promise<ParseResult<z.infer<T>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Body request bukan JSON valid." },
        { status: 400 }
      ),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const message =
      first && first.path.length > 0
        ? `${String(first.path[0])}: ${first.message}`
        : first?.message ?? "Data tidak valid.";

    return {
      ok: false,
      response: NextResponse.json({ error: message }, { status: 400 }),
    };
  }

  return { ok: true, data: parsed.data };
}

export function getQueryParam(searchParams: URLSearchParams, key: string): string | null {
  return searchParams.get(key);
}



export const shippingSearchSchema = z.strictObject({
  q: z.string().trim().min(3, "Kata kunci pencarian minimal 3 karakter"),
});

export const shippingCostSchema = z.strictObject({
  destinationId: z.string().regex(/^\d+$/, { error: "Destinasi tidak valid" }),
  weightGrams: z.coerce.number().int().min(1).max(50000),
  courier: z.enum(COURIERS),
});

export const shippingCheckoutSchema = z.strictObject({
  destinationId: z.string().regex(/^\d+$/, { error: "Destinasi tidak valid" }),
  courier: z.enum(COURIERS),
  service: serviceSchema,
  shippingCost: z.coerce.number().int().min(1),
});