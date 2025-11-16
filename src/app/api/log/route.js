import fs from 'fs';
import path from 'path';

export async function POST(request) {
  try {
    const logEntry = await request.json();
    const { timestamp, level, pathname, data } = logEntry;

    // Create logs directory if it doesn't exist
    const logsDir = path.join(process.cwd(), 'logs');
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }

    // Create log file path
    const logFile = path.join(logsDir, 'auction-debug.log');

    // Format the log entry
    const formattedArgs = data.map(arg => {
      if (typeof arg === 'object') {
        return JSON.stringify(arg, null, 2);
      }
      return String(arg);
    }).join(' ');

    const logLine = `[${timestamp}] [${level.toUpperCase()}] [${pathname}] ${formattedArgs}\n`;

    // Append to log file
    fs.appendFileSync(logFile, logLine);

    return Response.json({ success: true });
  } catch (error) {
    console.error('Failed to write log:', error);
    return Response.json({ error: 'Failed to write log' }, { status: 500 });
  }
}

// Also provide GET endpoint to read logs
export async function GET() {
  try {
    const logFile = path.join(process.cwd(), 'logs', 'auction-debug.log');

    if (!fs.existsSync(logFile)) {
      return Response.json({ logs: [], message: 'No log file found' });
    }

    const logContent = fs.readFileSync(logFile, 'utf8');
    const logs = logContent.split('\n').filter(line => line.trim());

    return Response.json({ logs });
  } catch (error) {
    console.error('Failed to read logs:', error);
    return Response.json({ error: 'Failed to read logs' }, { status: 500 });
  }
}