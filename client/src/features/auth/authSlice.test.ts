import reducer, { credentialsReceived, loggedOut } from './authSlice';
import { alice } from '@/test/fixtures';

describe('authSlice', () => {
  beforeEach(() => localStorage.clear());

  it('stores credentials and persists them', () => {
    const state = reducer({ token: null, user: null }, credentialsReceived({ token: 'abc', user: alice }));
    expect(state).toEqual({ token: 'abc', user: alice });
    expect(JSON.parse(localStorage.getItem('tb-auth')!)).toEqual({ token: 'abc', user: alice });
  });

  it('clears everything on logout', () => {
    const signedIn = reducer({ token: null, user: null }, credentialsReceived({ token: 'abc', user: alice }));
    const state = reducer(signedIn, loggedOut());
    expect(state).toEqual({ token: null, user: null });
    expect(localStorage.getItem('tb-auth')).toBeNull();
  });
});
