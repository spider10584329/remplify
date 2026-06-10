import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, generateToken } from '@/lib/auth';
import { authenticatePulsePointAdmin } from '@/lib/pulsepoint';
import { z } from 'zod';

const signinSchema = z.object({
  email: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['admin', 'agent']),
});

function setAuthCookies(response: NextResponse, token: string, role: 'admin' | 'agent') {
  response.cookies.set('token', token, {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });

  response.cookies.set('userRole', role, {
    httpOnly: false,
    secure: false,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = signinSchema.parse(body);

    if (validatedData.role === 'admin') {
      const authResult = await authenticatePulsePointAdmin(
        validatedData.email,
        validatedData.password
      );

      if (!authResult.ok) {
        return NextResponse.json(
          { success: false, message: authResult.message },
          { status: authResult.status }
        );
      }

      const user = authResult.user;
      const token = generateToken(user.id, 'admin');

      const adminResponse = NextResponse.json(
        {
          success: true,
          message: 'Login successful',
          token,
          user: {
            customerId: user.id,
            id: user.id,
            username: user.email,
            email: user.email,
            role: 'admin',
          },
        },
        { status: 200 }
      );

      setAuthCookies(adminResponse, token, 'admin');
      return adminResponse;
    }

    if (validatedData.role === 'agent') {
      const user = await prisma.user.findFirst({
        where: {
          username: validatedData.email,
        },
      });

      if (!user) {
        return NextResponse.json(
          { success: false, message: 'This account is not registered.' },
          { status: 401 }
        );
      }

      if (!user.isActive || user.isActive === 0) {
        return NextResponse.json(
          {
            success: false,
            message:
              'Account is not active. Please wait for your administrator to approve your registration.',
          },
          { status: 403 }
        );
      }

      const isValidPassword = await verifyPassword(validatedData.password, user.password);

      if (!isValidPassword) {
        return NextResponse.json(
          { success: false, message: 'Incorrect password.' },
          { status: 401 }
        );
      }

      const token = generateToken(user.id, 'agent');

      const agentResponse = NextResponse.json(
        {
          success: true,
          message: 'Login successful',
          token,
          user: {
            customerId: user.manager_id,
            id: user.id,
            username: user.username,
            role: 'agent',
          },
        },
        { status: 200 }
      );

      setAuthCookies(agentResponse, token, 'agent');
      return agentResponse;
    }

    return NextResponse.json(
      { success: false, message: 'Invalid role specified' },
      { status: 400 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Signin error:', error);
    return NextResponse.json(
      { success: false, message: 'Authentication failed' },
      { status: 500 }
    );
  }
}
