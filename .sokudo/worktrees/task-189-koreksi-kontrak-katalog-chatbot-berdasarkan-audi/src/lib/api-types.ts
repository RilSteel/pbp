
export type NoteMini = { name: string; emoji: string };

export type ParfumListItem = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  brandSlug?: string;
  accord: string;
  rating: number;
  longevity: string;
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
  concentration: string;
  totalReviews: number;
  sillage: string;
  projection: string;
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


export type CartItemDTO = {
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
