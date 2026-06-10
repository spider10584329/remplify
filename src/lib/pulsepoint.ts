import axios from 'axios';

export type PulsePointUser = {
  id: number;
  email?: string;
  status?: number;
};

const PULSEPOINT_BASE = 'https://api.pulsepoint.clinotag.com';

export async function fetchAllPulsePointUsers(): Promise<PulsePointUser[]> {
  const response = await axios.get(`${PULSEPOINT_BASE}/api/user/allusers`, {
    auth: {
      username: 'admin',
      password: 'admin',
    },
    timeout: 5000,
  });

  return response.data?.data || response.data || [];
}

export async function findPulsePointUserByEmail(email: string): Promise<PulsePointUser | null> {
  const allUsers = await fetchAllPulsePointUsers();
  return (
    allUsers.find((user) => user.email?.toLowerCase() === email.trim().toLowerCase()) ?? null
  );
}

export async function authenticatePulsePointAdmin(
  email: string,
  password: string
): Promise<{ ok: true; user: PulsePointUser } | { ok: false; message: string; status: number }> {
  try {
    const response = await axios.post(
      `${PULSEPOINT_BASE}/api/user/project/signin`,
      {
        username: email,
        password,
        projectId: process.env.PULSEPOINT_PROJECT_ID,
      },
      { timeout: 5000 }
    );

    if (response.data?.status === -1) {
      return { ok: false, message: 'Account not found', status: 401 };
    }
    if (response.data?.status === 0) {
      return { ok: false, message: 'Incorrect password', status: 401 };
    }
    if (response.data?.status !== 1) {
      return {
        ok: false,
        message: 'Login failed: Please check your subscription status',
        status: 401,
      };
    }

    const user = await findPulsePointUserByEmail(email);
    if (!user) {
      return { ok: false, message: 'Account not found', status: 401 };
    }

    return { ok: true, user };
  } catch (error: unknown) {
    const apiError = error as { code?: string; message?: string };
    console.error('PulsePoint API error:', apiError?.message || error);

    if (apiError?.code === 'ECONNABORTED') {
      return {
        ok: false,
        message: 'External authentication service timed out',
        status: 504,
      };
    }

    return {
      ok: false,
      message: 'External authentication service unavailable',
      status: 503,
    };
  }
}
