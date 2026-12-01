import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Viewer = {
  signedIn: boolean;
  userId: string | null;
  username: string | null;
  bookmarked: boolean;
  following: boolean;
  isOwner: boolean;
  isSelf: boolean;
  canReview: boolean;
  tooNew: boolean;
  myReview: { rating: number; body: string } | null;
  helpful: string[]; // review ids this viewer marked helpful
};

const signedOut: Viewer = { signedIn: false, userId: null, username: null, bookmarked: false, following: false, isOwner: false, isSelf: false, canReview: false, tooNew: false, myReview: null, helpful: [] };

/** What the signed-in person has done on a product / maker page. Personal: never cached. */
export async function getViewer(opts: { productId?: string; makerUsername?: string } = {}): Promise<Viewer> {
  const supabase = await createClient();
  if (!supabase) return signedOut;
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub as string | undefined;
  if (!uid) return signedOut;

  const [me, maker, bookmark, product, review, votes] = await Promise.all([
    supabase.from("profiles").select("created_at, username").eq("id", uid).single(),
    opts.makerUsername ? supabase.from("profiles").select("id").eq("username", opts.makerUsername).maybeSingle() : Promise.resolve({ data: null }),
    opts.productId ? supabase.from("bookmarks").select("product_id").eq("user_id", uid).eq("product_id", opts.productId).maybeSingle() : Promise.resolve({ data: null }),
    opts.productId ? supabase.from("products").select("owner_id").eq("id", opts.productId).maybeSingle() : Promise.resolve({ data: null }),
    opts.productId ? supabase.from("reviews").select("rating, body").eq("product_id", opts.productId).eq("author_id", uid).maybeSingle() : Promise.resolve({ data: null }),
    opts.productId ? supabase.from("review_helpful_votes").select("review_id, reviews!inner(product_id)").eq("user_id", uid).eq("reviews.product_id", opts.productId) : Promise.resolve({ data: [] }),
  ]);
  const makerId = (maker.data as { id: string } | null)?.id;
  const following = makerId
    ? Boolean((await supabase.from("follows").select("following_id").eq("follower_id", uid).eq("following_id", makerId).maybeSingle()).data)
    : false;
  const ageHours = me.data ? (Date.now() - new Date(me.data.created_at).getTime()) / 36e5 : 0;
  const isOwner = (product.data as { owner_id: string } | null)?.owner_id === uid;
  return {
    signedIn: true,
    userId: uid,
    username: me.data?.username ?? null,
    bookmarked: Boolean(bookmark.data),
    following,
    isOwner,
    isSelf: makerId === uid,
    tooNew: ageHours < 24,
    canReview: !isOwner && ageHours >= 24,
    myReview: (review.data as { rating: number; body: string } | null) ?? null,
    helpful: ((votes.data ?? []) as { review_id: string }[]).map((v) => v.review_id),
  };
}
