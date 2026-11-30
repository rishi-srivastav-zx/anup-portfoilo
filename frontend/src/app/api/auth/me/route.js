import { NextResponse } from 'next/server';
import { resolveApiUrl } from '@/api/utils/baseUrl';

export async function GET(request) {
  try {
    const cookieHeader = request.headers.get('cookie') || '';

    // 1. Forward to Express backend if active
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const authHeader = request.headers.get('authorization');

      const backendRes = await fetch(resolveApiUrl('/auth/me'), {
        method: 'GET',
        headers: {
          Cookie: cookieHeader,
          ...(authHeader ? { Authorization: authHeader } : {}),
          'X-Requested-With': 'XMLHttpRequest',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await backendRes.json();
      return NextResponse.json(data, { status: backendRes.status });
    } catch {
      // Backend offline — proceed to local fallback
    }

    // 2. Check local fallback cookie or Bearer token
    const token =
      request.cookies.get('accessToken')?.value ||
      request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: 'usr_local',
        email: 'admin@anuprawat.com',
        name: 'Anup Rawat',
        role: 'admin',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}
