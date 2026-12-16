/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { PowerGeneratorPage } from './pages/PowerGeneratorPage';
import { FishFarmPage } from './pages/FishFarmPage';
import { ShopPage, CategoriesPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import {
  CartPage,
  CheckoutPage,
  TrackOrderPage,
  ComparePage,
  WishlistPage,
  AccountPage,
} from './pages/CartCheckoutPages';
import { BlogListPage, BlogDetailPage, AboutContactPage } from './pages/BlogPages';
import { AdminPage } from './pages/AdminPage';
import { AppDownloadPage } from './pages/AppDownloadPage';
import { MakBayTechPage } from './pages/MakBayTechPage';
import { MakBayTechShopPage } from './pages/MakBayTechShopPage';
import { TilesHutPage } from './pages/TilesHutPage';

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/mak-power-generator" element={<PowerGeneratorPage />} />
            <Route path="/mak-ornamental-fish-farm" element={<FishFarmPage />} />
            <Route path="/makbaytech" element={<MakBayTechPage />} />
            <Route path="/makbaytech-shop" element={<MakBayTechShopPage />} />
            <Route path="/makbaytech/shop" element={<MakBayTechShopPage />} />
            <Route path="/tileshut" element={<TilesHutPage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/category/:slug" element={<ShopPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="/about" element={<AboutContactPage mode="about" />} />
            <Route path="/contact" element={<AboutContactPage mode="contact" />} />
            <Route path="/app" element={<AppDownloadPage />} />
            <Route path="/download-app" element={<AppDownloadPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Layout>
      </StoreProvider>
    </BrowserRouter>
  );
}
