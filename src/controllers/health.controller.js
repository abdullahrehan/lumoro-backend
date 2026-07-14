export function healthCheck(req, res) {
  res.status(200).json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
}
