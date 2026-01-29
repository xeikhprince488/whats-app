import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthHeader, verifyAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    // Check authentication
    const auth = getAuthHeader(req);
    if (!auth || !(await verifyAuth(auth.username, auth.password))) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const jobs = await prisma.job.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json(jobs);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch jobs' },
      { status: 500 }
    );
  }
}
