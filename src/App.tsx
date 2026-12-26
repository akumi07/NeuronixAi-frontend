import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { RedirectIfAuthenticated, RequireAuth } from './features/auth/routes/RequireAuth'
import { NotificationsProvider } from './features/notifications/NotificationsContext'
import { PageLoading } from './components/ui/PageLoading'
import { ToastProvider } from './components/ui/Toast'
import LandingPage from './features/landing/pages/LandingPage'

// Loaded when they are opened, so the first page appears faster.
const ForgotPasswordPage = lazy(() => import('./features/auth/pages/ForgotPasswordPage'))
const LoginPage = lazy(() => import('./features/auth/pages/LoginPage'))
const RegisterPage = lazy(() => import('./features/auth/pages/RegisterPage'))
const ResetPasswordPage = lazy(() => import('./features/auth/pages/ResetPasswordPage'))
const WorkspaceRoute = lazy(() => import('./features/workspace/pages/WorkspaceRoute'))
const AgentDetailPage = lazy(() => import('./features/agents/pages/AgentDetailPage'))
const AgentDirectoryPage = lazy(() => import('./features/agents/pages/AgentDirectoryPage'))
const AgentsRoute = lazy(() => import('./features/agents/pages/AgentsRoute'))
const TasksRoute = lazy(() => import('./features/tasks/pages/TasksRoute'))
const ConversationsRoute = lazy(() => import('./features/conversations/pages/ConversationsRoute'))
const KnowledgeRoute = lazy(() => import('./features/knowledge/pages/KnowledgeRoute'))
const SettingsRoute = lazy(() => import('./features/settings/pages/SettingsRoute'))
const RegisterVerifyPage = lazy(() => import('./features/auth/pages/RegisterVerifyPage'))
const ForgotVerifyPage = lazy(() => import('./features/auth/pages/ForgotVerifyPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const DashboardRoute = lazy(() => import('./features/dashboard/pages/DashboardRoute'))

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
      <Route path="/app" element={<RequireAuth><DashboardRoute /></RequireAuth>} />
      <Route path="/app/workspace/:conversationId?" element={<RequireAuth><WorkspaceRoute /></RequireAuth>} />
      <Route path="/app/tasks/:taskId?" element={<RequireAuth><TasksRoute /></RequireAuth>} />
      <Route path="/app/conversations/:conversationId?" element={<RequireAuth><ConversationsRoute /></RequireAuth>} />
      <Route path="/app/knowledge" element={<RequireAuth><KnowledgeRoute /></RequireAuth>} />
      <Route path="/app/settings" element={<RequireAuth><SettingsRoute /></RequireAuth>} />
      <Route path="/app/agents" element={<RequireAuth><AgentsRoute><AgentDirectoryPage /></AgentsRoute></RequireAuth>} />
      <Route path="/app/agents/:agentId" element={<RequireAuth><AgentsRoute><AgentDetailPage /></AgentsRoute></RequireAuth>} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
    </NotificationsProvider>
    </ToastProvider>
  )
}
