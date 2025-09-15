// utils/response.js
export const ok = (res, data = {}) => res.status(200).json(data);
export const created = (res, data = {}) => res.status(201).json(data);
export const badRequest = (res, message = 'Bad Request', details = []) =>
  res.status(400).json({ error: message, details });
export const unauthorized = (res, message = 'Unauthorized') =>
  res.status(401).json({ error: message });
export const forbidden = (res, message = 'Forbidden') =>
  res.status(403).json({ error: message });
export const notFound = (res, message = 'Not found') =>
  res.status(404).json({ error: message });
export const conflict = (res, message = 'Conflict') =>
  res.status(409).json({ error: message });
export const serverError = (res, message = 'Server error') =>
  res.status(500).json({ error: message });
