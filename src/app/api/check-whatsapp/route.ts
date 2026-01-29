import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer';

export async function POST(req: NextRequest) {
  try {
    const { phoneNumber } = await req.json();

    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      );
    }

    // Launch browser
    const browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });

    try {
      const page = await browser.newPage();
      
      // Set user agent to avoid detection
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

      // Go to WhatsApp Web with the number
      const url = `https://web.whatsapp.com/send?phone=${phoneNumber}`;
      await page.goto(url, { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });

      // Wait a bit for page to load
      await page.waitForTimeout(5000);

      // Check if we see the chat interface or error message
      const pageContent = await page.content();
      
      // Check for various indicators
      const hasError = pageContent.includes('Phone number shared via url is invalid') ||
                      pageContent.includes('The phone number is not registered') ||
                      pageContent.includes('doesn\'t have WhatsApp');
      
      const hasChat = pageContent.includes('Type a message') ||
                     pageContent.includes('_1awRl') || // Chat input class
                     pageContent.includes('_2S1VP'); // Message area class

      await browser.close();

      if (hasError) {
        return NextResponse.json({
          hasWhatsApp: false,
          details: 'Number is not registered on WhatsApp',
          method: 'WhatsApp Web Verification',
          confidence: 'verified'
        });
      }

      if (hasChat) {
        return NextResponse.json({
          hasWhatsApp: true,
          details: 'Number is registered on WhatsApp',
          method: 'WhatsApp Web Verification',
          confidence: 'verified'
        });
      }

      // If we can't determine, return uncertain
      return NextResponse.json({
        hasWhatsApp: false,
        details: 'Could not verify - WhatsApp Web requires QR code scan',
        method: 'WhatsApp Web Check',
        confidence: 'medium'
      });

    } catch (error) {
      await browser.close();
      throw error;
    }

  } catch (error: any) {
    console.error('WhatsApp check error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to check number',
        details: error.message,
        hasWhatsApp: false,
        method: 'Error',
        confidence: 'medium'
      },
      { status: 500 }
    );
  }
}
