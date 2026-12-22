import './game.css';
import { createApp } from './app.js';

export function mount(root, api) {
  let dev = null;
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(location.search);
    dev = { sheet: params.get('sheet'), puzzle: params.get('puzzle'), screen: params.get('screen') };
  }
  return createApp(root, { ...api, dev });
}
