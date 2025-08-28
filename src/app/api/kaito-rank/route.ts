import { NextRequest, NextResponse } from "next/server";
import puppeteer, { Browser, Page } from "puppeteer";

interface LeaderboardEntry {
  rank: number;
  username: string;
}

const MAX_RETRIES = 3; // Maximum retries for clicking 3M button

async function clickThreeM(page: Page) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const success = await page.evaluate(() => {
        const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button"))
          .find((b) => b.textContent?.trim() === "3M");
        if (button) {
          button.click();
          return true;
        }
        return false;
      });

      if (!success) throw new Error("3M button not found");

      // Wait for data rows after click
      await page.waitForFunction(() => {
        const loading = document.querySelector('table tbody tr td[colspan="10"]');
        const rows = document.querySelectorAll('table tbody tr');
        return !loading && rows.length > 0;
      }, { timeout: 10000 });
      return; // Success
    } catch (err) {
      console.warn(`Attempt ${attempt} failed: ${(err as Error).message}`);
      if (attempt === MAX_RETRIES) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1500)); // Wait before retry
    }
  }
}

export async function GET(req: NextRequest) {
  let browser: Browser | undefined;

  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page: Page = await browser.newPage();

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36"
    );

    // Navigate to correct Kaito Irys leaderboard
    await page.goto("https://yaps.kaito.ai/irys", { waitUntil: "networkidle2" });

    // Wait for table to appear
    await page.waitForSelector("table", { timeout: 15000 });

    // Wait for data to load (no loading message, actual rows present)
    await page.waitForFunction(() => {
      const loading = document.querySelector('table tbody tr td[colspan="10"]');
      const rows = document.querySelectorAll('table tbody tr');
      return !loading && rows.length > 0 && Array.from(rows).some(row => row.querySelectorAll('td').length > 1);
    }, { timeout: 15000 });

    // Attempt to click 3M button
    let leaderboardData: LeaderboardEntry[] = [];
    try {
      await clickThreeM(page);
      // Extract 3M leaderboard
      leaderboardData = await page.evaluate(() => {
        const entries: LeaderboardEntry[] = [];
        const rows = document.querySelectorAll<HTMLElement>('table tbody tr');
        rows.forEach((row, index) => {
          const cells = row.querySelectorAll<HTMLElement>('td');
          if (cells.length >= 2) {
            const rank = index + 1; // Rank is row index +1, since not explicitly in HTML
            const username = cells[1].innerText.trim() || ""; // Second cell is Username
            if (username) {
              entries.push({ rank, username });
            }
          }
        });
        return entries;
      });
    } catch (err) {
      console.warn("3M leaderboard failed, falling back to default 30D leaderboard.");
      // Extract default leaderboard instead
      leaderboardData = await page.evaluate(() => {
        const entries: LeaderboardEntry[] = [];
        const rows = document.querySelectorAll<HTMLElement>('table tbody tr');
        rows.forEach((row, index) => {
          const cells = row.querySelectorAll<HTMLElement>('td');
          if (cells.length >= 2) {
            const rank = index + 1;
            const username = cells[1].innerText.trim() || "";
            if (username) {
              entries.push({ rank, username });
            }
          }
        });
        return entries;
      });
    }

    await browser.close();
    return NextResponse.json({ leaderboard: leaderboardData });
  } catch (err: any) {
    if (browser) await browser.close();
    console.error("Error scraping Kaito leaderboard:", err);
    // Return empty array to avoid 500 error and enable randomized ranks in frontend
    return NextResponse.json({ leaderboard: [] });
  }
}