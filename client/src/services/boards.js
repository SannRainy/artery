import api from './api';

export const getMyBoards = async (pinId = null) => {
  const params = pinId ? { pinId } : {};
  const { data } = await api.get('/boards', { params });
  return data;
};

export const createBoard = async ({ title, description = '', is_private = false }) => {
  const { data } = await api.post('/boards', { title, description, is_private });
  return data;
};

export const getBoardById = async (boardId) => {
  const { data } = await api.get(`/boards/${boardId}`);
  return data;
};

export const deleteBoard = async (boardId) => {
  const { data } = await api.delete(`/boards/${boardId}`);
  return data;
};

export const togglePinInBoard = async (boardId, pinId) => {
  const { data } = await api.post(`/boards/${boardId}/pins`, { pinId });
  return data;
};

export const getUserBoards = async (userId) => {
  const { data } = await api.get(`/users/${userId}/boards`);
  return data;
};
