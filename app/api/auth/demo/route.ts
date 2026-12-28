import { NextResponse } from 'next/server';
import prisma from '../../../lib/prisma';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    // Find or create a demo user
    const DEMO_EMAIL = 'demo@example.com';
    
    let user = await prisma.user.findUnique({
      where: { email: DEMO_EMAIL }
    });

    if (!user) {
      // If demo user doesn't exist, create one with a dummy password
      // Note: We don't need to know the password for this login flow
      user = await prisma.user.create({
        data: {
          email: DEMO_EMAIL,
          password: 'demo-user-password-not-used-for-login',
          name: 'Demo User',
        }
      });
    }

    // Set cookie for 1 day
    const cookieStore = await cookies();
    cookieStore.set('user_id', String(user.id), {
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24, // 1 day
    });

    return NextResponse.json({ success: true, user: { id: user.id, email: user.email } });

  } catch (error) {
    console.error('Demo Login Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
