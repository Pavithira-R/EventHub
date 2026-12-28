import { resolveApiUrl } from '../src/config/api';

describe('resolveApiUrl', () => {
  it('uses the computer running Expo when the app is on a real phone', () => {
    expect(resolveApiUrl({ platform: 'android', devServer: '192.168.1.5:8081' })).toBe(
      'http://192.168.1.5:5000/api'
    );
  });

  it('uses 10.0.2.2 on an Android emulator', () => {
    expect(resolveApiUrl({ platform: 'android', devServer: '127.0.0.1:8081' })).toBe(
      'http://10.0.2.2:5000/api'
    );
  });

  it('uses localhost in the browser', () => {
    expect(resolveApiUrl({ platform: 'web' })).toBe('http://localhost:5000/api');
  });

  it('prefers the configured address and drops a trailing slash', () => {
    expect(
      resolveApiUrl({
        configuredUrl: 'https://api.example.com/api/',
        platform: 'ios',
        devServer: '192.168.1.5:8081',
      })
    ).toBe('https://api.example.com/api');
  });
});
