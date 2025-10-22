import puppeteer from "puppeteer";
import fs from "fs";

async function scrapeLaptops() {
    const path = './laptops.json';
    const browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/117.0.0.0 Safari/537.36');

    const urls = [
        'https://www.coolblue.be/nl/laptops/windows-home',
        'https://www.coolblue.be/nl/laptops/apple-macbook/filter',
    ];

    let allLaptops = [];

    for (const url of urls) {
        await page.goto(url, { waitUntil: 'networkidle0' });

        const laptops = await page.$$eval('.product-card', (rows) => {
            return rows.map((row) => ({
                url: row.querySelector('.product-card__title a').href,
                laptopName: row.querySelector('.product-card__title').textContent.trim(),
                price: parseInt(row.querySelector('.sales-price__current').textContent.trim().replace(',-', '').replace('.', '')),
                numberOfReviews: parseInt(row.querySelector('.review-rating__reviews').textContent.trim().replace(' reviews', '')),
                available: row.querySelector('.color--available') ? true : false,
            }));
        });

        for (const laptop of laptops) {
            await page.goto(laptop.url, { waitUntil: 'networkidle0' });

            try {
                const ram = await page.$eval('#product-information table tbody tr:nth-child(3) td:nth-child(3)', (element) => parseInt(element.textContent.trim().replace(' GB', '')));
                const processor = await page.$eval('#product-information table tbody tr:nth-child(2) td:nth-child(3)', (element) => element.textContent.trim());
                const screenSize = await page.$eval('#product-information table tbody tr:first-child td:nth-child(3)', (element) => parseFloat(((element.textContent.trim()).replace(' inch', '')).replace(',', '.')));
                const hardDriveSizeText = await page.$eval('#product-information table tbody tr:nth-child(4) td:nth-child(3)', (element) => element.textContent.trim());
                let hardDriveSize = parseInt(hardDriveSizeText.replace(' GB', '').replace(' TB', ''));
                if (hardDriveSizeText.includes('TB')) {
                    hardDriveSize = hardDriveSize * 1024;
                }

                laptop.ram = ram;
                laptop.processor = processor;
                laptop.hardDriveSize = hardDriveSize;
                laptop.screenSize = screenSize;
            }
            catch {
                laptop.ram = null;
                laptop.processor = null;
                laptop.hardDriveSize = null;
                laptop.screenSize = null;
            }
        }
        allLaptops = allLaptops.concat(laptops);
    }

    const filteredLaptops = allLaptops.filter((laptop) =>
        laptop.price < 2000 &&
        laptop.available === true &&
        laptop.ram >= 16 &&
        laptop.hardDriveSize >= 512 &&
        laptop.screenSize >= 14.2
    );

    console.log(allLaptops);
    console.log(filteredLaptops);

    if (fs.existsSync(path)) {
        console.log('File already exists. Updating...');
    } else {
        console.log('File does not exist. Creating new file...');
    }

    fs.writeFileSync('./laptops.json', JSON.stringify(filteredLaptops, null, 2));

    await browser.close();
}

export { scrapeLaptops };