import { expect, test } from '@playwright/test'
import { signIn } from './helpers'

test('TC-UA-01: a registered user can sign in', async ({ page }) => {
  await signIn(page)

  await expect(page).toHaveURL(/\/dashboard$/)
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Dashboard' })).toBeVisible()
  // The profile page is reached from the avatar's dropdown, not the main links
  await expect(nav.getByRole('link', { name: 'Profile' })).toHaveCount(0)
  // Initials of the display name "Test User"
  const avatar = page.getByRole('button', { name: 'Account menu' })
  await expect(avatar).toHaveText('TU')
  await avatar.click()
  await page.getByRole('link', { name: 'Profile' }).click()
  await expect(page).toHaveURL(/\/profile$/)
})
