import { cookies } from "next/headers";
import { z } from "zod";

export const MAX_QTY = 10;
export const MAX_LINES = 20;
const COOKIE = "arcano_cart";

const lineSchema = z.object({ v: z.string().uuid(), q: z.number().int().min(1).max(MAX_QTY) });
const cartSchema = z.array(lineSchema).max(MAX_LINES);
export type CartLine = z.infer<typeof lineSchema>;

/** Carrinho do visitante: só guarda o código da variante e a quantidade. Preço e estoque vêm sempre do banco. */
export async function readCart(): Promise<CartLine[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  try {
    const r = cartSchema.safeParse(JSON.parse(raw));
    return r.success ? r.data : [];
  } catch {
    return [];
  }
}

/** Só pode ser chamada em Server Actions ou Route Handlers. */
export async function writeCart(lines: CartLine[]) {
  const store = await cookies();
  if (lines.length === 0) {
    store.delete(COOKIE);
    return;
  }
  store.set(COOKIE, JSON.stringify(lines), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
