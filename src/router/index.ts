import { createRouter, createWebHistory } from 'vue-router'
import PracticeView from '../views/PracticeView.vue'
import { auth } from '@/firebase'
import { authReady, isVerified, onSessionLost, useAuth } from '@/auth/useAuth'
import { localDateKey } from '@/data/dates'

declare module 'vue-router' {
  interface RouteMeta {
    /** Only signed-in users may visit; others are sent to the login page. */
    requiresAuth?: boolean
    /** Only signed-in administrators may visit; other signed-in users are sent to the practice page. */
    requiresAdmin?: boolean
    /** Only signed-out users may visit (login, register); signed-in users go to the dashboard. */
    guestOnly?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // Links with a #hash (like /dashboard#history) scroll to that section, clear of the sticky nav bar;
  // other navigation is unchanged
  scrollBehavior: (to) => (to.hash ? { el: to.hash, top: 80, behavior: 'smooth' } : undefined),
  routes: [
    {
      // Until the real home page exists, send visitors to the practice page.
      path: '/',
      redirect: '/practice',
    },
    {
      path: '/practice',
      children: [
        {
          path: '',
          name: 'scenarios',
          component: () => import('../views/ScenarioListView.vue'),
        },
        {
          path: ':id',
          name: 'practice',
          component: PracticeView,
          props: true,
        },
      ],
    },
    {
      // Daily challenges: today's at /daily, earlier days replayed at /daily/:date
      path: '/daily',
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'daily',
          component: () => import('../views/DailyView.vue'),
        },
        {
          path: 'archive',
          name: 'daily-archive',
          component: () => import('../views/DailyArchiveView.vue'),
        },
        {
          path: ':date',
          name: 'daily-replay',
          component: () => import('../views/DailyView.vue'),
          props: true,
          // Today's challenge is the official one, not a replay
          beforeEnter: (to) => (to.params.date === localDateKey() ? { name: 'daily' } : true),
        },
      ],
    },
    {
      // Practice history (PBI 17) is now at the end of the dashboard; old links still work
      path: '/history',
      name: 'history',
      redirect: { name: 'dashboard', hash: '#history' },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('../views/ForgotPasswordView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('../views/DashboardView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/ProfileView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/scenarios',
      name: 'admin-scenarios',
      component: () => import('../views/AdminScenariosView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
  ],
})

router.beforeEach(async (to) => {
  await authReady
  const current = auth.currentUser
  const signedIn = current !== null && isVerified(current)

  if (to.meta.requiresAuth && !signedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && signedIn) {
    return { name: 'dashboard' }
  }
  if (to.meta.requiresAdmin && !useAuth().isAdmin.value) {
    return { name: 'scenarios' }
  }
})

onSessionLost(() => {
  const current = router.currentRoute.value
  if (current.meta.requiresAuth) {
    void router.replace({ name: 'login', query: { expired: '1', redirect: current.fullPath } })
  }
})

/** Returns the redirect target from a query value if it is a path inside this app, otherwise the dashboard. */
export function safeRedirect(target: unknown): string {
  if (
    typeof target === 'string' &&
    target.startsWith('/') &&
    !target.startsWith('//') &&
    !target.startsWith('/\\')
  ) {
    return target
  }
  return '/dashboard'
}

export default router
