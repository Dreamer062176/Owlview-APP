import { http } from '@/http/http';

export interface MessageBoxVO {
  systemList?: MessageVO[];
  noticeList?: MessageVO[];
  workflowList?: MessageVO[];
  [key: string]: any;
}

export interface MessageVO {
  messageId: string | number;
  category?: string;
  type?: string;
  source?: string;
  title?: string;
  message?: string;
  content?: string;
  data?: any;
  path?: string;
  createTime?: string;
  [key: string]: any;
}

export const getMessageBox = () => http.get<MessageBoxVO>('/resource/message/box');
