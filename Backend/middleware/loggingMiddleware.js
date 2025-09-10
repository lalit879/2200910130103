export async function loggingMiddleware(stack, level, packageName, message) {
  await fetch('https://test-server/api/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stack,
      level,
      package: packageName,
      message,
      timestamp: new Date().toISOString()
    }),
  });
}
