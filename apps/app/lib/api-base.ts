import { Platform } from 'react-native';

/** 开发环境指向本机 Next.js API；生产环境指向正式域名 */
export const API_BASE = __DEV__
  ? Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api/v1'
    : 'http://localhost:3000/api/v1'
  : 'https://rentalplatform.co.th/api/v1';
