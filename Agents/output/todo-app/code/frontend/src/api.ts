import { Task } from './types';

const API_URL = import.meta.env.VITE_API_URL;

export const getTasks = async (): Promise<Task[]> => {
  const response = await fetch(`${API_URL}/tasks`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to fetch tasks' }));
    throw new Error(error.detail || 'Failed to fetch tasks');
  }
  return response.json();
};

export const createTask = async (title: string): Promise<Task> => {
  const response = await fetch(`${API_URL}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to create task' }));
    throw new Error(error.detail || 'Failed to create task');
  }
  return response.json();
};

export const updateTask = async (id: number, updates: Partial<Task>): Promise<Task> => {
  const response = await fetch(`${API_URL}/tasks/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to update task' }));
    throw new Error(error.detail || 'Failed to update task');
  }
  return response.json();
};

export const deleteTask = async (id: number): Promise<void> => {
  const response = await fetch(`${API_URL}/tasks/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to delete task' }));
    throw new Error(error.detail || 'Failed to delete task');
  }
};