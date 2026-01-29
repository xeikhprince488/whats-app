import axios from 'axios';
import PQueue from 'p-queue';

const WHATSAPP_API_URL = 'https://graph.facebook.com/v18.0';

interface WhatsAppContact {
  input: string;
  wa_id?: string;
  status: string;
}

interface WhatsAppResponse {
  contacts: WhatsAppContact[];
}

export class WhatsAppService {
  private accessToken: string;
  private phoneNumberId: string;
  private queue: PQueue;

  constructor() {
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
    
    const maxConcurrent = parseInt(process.env.MAX_CONCURRENT_REQUESTS || '10');
    const rateLimit = parseInt(process.env.RATE_LIMIT_PER_SECOND || '10');
    
    this.queue = new PQueue({
      concurrency: maxConcurrent,
      interval: 1000,
      intervalCap: rateLimit,
    });
  }

  async checkNumber(phoneNumber: string): Promise<{ hasWhatsApp: boolean; waId?: string }> {
    return this.queue.add(async () => {
      try {
        const response = await axios.post<WhatsAppResponse>(
          `${WHATSAPP_API_URL}/${this.phoneNumberId}/contacts`,
          {
            blocking: 'wait',
            contacts: [phoneNumber],
          },
          {
            headers: {
              'Authorization': `Bearer ${this.accessToken}`,
              'Content-Type': 'application/json',
            },
            timeout: 30000,
          }
        );

        const contact = response.data.contacts?.[0];
        const hasWhatsApp = contact?.status === 'valid' && !!contact.wa_id;

        return {
          hasWhatsApp,
          waId: contact?.wa_id,
        };
      } catch (error: any) {
        if (error.response?.status === 429) {
          // Rate limit hit, wait and retry
          await new Promise(resolve => setTimeout(resolve, 2000));
          throw new Error('Rate limit exceeded, retrying...');
        }
        throw error;
      }
    }) as Promise<{ hasWhatsApp: boolean; waId?: string }>;
  }

  async checkBatch(phoneNumbers: string[]): Promise<Map<string, { hasWhatsApp: boolean; error?: string }>> {
    const results = new Map<string, { hasWhatsApp: boolean; error?: string }>();
    
    const promises = phoneNumbers.map(async (number) => {
      try {
        const result = await this.checkNumber(number);
        results.set(number, { hasWhatsApp: result.hasWhatsApp });
      } catch (error: any) {
        results.set(number, { 
          hasWhatsApp: false, 
          error: error.message || 'Unknown error' 
        });
      }
    });

    await Promise.all(promises);
    return results;
  }

  getQueueStatus() {
    return {
      pending: this.queue.pending,
      size: this.queue.size,
    };
  }
}

export const whatsappService = new WhatsAppService();
