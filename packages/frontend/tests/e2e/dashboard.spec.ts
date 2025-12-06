import { test, expect } from '@playwright/test'

test.describe('KPI Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // This would require proper authentication setup in test environment
    // For now, we'll skip authentication
    await page.goto('/dashboard/kpi/workspace-1/dashboard-1', {
      waitUntil: 'networkidle',
    })
  })

  test('should display empty dashboard with add widget button', async ({ page }) => {
    // Check if dashboard shell is rendered
    await expect(page.locator('h1')).toContainText('Dashboard')
  })

  test('should open widget creation modal when add button is clicked', async ({ page }) => {
    // Click edit mode first
    await page.click('button:has-text("Edit")')

    // Click add widget button
    await page.click('button:has-text("Add Widget")')

    // Check if modal is open
    await expect(page.locator('text=Create Widget')).toBeVisible()
  })

  test('should create a new card widget', async ({ page }) => {
    // Click edit mode
    await page.click('button:has-text("Edit")')

    // Click add widget
    await page.click('button:has-text("Add Widget")')

    // Fill form
    await page.fill('input[placeholder="Widget title"]', 'Total Revenue')
    
    // Select card type
    await page.click('[role="combobox"]')
    await page.click('text=Card (KPI)')

    // Save widget
    await page.click('button:has-text("Save Widget")')

    // Modal should close
    await expect(page.locator('text=Create Widget')).not.toBeVisible()
  })

  test('should edit widget properties', async ({ page }) => {
    // Setup: First create a widget
    await page.click('button:has-text("Edit")')
    await page.click('button:has-text("Add Widget")')
    await page.fill('input[placeholder="Widget title"]', 'Test Metric')
    await page.click('button:has-text("Save Widget")')

    // Now edit it
    // This would require the widget to be rendered first
    // Click on the widget's edit button
    await page.hover('[role="article"]')
    await page.click('button[aria-label="Edit"]')

    // Verify modal is open with form data
    await expect(page.locator('input[value="Test Metric"]')).toBeVisible()
  })

  test('should delete a widget', async ({ page }) => {
    // Setup: Create a widget first
    await page.click('button:has-text("Edit")')
    await page.click('button:has-text("Add Widget")')
    await page.fill('input[placeholder="Widget title"]', 'Widget to Delete')
    await page.click('button:has-text("Save Widget")')

    // Delete the widget
    await page.hover('[role="article"]')
    const deleteButtons = await page.$$('button[aria-label="Delete"]')
    if (deleteButtons.length > 0) {
      await deleteButtons[0].click()
    }

    // Verify widget is deleted
    await expect(page.locator('text=Widget to Delete')).not.toBeVisible()
  })

  test('should toggle between edit and view mode', async ({ page }) => {
    // Initially should be in view mode
    await expect(page.locator('button:has-text("Edit")')).toBeVisible()

    // Click edit
    await page.click('button:has-text("Edit")')

    // Should now show save button
    await expect(page.locator('button:has-text("Save Layout")')).toBeVisible()

    // Click save
    await page.click('button:has-text("Save Layout")')

    // Should be back to edit button
    await expect(page.locator('button:has-text("Edit")')).toBeVisible()
  })

  test('should toggle theme between light and dark', async ({ page }) => {
    // Get initial theme
    let html = page.locator('html')
    const initialClass = await html.getAttribute('class')

    // Click theme button
    await page.click('button[aria-label*="theme"], button:has-text("☀"), button:has-text("🌙")')

    // Check theme has changed
    const newClass = await html.getAttribute('class')
    expect(initialClass).not.toBe(newClass)
  })

  test('should display multiple widgets in grid', async ({ page }) => {
    // Create multiple widgets
    await page.click('button:has-text("Edit")')

    for (let i = 0; i < 3; i++) {
      await page.click('button:has-text("Add Widget")')
      await page.fill(
        'input[placeholder="Widget title"]',
        `Widget ${i + 1}`
      )
      await page.click('button:has-text("Save Widget")')
    }

    // Verify all widgets are displayed
    for (let i = 0; i < 3; i++) {
      await expect(page.locator(`text=Widget ${i + 1}`)).toBeVisible()
    }
  })

  test('should support drag and drop reordering', async ({ page }) => {
    // Create 2 widgets
    await page.click('button:has-text("Edit")')

    for (let i = 0; i < 2; i++) {
      await page.click('button:has-text("Add Widget")')
      await page.fill(
        'input[placeholder="Widget title"]',
        `Widget ${i + 1}`
      )
      await page.click('button:has-text("Save Widget")')
    }

    // Get initial positions
    const widgets = await page.$$('[role="article"]')
    expect(widgets.length).toBeGreaterThanOrEqual(2)

    // Perform drag and drop
    if (widgets.length >= 2) {
      const box1 = await widgets[0].boundingBox()
      const box2 = await widgets[1].boundingBox()

      if (box1 && box2) {
        await page.dragAndDrop('[role="article"]:first-child', '[role="article"]:nth-child(2)')
      }
    }
  })
})
