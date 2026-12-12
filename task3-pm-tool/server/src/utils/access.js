import mongoose from 'mongoose';
import Project from '../models/Project.js';

// Returns the project if the user is a member, otherwise sends an error and returns null.
export async function getProjectFor(projectId, user, res) {
  if (!mongoose.isValidObjectId(projectId)) { res.status(404).json({ message: 'Project not found.' }); return null; }
  const project = await Project.findById(projectId);
  if (!project) { res.status(404).json({ message: 'Project not found.' }); return null; }
  if (!project.members.some((m) => m.equals(user._id))) {
    res.status(403).json({ message: 'You are not a member of this project.' });
    return null;
  }
  return project;
}

export const isOwner = (project, user) => project.owner.equals(user._id);
