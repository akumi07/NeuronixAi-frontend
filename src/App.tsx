import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { RedirectIfAuthenticated, RequireAuth } from './features/auth/routes/RequireAuth'
import { NotificationsProvider } from './features/notifications/NotificationsContext'
import { WakeUpNotice } from './components/WakeUpNotice'
import { PageLoading } from './components/ui/PageLoading'
import { ToastProvider } from './components/ui/Toast'
import LandingPage from './features/landing/pages/LandingPage'

// Loaded when they are opened, so the first page appears faster.
const ForgotPasswordPage = lazy(() => import('./features/auth/pages/ForgotPasswordPage'))
const LoginPage = lazy(() => import('./features/auth/pages/LoginPage'))
const RegisterPage = lazy(() => import('./features/auth/pages/RegisterPage'))
const ResetPasswordPage = lazy(() => import('./features/auth/pages/ResetPasswordPage'))
const AppLayout = lazy(() => import('./components/AppLayout'))
const ChatPage = lazy(() => import('./features/chat/pages/ChatPage'))
const KnowledgePage = lazy(() => import('./features/knowledge/pages/KnowledgePage'))
const SettingsPage = lazy(() => import('./features/settings/pages/SettingsPage'))
const RegisterVerifyPage = lazy(() => import('./features/auth/pages/RegisterVerifyPage'))
const ForgotVerifyPage = lazy(() => import('./features/auth/pages/ForgotVerifyPage'))
const UsagePage = lazy(() => import('./features/usage/UsagePage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

export default function App() {
  return (
    <ToastProvider>
    <NotificationsProvider>
    <Suspense fallback={<PageLoading />}>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<RedirectIfAuthenticated><LoginPage /></RedirectIfAuthenticated>} />
      <Route path="/register" element={<RedirectIfAuthenticated><RegisterPage /></RedirectIfAuthenticated>} />
      <Route path="/register/verify" element={<RedirectIfAuthenticated><RegisterVerifyPage /></RedirectIfAuthenticated>} />
      <Route path="/forgot-password" element={<RedirectIfAuthenticated><ForgotPasswordPage /></RedirectIfAuthenticated>} />
      <Route path="/forgot-password/verify" element={<RedirectIfAuthenticated><ForgotVerifyPage /></RedirectIfAuthenticated>} />
      <Route path="/reset-password" element={<RedirectIfAuthenticated><ResetPasswordPage /></RedirectIfAuthenticated>} />
      <Route path="/app" element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<Navigate to="chat" replace />} />
        <Route path="chat/:conversationId?" element={<ChatPage />} />
        <Route path="knowledge" element={<KnowledgePage />} />
        <Route path="usage" element={<UsagePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
    <WakeUpNotice />
    </NotificationsProvider>
    </ToastProvider>
  )
}
