// /utils/cors.js
import Cors from 'cors';
export const initCors = Cors({
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  origin: '*'
});

export function runCors(req, res) {
  return new Promise((resolve, reject) => {
    initCors(req, res, (result) => {
      if (result instanceof Error) return reject(result);
      return resolve(result);
    });
  });
}
