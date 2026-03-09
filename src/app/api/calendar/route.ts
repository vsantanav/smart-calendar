import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]/route';
import { google } from 'googleapis';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions) as any;
  if (!session || !session.accessToken) {
    return NextResponse.json({ error: 'No autorizado. Inicia sesión primero.' }, { status: 401 });
  }

  const { title, start, end } = await req.json();

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  oauth2Client.setCredentials({ access_token: session.accessToken });

  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  try {
    const event = {
      summary: title,
      start: {
        dateTime: new Date(start).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      end: {
        // If no end time, default to 1 hour after start
        dateTime: end ? new Date(end).toISOString() : new Date(new Date(start).getTime() + 60 * 60 * 1000).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      reminders: {
        useDefault: true,
      },
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
    });

    return NextResponse.json({ success: true, link: response.data.htmlLink });
  } catch (error) {
    console.error("Error al crear evento", error);
    return NextResponse.json({ error: 'Fallo al interactuar con Google Calendar' }, { status: 500 });
  }
}
