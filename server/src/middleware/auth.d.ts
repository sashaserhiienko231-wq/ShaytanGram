import { Request } from 'express';
import { User } from '@/models/User';

export interface AuthRequest extends Request {
  user?: User;
  file?: Express.Multer.File;
  headers: Request['headers'];
  params: Request['params'];
  query: Request['query'];
  body: Request['body'];
}
