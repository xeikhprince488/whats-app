import { prisma } from './prisma';
import { whatsappService } from './whatsapp';

export class JobProcessor {
  private isProcessing = false;
  private currentJobId: string | null = null;

  async processJob(jobId: string) {
    if (this.isProcessing) {
      throw new Error('Another job is already being processed');
    }

    this.isProcessing = true;
    this.currentJobId = jobId;

    try {
      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'processing' },
      });

      const batchSize = parseInt(process.env.BATCH_SIZE || '100');
      let hasMore = true;

      while (hasMore) {
        // Get next batch of pending numbers
        const pendingNumbers = await prisma.phoneNumber.findMany({
          where: {
            jobId,
            status: 'pending',
          },
          take: batchSize,
        });

        if (pendingNumbers.length === 0) {
          hasMore = false;
          break;
        }

        // Process batch
        for (const phoneRecord of pendingNumbers) {
          try {
            await prisma.phoneNumber.update({
              where: { id: phoneRecord.id },
              data: { status: 'processing' },
            });

            const result = await whatsappService.checkNumber(phoneRecord.normalizedNumber);

            await prisma.phoneNumber.update({
              where: { id: phoneRecord.id },
              data: {
                status: 'completed',
                hasWhatsApp: result.hasWhatsApp,
                checkedAt: new Date(),
              },
            });

            // Update job progress
            await this.updateJobProgress(jobId);
          } catch (error: any) {
            await prisma.phoneNumber.update({
              where: { id: phoneRecord.id },
              data: {
                status: 'failed',
                errorMessage: error.message || 'Unknown error',
                checkedAt: new Date(),
              },
            });

            await this.updateJobProgress(jobId);
          }
        }
      }

      // Mark job as completed
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: 'completed',
          completedAt: new Date(),
        },
      });
    } catch (error: any) {
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: 'failed',
          errorMessage: error.message || 'Unknown error',
        },
      });
      throw error;
    } finally {
      this.isProcessing = false;
      this.currentJobId = null;
    }
  }

  private async updateJobProgress(jobId: string) {
    const stats = await prisma.phoneNumber.groupBy({
      by: ['status'],
      where: { jobId },
      _count: true,
    });

    const processed = stats
      .filter(s => s.status === 'completed' || s.status === 'failed')
      .reduce((sum, s) => sum + s._count, 0);

    const successful = stats
      .find(s => s.status === 'completed')?._count || 0;

    const failed = stats
      .find(s => s.status === 'failed')?._count || 0;

    await prisma.job.update({
      where: { id: jobId },
      data: {
        processed,
        successful,
        failed,
      },
    });
  }

  async pauseJob(jobId: string) {
    if (this.currentJobId === jobId) {
      this.isProcessing = false;
      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'paused' },
      });
    }
  }

  async resumeJob(jobId: string) {
    await this.processJob(jobId);
  }

  isJobProcessing(): boolean {
    return this.isProcessing;
  }

  getCurrentJobId(): string | null {
    return this.currentJobId;
  }
}

export const jobProcessor = new JobProcessor();
