import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from './models/User.js';
import Project from './models/Project.js';

let io = null;

export function initSocket(httpServer, clientUrl) {
  io = new Server(httpServer, { cors: { origin: clientUrl } });

  // Only logged-in users may connect
  io.use(async (socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth?.token || '', process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (!user) return next(new Error('unauthorized'));
      socket.userId = String(user._id);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`); // private room for notifications

    // Join a project room, but only if you are a member
    socket.on('project:join', async (projectId, ack) => {
      try {
        const project = await Project.findById(projectId);
        const isMember = project && project.members.some((m) => String(m) === socket.userId);
        if (!isMember) return ack?.({ ok: false });
        socket.join(`project:${projectId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false });
      }
    });
    socket.on('project:leave', (projectId) => socket.leave(`project:${projectId}`));
  });
  return io;
}

export const emitToProject = (projectId, event, payload) => io?.to(`project:${projectId}`).emit(event, payload);
export const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);
export const removeFromProjectRoom = (userId, projectId) => io?.in(`user:${userId}`).socketsLeave(`project:${projectId}`);
