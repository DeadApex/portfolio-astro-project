import puppeteer from "puppeteer";
import fs from "fs";

async function scrapeCrypto() {
    const path = './crypto.json';
    const browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/117.0.0.0 Safari/537.36');

    const urls = [
        'https://crypto.com/en/price',
        'https://crypto.com/en/price?page=2',
    ];

    let allCrypto = [];

    for (const url of urls) {
        await page.goto(url, { waitUntil: 'networkidle0' });

        const cryptos = await page.$$eval('table tbody tr', (rows) => {
            return rows.map((row) => ({
                url: row.querySelector('td a').href,
                cryptoName: row.querySelector('td p').textContent.trim(),
                symbol: row.querySelector('td p:nth-of-type(2)').textContent.trim(),
                price: parseFloat(row.querySelector('td:nth-child(2) p').textContent.trim().replace('€', '').replace(',', '')),
                change24Hours: parseFloat(row.querySelector('td:nth-child(3) span').textContent.trim().replace('%', '')),
            }));
        });

        for (const crypto of cryptos) {
            await page.goto(crypto.url, { waitUntil: 'networkidle0' });

            try {
                const volume24HoursText = await page.$eval('.mantine-SimpleGrid-root div:nth-child(3) div p', (element) => element.textContent.trim().replace('€', ''));
                let volume24Hours = parseFloat(volume24HoursText.replace('M', '').replace('B', '').replace('.', '').replace(',', '.'));
                if (volume24HoursText.includes('M')) {
                    volume24Hours = volume24Hours * 1000000;
                } else if (volume24HoursText.includes('B')) {
                    volume24Hours = volume24Hours * 1000000000;
                }
                const allTimeLow = await page.$eval('.mantine-SimpleGrid-root div:nth-child(6) div p', (element) => parseFloat(element.textContent.trim().replace('€', '')));
                const allTimeHigh = await page.$eval('.mantine-SimpleGrid-root div:nth-child(5) div p', (element) => parseFloat(element.textContent.trim().replace('€', '')));
                const totalSupplyText = await page.$eval('.mantine-SimpleGrid-root div:nth-child(7) div p', (element, symbol) => {
                    const text = element.textContent.trim();
                    return text.replace(` ${symbol}`, '');
                }, crypto.symbol);
                let totalSupply = parseFloat(totalSupplyText.replace('M', '').replace('B', '').replace('.', '').replace(',', '.'));
                if (totalSupplyText.includes('M')) {
                    totalSupply = totalSupply * 1000000;
                } else if (totalSupplyText.includes('B')) {
                    totalSupply = totalSupply * 1000000000;
                }

                crypto.volume24Hours = volume24Hours;
                crypto.allTimeLow = allTimeLow;
                crypto.allTimeHigh = allTimeHigh;
                crypto.totalSupply = totalSupply;
            }
            catch {
                crypto.volume24Hours = null;
                crypto.allTimeLow = null;
                crypto.allTimeHigh = null;
                crypto.totalSupply = null;
            }
        }
        allCrypto = allCrypto.concat(cryptos);
    }

    const filteredCryptos = allCrypto.filter((crypto) =>
        (crypto.price >= 50 && crypto.price <= 5000) &&
        (crypto.change24Hours > -5 && crypto.change24Hours < 5) &&
        crypto.volume24Hours >= 50000000
    );

    console.log(allCrypto);
    console.log(filteredCryptos);

    if (fs.existsSync(path)) {
        console.log('File already exists. Updating...');
    } else {
        console.log('File does not exist. Creating new file...');
    }

    fs.writeFileSync('./crypto.json', JSON.stringify(filteredCryptos, null, 2));

    await browser.close();
}

export { scrapeCrypto };