import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { findPulsePointUserByEmail } from '@/lib/pulsepoint';
import { z } from 'zod';

const registerSchema = z.object({
  adminEmail: z.string().email('Invalid manager email address'),
  username: z.string().min(3, 'Username must be at least 3 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  customerId: z.number().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = registerSchema.parse(body);

    let managerUser;
    try {
      managerUser = await findPulsePointUserByEmail(validatedData.adminEmail);
    } catch (error) {
      console.error('PulsePoint lookup error:', error);
      return NextResponse.json(
        { success: false, message: 'Unable to verify manager email. Please try again later.' },
        { status: 503 }
      );
    }

    if (!managerUser) {
      return NextResponse.json(
        {
          success: false,
          message: 'Manager email does not exist in PulsePoint system.',
        },
        { status: 400 }
      );
    }

    if (
      validatedData.customerId !== undefined &&
      validatedData.customerId !== managerUser.id
    ) {
      return NextResponse.json(
        { success: false, message: 'Manager verification failed.' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        username: validatedData.username,
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'Username already exists' },
        { status: 400 }
      );
    }

    const hashedPassword = await hashPassword(validatedData.password);

    const user = await prisma.user.create({
      data: {
        manager_id: managerUser.id,
        username: validatedData.username,
        password: hashedPassword,
        isActive: 0,
        isPasswordRequest: 0,
        profile: {
          create: {
            situation: 'temporary_worker',
            has_degree: true,
          },
        },
      },
      select: {
        id: true,
        username: true,
        manager_id: true,
        isActive: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message:
          'Registration successful! Your administrator must approve your account before you can sign in.',
        user,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Registration error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to register user' },
      { status: 500 }
    );
  }
}
