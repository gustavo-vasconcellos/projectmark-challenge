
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
} as const;
