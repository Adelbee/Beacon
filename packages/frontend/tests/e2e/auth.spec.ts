import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('should allow user to sign up', async ({ page }) => {
    // Navigate to sign up page
    await page.click('text=Sign Up')
    await expect(page).toHaveURL('/auth/signup')

    // Fill out sign up form
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.fill('input[name="name"]', 'Test User')

    // Submit form
    await page.click('button:has-text("Create Account")')

    // Should redirect to dashboard after successful signup
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('h1')).toContainText('Dashboard')
  })

  test('should allow user to sign in', async ({ page }) => {
    // Navigate to sign in page
    await page.click('text=Sign In')
    await expect(page).toHaveURL('/auth/signin')

    // Fill out sign in form
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')

    // Submit form
    await page.click('button:has-text("Sign In")')

    // Should redirect to dashboard after successful signin
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('h1')).toContainText('Dashboard')
  })

  test('should show validation errors for invalid input', async ({ page }) => {
    // Navigate to sign up page
    await page.click('text=Sign Up')

    // Submit empty form
    await page.click('button:has-text("Create Account")')

    // Should show validation errors
    await expect(page.locator('text=Email is required')).toBeVisible()
    await expect(page.locator('text=Password must be at least 8 characters')).toBeVisible()

    // Test invalid email
    await page.fill('input[name="email"]', 'invalid-email')
    await page.click('button:has-text("Create Account")')
    await expect(page.locator('text=Invalid email address')).toBeVisible()
  })

  test('should allow user to sign out', async ({ page }) => {
    // First sign in
    await page.goto('/auth/signin')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button:has-text("Sign In")')

    // Wait for dashboard to load
    await expect(page).toHaveURL('/dashboard')

    // Click sign out button
    await page.click('button:has-text("Sign out")')

    // Should redirect to sign in page
    await expect(page).toHaveURL('/auth/signin')
  })
})

test.describe('Workspace Management', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in before each test
    await page.goto('/auth/signin')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button:has-text("Sign In")')
    await expect(page).toHaveURL('/dashboard')
  })

  test('should allow creating a new workspace', async ({ page }) => {
    // Click create workspace button
    await page.click('button:has-text("New Workspace")')

    // Fill out workspace form
    await page.fill('input[name="name"]', 'Test Workspace')
    await page.fill('input[name="description"]', 'A test workspace')

    // Submit form
    await page.click('button:has-text("Create Workspace")')

    // Should show the new workspace in the list
    await expect(page.locator('text=Test Workspace')).toBeVisible()
    await expect(page.locator('text=A test workspace')).toBeVisible()
  })

  test('should display workspace cards correctly', async ({ page }) => {
    // Should show workspaces section
    await expect(page.locator('h2:has-text("Your Workspaces")')).toBeVisible()

    // Should show create button
    await expect(page.locator('button:has-text("New Workspace")')).toBeVisible()
  })
})

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in before each test
    await page.goto('/auth/signin')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button:has-text("Sign In")')
    await expect(page).toHaveURL('/dashboard')
  })

  test('should navigate between dashboard sections', async ({ page }) => {
    // Test navigation to team section
    await page.click('text=Team')
    await expect(page).toHaveURL('/dashboard/team')
    await expect(page.locator('h2:has-text("Team Members")')).toBeVisible()

    // Test navigation to settings section
    await page.click('text=Settings')
    await expect(page).toHaveURL('/dashboard/settings')
    await expect(page.locator('h2:has-text("API Tokens")')).toBeVisible()

    // Test navigation back to dashboard
    await page.click('text=Dashboard')
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('h2:has-text("Your Workspaces")')).toBeVisible()
  })
})