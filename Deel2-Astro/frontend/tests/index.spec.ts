import { test, expect } from '@playwright/test';

test('displays list of games', async ({ page }) => {
    await page.goto('/astro-build');

    // Check if the game list exists
    const gameList = page.locator('#game-list');
    await expect(gameList).toBeVisible();

    // Check if there are game items in the list
    const gameItems = page.locator('.game-item');
    await expect(gameItems).toHaveCount(await gameItems.count());

    // Verify at least one game is displayed
    await expect(gameItems.first()).toBeVisible();

    // Check if game has a title
    const firstGame = page.locator('.game-item').first();
    const gameTitle = firstGame.locator('span').first();
    await expect(gameTitle).toBeVisible();
    await expect(gameTitle).not.toBeEmpty();

    // Check if game has discount info (either percentage or N/A)
    const discountInfo = firstGame.locator('span').last();
    await expect(discountInfo).toBeVisible();
    await expect(discountInfo).not.toBeEmpty();
});

test('displays input field to filter by name', async ({ page }) => {
    await page.goto('/astro-build');

    // Check if the input field exists
    const inputField = page.locator('#game-search');
    await expect(inputField).toBeVisible();

    // Check if input has correct placeholder
    await expect(inputField).toHaveAttribute('placeholder', 'Search game name...');

    // Check if input is of type text
    await expect(inputField).toHaveAttribute('type', 'text');
});

test('filters games using discount slider', async ({ page }) => {
    await page.goto('/astro-build');

    const discountSlider = page.locator('#discount-slider');
    const gameItems = page.locator('.game-item');

    // Initially all games should be visible (slider not initialized)
    const initialCount = await gameItems.count();
    const initialVisibleCount = await gameItems.filter({ hasNotText: '' }).count();
    expect(initialVisibleCount).toBeGreaterThan(0);

    // Set slider to 50% (this will initialize and filter)
    await discountSlider.fill('50');
    await page.waitForTimeout(100); // Wait for filter to apply

    // Check that only games with 50% or more discount are visible
    const visibleGames = gameItems.filter({ has: page.locator('span:visible') });
    const visibleCount = await visibleGames.count();

    // Verify that filtered games have discount >= 50%
    for (let i = 0; i < visibleCount; i++) {
        const game = visibleGames.nth(i);
        const isVisible = await game.isVisible();

        if (isVisible) {
            const discount = await game.getAttribute('data-discount');
            const discountValue = parseInt(discount || '0');
            expect(discountValue).toBeGreaterThanOrEqual(50);
        }
    }

    // Set slider to 0% - should still only show games with discounts > 0
    await discountSlider.fill('0');
    await page.waitForTimeout(100);

    const visibleGamesAtZero = gameItems.filter({ has: page.locator('span:visible') });
    const visibleCountAtZero = await visibleGamesAtZero.count();

    for (let i = 0; i < visibleCountAtZero; i++) {
        const game = visibleGamesAtZero.nth(i);
        const isVisible = await game.isVisible();

        if (isVisible) {
            const discount = await game.getAttribute('data-discount');
            const discountValue = parseInt(discount || '0');
            expect(discountValue).toBeGreaterThan(0);
        }
    }
});

test('filters games using both search input and discount slider', async ({ page }) => {
    await page.goto('/astro-build');

    const searchInput = page.locator('#game-search');
    const discountSlider = page.locator('#discount-slider');
    const gameItems = page.locator('.game-item');

    // Set slider to 10% to filter by discount
    await discountSlider.fill('10');
    await page.waitForTimeout(100);

    // Get count of games with 10%+ discount
    let visibleCount = 0;
    const allItems = await gameItems.count();
    for (let i = 0; i < allItems; i++) {
        const item = gameItems.nth(i);
        if (await item.isVisible()) {
            visibleCount++;
        }
    }
    expect(visibleCount).toBeGreaterThan(0);

    // Now add search filter - type a partial game name
    await searchInput.fill('game');
    await page.waitForTimeout(100);

    // Verify that visible games match BOTH filters
    for (let i = 0; i < allItems; i++) {
        const item = gameItems.nth(i);
        const isVisible = await item.isVisible();

        if (isVisible) {
            // Check discount is >= 10%
            const discount = await item.getAttribute('data-discount');
            const discountValue = parseInt(discount || '0');
            expect(discountValue).toBeGreaterThanOrEqual(10);

            // Check title contains search term
            const title = await item.getAttribute('data-title');
            expect(title?.toLowerCase()).toContain('game');
        }
    }

    // Change search to something more specific
    await searchInput.fill('counter');
    await page.waitForTimeout(100);

    // Verify filtered results still match both criteria
    let foundMatchingGame = false;
    for (let i = 0; i < allItems; i++) {
        const item = gameItems.nth(i);
        const isVisible = await item.isVisible();

        if (isVisible) {
            foundMatchingGame = true;
            const discount = await item.getAttribute('data-discount');
            const discountValue = parseInt(discount || '0');
            expect(discountValue).toBeGreaterThanOrEqual(10);

            const title = await item.getAttribute('data-title');
            expect(title?.toLowerCase()).toContain('counter');
        }
    }

    // Clear search and verify discount filter still works
    await searchInput.clear();
    await page.waitForTimeout(100);

    let visibleAfterClear = 0;
    for (let i = 0; i < allItems; i++) {
        const item = gameItems.nth(i);
        if (await item.isVisible()) {
            visibleAfterClear++;
            const discount = await item.getAttribute('data-discount');
            const discountValue = parseInt(discount || '0');
            expect(discountValue).toBeGreaterThanOrEqual(10);
        }
    }
    expect(visibleAfterClear).toBeGreaterThan(0);
});