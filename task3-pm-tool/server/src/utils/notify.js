import Notification from '../models/Notification.js';
import { emitToUser } from '../socket.js';
import { shapeNotification } from './shape.js';

// Saves a notification for each person (except the one who caused it) and pushes it live.
export async function notify(userIds, { text, project, task }, exceptId) {
  const ids = [...new Set(userIds.filter(Boolean).map(String))].filter((id) => id !== String(exceptId));
  for (const id of ids) {
    const n = await Notification.create({ user: id, text, project, task });
    emitToUser(id, 'notification', shapeNotification(n));
  }
}
