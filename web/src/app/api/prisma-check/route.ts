
import { NextResponse } from 'next/server';
import { db } from '@/prisma/db';

export async function GET() {
  try {
    const users = await db.orm.public.Users
      .select('id')
      .all();

    return NextResponse.json({
      success: true,
      message: 'Prisma 8 connected',
      userCount: users.length,
    });
  } catch (error) {
    console.error('PRISMA_CHECK_ERROR:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Prisma connection failed',
      },
      { status: 500 },
    );
  }
}
