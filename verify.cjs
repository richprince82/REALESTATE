const puppeteer = require('puppeteer');

const delay = ms => new Promise(res => setTimeout(res, ms));

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  let issues = [];

  try {
    console.log("Navigating to http://localhost:5173...");
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle2' });

    // 1. Verify Neighborhoods Scroll
    console.log("Checking Neighborhoods scroll...");
    await page.click('a[href="/#neighborhoods"]');
    await delay(1000);
    const scrollY = await page.evaluate(() => window.scrollY);
    if (scrollY > 0) {
      console.log("SUCCESS: Scroll position changed to " + scrollY);
    } else {
      issues.push("Failed to scroll to neighborhoods.");
    }

    // 2. Contact form submission
    console.log("Submitting Contact form...");
    await page.type('input[placeholder="John Doe"]', 'Jane Doe');
    await page.type('input[placeholder="john@example.com"]', 'jane@test.com');
    await page.type('textarea[placeholder="How can we assist you?"]', 'Hello, this is another inquiry.');
    
    const submitBtn = await page.evaluateHandle(() => {
      return Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Send Inquiry'));
    });
    if (submitBtn) {
      await submitBtn.click();
      await delay(2000);
      const successMsg = await page.evaluate(() => {
        const el = Array.from(document.querySelectorAll('h4')).find(h => h.textContent.includes('Inquiry Received'));
        return el ? el.textContent : null;
      });
      if (successMsg) console.log("SUCCESS: Inquiry form submitted.");
      else issues.push("Inquiry success message not shown.");
    }

    // 3. Admin dashboard and demo data
    console.log("Testing Admin Dashboard & Demo Data Seeding...");
    await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle2' });
    
    // Login
    await page.waitForSelector('form', { timeout: 3000 });
    await page.type('input[type="email"]', 'richprince84@gmail.com');
    await page.type('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    // Wait for auth to resolve
    let inDashboard = false;
    for (let i = 0; i < 5; i++) {
      await delay(3000);
      const title = await page.evaluate(() => {
        const el = document.querySelector('h1');
        return el ? el.textContent : '';
      });
      if (title.includes('Overview')) {
        inDashboard = true;
        break;
      }
      await page.reload({ waitUntil: 'networkidle2' });
    }

    if (!inDashboard) {
      issues.push("Failed to reach Admin dashboard overview.");
    } else {
      console.log("SUCCESS: Reached Admin dashboard.");
      
      // Verify inquiries count is at least 1
      const inquiriesCount = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('h3')).filter(h => h.textContent.includes('New Inquiries'));
        if(els.length > 0) {
           return parseInt(els[0].nextElementSibling.textContent);
        }
        return 0;
      });
      if (inquiriesCount > 0) {
        console.log("SUCCESS: Inquiries count is " + inquiriesCount);
      } else {
        issues.push("Inquiries count on dashboard is 0.");
      }

      // Load Demo Data
      console.log("Clicking 'Load Demo Data'...");
      const loadBtn = await page.evaluateHandle(() => {
        return Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Load Demo Data'));
      });
      if (loadBtn) {
        await loadBtn.click();
        await delay(20000); // 20s for cloud function
        console.log("SUCCESS: Demo data seeded.");
      } else {
        issues.push("Load Demo Data button not found.");
      }
    }

    // 4. Verify listings and chatbot
    console.log("Verifying listings and chatbot...");
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle2' });
    await delay(3000); // allow firestore to load
    
    const listingsCount = await page.evaluate(() => {
       return document.querySelectorAll('a[href^="/listing/"]').length;
    });

    if (listingsCount > 0) {
       console.log("SUCCESS: Found " + listingsCount + " listings on the homepage.");
    } else {
       issues.push("No listings found after seeding demo data.");
    }

    // Test Chatbot
    console.log("Testing chatbot...");
    const chatButton = await page.$('.fixed.bottom-6.right-6');
    if (chatButton) {
      await chatButton.click();
      await page.waitForSelector('input[placeholder="Ask about properties..."]', { timeout: 2000 });
      await page.type('input[placeholder="Ask about properties..."]', 'tell me about The Glass Pavilion');
      
      const chatSubmitBtn = await page.evaluateHandle(() => {
         return document.querySelector('.fixed.bottom-24 form button[type="submit"]');
      });
      
      if (chatSubmitBtn) {
         await chatSubmitBtn.click();
         await delay(6000); // Wait for response
         
         const responses = await page.evaluate(() => {
            return Array.from(document.querySelectorAll('.rounded-2xl.px-4.py-3')).map(el => el.textContent);
         });
         
         const lastResponse = responses[responses.length - 1];
         console.log("Chatbot replied: " + lastResponse);
         
         if (lastResponse && lastResponse.toLowerCase().includes('glass pavilion')) {
            console.log("SUCCESS: Chatbot provided real data.");
         } else {
            issues.push("Chatbot failed to provide specific house details.");
         }
      } else {
         issues.push("Chatbot submit button not found.");
      }
    } else {
      issues.push("Chatbot button not found.");
    }

  } catch (error) {
    issues.push("Script Error: " + error.message);
  } finally {
    await browser.close();
    
    if (issues.length > 0) {
      console.error("Verification failed with issues:", issues);
      process.exit(1);
    } else {
      console.log("All verifications passed!");
    }
  }
})();
