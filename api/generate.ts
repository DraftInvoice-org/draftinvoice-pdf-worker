import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'node:fs';

async function getExecutablePath(isLocal: boolean): Promise<string> {
    if (!isLocal) {
        return await chromium.executablePath();
    }

    // Check common Windows Chrome paths
    const winPaths = [
        String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`,
        String.raw`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`,
        String.raw`C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe`
    ];
    for (const p of winPaths) {
        if (fs.existsSync(p)) {
            console.log('Using local browser executable at:', p);
            return p;
        }
    }
    console.warn('Could not find local Chrome, attempting default @sparticuz behavior');
    return await chromium.executablePath();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { html } = req.body;

    if (!html || typeof html !== 'string') {
        return res.status(400).json({ error: 'Missing or invalid "html" in request body' });
    }

    let browser = null;
    try {
        console.log('Launching headless browser...');
        const isLocal = !process.env.VERCEL_REGION;
        const executablePath = await getExecutablePath(isLocal);

        browser = await puppeteer.launch({
            args: isLocal ? [] : chromium.args,
            executablePath,
            headless: true,
        });

        const page = await browser.newPage();

        console.log('Setting HTML content...');
        await page.setContent(html, { waitUntil: 'networkidle0' });

        console.log('Generating PDF...');
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '0', right: '0', bottom: '0', left: '0' }
        });

        await browser.close();
        browser = null;

        console.log('PDF generated successfully, sending response...');
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Cache-Control', 's-maxage=1, stale-while-revalidate');
        return res.status(200).send(pdfBuffer);
    } catch (error) {
        console.error('PDF generation error:', error);
        if (browser) {
            await browser.close().catch(() => { });
        }
        return res.status(500).json({ error: String(error) });
    }
}
