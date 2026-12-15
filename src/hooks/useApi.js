import { library } from '../lib/library';
import { generateAI } from '../lib/ai';

// Everything components need to read and change the library, plus the AI.
// Books are saved on this device; only generateAI uses the internet.
const api = {
  getBooks: library.all,
  createBook: library.create,
  updateBook: library.update,
  deleteBook: library.remove,
  generateAI,
};

export const useApi = () => api;
