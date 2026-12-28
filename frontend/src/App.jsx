import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import OccasionsSection from './components/OccasionsSection';
import ProductGrid from './components/ProductGrid';
import OfferBanner from './components/OfferBanner';
import ReviewsSection from './components/ReviewsSection';
import InstagramGallery from './components/InstagramGallery';
import Footer from './components/Footer';

import OrderModal from './components/OrderModal';
import QuickViewModal from './components/QuickViewModal';
import AuthModal from './components/AuthModal';
import WishlistDrawer from './components/WishlistDrawer';
import CartDrawer from './components/CartDrawer';
import SearchBarModal from './components/SearchBarModal';
import AboutUsModal from './components/AboutUsModal';
import ContactUsModal from './components/ContactUsModal';
import Toast from './components/Toast';

import { STORE_INFO } from './data/mockData';
import {
  API_BASE_URL,
  apiFetch,
  normalizeProduct,
  refreshCustomerToken,
  setCustomerToken
} from './config/api';
import {
  getNormalizedFallbackProducts,
  getNormalizedFallbackCategories
} from './utils/catalogFallback';
import { MessageCircle } from 'lucide-react';
import './App.css';

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Live catalog from MongoDB (with graceful offline fallback)
  const [products, setProducts] = useState(() => getNormalizedFallbackProducts());
  const [categories, setCategories] = useState(() => getNormalizedFallbackCategories());
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [usingFallbackCatalog, setUsingFallbackCatalog] = useState(false);

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('jnapika_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('jnapika_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orderHistory, setOrderHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('jnapika_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeModal, setActiveModal] = useState(null); // 'order' | 'quickview' | 'auth'
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Dialog States
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  // Toast Notification State
  const [toast, setToast] = useState(null);

  // Restore saved customer session safely
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('jnapika_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const showToast = useCallback((text, type = 'info') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Load live catalog from backend API so admin changes reflect immediately without redeploying
  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      setCatalogLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/products?limit=300`),
          fetch(`${API_BASE_URL}/api/categories`)
        ]);

        if (!active) return;

        if (prodRes.ok) {
          const prodData = await prodRes.json();
          if (Array.isArray(prodData.products) && prodData.products.length > 0) {
            setProducts(prodData.products.map(normalizeProduct));
            setUsingFallbackCatalog(false);
          } else if (Array.isArray(prodData.products) && prodData.products.length === 0) {
            // Keep fallback catalog until the store owner seeds or adds products
            setUsingFallbackCatalog(true);
          }
        }

        if (catRes.ok) {
          const catData = await catRes.json();
          if (Array.isArray(catData.categories) && catData.categories.length > 0) {
            const allItem = {
              id: 'all',
              slug: 'all',
              name: 'All Gifts',
              icon: 'Sparkles',
              description: 'Explore our complete handcrafted collection',
              badge: 'Popular'
            };
            const mapped = catData.categories.map((c) => ({
              ...c,
              id: c.slug || c.id,
              image: c.image && c.image.startsWith('/uploads/')
                ? `${API_BASE_URL}${c.image}`
                : c.image
            }));
            setCategories([allItem, ...mapped]);
          }
        }
      } catch (_err) {
        if (active) setUsingFallbackCatalog(true);
      } finally {
        if (active) setCatalogLoading(false);
      }
    }

    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  // Silently restore customer JWT refresh session if present
  useEffect(() => {
    refreshCustomerToken().then((data) => {
      if (data?.user) {
        setUser(data.user);
        localStorage.setItem('jnapika_user', JSON.stringify(data.user));
      }
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('jnapika_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('jnapika_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('jnapika_orders', JSON.stringify(orderHistory));
  }, [orderHistory]);

  // Sync cart & wishlist from backend when logged in
  useEffect(() => {
    if (!user?.email) return;

    const findCatalogProduct = (id) =>
      products.find((p) => p.id === id || p._id === id || p.legacyId === id);

    const getCart = async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/getCart?email=${encodeURIComponent(user.email)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        const updatedCart = (data.cartItems || [])
          .map((cartItem) => {
            const product = findCatalogProduct(cartItem.id);
            if (!product) {
              if (!cartItem.name) return null;
              return normalizeProduct({
                ...cartItem,
                quantity: cartItem.quantity || 1
              });
            }
            return {
              ...product,
              quantity: cartItem.quantity || 1
            };
          })
          .filter(Boolean);
        setCart(updatedCart);
      } catch (_err) {
        // non-fatal
      }
    };

    const getWishList = async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/getWishList?email=${encodeURIComponent(user.email)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        const updatedWishlist = (data.items || [])
          .map((item) => findCatalogProduct(item.id))
          .filter(Boolean);
        setWishlist(updatedWishlist);
      } catch (_err) {
        // non-fatal
      }
    };

    if (products.length > 0) {
      getCart();
      getWishList();
    }
  }, [user, products]);

  const handleToggleWishlist = async (product) => {
    if (!product) return;
    const exists = wishlist.some((item) => item.id === product.id);

    // Update UI immediately (works for guests too!)
    if (exists) {
      setWishlist((prev) => prev.filter((item) => item.id !== product.id));
      showToast(`Removed "${product.name}" from wishlist`, 'wishlist');
    } else {
      setWishlist((prev) => [...prev, product]);
      showToast(`Added "${product.name}" to wishlist`, 'wishlist');
    }

    // Persist to backend if logged in
    if (!user?.email) return;
    try {
      if (exists) {
        await fetch(`${API_BASE_URL}/removewishlistItem`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: product.id, useremail: user.email })
        });
      } else {
        await fetch(`${API_BASE_URL}/addwishlistItem`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: product.id, useremail: user.email })
        });
      }
    } catch (error) {
      console.error('Wishlist sync error:', error.message);
    }
  };

  const handleAddToCart = async (product) => {
    if (!product) return;
    if (product.isAvailable === false || product.stockQuantity === 0) {
      showToast(`"${product.name}" is currently out of stock`, 'info');
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.id === product.id);
      if (existing) {
        return prevCart.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                customNotes: product.customNotes || item.customNotes
              }
            : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
    showToast(`Added "${product.name}" to cart`, 'cart');

    if (!user?.email) return;
    try {
      await fetch(`${API_BASE_URL}/addItem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product, productuser: user.email })
      });
    } catch (error) {
      console.error('Cart sync error:', error.message);
    }
  };

  const handleUpdateCartQuantity = async (productId, newQty) => {
    if (newQty <= 0) {
      handleRemoveFromCart(productId);
      return;
    }

    setCart((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, quantity: newQty } : item))
    );

    if (!user?.email) return;
    try {
      await fetch(`${API_BASE_URL}/updateQuantity`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, productuser: user.email, newQty })
      });
    } catch (error) {
      console.error('Cart quantity sync error:', error.message);
    }
  };

  const handleRemoveFromCart = async (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
    showToast('Item removed from cart', 'cart');

    if (!user?.email) return;
    try {
      await fetch(`${API_BASE_URL}/removeItem`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, id: productId })
      });
    } catch (error) {
      console.error('Cart remove sync error:', error.message);
    }
  };

  const handleClearCart = async () => {
    setCart([]);
    showToast('Cart cleared', 'cart');

    if (!user?.email) return;
    try {
      await fetch(`${API_BASE_URL}/removecart`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email })
      });
    } catch (error) {
      console.error('Clear cart sync error:', error.message);
    }
  };

  const handleOpenOrder = (product) => {
    setSelectedProduct(product);
    setActiveModal('order');
  };

  const handleOpenQuickView = (product) => {
    setSelectedProduct(product);
    setActiveModal('quickview');
  };

  const handlePersonalizedGiftsClick = () => {
    setSearchQuery('');
    setSelectedCategory('personalized');
    document.getElementById('products-catalog')?.scrollIntoView({ behavior: 'smooth' });
    showToast('Showing Personalized Gifts & Custom Keepsakes', 'info');
  };

  const handleOrderPlaced = (newOrder) => {
    setOrderHistory((prev) => [newOrder, ...prev]);
  };

  const handleLoginSuccess = async (userData, accessToken = null) => {
    if (accessToken) setCustomerToken(accessToken);
    setUser(userData);
    localStorage.setItem('jnapika_user', JSON.stringify(userData));
    showToast(`Welcome back, ${userData.name}!`, 'info');
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/customer-auth/logout', { method: 'POST' });
    } catch (_err) {
      // ignore
    }
    setCustomerToken(null);
    setUser(null);
    localStorage.removeItem('jnapika_user');
    showToast('Logged out successfully.', 'info');
    setActiveModal(null);
  };

  const handleKeywordSearch = (keyword) => {
    setSearchQuery(keyword);
    setSelectedCategory('all');
    setSearchOpen(false);
    document.getElementById('products-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const totalCartCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

  return (
    <div className="app-wrapper">
      <Navbar
        categories={categories}
        selectedCategory={selectedCategory}
        setSelectedCategory={(catId) => {
          setSearchQuery('');
          setSelectedCategory(catId);
          document.getElementById('products-catalog')?.scrollIntoView({ behavior: 'smooth' });
        }}
        wishlistCount={wishlist.length}
        cartCount={totalCartCount}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => setActiveModal('auth')}
        onOpenCustomOrder={handlePersonalizedGiftsClick}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenContact={() => setContactOpen(true)}
        user={user}
      />

      <main style={{ flex: 1 }}>
        <HeroBanner
          onExploreClick={() => {
            setSearchQuery('');
            setSelectedCategory('all');
            document.getElementById('products-catalog')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onCustomOrderClick={handlePersonalizedGiftsClick}
        />

        <OccasionsSection
          categories={categories}
          selectedCategory={selectedCategory}
          setSelectedCategory={(catId) => {
            setSearchQuery('');
            setSelectedCategory(catId);
            document.getElementById('products-catalog')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <ProductGrid
          products={products}
          categories={categories}
          loading={catalogLoading}
          usingFallback={usingFallbackCatalog}
          selectedCategory={selectedCategory}
          setSelectedCategory={(catId) => {
            setSearchQuery('');
            setSelectedCategory(catId);
          }}
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
          onOrderNow={handleOpenOrder}
          onAddToCart={handleAddToCart}
          onQuickView={handleOpenQuickView}
        />


        {/* <ReviewsSection /> */}

        <InstagramGallery />
      </main>

      <Footer
        categories={categories}
        onSelectCategory={(catId) => {
          setSearchQuery('');
          setSelectedCategory(catId);
          document.getElementById('products-catalog')?.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenCustomOrder={handlePersonalizedGiftsClick}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />

      {/* <a
        href={`https://wa.me/${STORE_INFO.ownerWhatsApp}?text=Hi%20Jnapika!%20I%20want%20to%20order%20a%20customized%20gift.`}
        target="_blank"
        rel="noreferrer"
        className="float-whatsapp-button"
        title="Direct WhatsApp Chat with Owner"
      >
        <MessageCircle size={24} />
      </a> */}

      <Toast toast={toast} />

      <SearchBarModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        products={products}
        onSelectKeyword={handleKeywordSearch}
        onSelectProduct={(product) => {
          setSearchOpen(false);
          handleOpenQuickView(product);
        }}
      />

      <AboutUsModal
        isOpen={aboutOpen}
        onClose={() => setAboutOpen(false)}
        onExploreProducts={() => {
          setSelectedCategory('all');
          document.getElementById('products-catalog')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <ContactUsModal
        isOpen={contactOpen}
        onClose={() => setContactOpen(false)}
      />

      <OrderModal
        isOpen={activeModal === 'order'}
        onClose={() => setActiveModal(null)}
        product={selectedProduct}
        cart={cart}
        onOrderPlaced={handleOrderPlaced}
        onClearCart={handleClearCart}
        user={user}
      />

      <QuickViewModal
        isOpen={activeModal === 'quickview'}
        onClose={() => setActiveModal(null)}
        product={selectedProduct}
        onOrderNow={handleOpenOrder}
        onAddToCart={handleAddToCart}
        isWishlisted={selectedProduct ? wishlist.some((w) => w.id === selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
      />

      <AuthModal
        isOpen={activeModal === 'auth'}
        onClose={() => setActiveModal(null)}
        user={user}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
        orderHistory={orderHistory}
        wishlist={wishlist}
      />

      <WishlistDrawer
        isOpen={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        wishlist={wishlist}
        onRemoveFromWishlist={handleToggleWishlist}
        onOrderNow={handleOpenOrder}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveFromCart={handleRemoveFromCart}
        onClearCart={handleClearCart}
        onCheckoutCart={() => {
          setSelectedProduct(null);
          setCartOpen(false);
          setActiveModal('order');
        }}
        user={user}
      />
    </div>
  );
}
