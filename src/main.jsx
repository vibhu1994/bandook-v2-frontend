// Entry point: draws the app into <div id="root"> and sets up the pages.
//
// React Router maps addresses to page components: visiting /packs shows
// <Store />, /packs/bollywood shows <PackDetail /> with slug = "bollywood".

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import { AuthProvider, RequireAuth } from './auth';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import AuthCallback from './pages/AuthCallback';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import Store from './pages/Store';
import PackDetail from './pages/PackDetail';
import MyPacks from './pages/MyPacks';
import PackEditor from './pages/PackEditor';
import Admin from './pages/Admin';
import AdminReview from './pages/AdminReview';
import About from './pages/About';
import NotFound from './pages/NotFound';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            {/* Anyone */}
            <Route path="/" element={<Landing />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/packs" element={<Store />} />
            <Route path="/packs/:slug" element={<PackDetail />} />
            <Route path="/about" element={<About />} />

            {/* Logged-in users */}
            <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
            <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
            <Route path="/my-packs" element={<RequireAuth><MyPacks /></RequireAuth>} />
            <Route path="/my-packs/:id" element={<RequireAuth><PackEditor mode="author" /></RequireAuth>} />

            {/* Admin only */}
            <Route path="/admin" element={<RequireAuth admin><Admin /></RequireAuth>} />
            <Route path="/admin/review/:id" element={<RequireAuth admin><AdminReview /></RequireAuth>} />
            <Route path="/admin/official/:id" element={<RequireAuth admin><PackEditor mode="admin" /></RequireAuth>} />

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
