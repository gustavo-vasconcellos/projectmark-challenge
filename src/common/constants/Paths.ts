
export default {
  Base: '/api',
  Users: {
    Base: '/users',
    List: '/',
    Get: '/:id',
    Add: '/',
    Update: '/:id',
    Delete: '/:id',
  },
  Auth: {
    Login: '/login',
  },
} as const;
