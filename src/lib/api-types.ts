
export type NoteMini = { name: string; emoji: string };

export type ParfumListItem = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  brandSlug?: string;
  accord: string;
  rating: number;
  longevity: string | null;
  emoji: string;
  bgGradient: string;
  large: boolean;
  imageUrl: string | null;
  price?: number | null;
  stock: number;
};

export type ListMeta = {
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
};

export type ParfumListResponse = ListMeta & { items: ParfumListItem[] };

export type ParfumReviewDTO = {
  id: string;
  userId: string;
  user: string;
  avatar: string;
  rating: number;
  date: string;
  text: string;
  helpful: number;
  verifiedPurchase: boolean;
};

export type ParfumDetailResponse = ParfumListItem & {
  year?: number;
  concentration: string | null;
  totalReviews: number;
  sillage: string | null;
  projection: string | null;
  gender: "Unisex" | "Pria" | "Wanita";
  description: string;
  dupeInfo?: string;
  price?: number;
  volume?: number;
  stock: number;
  notes: {
    top: NoteMini[];
    middle: NoteMini[];
    base: NoteMini[];
  };
  performance: {
    longevity: number | null;
    sillage: number | null;
    projection: number | null;
  };
  totalPerformanceVotes: number;
  reviews: ParfumReviewDTO[];
};

export type ArtikelListItem = {
  id: string;
  slug: string;
  title: string;
  tag: string;
  readTime: string;
  date: string;
  emoji: string;
  bgGradient: string;
  excerpt: string;
  large: boolean;
  views: number;
  likes: number;
  imageUrl: string | null;
};

export type ArtikelListResponse = ListMeta & { items: ArtikelListItem[] };

export type ArtikelContentBlockDTO =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "callout"; text: string };

export type ArtikelDetailResponse = ArtikelListItem & {
  author: string;
  content: ArtikelContentBlockDTO[];
};


export type CatalogProductMode = "legacy" | "variant";
export type InventoryKind = "LEGACY" | "VARIANT";

export type BottleVariantDTO = {
  id: string;
  parfumId: string;
  volumeMl: number;
  price: number | null;
  stock: number;
  weightGram: number;
  isActive: boolean;
};

export type VariantCatalogDTO = {
  mode: "variant";
  hasVariants: true;
  variants: BottleVariantDTO[];
};

export type LegacyCatalogDTO = {
  mode: "legacy";
  hasVariants: false;
  variants: [];
};

export type CatalogVariantModeDTO = VariantCatalogDTO | LegacyCatalogDTO;

export type ProductSelectionDTO =
  | {
      mode: "legacy";
      inventoryKind: "LEGACY";
      parfumId: string;
      variantId: null;
      variantIdSnapshot: null;
      variantVolumeMl: null;
      variantLabel: null;
    }
  | {
      mode: "variant";
      inventoryKind: "VARIANT";
      parfumId: string;
      variantId: string;
      variantIdSnapshot: string;
      variantVolumeMl: number;
      variantLabel: string;
    };

export type LegacyIdentitySnapshotDTO = Readonly<{
  inventoryKind: "LEGACY";
  variantId: null;
  variantIdSnapshot: null;
  variantVolumeMl: null;
  variantLabel: null;
}>;

export type VariantIdentitySnapshotDTO = Readonly<{
  inventoryKind: "VARIANT";
  variantId: string | null;
  variantIdSnapshot: string;
  variantVolumeMl: number;
  variantLabel: string;
}>;

export type InventoryIdentitySnapshotDTO =
  | LegacyIdentitySnapshotDTO
  | VariantIdentitySnapshotDTO;

export type OrderVariantSnapshotDTO = VariantIdentitySnapshotDTO & {
  parfumId: string | null;
  parfumName: string;
  priceAtOrder: number;
  weightGramsSnapshot: number | null;
};

export type StockMovementVariantSnapshotDTO = VariantIdentitySnapshotDTO & {
  parfumId: string | null;
  parfumName: string;
};

export type PurchaseOrderVariantItemDTO = VariantIdentitySnapshotDTO & {
  parfumId: string | null;
  parfumName: string;
  brandId: string | null;
  brandName: string | null;
};


export type CartResponse = {
  items: CartItemDTO[];
  subtotal: number;
  totalItems: number;
  totalWeightGram: number;
};

export type OrderListItem = {
  id: string;
  status: string;
  channel: string;
  total: number;
  itemCount: number;
  createdAt: string;
};

export type OrderListMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type OrderItemDTO = {
  id: string;
  parfumId: string | null;
  parfumName: string;
  priceAtOrder: number;
  quantity: number;
  weightGramsSnapshot: number | null;
};

type CartItemCommonDTO = {
  id: string;
  parfumId: string;
  parfumName: string;
  parfumPrice: number | null;
  parfumImage: string | null;
  parfumEmoji: string;
  parfumSlug: string;
  parfumWeightGram: number;
  quantity: number;
};

export type CartItemLegacyDTO = CartItemCommonDTO & LegacyIdentitySnapshotDTO;

export type CartItemVariantDTO = CartItemCommonDTO & VariantIdentitySnapshotDTO;

export type CartItemDTO = CartItemLegacyDTO | CartItemVariantDTO;

export type OrderItemVariantDTO = OrderVariantSnapshotDTO & {
  id: string;
  quantity: number;
};

export type OrderDetailResponse = {
  id: string;
  status: string;
  channel: string;
  paymentMethod: string | null;
  paymentTransactionId: string | null;
  paymentStatus: string | null;
  userEmailSnapshot: string | null;
  recipientName: string | null;
  recipientPhone: string | null;
  fullAddress: string | null;
  provinceName: string | null;
  cityName: string | null;
  districtName: string | null;
  postalCode: string | null;
  subtotal: number;
  shippingCost: number | null;
  rajaOngkirCityId: string | null;
  courier: string | null;
  service: string | null;
  total: number;
  items: OrderItemDTO[];
  createdAt: string;
  expiresAt: string | null;
  paidAt: string | null;
  processingAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  trackingNumber: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  processedBy: string | null;
  timeline?: { status: string; at: string }[];
};
