type FlashPromo = {
  venueId: string;
  title: string;
  body: string;
  activeUntil: Date;
};

type PromoStore = Map<string, FlashPromo>;

const globalPromoStore = globalThis as typeof globalThis & {
  __flashPromoStore?: PromoStore;
};

function getStore(): PromoStore {
  if (!globalPromoStore.__flashPromoStore) {
    globalPromoStore.__flashPromoStore = new Map<string, FlashPromo>();
  }
  return globalPromoStore.__flashPromoStore;
}

export function setActiveFlashPromo(input: {
  venueId: string;
  title: string;
  body: string;
  ttlMinutes?: number;
}) {
  const ttl = input.ttlMinutes ?? 45;
  const activeUntil = new Date(Date.now() + ttl * 60_000);
  getStore().set(input.venueId, {
    venueId: input.venueId,
    title: input.title,
    body: input.body,
    activeUntil,
  });
}

export function getActiveFlashPromo(venueId: string): FlashPromo | null {
  const promo = getStore().get(venueId);
  if (!promo) return null;
  if (promo.activeUntil.getTime() <= Date.now()) {
    getStore().delete(venueId);
    return null;
  }
  return promo;
}
