import { CartItem } from "@shared/schema";

const CART_STORAGE_KEY = "foodie_express_cart";

export function getCartItems(): CartItem[] {
  try {
    const cartData = localStorage.getItem(CART_STORAGE_KEY);
    return cartData ? JSON.parse(cartData) : [];
  } catch (error) {
    console.error("Error loading cart:", error);
    return [];
  }
}

export function saveCartItems(items: CartItem[]): void {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Error saving cart:", error);
  }
}

export function addToCart(item: CartItem): void {
  const items = getCartItems();
  const existingIndex = items.findIndex(i => i.id === item.id);
  
  if (existingIndex >= 0) {
    items[existingIndex].quantity += item.quantity;
  } else {
    items.push(item);
  }
  
  saveCartItems(items);
}

export function removeFromCart(itemId: string): void {
  const items = getCartItems().filter(item => item.id !== itemId);
  saveCartItems(items);
}

export function updateCartItemQuantity(itemId: string, quantity: number): void {
  const items = getCartItems();
  const itemIndex = items.findIndex(item => item.id === itemId);
  
  if (itemIndex >= 0) {
    if (quantity <= 0) {
      items.splice(itemIndex, 1);
    } else {
      items[itemIndex].quantity = quantity;
    }
  }
  
  saveCartItems(items);
}

export function clearCart(): void {
  localStorage.removeItem(CART_STORAGE_KEY);
}

export function getCartTotal(): number {
  return getCartItems().reduce((total, item) => total + (item.price * item.quantity), 0);
}

export function getCartItemCount(): number {
  return getCartItems().reduce((count, item) => count + item.quantity, 0);
}

export function calculateOrderTotal(itemTotal: number) {
  const deliveryFee = 25;
  const gstRate = 0.10; // 10% GST
  const platformFee = 5;
  
  const gstCharges = itemTotal * gstRate;
  const totalAmount = itemTotal + deliveryFee + gstCharges + platformFee;
  
  return {
    itemTotal,
    deliveryFee,
    gstCharges,
    platformFee,
    totalAmount
  };
}

// Initialize cart with demo data for testing
export function initializeDemoCart(): void {
  const existingCart = getCartItems();
  if (existingCart.length === 0) {
    const demoItems: CartItem[] = [
      {
        id: "pizza-pepperoni",
        name: "Pepperoni Pizza",
        restaurant: "Pizza Palace",
        price: 299,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=300&h=300",
        size: "Large"
      },
      {
        id: "burger-cheese",
        name: "Classic Cheeseburger",
        restaurant: "Burger Kingdom",
        price: 189,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=300&h=300",
        size: "Medium"
      }
    ];
    saveCartItems(demoItems);
  }
}
