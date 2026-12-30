import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  SHIPPING_COURIERS,
  serviceSchema,
} from "@/lib/validations/shipping";

export const COURIERS = SHIPPING_COURIERS;


export const profileUpdateSchema = z.object({
  name: z.string({ error: "Nama gak boleh kosong." }).trim()
    .min(1, "Nama gak boleh kosong.").max(50, "Nama maksimal 50 karakter."),
  image: z.string({ error: "Format foto gak valid." }).nullish(),
  website: z.string({ error: "Website harus URL http/https yang valid." }).refine((raw) => {
    if (raw.length > 200) return false;
    try {
      const url = new URL(raw);
      return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.length > 0;
    } catch {
      return false;
    }
  }, "Website harus URL http/https yang valid.").nullish(),
}, { error: "Payload profil harus berupa objek." });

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

const addressDestinationIdSchema = z.string().trim().regex(/^[0-9]{1,20}$/).nullable();
const addressFields = {
  label: z.string().trim().min(1).max(50),
  recipientName: z.string().trim().min(2).max(100),
  recipientPhone: z.string().trim().regex(/^(\+62|62|0)8[1-9][0-9]{6,10}$/),
  detailAddress: z.string().trim().min(10).max(500),
  provinceName: z.string().trim().min(2).max(100),
  cityName: z.string().trim().min(2).max(100),
  districtName: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().regex(/^[0-9]{5}$/),
  destinationId: addressDestinationIdSchema,
};

export const addressCreateSchema = z.strictObject({
  ...addressFields,
  destinationId: addressDestinationIdSchema.optional().default(null),
});

const addressLocationFields = [
  "provinceName", "cityName", "districtName", "postalCode", "destinationId",
] as const;

export const addressUpdateSchema = z.strictObject(addressFields).partial().superRefine((data, ctx) => {
  if (Object.keys(data).length === 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Minimal satu field wajib diisi." });
  }

  for (const [field, value] of Object.entries(data)) {
    if (value === undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message: "Field wajib memiliki nilai." });
    }
  }

  if (addressLocationFields.some((field) => Object.hasOwn(data, field))) {
    for (const field of addressLocationFields) {
      if (!Object.hasOwn(data, field)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field],
          message: "Semua field lokasi wajib dikirim bersama.",
        });
      }
    }
  }
});

export const addressSetDefaultSchema = z.strictObject({});

export const REVIEW_TEXT_MIN_LENGTH = 10;
export const REVIEW_TEXT_MAX_LENGTH = 2000;

export const reviewTextSchema = z.string({ error: "Review harus berupa teks" }).trim()
  .min(REVIEW_TEXT_MIN_LENGTH, "Review minimal 10 karakter")
  .max(REVIEW_TEXT_MAX_LENGTH, "Review maksimal 2000 karakter");

export const createReviewSchema = z.object({
  parfumId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  text: reviewTextSchema,
});

export const reviewUpdateSchema = z.object({
  text: reviewTextSchema,
  rating: createReviewSchema.shape.rating.optional(),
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
  password: z.string().min(8, "Password minimal 8 karakter").max(72, "Password maksimal 72 karakter"),
});

export const userRoleUpdateSchema = z.strictObject({
  role: z.enum(["user", "admin", "owner"]),
});

const profilePasswordSchema = z.string({ error: "Password harus berupa teks." }).refine(
  (value) => registerSchema.shape.password.safeParse(value).success,
  "Password harus 8 sampai 72 karakter.",
);

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string({ error: "Password lama harus berupa teks." })
    .min(1, "Password lama wajib diisi."),
  newPassword: profilePasswordSchema,
  confirmPassword: profilePasswordSchema,
}, { error: "Data ubah password tidak valid." }).refine(
  (value) => value.newPassword === value.confirmPassword,
  { path: ["confirmPassword"], message: "Konfirmasi password tidak sama." },
);

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: registerSchema.shape.password,
});

export const addToCartSchema = z.object({
  parfumId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20),
});

export const updateCartItemSchema = z.object({
  quantity: z.number({ error: "quantity harus berupa angka bulat." })
    .int("quantity harus berupa angka bulat.")
    .min(0, "quantity minimal 0.")
    .max(20, "quantity maksimal 20."),
}, { error: "Data pembaruan keranjang harus berupa objek." });

export const collectionSchema = z.object({
  parfumId: z.string().min(1),
});


const blankToNull = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? null : v;

const optionalUnknownText = (max: number) =>
  z
    .preprocess(blankToNull, z.string().trim().min(1).max(max).nullable())
    .optional();

const optionalUnknownSpec = z
  .preprocess(blankToNull, z.enum(["Sedang", "Kuat", "Sangat Kuat"]).nullable())
  .optional();

export const parfumCreateSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().min(2).max(200).regex(/^[a-z0-9-]+$/),
  brandId: z.string().min(1),
  gender: z.enum(["UNISEX", "PRIA", "WANITA"]),
  concentration: optionalUnknownText(100),
  sillage: optionalUnknownSpec,
  projection: optionalUnknownSpec,
  longevityLabel: optionalUnknownText(100),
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
  name: z.string({ error: "Nama brand harus berupa teks." }).trim()
    .min(2, "Nama brand minimal 2 karakter.")
    .max(100, "Nama brand maksimal 100 karakter."),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
}, { error: "Data brand harus berupa objek." });

export const noteSchema = z.object({
  label: z.string({ error: "Nama note harus berupa teks." }).trim()
    .min(1, "Nama note wajib diisi.").max(100, "Nama note maksimal 100 karakter."),
  emoji: z.string().trim().min(1).max(16).optional(),
  imageUrl: z.string({ error: "URL gambar harus berupa teks." })
    .url("URL gambar gak valid.").nullable().optional(),
  category: z.string({ error: "Kategori harus berupa teks." }).trim()
    .min(1, "Kategori wajib diisi.").max(100, "Kategori maksimal 100 karakter."),
  description: z.string({ error: "Deskripsi harus berupa teks." }).trim()
    .min(1, "Deskripsi wajib diisi.").max(2000, "Deskripsi maksimal 2000 karakter."),
  color: z.string({ error: "Warna harus berupa teks." }).trim()
    .min(1, "Warna wajib diisi.").max(100, "Warna maksimal 100 karakter."),
  accent: z.string({ error: "Aksen harus berupa teks." }).trim()
    .min(1, "Aksen wajib diisi.").max(50, "Aksen maksimal 50 karakter."),
}, { error: "Data note harus berupa objek." });

export const notePatchSchema = noteSchema.partial().extend({
  emoji: z.string({ error: "Emoji harus berupa teks." }).trim()
    .max(16, "Emoji maksimal 16 karakter.").optional(),
  imageUrl: z.preprocess((value) => value === "" ? null : value, noteSchema.shape.imageUrl),
});

export const accordSchema = z.object({
  name: z.string({ error: "Nama accord harus berupa teks." }).trim()
    .min(1, "Nama accord wajib diisi.")
    .max(100, "Nama accord maksimal 100 karakter."),
}, { error: "Data accord harus berupa objek." });

const supplierFields = {
  name: z.string().trim().min(2).max(150),
  contactName: z.string().trim().max(150).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email().or(z.literal("")).optional(),
  address: z.string().trim().max(5000).optional(),
  notes: z.string().trim().max(5000).optional(),
};

const supplierSchema = z.object(supplierFields);
export const supplierCreateSchema = supplierSchema;
export const supplierUpdateSchema = supplierSchema.extend({ isActive: z.boolean().optional() })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: "Minimal satu field harus diubah." });

const purchaseOrderItemSchema = z.object({
  brandId: z.string().trim().min(1).optional(),
  parfumId: z.string().trim().min(1).nullable().optional(),
  parfumName: z.string().trim().min(1).max(200).optional(),
  qtyOrdered: z.number().int().min(1),
  unitCost: z.number().int().min(1),
}).superRefine((item, context) => {
  if (!item.parfumId && !item.parfumName?.trim()) {
    context.addIssue({ code: "custom", message: "Nama parfum wajib diisi untuk item manual.", path: ["parfumName"] });
  }
  if (!item.parfumId && !item.brandId) {
    context.addIssue({ code: "custom", message: "Brand wajib dipilih untuk item manual.", path: ["brandId"] });
  }
  if (item.parfumId && item.parfumName !== undefined) {
    context.addIssue({ code: "custom", message: "Nama parfum katalog diambil dari data katalog.", path: ["parfumName"] });
  }
});

function hasUniquePoItems(items: Array<{ brandId?: string; parfumId?: string | null; parfumName?: string }>) {
  const keys = items.map((item) => item.parfumId
    ? `catalog:${item.parfumId}`
    : `manual:${item.brandId}:${item.parfumName?.trim().toLocaleLowerCase("id-ID")}`);
  return new Set(keys).size === keys.length;
}

export const purchaseOrderCreateSchema = z.object({
  supplierId: z.string().trim().min(1),
  note: z.string().trim().max(5000).nullable().optional(),
  items: z.array(purchaseOrderItemSchema).min(1).refine(hasUniquePoItems, "Satu parfum hanya boleh muncul sekali."),
});

export const purchaseOrderUpdateSchema = z.object({
  supplierId: z.string().trim().min(1).optional(),
  note: z.string().trim().max(5000).nullable().optional(),
  items: z.array(purchaseOrderItemSchema).min(1).refine(hasUniquePoItems, "Satu parfum hanya boleh muncul sekali.").optional(),
}).refine((data) => Object.keys(data).length > 0, { message: "Minimal satu field harus diubah." });

export const goodsReceiptCreateSchema = z.object({
  requestId: z.string().trim().min(1).max(200),
  note: z.string().trim().max(5000).nullable().optional(),
  items: z.array(z.object({
    purchaseOrderItemId: z.string().trim().min(1),
    qty: z.number().int().min(1),
  })).min(1).refine(
    (items) => new Set(items.map((item) => item.purchaseOrderItemId)).size === items.length,
    "Satu item PO hanya boleh muncul sekali per penerimaan."
  ),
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
  fraud_status: z.string().optional(),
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
