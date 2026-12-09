import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);
const EMPTY = { groups: [], item_count: 0, subtotal: 0, has_unavailable: false };

/** Provides the buyer's server-side cart: `{ cart, add, setQty, remove, refresh }`. */
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);

  const refresh = useCallback(async () => {
    if (user?.role !== 'buyer') return setCart(EMPTY);
    try {
      setCart((await api.cart()).cart);
    } catch {
      setCart(EMPTY);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      cart,
      refresh,
      add: async (id, qty = 1) => setCart((await api.addToCart(id, qty)).cart),
      setQty: async (id, qty) => setCart((await api.setCartQty(id, qty)).cart),
      remove: async (id) => setCart((await api.removeFromCart(id)).cart),
    }),
    [cart, refresh],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
