import { z } from "zod";

export const POSTGRES_INT_MAX = 2_147_483_647;

const requiredInteger = (message: string, minimum: number, maximum = POSTGRES_INT_MAX) =>
  z.preprocess(
    (value) =>
      value === null || (typeof value === "string" && value.trim() === "")
        ? undefined
        : value,
    z.coerce
      .number({ error: message })
      .int({ error: message })
      .min(minimum, { error: message })
      .max(maximum, { error: message }),
  );

const nullableInteger = (message: string, minimum: number, maximum = POSTGRES_INT_MAX) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.coerce
      .number({ error: message })
      .int({ error: message })
      .min(minimum, { error: message })
      .max(maximum, { error: message })
      .nullable(),
  );

const idSchema = z.string({ error: "Identitas harus berupa teks." }).trim().min(1, {
  error: "Identitas wajib diisi.",
});

const variantLabelSchema = z
  .string({ error: "Label ukuran wajib berupa teks." })
  .max(120, { error: "Label ukuran terlalu panjang." })
  .refine((value) => value.trim().length > 0, {
    error: "Label ukuran wajib diisi.",
  });

export const bottleVariantCreateSchema = z.strictObject({
  volumeMl: requiredInteger("Volume harus bilangan bulat positif.", 1),
  price: nullableInteger("Harga harus bilangan bulat non-negatif.", 0),
  stock: requiredInteger("Stok awal harus bilangan bulat non-negatif.", 0),
  weightGram: requiredInteger("Berat harus bilangan bulat 1 sampai 50000 gram.", 1, 50_000),
  isActive: z.boolean().default(true),
});

export type BottleVariantCreateInput = z.infer<typeof bottleVariantCreateSchema>;

const productSelectionBaseSchema = z.discriminatedUnion("mode", [
  z.strictObject({
    mode: z.literal("legacy"),
    inventoryKind: z.literal("LEGACY"),
    parfumId: idSchema,
    variantId: z.null(),
    variantIdSnapshot: z.null(),
    variantVolumeMl: z.null(),
    variantLabel: z.null(),
  }),
  z.strictObject({
    mode: z.literal("variant"),
    inventoryKind: z.literal("VARIANT"),
    parfumId: idSchema,
    variantId: idSchema,
    variantIdSnapshot: idSchema,
    variantVolumeMl: requiredInteger("Volume harus bilangan bulat positif.", 1),
    variantLabel: variantLabelSchema,
  }),
]);

export const productSelectionSchema = productSelectionBaseSchema.superRefine(
  (value, context) => {
    if (value.mode === "variant" && value.variantId !== value.variantIdSnapshot) {
      context.addIssue({
        code: "custom",
        path: ["variantIdSnapshot"],
        message: "Snapshot varian harus sama dengan identitas varian hidup.",
      });
    }
  },
);

export type ProductSelection = z.infer<typeof productSelectionSchema>;

export const inventoryIdentitySnapshotSchema = z
  .discriminatedUnion("inventoryKind", [
    z.strictObject({
      inventoryKind: z.literal("LEGACY"),
      variantId: z.null(),
      variantIdSnapshot: z.null(),
      variantVolumeMl: z.null(),
      variantLabel: z.null(),
    }),
    z.strictObject({
      inventoryKind: z.literal("VARIANT"),
      variantId: idSchema.nullable(),
      variantIdSnapshot: idSchema,
      variantVolumeMl: requiredInteger("Volume harus bilangan bulat positif.", 1),
      variantLabel: variantLabelSchema,
    }),
  ])
  .superRefine((value, context) => {
    if (value.inventoryKind === "VARIANT" && value.variantId !== null && value.variantId !== value.variantIdSnapshot) {
      context.addIssue({
        code: "custom",
        path: ["variantIdSnapshot"],
        message: "Snapshot varian harus sama dengan identitas varian hidup.",
      });
    }
  });

export type InventoryIdentitySnapshot = z.infer<typeof inventoryIdentitySnapshotSchema>;
